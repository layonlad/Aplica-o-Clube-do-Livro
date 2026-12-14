import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Pool } from 'pg'
import { testDatabase } from './database.js'
import { buildApp } from '../src/app.js'
import { AccountDeletion } from '../src/account-deletion.js'
import type { Session, Club } from '../src/contracts.js'
let db: Awaited<ReturnType<typeof testDatabase>>
let app: Awaited<ReturnType<typeof buildApp>>
const deleted = vi.fn(async (_uid: string) => {})
const chat = vi.fn(async (_path: string) => {})
const objects = new Map<string, Buffer>()
const storage = {
  put: async (key: string, value: Buffer) => { objects.set(key, value) },
  get: async (key: string) => objects.get(key)!,
  remove: async (key: string) => { objects.delete(key) },
}
const headers = (uid: string) => ({ authorization: 'Bearer ' + uid })
const loadUser = async (uid: string) => {
  const response = await app.inject({ url: '/v1/me', headers: headers(uid) })
  expect(response.statusCode, response.body).toBe(200)
  return response.json<Session>().user
}
const erase = (uid: string, confirm = 'EXCLUIR') => app.inject({ method: 'POST', url: '/v1/me/account-deletion', headers: headers(uid), payload: { confirm } })
beforeAll(async () => {
  db = await testDatabase()
  app = await buildApp({
    pool: db.pool, origin: 'https://club.example', storage, rateMax: 10000,
    deletionServices: { deleteIdentity: deleted, deleteChat: chat },
    verifyToken: async token => ({
      uid: token, email: token + '@example.test', emailVerified: token !== 'unverified-reader', name: token,
      authTime: Date.now() / 1000 - (token === 'old-session' ? 3600 : 1),
    }),
  })
})
afterAll(async () => { await app.close(); await db.close() })

