import { useState } from 'react'
import { Bell, BookOpen, ChevronRight, Palette, RotateCcw, type LucideIcon } from 'lucide-react'
import { defaultAppearance } from '../app/appearance'
import { useTheme } from '../app/ThemeProvider'
import { useAuth } from '../auth/AuthProvider'
import { readableError } from '../auth/api'
import { Sheet } from '../components/Sheet'
import { Button } from '../components/ui'
import { useWorkspace } from '../workspace/WorkspaceProvider'
import { restoreAppearance, restoreNotifications, restoreReading, type RestoreGroup } from './restore-defaults'

const chatEnabled = import.meta.env.VITE_CLUB_CHAT_ENABLED === 'true'
const options: { id: RestoreGroup; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'appearance', label: 'Aparência', hint: 'Tema, cores, fontes, tamanhos e formatos', icon: Palette },
  { id: 'reading', label: 'Leitor e biblioteca', hint: 'Texto, página e gestos do leitor, e a ordem dos livros', icon: BookOpen },
  { id: 'notifications', label: 'Notificações', hint: chatEnabled ? 'Avisos, lembretes e o chat de cada clube' : 'O que acompanhar, lembretes e avisos no topo', icon: Bell },
]
const everything: Record<RestoreGroup, boolean> = { appearance: true, reading: true, notifications: true }

/** Configurações → Restaurar configurações originais. Só mexe em preferências; nunca em conta, livros ou progresso. */
export function RestoreDefaults() {
  const { user } = useAuth()
  const { clubs, refresh } = useWorkspace()
  const { saveAppearance } = useTheme()
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(everything)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const verified = !!user?.emailVerified
  // Sem conta confirmada só existe a aparência deste navegador.
  const available = verified ? options : options.slice(0, 1)
  const chosen = available.filter((option) => selected[option.id])

  function close() {
    if (!busy) setOpen(false)
  }

  async function restore() {
    setBusy(true)
    setError('')
    const run: Record<RestoreGroup, () => Promise<void>> = {
      appearance: async () => {
        if (user && verified) await restoreAppearance(user)
        saveAppearance(defaultAppearance)
      },
      reading: async () => {
        try { await restoreReading(user!, clubs) }
        finally { await refresh(true) }
      },
      notifications: () => restoreNotifications(user!, clubs, chatEnabled),
    }
    const failed: typeof options = []
    let reason = ''
    for (const option of chosen) {
      try { await run[option.id]() }
      catch (err) {
        failed.push(option)
        reason ||= readableError(err)
      }
    }
    setBusy(false)
    if (failed.length) {
      // Deixa marcado só o que faltou, para tentar de novo.
      setSelected({ appearance: false, reading: false, notifications: false, ...Object.fromEntries(failed.map((option) => [option.id, true])) })
      setError(`Não foi possível restaurar: ${failed.map((option) => option.label.toLowerCase()).join(', ')}. ${reason}`)
      return
    }
    setOpen(false)
    setMessage(`Configurações originais restauradas: ${chosen.map((option) => option.label.toLowerCase()).join(', ')}.`)
  }

  return (
    <div className="restore-defaults">
      <div className="settings-group">
        <button type="button" className="settings-row" onClick={() => { setSelected(everything); setError(''); setMessage(''); setOpen(true) }}>
          <span className="settings-row__icon"><RotateCcw size={18} aria-hidden="true" /></span>
          <span className="settings-row__text"><strong>Restaurar configurações originais</strong><small>Voltar as preferências ao padrão do aplicativo</small></span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
      {message && <p className="toast-status" role="status">{message}</p>}
      {open && (
        <Sheet title="Restaurar configurações" onClose={close} className="action-sheet">
          <div className="restore-defaults__sheet">
            <p>Escolha o que deve voltar ao padrão. {verified ? 'Vale na sua conta, em todos os aparelhos. A ordem dos livros e os avisos no topo mudam só neste.' : 'Vale neste navegador.'}</p>
            <div className="settings-group">
              {available.map(({ id, label, hint, icon: Icon }) => (
                <label key={id} className="settings-row">
                  <span className="settings-row__icon"><Icon size={18} aria-hidden="true" /></span>
                  <span className="settings-row__text"><strong>{label}</strong><small>{hint}</small></span>
                  <span className="toggle"><input type="checkbox" checked={selected[id]} disabled={busy} onChange={(event) => setSelected((current) => ({ ...current, [id]: event.target.checked }))} /></span>
                </label>
              ))}
            </div>
            <p className="restore-defaults__note">Sua conta, perfil, privacidade, livros, coleções, progresso, anotações e clubes não mudam.</p>
            {error && <p role="alert" className="access-error">{error}</p>}
            <div className="restore-defaults__actions">
              <Button disabled={busy || !chosen.length} aria-busy={busy} onClick={() => void restore()}>{busy ? 'Restaurando…' : 'Restaurar'}</Button>
              <Button variant="ghost" disabled={busy} onClick={close}>Cancelar</Button>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  )
}
