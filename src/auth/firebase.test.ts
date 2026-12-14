import { afterEach, beforeEach, expect, it, vi } from 'vitest'
const mocks=vi.hoisted(()=>({init:vi.fn((_app:unknown,_options:unknown)=>({})),app:vi.fn(()=>({})),connect:vi.fn()}))
vi.mock('firebase/app',()=>({initializeApp:mocks.app}))
vi.mock('firebase/auth',()=>({initializeAuth:mocks.init,connectAuthEmulator:mocks.connect,indexedDBLocalPersistence:'indexed',browserLocalPersistence:'local',browserPopupRedirectResolver:'popup'}))
import { createClientAuth } from './firebase'
beforeEach(()=>{
 vi.clearAllMocks()
 for(const [key,value] of Object.entries({VITE_FIREBASE_API_KEY:'test-key',VITE_FIREBASE_PROJECT_ID:'demo-native-test',VITE_FIREBASE_AUTH_DOMAIN:'localhost',VITE_API_URL:'http://localhost:3002',VITE_FIREBASE_AUTH_EMULATOR_URL:'http://127.0.0.1:9199'}))vi.stubEnv(key,value)
})
afterEach(()=>vi.unstubAllEnvs())
it('inicializa o nativo sem resolver de popup, mantendo as duas persistências',()=>{
 vi.stubEnv('VITE_APP_NATIVE','1');createClientAuth()
 expect(mocks.init.mock.calls[0][1]).toEqual({persistence:['indexed','local']})
})
it('preserva o resolver Google e persistência na versão web',()=>{
 vi.stubEnv('VITE_APP_NATIVE','0');createClientAuth()
 expect(mocks.init.mock.calls[0][1]).toEqual({persistence:['indexed','local'],popupRedirectResolver:'popup'})
})
