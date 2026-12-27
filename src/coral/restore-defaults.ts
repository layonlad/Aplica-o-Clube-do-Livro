import type { User } from 'firebase/auth'
import { preferencesSchema } from '../../server/src/workspace-model'
import { ApiError, apiRequest } from '../auth/api'
import { setBannersEnabled } from '../notifications/NotificationBanner'
import type { ChatNotificationMode, NotificationPreferences } from '../notifications/types'
import { LIBRARY_SORT_KEY } from './library-sort'

export type RestoreGroup = 'appearance' | 'reading' | 'notifications'

/** Mesmos padrões que o servidor usa para uma conta nova (notification-service.ts e chat/routes.ts). */
export const defaultNotificationPreferences: Required<NotificationPreferences> = {
  interactions: true, mentions: true, clubs: true, events: true, readings: true, reminderMinutes: 1440,
}
export const defaultChatMode: ChatNotificationMode = 'mentions'

type Clubs = readonly { id: string }[]

export async function restoreAppearance(user: User) {
  await apiRequest(user, '/me/appearance', 'POST', { appearance: null })
}

/** O leitor guarda preferências separadas no espaço pessoal e em cada clube. Coleções e progresso não são enviados. */
export async function restoreReading(user: User, clubs: Clubs) {
  const action = { type: 'reader.preferences', reader: preferencesSchema.parse(undefined).reader }
  // `reader.preferences` é uma ação pessoal: o servidor não compara a versão do espaço.
  for (const path of ['/me/workspace', ...clubs.map((club) => `/clubs/${club.id}/workspace?view=app`)])
    await apiRequest(user, path, 'POST', { action, version: 0 })
  try { localStorage.removeItem(LIBRARY_SORT_KEY) } catch { /* sem armazenamento: já vale o padrão */ }
}

export async function restoreNotifications(user: User, clubs: Clubs, chatEnabled: boolean) {
  await apiRequest(user, '/me/notification-preferences', 'POST', defaultNotificationPreferences)
  if (chatEnabled)
    for (const club of clubs) {
      const path = `/clubs/${club.id}/chat/settings`
      try {
        const { preference } = await apiRequest<{ preference: ChatNotificationMode }>(user, path)
        if (preference !== defaultChatMode) await apiRequest(user, path, 'POST', { type: 'preference', value: defaultChatMode })
      } catch (error) {
        // Clube com o chat desligado não tem modo de aviso para restaurar.
        if (!(error instanceof ApiError && (error.status === 403 || error.status === 404))) throw error
      }
    }
  setBannersEnabled(true)
}
