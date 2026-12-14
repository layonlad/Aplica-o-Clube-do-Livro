import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { BlockAction, useBlockedAuthor } from './BlockAction'
const mocks=vi.hoisted(()=>({request:vi.fn(),user:{uid:'local-reader',emailVerified:true}}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({user:mocks.user,status:'authenticated',accountSession:{user:{id:'reader'}}})}))
vi.mock('../auth/api',()=>({apiRequest:mocks.request,readableError:(e:Error)=>e.message}))
beforeEach(()=>{vi.clearAllMocks();mocks.request.mockResolvedValue({})})
function Content(){const hidden=useBlockedAuthor('author');return <><BlockAction id="author"/>{!hidden&&<p>Publicação do autor</p>}</>}
it('só oculta o conteúdo depois de confirmar o bloqueio aceito pela API',async()=>{
 const user=userEvent.setup();render(<Content/>);
 await user.click(screen.getByRole('button',{name:'Bloquear pessoa'}))
 expect(mocks.request).not.toHaveBeenCalled()
 expect(screen.getByText('Publicação do autor')).toBeInTheDocument()
 await user.click(screen.getByRole('button',{name:'Confirmar bloqueio'}))
 await waitFor(()=>expect(screen.queryByText('Publicação do autor')).not.toBeInTheDocument())
 expect(mocks.request).toHaveBeenCalledWith(mocks.user,'/public/profiles/author/block','POST',{value:true})
})
it('não esconde conteúdo quando o bloqueio falha',async()=>{
 const user=userEvent.setup();mocks.request.mockRejectedValueOnce(new Error('Serviço temporariamente indisponível'))
 render(<Content/>);
 await user.click(screen.getByRole('button',{name:'Bloquear pessoa'}))
 await user.click(screen.getByRole('button',{name:'Confirmar bloqueio'}))
 expect(await screen.findByRole('alert')).toHaveTextContent('temporariamente')
 expect(screen.getByText('Publicação do autor')).toBeInTheDocument()
})
