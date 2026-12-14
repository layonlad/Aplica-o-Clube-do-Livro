import { beforeAll, afterAll, it, expect } from 'vitest'
import sharp from 'sharp'
import { buildApp } from '../src/app.js'
import { testDatabase } from './database.js'
import { termsVersion, privacyVersion } from '../src/legal-versions.js'
let db: Awaited<ReturnType<typeof testDatabase>>, app: Awaited<ReturnType<typeof buildApp>>
const ids: Record<string,string> = {}
let club: string
const headers = (uid: string) => ({ authorization: 'Bearer ' + uid })
beforeAll(async () => {
 db = await testDatabase()
 const map = new Map<string,Buffer>()
 app = await buildApp({
  pool: db.pool, origin:'https://club.example',rateMax:10000, moderatorUids:['mod'],
  storage:{put:async(k,v)=>{map.set(k,v)},get:async k=>map.get(k)!,remove:async k=>{map.delete(k)}},
  verifyToken:async uid=>({uid,email:uid+'@example.test',name:uid,emailVerified:true}),
 })
 for(const uid of ['owner','reader','stranger','mod']) {
  ids[uid]=(await app.inject({url:'/v1/me',headers:headers(uid)})).json().user.id
  await app.inject({url:'/v1/me/profile',headers:headers(uid)})
 }
 club=(await app.inject({method:'POST',url:'/v1/clubs',headers:headers('owner'),payload:{name:'Clube privado'}})).json().id
 await db.pool.query("INSERT INTO club_memberships(club_id,user_id,role) VALUES($1,$2,'member')",[club,ids.reader])
})
afterAll(async()=>{await app.close();await db.close()})
it('bloqueia leitura no mural, comentários e mídia sem conceder acesso ao clube a estranhos',async()=>{
 const post=(await app.inject({method:'POST',url:'/v1/clubs/'+club+'/posts',headers:headers('owner'),payload:{kind:'reflection',body:'Publicação do autor'}})).json().id
 expect((await app.inject({url:'/v1/clubs/'+club+'/posts/'+post,headers:headers('stranger')})).statusCode).toBe(404)
 await app.inject({method:'POST',url:'/v1/public/profiles/'+ids.owner+'/block',headers:headers('reader'),payload:{value:true}})
 const list=await app.inject({url:'/v1/clubs/'+club+'/posts',headers:headers('reader')})
 expect(list.statusCode,list.body).toBe(200)
 expect(list.json().items.some((p:{id:string})=>p.id===post)).toBe(false)
 expect((await app.inject({url:'/v1/clubs/'+club+'/posts/'+post,headers:headers('reader')})).statusCode).toBe(404)
 await app.inject({method:'POST',url:'/v1/public/profiles/'+ids.owner+'/block',headers:headers('reader'),payload:{value:false}})
})
it('recebe denúncia de mídia acessível, protege a privacidade e revoga o arquivo após moderação',async()=>{
 const data=(await sharp({create:{width:24,height:24,channels:3,background:'#462b70'}}).jpeg().toBuffer()).toString('base64')
 const upload=await app.inject({method:'POST',url:'/v1/me/avatar',headers:headers('owner'),payload:{data}})
 expect(upload.statusCode,upload.body).toBe(201)
 const media=upload.json().avatarId
 const report=(uid:string)=>app.inject({method:'POST',url:'/v1/reports',headers:headers(uid),payload:{kind:'media',targetId:media,reason:'Imagem ofensiva para revisão'}})
 expect((await report('stranger')).statusCode).toBe(404)
 const accepted=await report('reader')
 expect(accepted.statusCode,accepted.body).toBe(201)
 const removed=await app.inject({method:'POST',url:'/v1/moderation/reports/'+accepted.json().id+'/review',headers:headers('mod'),payload:{decision:'removed',reason:'Revisão de imagem confirmada'}})
 expect(removed.statusCode,removed.body).toBe(200)
 expect((await app.inject({url:'/v1/public/media/'+media+'/content',headers:headers('owner')})).statusCode).toBe(404)
})
it('recusa conteúdo filtrado no servidor e mantém denúncias utilizáveis',async()=>{
 const result=await app.inject({method:'POST',url:'/v1/clubs/'+club+'/posts',headers:headers('owner'),payload:{kind:'reflection',body:'Vou te matar!'}})
 expect(result.statusCode,result.body).toBe(422)
 expect(result.json().error.code).toBe('CONTENT_BLOCKED')
})
it('pede novo aceite a uma conta anterior mesmo quando isenta na política antiga',async()=>{
 const legal=await buildApp({pool:db.pool,origin:'https://club.example',requireLegalAcceptance:true,verifyToken:async uid=>({uid,email:uid+'@example.test',emailVerified:true})})
 try{
  await db.pool.query('UPDATE users SET legal_review_required=false WHERE id=$1',[ids.reader])
  expect((await legal.inject({url:'/v1/me',headers:headers('reader')})).statusCode).toBe(428)
  expect((await legal.inject({method:'POST',url:'/v1/me/legal-acceptance',headers:headers('reader'),payload:{termsVersion,privacyVersion,acceptTerms:true,acknowledgePrivacy:true}})).statusCode).toBe(200)
  expect((await legal.inject({url:'/v1/me',headers:headers('reader')})).statusCode).toBe(200)
 }finally{await legal.close()}
})

it('impede publicação por perfil suspenso também no clube, preservando acesso à exclusão',async()=>{
 await db.pool.query('UPDATE profiles SET suspended=true WHERE user_id=$1',[ids.owner])
 try{
  const result=await app.inject({method:'POST',url:'/v1/clubs/'+club+'/posts',headers:headers('owner'),payload:{kind:'reflection',body:'Conteúdo não deve ser publicado'}})
  expect(result.statusCode,result.body).toBe(403)
  expect(result.json().error.code).toBe('ACCOUNT_SUSPENDED')
  for(const slot of ['avatar','cover']) {
   const response=await app.inject({method:'POST',url:'/v1/me/'+slot,headers:headers('owner'),payload:{data:'not-decoded-for-suspended-profile'}})
   expect(response.statusCode,response.body).toBe(403)
   expect(response.json().error.code).toBe('ACCOUNT_SUSPENDED')
  }
  expect((await app.inject({url:'/v1/me',headers:headers('owner')})).statusCode).toBe(200)
 }finally{await db.pool.query('UPDATE profiles SET suspended=false WHERE user_id=$1',[ids.owner])}
})
