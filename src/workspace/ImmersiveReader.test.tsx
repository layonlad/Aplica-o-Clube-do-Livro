import { afterEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { preferencesSchema } from '../../server/src/workspace-model'
import { ImmersiveReader, useReaderChrome } from './ImmersiveReader'

function ReadingSurface() {
  const chrome = useReaderChrome()!
  return <button onClick={() => chrome.setControls(true)}>Mostrar controles</button>
}
afterEach(() => vi.unstubAllGlobals())
it('atualiza a altura quando a WebView muda sem emitir resize do visualViewport', async () => {
  const visual = Object.assign(new EventTarget(), { height: 874, offsetTop: 0 })
  vi.stubGlobal('visualViewport', visual)
  vi.stubGlobal('innerHeight', 874)
  const { container } = render(<MemoryRouter><ImmersiveReader title="Livro sintético" preferences={preferencesSchema.parse({}).reader}><ReadingSurface /></ImmersiveReader></MemoryRouter>)
  const reader = container.querySelector<HTMLElement>('.immersive-reader')!
  expect(reader.style.getPropertyValue('--immersive-height')).toBe('874px')
  visual.height = 812
  fireEvent.click(screen.getByRole('button', { name: 'Mostrar controles' }))
  expect(reader.style.getPropertyValue('--immersive-height')).toBe('812px')
  visual.height = 700
  fireEvent(window, new Event('resize'))
  await waitFor(() => expect(reader.style.getPropertyValue('--immersive-height')).toBe('700px'))
  visual.height = 650
  fireEvent(window, new Event('focusin'))
  await waitFor(() => expect(reader.style.getPropertyValue('--immersive-height')).toBe('650px'))
})
