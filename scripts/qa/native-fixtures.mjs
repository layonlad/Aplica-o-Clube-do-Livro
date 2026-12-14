import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { Pool } from 'pg'
import { zipSync, strToU8 } from 'fflate'
import sharp from 'sharp'

process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9199'
const auth = getAuth(initializeApp({ projectId: 'demo-clube-do-livro-staging' }))
const file = '.local-data/qa-ios.json'
if(existsSync(file))throw Error('Há um ensaio anterior. Execute native-cleanup.mjs antes de criar outras contas.')
const email = 'ios-auditoria-' + Date.now() + '@example.test'
const password = 'TesteLocal-' + randomUUID()
const primary = await auth.createUser({email,password,emailVerified:true,displayName:'Leitora de Auditoria'})
const q = {uid:primary.uid,email,password}
writeFileSync(file,JSON.stringify(q),{mode:0o600})
if (!q.email?.startsWith('ios-auditoria-') || !q.email.endsWith('@example.test')) throw Error('Somente conta sintética.')
const connection = {
 host: '127.0.0.1', port: 54330, database: 'clube_local', user: 'clube_local',
 password: readFileSync('.local-data/staging/postgres-password', 'utf8'),
}
const pool = new Pool(connection)
async function token(account) {
 const response = await fetch('http://127.0.0.1:9199/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:account.email,password:account.password,returnSecureToken:true}),
 })
 const data=await response.json()
 if(!response.ok)throw Error('Falha no login sintético')
 return data.idToken
}
async function api(idToken,path,body) {
 const response=await fetch('http://localhost:3002/v1'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+idToken,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)})
 const result=await response.json()
 if(!response.ok)throw Error(path+' retornou '+response.status+' '+(result.error?.message??''))
 return result
}
try {
 const primary=await auth.getUser(q.uid)
 if(primary.email!==q.email)throw Error('Conta incompatível')
 if(!q.peer) {
  const email='ios-auditoria-peer-'+Date.now()+'@example.test', password='TesteLocal-'+randomUUID()
  const record=await auth.createUser({email,password,emailVerified:true,displayName:'Colega de Auditoria'})
  q.peer={uid:record.uid,email,password}
  writeFileSync(file,JSON.stringify(q),{mode:0o600})
 }
 const own=await token(q),peer=await token(q.peer)
 for(const t of [own,peer])await api(t,'/me/legal-acceptance',{termsVersion:'1.1',privacyVersion:'1.0',acceptTerms:true,acknowledgePrivacy:true})
 q.userId=(await api(own,'/me')).user.id
 q.peerId=(await api(peer,'/me')).user.id
 let workspace=await api(own,'/me/workspace')
 const add=async(title,content)=>{
  let book=workspace.state.books.find(b=>b.title===title)
  if(!book){
   workspace=await api(own,'/me/workspace',{version:workspace.version,action:{type:'book.add',title,author:'Autor de teste',category:'Auditoria',content}})
   book=workspace.state.books.find(b=>b.title===title)
  }
  if(!book)throw Error('Livro não criado')
  return book.id
 }
 q.textBook=await add('Texto de Auditoria',('Uma leitura sintética para validar páginas, seleção e rolagem. '+ 'A biblioteca guarda o progresso pessoal. ').repeat(400))
 q.epubBook=await add('EPUB de Auditoria','Conteúdo pessoal de teste.')
 const cover=await sharp({create:{width:180,height:260,channels:3,background:'#462b70'}}).jpeg().toBuffer()
 writeFileSync('.local-data/native-test-photo.jpg',cover,{mode:0o600})
 const zip={
  mimetype:strToU8('application/epub+zip'),
  'META-INF/container.xml':strToU8('<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
  'EPUB/cover.jpg':new Uint8Array(cover),
 }
 let manifest='',spine=''
 for(let i=1;i<=3;i++){
  manifest+='<item id="c'+i+'" href="c'+i+'.xhtml" media-type="application/xhtml+xml"/>'
  spine+='<itemref idref="c'+i+'"/>'
  zip['EPUB/c'+i+'.xhtml']=strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Capítulo '+i+'</title></head><body><h1>Capítulo '+i+'</h1>'+('<p>Texto sintético de auditoria. A leitura deve avançar e preservar a posição entre capítulos.</p>').repeat(220)+'</body></html>')
 }
 zip['EPUB/book.opf']=strToU8('<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">synthetic-native-qa</dc:identifier><dc:title>EPUB de Auditoria</dc:title><dc:creator>Autor de teste</dc:creator><dc:language>pt-BR</dc:language><meta name="cover" content="cover"/></metadata><manifest><item id="cover" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>'+manifest+'</manifest><spine>'+spine+'</spine></package>')
 const usage=await api(own,'/me/book-files/'+q.epubBook)
 if(!usage.items?.some(item=>item.state==='active'))await api(own,'/me/book-files/'+q.epubBook,{filename:'auditoria.epub',data:Buffer.from(zipSync(zip,{level:0})).toString('base64')})
 const profile=await api(peer,'/me/profile')
 await api(peer,'/me/profile',{handle:'colega_qa_'+q.peerId.replaceAll('-','').slice(0,8),displayName:'Colega de Auditoria',bio:'Perfil sintético local',genres:[],isPublic:true,showLibrary:false,showStats:false,showClubs:false,goal:12,version:profile.version})
 const media=await api(peer,'/public/media',{kind:'image',data:cover.toString('base64')})
 const post=await api(peer,'/public/posts',{kind:'reflection',body:'Publicação de auditoria nativa',mediaIds:[media.id]})
 q.postId=post.id;q.mediaId=media.id
 const club=await api(own,'/clubs',{name:'Clube de Auditoria'})
 q.clubId=club.id
 await pool.query("INSERT INTO club_memberships(club_id,user_id,role) VALUES($1,$2,'member')",[club.id,q.peerId])
 await api(own,'/clubs/'+club.id+'/chat',{id:randomUUID(),room:'general',text:'Mensagem pessoal de auditoria.',spoiler:false,replyTo:null,mentions:[]})
 await api(peer,'/clubs/'+club.id+'/chat',{id:randomUUID(),room:'general',text:'Mensagem de outro participante.',spoiler:false,replyTo:null,mentions:[]})
 for(const id of [q.textBook,q.epubBook]) {
  const latest=await api(own,'/me/workspace')
  await api(own,'/me/workspace',{version:latest.version,action:{type:'reading.update',id,status:'reading',percent:1}})
 }
 // Reset only this test identity's receipt so the native review screen can be exercised.
 await pool.query('DELETE FROM legal_acceptances WHERE user_id=$1',[q.userId])
 writeFileSync(file,JSON.stringify(q),{mode:0o600})
 console.log('Fixtures locais prontas: dois livros, EPUB com capa, publicação, clube e mensagens sintéticas.')
}finally{await pool.end()}
