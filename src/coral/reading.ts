import type { ReadingState, WorkspaceState } from '../../server/src/workspace-model'

/** Prefira a leitura escolhida dentro de cada grupo, sem promover um livro da fila sobre um em andamento. */
export function pickReading(state: Pick<WorkspaceState, 'currentBookId' | 'books'>, reading: ReadingState, allowQueue = true) {
  const available = state.books.filter(({ id }) => {
    const entry = reading[id]
    return !entry || (entry.percent < 100 && entry.status !== 'finished' && entry.status !== 'abandoned' && entry.status !== 'paused')
  })
  const started = available.filter(({ id }) => {
    const entry = reading[id]
    return entry?.status === 'reading' || (!entry?.status && (entry?.percent ?? 0) > 0)
  })
  const pool = started.length || !allowQueue ? started : available
  return pool.find(({ id }) => id === state.currentBookId) ?? pool[0]
}
