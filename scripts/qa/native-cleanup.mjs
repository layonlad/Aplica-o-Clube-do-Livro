import { readFileSync, unlinkSync, existsSync } from 'node:fs'
import { access } from 'node:fs/promises'
import { resolve } from 'node:path'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { Pool } from 'pg'
process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9199'
process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8189'
const admin=initializeApp({projectId:'demo-clube-do-livro-staging'}),auth=getAuth(admin)
const file='.local-data/qa-ios.json',q=JSON.parse(readFileSync(file,'utf8'))
const pool=new Pool({host:'127.0.0.1',port:54330,database:'clube_local',user:'clube_local',password:readFileSync('.local-data/staging/postgres-password','utf8')})
try {
 for(const a of [q,q.peer].filter(Boolean)) {
  if(!a.email?.startsWith('ios-auditoria-')||!a.email.endsWith('@example.test')||!a.password?.startsWith('TesteLocal-'))throw Error('Conta não sintética.')
  let exists=true
  try{await auth.getUser(a.uid)}catch(e){if(e.code!=='auth/user-not-found')throw e;exists=false}
  if(exists){
   const login=await fetch('http://127.0.0.1:9199/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:a.email,password:a.password,returnSecureToken:true})})
   const data=await login.json();if(!login.ok)throw Error('Login sintético falhou.')
   const response=await fetch('http://localhost:3002/v1/me/account-deletion',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.idToken},body:JSON.stringify({confirm:'EXCLUIR'})})
   if(response.status!==202)throw Error('Solicitação local falhou: '+response.status)
  }
  const userId=a===q?q.userId:q.peerId
  const row=(await pool.query('SELECT deleted_at,email,name FROM users WHERE id=$1',[userId])).rows[0]
  if(!row?.deleted_at||row.email!==''||row.name!=='Conta excluída')throw Error('Limpeza do banco não confirmada.')
  if((await pool.query('SELECT 1 FROM personal_workspaces WHERE user_id=$1',[userId])).rowCount)throw Error('Biblioteca ainda presente.')
  const keys=await pool.query('SELECT object_key AS key FROM private_book_files WHERE owner_user_id=$1 UNION SELECT object_key FROM media_objects WHERE owner_user_id=$1 UNION SELECT thumbnail_key FROM media_objects WHERE owner_user_id=$1 UNION SELECT feed_key FROM media_objects WHERE owner_user_id=$1',[userId])
  const root=resolve('.local-data/staging/media-private')
  for(const {key} of keys.rows){if(!key)continue;const path=resolve(root,key);if(!path.startsWith(root+'/'))throw Error('Chave inválida.');try{await access(path);throw Error('Objeto ainda presente.')}catch(e){if(e.code!=='ENOENT')throw e}}
  const messages=await pool.query('SELECT id,club_id FROM chat_messages WHERE author_id=$1',[userId])
  for(const {id,club_id} of messages.rows)if((await getFirestore(admin,'clube-chat').doc('clubs/'+club_id+'/messages/'+id).get()).exists)throw Error('Mensagem ainda presente.')
  try{await auth.getUser(a.uid);throw Error('Identidade ainda presente.')}catch(e){if(e.code!=='auth/user-not-found')throw e}
 }
 unlinkSync(file)
 const scheme='ios/App/App.xcodeproj/xcshareddata/xcschemes/NativeFlows-Local.xcscheme'
 if(existsSync(scheme))unlinkSync(scheme)
 console.log('Duas contas sintéticas: Auth ausente, banco sem dados pessoais, EPUB/mídia e mensagens removidos. Referências técnicas preservadas.')
} finally {await pool.end()}