it('exige confirmação exata, login e reautenticação recente', async () => {
  expect((await app.inject({ method: 'POST', url: '/v1/me/account-deletion', payload: { confirm: 'EXCLUIR' } })).statusCode).toBe(401)
  expect((await erase('old-session')).json().error.code).toBe('reauth_required')
  expect((await erase('confirm-reader', 'excluir')).statusCode).toBe(400)
  expect((await loadUser('old-session')).name).toBe('old-session')
})
it('apaga dados pessoais e arquivos, preservando os dados de outra conta e seus registros no clube', async () => {
  const own = await loadUser('delete-reader'), other = await loadUser('preserved-reader')
  const clubResponse = await app.inject({ method: 'POST', url: '/v1/clubs', headers: headers('preserved-reader'), payload: { name: 'Clube preservado' } })
  const club = clubResponse.json<Club>()
  await db.pool.query("INSERT INTO club_memberships(club_id,user_id,role) VALUES($1,$2,'member')", [club.id, own.id])
  const ownNomination = { id: randomUUID(), title: 'Título próprio', author: 'Autor', by: own.id, name: own.name }
  const otherNomination = { ...ownNomination, id: randomUUID(), by: other.id, name: other.name, title: 'Título preservado' }
  await app.inject({ url: '/v1/me/workspace', headers: headers('delete-reader') })
  await app.inject({ url: '/v1/clubs/' + club.id + '/workspace', headers: headers('preserved-reader') })
  await db.pool.query("UPDATE club_workspaces SET state=jsonb_set(state,'{nominations}',$2::jsonb) WHERE club_id=$1", [club.id, JSON.stringify([ownNomination, otherNomination])])
  const book = randomUUID(), key = 'synthetic-file/' + randomUUID()
  objects.set(key, Buffer.from('synthetic EPUB'))
  await db.pool.query("INSERT INTO private_book_files(owner_user_id,book_id,object_key,filename,sha256,byte_size,state) VALUES($1,$2,$3,'pessoal.epub',$4,14,'active')", [own.id, book, key, 'a'.repeat(64)])
  const msg = randomUUID()
  await db.pool.query("INSERT INTO chat_messages(id,club_id,author_id,room,spoiler,chapter) VALUES($1,$2,$3,'general',false,'')", [msg, club.id, own.id])
  const response = await erase('delete-reader')
  expect(response.statusCode, response.body).toBe(202)
  expect(deleted).toHaveBeenCalledWith('delete-reader')
  expect(chat).toHaveBeenCalledWith('clubs/' + club.id + '/messages/' + msg)
  expect(objects.has(key)).toBe(false)
  const record = (await db.pool.query('SELECT * FROM users WHERE id=$1', [own.id])).rows[0]
  expect(record).toMatchObject({ name: 'Conta excluída', email: '', firebase_uid: 'deleted:' + own.id })
  expect((await db.pool.query('SELECT 1 FROM personal_workspaces WHERE user_id=$1', [own.id])).rowCount).toBe(0)
  expect((await db.pool.query('SELECT state FROM club_workspaces WHERE club_id=$1', [club.id])).rows[0].state.nominations).toEqual([otherNomination])
  expect((await loadUser('preserved-reader')).name).toBe(other.name)
  expect((await app.inject({ url: '/v1/me', headers: headers('delete-reader') })).statusCode).toBe(401)
  await expect(db.pool.query("INSERT INTO users(firebase_uid,email,name) VALUES('delete-reader','synthetic@example.test','Stale')")).rejects.toMatchObject({code:'28000'})
  expect((await app.inject({method:'POST',url:'/v1/clubs',headers:headers('delete-reader'),payload:{name:'Clube tardio'}})).statusCode).toBe(401)
  await expect(db.pool.query("INSERT INTO clubs(name,owner_user_id) VALUES('Clube tardio',$1)",[own.id])).rejects.toMatchObject({code:'28000'})
  // A stale in-flight request cannot republish as the erased account.
  await expect(db.pool.query("INSERT INTO social_posts(author_user_id,club_id,audience,kind,body) VALUES($1,$2,'club','reflection','stale')", [own.id, club.id])).rejects.toMatchObject({ code: '28000' })
})
it.each([true, false])('transfere o clube ao admin mais antigo ou encerra sem admin (%s)', async hasAdmin => {
  const uid = 'owner-' + hasAdmin
  const owner = await loadUser(uid), successor = await loadUser('successor-' + hasAdmin)
  const club = (await app.inject({ method: 'POST', url: '/v1/clubs', headers: headers(uid), payload: { name: 'Clube de teste' } })).json<Club>()
  if (hasAdmin) await db.pool.query("INSERT INTO club_memberships(club_id,user_id,role) VALUES($1,$2,'admin')", [club.id, successor.id])
  expect((await erase(uid)).statusCode).toBe(202)
  const row = (await db.pool.query('SELECT * FROM clubs WHERE id=$1', [club.id])).rows[0]
  expect(row.owner_user_id).toBe(hasAdmin ? successor.id : owner.id)
  expect(row.deleted_at === null).toBe(hasAdmin)
  expect((await db.pool.query("SELECT 1 FROM club_memberships WHERE club_id=$1 AND user_id=$2 AND status='active'", [club.id, owner.id])).rowCount).toBe(0)
})
it('repete a limpeza após falha externa sem restaurar a conta', async () => {
  const own = await loadUser('retry-reader')
  deleted.mockRejectedValueOnce(new Error('temporary'))
  expect((await erase('retry-reader')).statusCode).toBe(202)
  const pending = (await db.pool.query('SELECT * FROM account_deletions WHERE user_id=$1', [own.id])).rows[0]
  expect(pending.attempts).toBe(1)
  await db.pool.query('UPDATE account_deletions SET retry_after=now() WHERE id=$1', [pending.id])
  expect(await new AccountDeletion(db.pool, storage, { deleteIdentity: deleted, deleteChat: chat }).run()).toEqual({ completed: 1, failed: 0 })
  expect((await db.pool.query('SELECT 1 FROM account_deletions WHERE id=$1', [pending.id])).rowCount).toBe(0)
})
it('executa a exclusão com o papel restrito sem permissão de apagar usuários ou auditoria', async () => {
  const role = 'deletion_runtime_' + randomUUID().replaceAll('-', '')
  const schema = (await db.pool.query('SELECT current_schema() AS s')).rows[0].s
  const own = await loadUser('runtime-reader')
  let runtime: Pool | undefined
  try {
    await db.pool.query('CREATE ROLE ' + role + ' NOLOGIN')
    const sql = (await readFile(new URL('../ops/runtime-grants.sql', import.meta.url), 'utf8')).replaceAll('clube_runtime', role)
    await db.pool.query(sql)
    runtime = new Pool({ connectionString: db.pool.options.connectionString, options: '-c search_path=' + schema + ' -c role=' + role })
    await new AccountDeletion(runtime, storage, { deleteIdentity: deleted, deleteChat: chat }).request(own.id, 'runtime-reader', Date.now() / 1000)
    expect((await runtime.query('SELECT name FROM users WHERE id=$1', [own.id])).rows[0].name).toBe('Conta excluída')
    await expect(runtime.query('DELETE FROM users WHERE id=$1', [own.id])).rejects.toMatchObject({ code: '42501' })
    await expect(runtime.query('DELETE FROM audit_logs')).rejects.toMatchObject({ code: '42501' })
  } finally {
    await runtime?.end()
    await db.pool.query('DROP OWNED BY ' + role)
    await db.pool.query('DROP ROLE ' + role)
  }
})
it('repete a remoção após o prazo do upload assinado para apagar uma repetição tardia',async()=>{
 const own=await loadUser('signed-replay-reader'),key='synthetic-upload/'+randomUUID()
 await db.pool.query("INSERT INTO photo_uploads(id,owner_user_id,content_type,byte_size,object_key) VALUES($1,$2,'image/jpeg',12,$3)",[randomUUID(),own.id,key])
 objects.set(key,Buffer.from('original'))
 expect((await erase('signed-replay-reader')).statusCode).toBe(202)
 expect(objects.has(key)).toBe(false)
 const job=(await db.pool.query('SELECT * FROM account_deletions WHERE user_id=$1',[own.id])).rows[0]
 expect(job.auth_deleted).toBe(true)
 expect(job.retry_after.getTime()).toBe(job.replay_until.getTime())
 objects.set(key,Buffer.from('late replay'))
 await db.pool.query("UPDATE account_deletions SET replay_until=now()-interval '1 second',retry_after=now() WHERE id=$1",[job.id])
 expect(await new AccountDeletion(db.pool,storage,{deleteIdentity:deleted,deleteChat:chat}).run(1,job.id)).toEqual({completed:1,failed:0})
 expect(objects.has(key)).toBe(false)
})

