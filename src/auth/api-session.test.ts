import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { User } from 'firebase/auth'
import { authenticatedResponse } from './api'
import { endSession } from './session-events'
beforeEach(()=>vi.stubEnv('VITE_API_URL','http://localhost:3002'))
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()})
it('aceita a confirmação da própria exclusão mesmo se a sessão terminar durante a resposta',async()=>{
 const user={uid:'local-deletion',getIdToken:vi.fn(async()=> 'synthetic')} as unknown as User
 vi.stubGlobal('fetch',vi.fn(async()=>{endSession(user);return new Response('{}',{status:202})}))
 expect((await authenticatedResponse(user,'/me/account-deletion','POST',{confirm:'EXCLUIR'})).status).toBe(202)
})
it('continua descartando outras respostas recebidas depois do logout',async()=>{
 const user={uid:'local-read',getIdToken:vi.fn(async()=> 'synthetic')} as unknown as User
 vi.stubGlobal('fetch',vi.fn(async()=>{endSession(user);return new Response('{}',{status:200})}))
 await expect(authenticatedResponse(user,'/me')).rejects.toMatchObject({code:'INVALID_SESSION'})
})
