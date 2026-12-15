import { useEffect, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowLeft, Mail } from 'lucide-react'
import { AccountDeletionSection } from '../account/AccountDeletionSection'
import { LegalLinks } from '../legal/LegalPages'
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth'
import { LegalCheck } from '../legal/LegalAcceptanceScreen'
import { isStaging, version } from '../app/release'
import { Button } from '../components/ui'
import shelf from '../coral/shelf.svg'
import googleIcon from './google-g.svg'
import { readLastMethod, saveLastMethod, type LoginMethod } from './last-method'
import { useAuth } from './AuthProvider'
import { readableError } from './api'
import '../connected/connected.css'
import './login.css'

type Mode = 'choices' | 'email' | 'signup' | 'reset'

export function AuthScreen() {
  const { auth } = useAuth()
  const deleted = (useLocation().state as { accountDeleted?: boolean } | null)?.accountDeleted === true
  const [accepted, setAccepted] = useState(false)
  const [mode, setMode] = useState<Mode>('choices')
  const [lastMethod, setLastMethod] = useState<LoginMethod | null>(readLastMethod)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  // O provedor Google atual usa um pop-up na web. O app nativo ainda não tem esse fluxo.
  const googleAvailable = import.meta.env.VITE_APP_NATIVE !== '1' && !!auth.app.options.authDomain && import.meta.env.VITE_GOOGLE_SIGNIN_ENABLED !== 'false'

  function changeMode(next: Mode) {
    setMode(next); setAccepted(false); setError(''); setMessage(''); setPassword('')
  }
  function remember(method: LoginMethod) {
    saveLastMethod(method); setLastMethod(method)
  }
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
    if (busy || (mode === 'signup' && !accepted)) return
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
        remember('email')
        await updateProfile(user, { displayName: name.trim() })
        await sendEmailVerification(user)
      } else if (mode === 'email') {
        await signInWithEmailAndPassword(auth, email, password)
        remember('email')
      }
    } catch (err) {
      setError(readableError(err))
    } finally {
      setBusy(false); setPassword('')
    }
  }
  async function google() {
    if (busy) return
    setBusy(true); setError('')
    try {
      await signInWithPopup(auth, new GoogleAuthProvider())
      remember('google')
    } catch (err) {
      const code = (err as { code?: string })?.code
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') setError(readableError(err))
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Criar conta' : mode === 'reset' ? 'Recuperar senha' : 'Entre na sua conta'
  return <main className="access-page access-page--entry">
    <div className={`access-entry ${mode === 'choices' ? '' : 'access-entry--form'}`}>
      <header className="access-entry__header">
        {mode === 'choices'
          ? <span className="access-entry__brand"><img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="38" height="38" /> Clube do Livro</span>
          : <button className="access-entry__back" type="button" disabled={busy} onClick={() => changeMode(mode === 'email' ? 'choices' : 'email')}><ArrowLeft size={20} aria-hidden="true" /> Voltar</button>}
        {isStaging && <span className="access-entry__release">Staging · {version}</span>}
      </header>
      <div className="access-entry__art" aria-hidden="true"><img src={shelf} alt="" width="230" height="195" /></div>
      <section className="access-entry__content" aria-labelledby="access-title">
        <h1 id="access-title">{title}</h1>
        {mode === 'choices' ? <div className="access-entry__options">
          {googleAvailable && <div className="access-entry__option">
            <button className="access-entry__button access-entry__button--google" type="button" disabled={busy} aria-busy={busy} onClick={() => void google()}>
              <img src={googleIcon} alt="" width="30" height="30" /><span>{busy ? 'Aguarde…' : 'Continuar com Google'}</span>
            </button>
            {lastMethod === 'google' && <small className="access-entry__last">Último método usado</small>}
          </div>}
          <div className="access-entry__option">
            <button className="access-entry__button access-entry__button--email" type="button" disabled={busy} onClick={() => changeMode('email')}>
              <Mail size={20} aria-hidden="true" /><span>Continuar com e-mail</span>
            </button>
            {lastMethod === 'email' && <small className="access-entry__last">Último método usado</small>}
          </div>
          {error && <p role="alert" className="access-error">{error}</p>}
          {message && <p role="status" className="toast-status">{message}</p>}
        </div> : <>
          {mode === 'reset' && <p className="access-entry__hint">Vamos enviar as instruções para o e-mail da sua conta.</p>}
          <form className="access-form access-entry__form" onSubmit={(event) => void submit(event)} aria-busy={busy}>
            {mode === 'signup' && <label>Seu nome<input autoFocus required maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></label>}
            <label>E-mail<input autoFocus={mode !== 'signup'} type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            {mode !== 'reset' && <label>Senha<input type="password" required minLength={mode === 'signup' ? 12 : 1} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} /></label>}
            {mode === 'signup' && <><small>Use pelo menos 12 caracteres. Você precisará confirmar seu e-mail.</small><LegalCheck checked={accepted} onChange={setAccepted} /></>}
            {error && <p role="alert" className="access-error">{error}</p>}
            {message && <p role="status" className="toast-status">{message}</p>}
            <Button disabled={busy} type="submit">{busy ? 'Aguarde…' : mode === 'signup' ? 'Criar conta' : mode === 'reset' ? 'Enviar instruções' : 'Entrar'}</Button>
          </form>
          <div className="access-entry__text-actions">
            {mode === 'email' && <><button type="button" disabled={busy} onClick={() => changeMode('reset')}>Esqueci minha senha</button><button type="button" disabled={busy} onClick={() => changeMode('signup')}>Criar uma conta</button></>}
            {mode === 'signup' && <button type="button" disabled={busy} onClick={() => changeMode('email')}>Já tenho uma conta</button>}
            {mode === 'reset' && <button type="button" disabled={busy} onClick={() => changeMode('email')}>Voltar para entrar</button>}
          </div>
        </>}
      </section>
      <footer className="access-entry__footer">
        <LegalLinks newTab />
      </footer>
    </div>
  </main>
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
