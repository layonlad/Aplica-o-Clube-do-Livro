import type { AccountDeletionResult } from '../../server/src/contracts'
import { useState, type FormEvent } from 'react'
import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, sendPasswordResetEmail } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { apiRequest, readableError } from '../auth/api'
import { clearAccountEpubs } from '../workspace/epub-storage'
import { Button } from '../components/ui'

export function AccountDeletionSection() {
  const { user, auth, signOut } = useAuth()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  if (!user) return null
  const google = import.meta.env.VITE_APP_NATIVE !== '1' && user.providerData?.some(p => p.providerId === 'google.com')
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!user || confirm !== 'EXCLUIR' || busy) return
    setBusy(true)
    setMessage('')
    try {
      if (google) await reauthenticateWithPopup(user, new GoogleAuthProvider())
      else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password))
      await user.getIdToken(true)
      await apiRequest<AccountDeletionResult>(user, '/me/account-deletion', 'POST', { confirm })
      // The API has accepted irrevocable deletion, even if local cleanup needs a retry.
      try { sessionStorage.setItem('clube-livro-account-deleted', '1') } catch { /* Storage may be blocked. */ }
      await signOut().catch(() => {})
      await clearAccountEpubs(user.uid).catch(() => {})
      for (const name of ['localStorage','sessionStorage'] as const) {
        try {
          const storage = window[name]
          for (const key of Object.keys(storage)) {
            if (key.endsWith(':' + user.uid)) storage.removeItem(key)
          }
        } catch { /* A blocked storage must not turn accepted deletion into an error. */ }
      }
      navigate('/account', { replace: true, state: { accountDeleted: true } })
    } catch (error) {
      setMessage(readableError(error))
    } finally { setBusy(false); setPassword('') }
  }
  return <section className="card">
    <h2>Excluir conta</h2>
    <p>Essa ação é permanente. Seu perfil, biblioteca, anotações, publicações e arquivos serão removidos. As mensagens do chat serão apagadas. Você deixará seus clubes. Se for dono, o clube será transferido a um administrador ou encerrado conforme as configurações do serviço.</p>
    <p>Referências técnicas e de auditoria ficam sem nome ou e-mail. A limpeza da identidade, das mensagens e dos arquivos é concluída em segundo plano.</p>
    <form className="workspace-form" onSubmit={event => void submit(event)}>
      <label>Digite EXCLUIR para confirmar<input value={confirm} onChange={event => setConfirm(event.target.value)} autoComplete="off" disabled={busy} required pattern="EXCLUIR" /></label>
      {!google && <label>Confirme sua senha<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} disabled={busy} /></label>}
      {!google && <button className="text-link" type="button" disabled={busy} onClick={() => {
        void sendPasswordResetEmail(auth, user.email!).then(() => setMessage('Confira o e-mail para definir ou recuperar sua senha e volte para confirmar.')).catch(error => setMessage(readableError(error)))
      }}>Definir ou recuperar senha</button>}
      {message && <p role="status">{message}</p>}
      <Button type="submit" variant="danger" disabled={busy || confirm !== 'EXCLUIR'}>{busy ? 'Excluindo…' : google ? 'Confirmar com Google e excluir conta' : 'Excluir minha conta'}</Button>
    </form>
  </section>
}
