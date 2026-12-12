import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { emptyWorkspace, type ReadingState } from '../../server/src/workspace-model'
import { HomeScreen } from './HomeScreen'
import { pickReading } from './reading'

const mocks = vi.hoisted(() => ({
  clubs: vi.fn(), discover: vi.fn(), setScope: vi.fn(),
}))
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ user: { displayName: 'Ana Luz' } }) }))
vi.mock('../components/UserAvatar', () => ({ UserAvatar: () => null, useOwnAvatar: () => null }))
vi.mock('../community/NotificationBell', () => ({ useUnreadCount: () => 0 }))
vi.mock('../community/ClubWall', () => ({ PostCard: () => null }))
vi.mock('../workspace/WorkspaceProvider', () => ({
  useWorkspace: () => ({ snapshot: { state: emptyWorkspace(), reading: {} }, setScope: mocks.setScope, clubs: [] }),
}))
vi.mock('./data', () => ({
  useMyClubs: mocks.clubs, useDiscoverClubs: mocks.discover,
  useCommunityPosts: () => ({ page: { items: [] }, busy: false }), useFollowingReaders: () => [],
}))

function Location() {
  return <output aria-label="Destino">{useLocation().pathname}</output>
}

function open() {
  render(<MemoryRouter initialEntries={['/app']}><HomeScreen /><Location /></MemoryRouter>)
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.clubs.mockReturnValue({ items: [] })
  mocks.discover.mockReturnValue({ page: { items: [] } })
})

it('oferece atalhos reais no primeiro acesso sem mostrar uma leitura vazia', () => {
  open()
  expect(screen.queryByText('Continuar lendo')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Livros gratuitos' })).toHaveAttribute('href', '/app/explore/gratuitos')
  expect(screen.getByRole('link', { name: 'Importar EPUB' })).toHaveAttribute('href', '/app/library/gerenciar?importar=1')
  expect(screen.getByRole('link', { name: /Criar um clube/ })).toHaveAttribute('href', '/app/clubs?criar=1')
})

it('recupera a descoberta depois de uma falha sem deixar a tela carregando', async () => {
  mocks.discover.mockImplementation((_query, revision) => revision
    ? { page: { items: [] } } : { error: 'Falha ao carregar' })
  open()
  expect(screen.getByRole('alert')).toHaveTextContent('Falha ao carregar')
  expect(screen.queryByLabelText('Carregando clubes')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  expect(screen.getByRole('link', { name: /Criar um clube/ })).toBeInTheDocument()
})

it('abre a agenda do encontro mais próximo entre os clubes sem consultar descoberta', async () => {
  const club = (id: string, hours: number) => ({
    id, name: id, accent: '#6e477c', nextEvent: { date: new Date(Date.now() + hours * 3600000).toISOString(), title: 'Encontro ' + id },
  })
  mocks.clubs.mockReturnValue({ items: [club('passado', -1), club('tarde', 4), club('cedo', 1)] })
  open()
  expect(mocks.discover).not.toHaveBeenCalled()
  expect(screen.queryByText('Encontro passado')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Encontro cedo/ }))
  expect(mocks.setScope).toHaveBeenCalledWith('cedo')
  expect(screen.getByLabelText('Destino')).toHaveTextContent('/app/calendar')
})

const book = (id: string) => ({ id, title: id, author: 'A', content: '', createdAt: '', createdBy: '', category: '' })
const entry = (percent: number, status?: ReadingState[string]['status']) =>
  ({ percent, status, page: 0, bookmark: null, rating: 0, finishedAt: null })

it('prioriza a leitura em andamento e respeita o destaque se houver mais de uma', () => {
  const state = { currentBookId: 'a', books: ['a', 'b', 'c'].map(book) }
  const reading = { a: entry(0, 'want'), b: entry(36), c: entry(14, 'reading') }
  expect(pickReading(state, reading)?.id).toBe('b')
  expect(pickReading({ ...state, currentBookId: 'c' }, reading)?.id).toBe('c')
})

it('não oferece continuar livros pausados, abandonados ou terminados', () => {
  const state = { currentBookId: 'a', books: ['a', 'b', 'c'].map(book) }
  const reading = { a: entry(41, 'paused'), b: entry(13, 'abandoned'), c: entry(100) }
  expect(pickReading(state, reading)).toBeUndefined()
  expect(pickReading(state, {})?.id).toBe('a')
  expect(pickReading(state, {}, false)).toBeUndefined()
})
