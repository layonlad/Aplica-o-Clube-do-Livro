import { useLocation } from 'react-router-dom'
import { AccountDeletionSection } from '../account/AccountDeletionSection'
import { LegalCheck } from '../legal/LegalAcceptanceScreen'
import { LegalLinks } from '../legal/LegalPages'
import { isStaging, version } from '../app/release'
import shelf from '../coral/shelf.svg'
import { useEffect, useState, type FormEvent } from 'react'
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth'
import { Button } from '../components/ui'
import { useAuth } from './AuthProvider'
import { readableError } from './api'
// Estilo do cartão de acesso: precisa vir no pacote inicial, porque ConnectedApp agora é carregado sob demanda.
import '../connected/connected.css'

export function AuthScreen() {
  const { auth } = useAuth()
  const deleted = (useLocation().state as { accountDeleted?: boolean } | null)?.accountDeleted === true
  const [accepted, setAccepted] = useState(false)
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    let accepted = deleted
    try {
      accepted ||= !!sessionStorage.getItem('clube-livro-account-deleted')
      sessionStorage.removeItem('clube-livro-account-deleted')
    } catch { /* A blocked storage must not prevent the login screen from opening. */ }
    if (accepted) setMessage('Sua conta foi excluída. A limpeza dos arquivos está em andamento.')
  }, [deleted])
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (mode === 'signup' && !accepted) return
    setBusy(true); setError(''); setMessage('')
    try {
      if (mode === 'reset') {
        try { await sendPasswordResetEmail(auth, email) }
        catch (error) {
          // Keep the same response when enumeration protection is unavailable (including emulators).
          if ((error as { code?: string }).code !== 'auth/user-not-found') throw error
        }
        setMessage('Se houver uma conta para esse e-mail, você receberá as instruções de recuperação.')
      } else if (mode === 'signup') {
        const { user } = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(user, { displayName: name.trim() })
        await sendEmailVerification(user)
      } else { await signInWithEmailAndPassword(auth, email, password) }
    } catch (err) { setError(readableError(err)) }
    finally { setBusy(false); setPassword('') }
  }
  async function google() {
    if (mode === 'signup' && !accepted) { setError('Revise os documentos e marque a caixa de aceite.'); return }
    setBusy(true); setError('')
    try { await signInWithPopup(auth, new GoogleAuthProvider()) }
    catch (err) { setError(readableError(err)) }
    finally { setBusy(false) }
  }
  return <main className="access-page access-page--split"><section className="access-card">
    <img src={shelf} className="access-shelf" alt="" width="100" height="85" />
    {isStaging && <p className="access-release">Staging · Versão {version}</p>}
    <h1>{mode === 'signup' ? 'Comece sua história' : mode === 'reset' ? 'Recuperar senha' : 'Bom ter você aqui'}</h1>
    <p>{mode === 'reset' ? 'Informe o e-mail da sua conta para receber as instruções.' :
      mode === 'signup' ? 'Crie sua conta para guardar suas leituras e participar dos clubes.' :
      'Entre para acessar sua biblioteca e seus clubes.'}</p>
    {mode === 'signup' && <LegalLinks newTab />}
    <form className="access-form" onSubmit={submit}>
      {mode === 'signup' && <label>Seu nome<input required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>}
      <label>E-mail<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      {mode !== 'reset' && <label>Senha<input type="password" required minLength={mode === 'signup' ? 12 : 1} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
      {mode === 'signup' && <small>Use pelo menos 12 caracteres. Você precisará confirmar seu e-mail.</small>}
      {mode === 'signup' && <LegalCheck checked={accepted} onChange={setAccepted} />}
      {error && <p role="alert" className="access-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      <Button disabled={busy} type="submit">{busy ? 'Aguarde…' : mode === 'signup' ? 'Criar conta' : mode === 'reset' ? 'Enviar instruções' : 'Entrar'}</Button>
    </form>
    <div className="access-actions">{import.meta.env.VITE_APP_NATIVE !== '1' &&
      <Button variant="secondary" disabled={busy} onClick={google}>Continuar com Google</Button>}
      <Button variant="ghost" disabled={busy} onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setAccepted(false); setError(''); setMessage('') }}>{mode === 'signup' ? 'Já tenho uma conta' : 'Criar uma conta'}</Button>
      <Button variant="ghost" disabled={busy} onClick={() => { setMode(mode === 'reset' ? 'login' : 'reset'); setError(''); setMessage('') }}>{mode === 'reset' ? 'Voltar para entrar' : 'Esqueci minha senha'}</Button></div>
    {mode !== 'signup' && <LegalLinks newTab />}
  </section></main>
}

export function VerifyEmailScreen() {
  const { user, signOut, retry } = useAuth()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function verify(resend: boolean) {
    if (!user) return
    setBusy(true); setMessage('')
    try {
      if (resend) { await sendEmailVerification(user); setMessage('Mensagem enviada. Confira também a pasta de spam.') }
      else {
        await user.reload()
        if (!user.emailVerified) {
          setMessage('Seu e-mail ainda não foi confirmado.')
          return
        }
        await user.getIdToken(true)
        retry()
      }
    } catch (err) { setMessage(readableError(err)) }
    finally { setBusy(false) }
  }
  return <main className="access-page"><section className="access-card"><h1>Confirme seu e-mail</h1>
    <p>Abra a mensagem enviada para <strong>{user?.email}</strong> e confirme seu endereço para continuar.</p>
    <p role="status">{message}</p><div className="access-actions">
      <Button disabled={busy} onClick={() => verify(false)}>Já confirmei meu e-mail</Button>
      <Button disabled={busy} variant="secondary" onClick={() => verify(true)}>Reenviar confirmação</Button>
      <Button disabled={busy} variant="ghost" onClick={() => { void signOut().catch((err) => setMessage(readableError(err))) }}>Usar outra conta</Button>
    </div><details><summary>Cancelar cadastro e excluir conta</summary><AccountDeletionSection /></details></section></main>
}
