import { afterEach, expect, it, vi } from 'vitest'
import { saveOrShareFile } from './save-file'
const calls = vi.hoisted(() => ({
  write: vi.fn(async () => ({ uri: 'file:///cache/backup.json' })),
  remove: vi.fn(async () => {}),
  share: vi.fn(async () => {}),
}))
vi.mock('@capacitor/filesystem', () => ({ Directory: { Cache: 'CACHE' }, Filesystem: { writeFile: calls.write, deleteFile: calls.remove } }))
vi.mock('@capacitor/share', () => ({ Share: { share: calls.share } }))
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks() })
it('compartilha o arquivo nativo e limpa o cache mesmo após cancelamento', async () => {
  vi.stubEnv('VITE_APP_NATIVE', '1')
  calls.share.mockRejectedValueOnce(new Error('cancelled'))
  await expect(saveOrShareFile(new Blob(['{}']), 'backup.json', 'application/json')).rejects.toThrow('cancelled')
  expect(calls.write).toHaveBeenCalledWith(expect.objectContaining({ data: 'e30=', directory: 'CACHE' }))
  expect(calls.remove).toHaveBeenCalledOnce()
})