it('permite cancelar cadastro sem e-mail confirmado nem aceite de termos novos',async()=>{
 const response=await erase('unverified-reader')
 expect(response.statusCode,response.body).toBe(202)
 expect(deleted).toHaveBeenCalledWith('unverified-reader')
 const row=(await db.pool.query("SELECT name,email,deleted_at FROM users WHERE firebase_uid LIKE 'deleted:%' ORDER BY updated_at DESC LIMIT 1")).rows[0]
 expect(row.name).toBe('Conta excluída');expect(row.email).toBe('');expect(row.deleted_at).toBeTruthy()
})

it('retoma uma conta grande em lotes sem perder a lista de arquivos',async()=>{
 const own=await loadUser('large-reader')
 expect((await erase('large-reader')).statusCode).toBe(202)
 const keys=Array.from({length:110},(_,i)=>'synthetic-large/'+i)
 for(const key of keys)objects.set(key,Buffer.from('synthetic'))
 const job=(await db.pool.query('INSERT INTO account_deletions(uid,user_id,object_keys,chat_paths) VALUES($1,$2,$3,$4) RETURNING id',['large-reader',own.id,keys,['synthetic/one','synthetic/two']])).rows[0]
 const worker=new AccountDeletion(db.pool,storage,{deleteIdentity:deleted,deleteChat:chat})
 expect(await worker.run(1,job.id)).toEqual({completed:0,failed:0})
 const pending=(await db.pool.query('SELECT object_cursor,chat_paths,object_keys FROM account_deletions WHERE id=$1',[job.id])).rows[0]
 expect(pending.object_cursor).toBe(98)
 expect(pending.chat_paths).toEqual([])
 expect(pending.object_keys).toEqual(keys)
 expect(keys.filter(key=>objects.has(key))).toHaveLength(12)
 expect(await worker.run(1,job.id)).toEqual({completed:1,failed:0})
 expect(keys.some(key=>objects.has(key))).toBe(false)
})

it('repete todas as chaves quando o primeiro lote atravessa o vencimento do upload',async()=>{
 const own=await loadUser('large-replay-reader')
 await erase('large-replay-reader')
 const keys=Array.from({length:110},(_,i)=>'synthetic-replay-batch/'+i)
 for(const key of keys)objects.set(key,Buffer.from('original'))
 const job=(await db.pool.query("INSERT INTO account_deletions(uid,user_id,object_keys,replay_until) VALUES($1,$2,$3,now()+interval '1 minute') RETURNING id",['large-replay-reader',own.id,keys])).rows[0]
 const worker=new AccountDeletion(db.pool,storage,{deleteIdentity:deleted,deleteChat:chat})
 expect(await worker.run(1,job.id)).toEqual({completed:0,failed:0})
 objects.set(keys[0],Buffer.from('late replay'))
 await db.pool.query("UPDATE account_deletions SET requested_at=now()-interval '2 minutes',replay_until=now()-interval '1 minute' WHERE id=$1",[job.id])
 expect(await worker.run(1,job.id)).toEqual({completed:0,failed:0})
 expect((await db.pool.query('SELECT object_cursor,replay_cleanup FROM account_deletions WHERE id=$1',[job.id])).rows[0]).toEqual({object_cursor:0,replay_cleanup:true})
 expect(await worker.run(1,job.id)).toEqual({completed:0,failed:0})
 expect(objects.has(keys[0])).toBe(false)
 expect(await worker.run(1,job.id)).toEqual({completed:1,failed:0})
})
