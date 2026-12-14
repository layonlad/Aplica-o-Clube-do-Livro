import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { AccountDeletionSection } from './AccountDeletionSection'
const mocks = vi.hoisted(() => ({
 reauth: vi.fn(), request: vi.fn(), signOut: vi.fn(), clear: vi.fn(),
 user: { uid:'synthetic-reader',email:'synthetic@example.test',emailVerified:true,providerData:[{providerId:'password'}],getIdToken:vi.fn(async()=> 'token') },
}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({user:mocks.user,auth:{},signOut:mocks.signOut})}))
vi.mock('firebase/auth',()=>({
 EmailAuthProvider:{credential:vi.fn(()=>({}))},GoogleAuthProvider:vi.fn(),
 reauthenticateWithCredential:mocks.reauth,reauthenticateWithPopup:vi.fn(),sendPasswordResetEmail:vi.fn(),
}))
vi.mock('../auth/api',()=>({apiRequest:mocks.request,readableError:(e:Error)=>e.message}))
vi.mock('../workspace/epub-storage',()=>({clearAccountEpubs:mocks.clear}))
beforeEach(()=>{
 vi.clearAllMocks()
 mocks.reauth.mockResolvedValue({})
 mocks.request.mockResolvedValue({status:'accepted'})
 mocks.signOut.mockResolvedValue(undefined)
 mocks.clear.mockResolvedValue(undefined)
 localStorage.clear();sessionStorage.clear()
})
const open=()=>render(<MemoryRouter><AccountDeletionSection/></MemoryRouter>)
it('exige confirmação exata e não solicita exclusão se a reautenticação falhar',async()=>{
 const user=userEvent.setup();open()
 expect(screen.getByRole('button',{name:'Excluir minha conta'})).toBeDisabled()
 await user.type(screen.getByLabelText('Digite EXCLUIR para confirmar'),'EXCLUIR')
 await user.type(screen.getByLabelText('Confirme sua senha'),'senha-incorreta')
 mocks.reauth.mockRejectedValueOnce(new Error('Senha incorreta'))
 await user.click(screen.getByRole('button',{name:'Excluir minha conta'}))
 expect(await screen.findByRole('status')).toHaveTextContent('Senha incorreta')
 expect(mocks.request).not.toHaveBeenCalled()
})
it('confirma identidade, envia a solicitação e limpa somente os arquivos e preferências da conta',async()=>{
 const user=userEvent.setup();open()
 localStorage.setItem('clube-livro-appearance:synthetic-reader','{}')
 localStorage.setItem('clube-livro-appearance:other-reader','{}')
 sessionStorage.setItem('clube-livro-scope:synthetic-reader','club')
 sessionStorage.setItem('clube-livro-scope:other-reader','other-club')
 await user.type(screen.getByLabelText('Digite EXCLUIR para confirmar'),'EXCLUIR')
 await user.type(screen.getByLabelText('Confirme sua senha'),'senha-de-teste')
 await user.click(screen.getByRole('button',{name:'Excluir minha conta'}))
 await waitFor(()=>expect(mocks.clear).toHaveBeenCalledWith('synthetic-reader'))
 expect(mocks.request).toHaveBeenCalledWith(mocks.user,'/me/account-deletion','POST',{confirm:'EXCLUIR'})
 expect(mocks.user.getIdToken).toHaveBeenCalledWith(true)
 expect(localStorage.getItem('clube-livro-appearance:synthetic-reader')).toBeNull()
 expect(localStorage.getItem('clube-livro-appearance:other-reader')).toBe('{}')
 expect(sessionStorage.getItem('clube-livro-account-deleted')).toBe('1')
 expect(sessionStorage.getItem('clube-livro-scope:synthetic-reader')).toBeNull()
 expect(sessionStorage.getItem('clube-livro-scope:other-reader')).toBe('other-club')
})
