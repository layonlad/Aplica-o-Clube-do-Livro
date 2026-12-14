import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { AuthScreen } from './AuthScreen'
vi.mock('firebase/auth',async importOriginal=>({...await importOriginal<typeof import('firebase/auth')>(),sendPasswordResetEmail:vi.fn().mockRejectedValue({code:'auth/user-not-found'})}))
vi.mock('./AuthProvider',()=>({useAuth:()=>({auth:{},user:null})}))
function ReturnFromDeletion(){const navigate=useNavigate();return <><AuthScreen/><button onClick={()=>navigate('/account',{replace:true,state:{accountDeleted:true}})}>Retorno da exclusão</button></>}
it('mostra confirmação se o login já abriu antes da resposta da exclusão',async()=>{
 render(<MemoryRouter initialEntries={['/account']}><ReturnFromDeletion/></MemoryRouter>)
 expect(screen.queryByText(/Sua conta foi excluída/)).not.toBeInTheDocument()
 await userEvent.click(screen.getByRole('button',{name:'Retorno da exclusão'}))
 expect(await screen.findByText(/Sua conta foi excluída/)).toBeInTheDocument()
})

it('não revela se o e-mail existe ao recuperar senha',async()=>{
 render(<MemoryRouter><AuthScreen/></MemoryRouter>)
 await userEvent.type(screen.getByLabelText('E-mail'),'reader@example.test')
 await userEvent.click(screen.getByRole('button',{name:'Esqueci minha senha'}))
 await userEvent.click(screen.getByRole('button',{name:'Enviar instruções'}))
 expect(await screen.findByText(/Se houver uma conta para esse e-mail/)).toBeInTheDocument()
 expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
