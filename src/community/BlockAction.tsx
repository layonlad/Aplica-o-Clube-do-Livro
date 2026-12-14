import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { apiRequest, readableError } from '../auth/api'
import { ConfirmAction } from './ConfirmAction'

const eventName = 'clube-livro-person-blocked'
export function useBlockedAuthor(id?: string) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    setHidden(false)
    const handler = (event: Event) => { if ((event as CustomEvent<string>).detail === id) setHidden(true) }
    window.addEventListener(eventName, handler)
    return () => window.removeEventListener(eventName, handler)
  }, [id])
  return hidden
}
export function BlockAction({ id, onBlocked }: { id: string; onBlocked?: () => void }) {
  const session = useAuth()
  const [error, setError] = useState('')
  if (!session.user?.emailVerified || (session.status === 'authenticated' && session.accountSession.user.id === id)) return null
  return <div>
    <ConfirmAction label="Bloquear pessoa" confirmLabel="Confirmar bloqueio" onConfirm={async () => {
      try {
        await apiRequest(session.user!, '/public/profiles/' + id + '/block', 'POST', { value: true })
        window.dispatchEvent(new CustomEvent(eventName, { detail: id }))
        onBlocked?.()
      } catch (error) { setError(readableError(error)) }
    }} />
    {error && <p role="alert">{error}</p>}
  </div>
}
