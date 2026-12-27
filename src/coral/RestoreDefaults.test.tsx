import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ request: vi.fn(), refresh: vi.fn(), user: { uid: 'leitora', emailVerified: true } as { uid: string; emailVerified: boolean } | null }))
const club = '00000000-0000-4000-8000-000000000900'
vi.mock('../auth/api', async (original) => ({ ...(await original<typeof import('../auth/api')>()), apiRequest: mocks.request }))
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ user: mocks.user }) }))
vi.mock('../workspace/WorkspaceProvider', () => ({ useWorkspace: () => ({ clubs: [{ id: club, name: 'Clube' }], refresh: mocks.refresh }) }))
import { APPEARANCE_KEY, defaultAppearance } from '../app/appearance'
import { ThemeProvider } from '../app/ThemeProvider'
import { ApiError } from '../auth/api'
import { bannersEnabled, setBannersEnabled } from '../notifications/NotificationBanner'
import { LIBRARY_SORT_KEY } from './library-sort'
import { RestoreDefaults } from './RestoreDefaults'
import { restoreNotifications } from './restore-defaults'

const key = `${APPEARANCE_KEY}:leitora`
const reader = { size: 20, font: 'serif', theme: 'light', margin: 'comfortable' }
const posts = () => mocks.request.mock.calls.filter((call) => call[2] === 'POST').map((call) => [call[1], call[3]])
const appearance = (storage = key) => JSON.parse(localStorage.getItem(storage)!)
async function open(accountId: string | undefined = 'leitora') {
  render(<ThemeProvider accountId={accountId}><RestoreDefaults /></ThemeProvider>)
  await userEvent.click(screen.getByRole('button', { name: /Restaurar configurações originais/ }))
}
const confirm = () => userEvent.click(screen.getByRole('button', { name: 'Restaurar' }))

beforeEach(() => {
  mocks.request.mockReset().mockResolvedValue({})
  mocks.refresh.mockReset().mockResolvedValue(undefined)
  mocks.user = { uid: 'leitora', emailVerified: true }
  localStorage.setItem(key, JSON.stringify({ ...defaultAppearance, mode: 'dark', textSize: 'lg' }))
  localStorage.setItem(LIBRARY_SORT_KEY, 'title')
  setBannersEnabled(false)
})

it('só restaura depois da confirmação, e cancelar não muda nada', async () => {
  await open()
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(mocks.request).not.toHaveBeenCalled()
  expect(appearance().mode).toBe('dark')
})

it('restaura aparência, leitor de todos os espaços e notificações, sem enviar outros dados', async () => {
  await open()
  await confirm()
  expect(await screen.findByRole('status')).toHaveTextContent('Configurações originais restauradas')
  expect(posts()).toEqual([
    ['/me/appearance', { appearance: null }],
    ['/me/workspace', { action: { type: 'reader.preferences', reader }, version: 0 }],
    [`/clubs/${club}/workspace?view=app`, { action: { type: 'reader.preferences', reader }, version: 0 }],
    ['/me/notification-preferences', { interactions: true, mentions: true, clubs: true, events: true, readings: true, reminderMinutes: 1440 }],
  ])
  expect(appearance()).toEqual(defaultAppearance)
  expect(localStorage.getItem(LIBRARY_SORT_KEY)).toBeNull()
  expect(bannersEnabled()).toBe(true)
  expect(mocks.refresh).toHaveBeenCalledWith(true)
})

it('respeita o que foi desmarcado', async () => {
  await open()
  await userEvent.click(screen.getByRole('checkbox', { name: /Aparência/ }))
  await userEvent.click(screen.getByRole('checkbox', { name: /Notificações/ }))
  await confirm()
  await screen.findByRole('status')
  expect(posts().map(([path]) => path)).toEqual(['/me/workspace', `/clubs/${club}/workspace?view=app`])
  expect(appearance().mode).toBe('dark')
  expect(bannersEnabled()).toBe(false)
})

it('quando uma parte falha, avisa e deixa só ela marcada para tentar de novo', async () => {
  mocks.request.mockImplementation(async (_user, path: string) => {
    if (path === '/me/appearance') throw new ApiError(503, 'API_ERROR', 'Serviço fora do ar.')
    return {}
  })
  await open()
  await confirm()
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível restaurar: aparência. Serviço fora do ar.')
  expect(appearance().mode).toBe('dark')
  expect(screen.getByRole('checkbox', { name: /Aparência/ })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: /Notificações/ })).not.toBeChecked()
  mocks.request.mockReset().mockResolvedValue({})
  await confirm()
  await screen.findByRole('status')
  expect(posts()).toEqual([['/me/appearance', { appearance: null }]])
})

it('sem conta oferece só a aparência deste navegador', async () => {
  mocks.user = null
  localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ ...defaultAppearance, mode: 'dark' }))
  render(<ThemeProvider><RestoreDefaults /></ThemeProvider>)
  await userEvent.click(screen.getByRole('button', { name: /Restaurar configurações originais/ }))
  expect(screen.getAllByRole('checkbox')).toHaveLength(1)
  await confirm()
  await waitFor(() => expect(appearance(APPEARANCE_KEY)).toEqual(defaultAppearance))
  expect(mocks.request).not.toHaveBeenCalled()
})

it('volta o chat de cada clube para menções e ignora clube com chat desligado', async () => {
  const other = '00000000-0000-4000-8000-000000000901'
  mocks.request.mockImplementation(async (_user, path: string, method = 'GET') => {
    if (path.startsWith(`/clubs/${other}`)) throw new ApiError(403, 'CHAT_DISABLED', 'Chat desligado.')
    return method === 'GET' ? { preference: 'silent' } : {}
  })
  await restoreNotifications(mocks.user as never, [{ id: other }, { id: club }], true)
  expect(posts().at(-1)).toEqual([`/clubs/${club}/chat/settings`, { type: 'preference', value: 'mentions' }])
})
