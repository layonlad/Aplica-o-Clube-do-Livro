import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { ExternalLink } from './ExternalLink'
const open = vi.hoisted(() => vi.fn())
vi.mock('@capacitor/browser', () => ({ Browser: { open } }))
afterEach(() => { vi.unstubAllEnvs(); open.mockClear() })
it('usa o navegador interno no app nativo', async () => {
  vi.stubEnv('VITE_APP_NATIVE', '1')
  render(<ExternalLink href="https://example.org">Abrir</ExternalLink>)
  await userEvent.click(screen.getByRole('link'))
  await waitFor(() => expect(open).toHaveBeenCalledWith({ url: 'https://example.org' }))
})
it('mantém a abertura protegida em outra aba na web', () => {
  vi.stubEnv('VITE_APP_NATIVE', '0')
  render(<ExternalLink href="https://example.org">Abrir</ExternalLink>)
  expect(screen.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer')
  expect(screen.getByRole('link')).toHaveAttribute('target', '_blank')
})
