import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AuthScreen } from './AuthScreen'

const calls = vi.hoisted(() => ({
  email: vi.fn(), google: vi.fn(), reset: vi.fn(), create: vi.fn(), profile: vi.fn(), verify: vi.fn(),
}))
vi.mock('./AuthProvider', () => ({
  useAuth: () => ({ auth: { app: { options: { authDomain: 'demo-clube-do-livro.firebaseapp.com' } } } }),
}))
vi.mock('firebase/auth', async (original) => ({
  ...(await original<typeof import('firebase/auth')>()),
  signInWithEmailAndPassword: calls.email,
  signInWithPopup: calls.google,
  sendPasswordResetEmail: calls.reset,
  createUserWithEmailAndPassword: calls.create,
  updateProfile: calls.profile,
  sendEmailVerification: calls.verify,
}))

function open() {
  render(<MemoryRouter><AuthScreen /></MemoryRouter>)
}
beforeEach(() => {
  localStorage.clear()
  for (const mock of Object.values(calls)) mock.mockReset()
})
afterEach(() => vi.unstubAllEnvs())

it('mostra só os métodos disponíveis, arte, logo e links legais', () => {
  open()
  expect(screen.getByRole('heading', { name: 'Entre na sua conta' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Continuar com Google' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Continuar com e-mail' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Apple/i })).not.toBeInTheDocument()
  expect(screen.queryByLabelText('E-mail')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Política de Privacidade' })).toHaveAttribute('href', '/privacidade')
  expect(screen.getByRole('link', { name: 'Termos de Uso' })).toHaveAttribute('href', '/termos')
})

it('abre e fecha o fluxo de e-mail com cadastro e recuperação existentes', async () => {
  const user = userEvent.setup()
  open()
  await user.click(screen.getByRole('button', { name: 'Continuar com e-mail' }))
  expect(screen.getByLabelText('E-mail')).toBeInTheDocument()
  expect(screen.getByLabelText('Senha')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Esqueci minha senha' }))
  expect(screen.getByRole('heading', { name: 'Recuperar senha' })).toBeInTheDocument()
  expect(screen.queryByLabelText('Senha')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Voltar para entrar' }))
  await user.click(screen.getByRole('button', { name: 'Criar uma conta' }))
  expect(screen.getByLabelText('Seu nome')).toBeInTheDocument()
  expect(screen.getByText(/Aceito os Termos de Serviço/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Voltar' }))
  expect(screen.getByRole('heading', { name: 'Entre na sua conta' })).toBeInTheDocument()
})

it('guarda somente o nome do método depois do login por e-mail bem-sucedido', async () => {
  calls.email.mockResolvedValue({ user: {} })
  const user = userEvent.setup()
  open()
  await user.click(screen.getByRole('button', { name: 'Continuar com e-mail' }))
  await user.type(screen.getByLabelText('E-mail'), 'leitor@example.test')
  await user.type(screen.getByLabelText('Senha'), 'segredo-local')
  expect(localStorage.length).toBe(0)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  await waitFor(() => expect(calls.email).toHaveBeenCalledOnce())
  await user.click(screen.getByRole('button', { name: 'Voltar' }))
  expect(screen.getByText('Último método usado')).toBeInTheDocument()
  expect(localStorage.length).toBe(1)
  expect(localStorage.getItem('clube-livro-last-login-method')).toBe('email')
  expect(JSON.stringify(localStorage)).not.toContain('leitor@example.test')
  expect(JSON.stringify(localStorage)).not.toContain('segredo-local')
})

it('mantém a escolha anterior após falha ou cancelamento do Google', async () => {
  localStorage.setItem('clube-livro-last-login-method', 'email')
  calls.google.mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' }).mockRejectedValueOnce({ code: 'auth/operation-not-allowed' })
  const user = userEvent.setup()
  open()
  await user.click(screen.getByRole('button', { name: 'Continuar com Google' }))
  await waitFor(() => expect(calls.google).toHaveBeenCalledOnce())
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar com Google' })).toBeEnabled())
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(localStorage.getItem('clube-livro-last-login-method')).toBe('email')
  await user.click(screen.getByRole('button', { name: 'Continuar com Google' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Esta forma de entrada ainda não foi habilitada')
  expect(localStorage.getItem('clube-livro-last-login-method')).toBe('email')
})

it('marca Google apenas depois de confirmar a entrada', async () => {
  calls.google.mockResolvedValue({ user: {} })
  const user = userEvent.setup()
  open()
  await user.click(screen.getByRole('button', { name: 'Continuar com Google' }))
  await waitFor(() => expect(localStorage.getItem('clube-livro-last-login-method')).toBe('google'))
  expect(screen.getByText('Último método usado')).toBeInTheDocument()
})

it('não marca a recuperação de senha como entrada e esconde Google no app nativo', async () => {
  vi.stubEnv('VITE_APP_NATIVE', '1')
  calls.reset.mockResolvedValue(undefined)
  const user = userEvent.setup()
  open()
  expect(screen.queryByRole('button', { name: 'Continuar com Google' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Continuar com e-mail' }))
  await user.click(screen.getByRole('button', { name: 'Esqueci minha senha' }))
  await user.type(screen.getByLabelText('E-mail'), 'leitor@example.test')
  await user.click(screen.getByRole('button', { name: 'Enviar instruções' }))
  expect(await screen.findByRole('status')).toHaveTextContent('instruções de recuperação')
  expect(localStorage.getItem('clube-livro-last-login-method')).toBeNull()
})
