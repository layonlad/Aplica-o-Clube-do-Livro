import { it, expect } from 'vitest'
import { assertAllowedContent } from '../src/content-filter.js'
it('filtra expressões configuradas com acentos, pontuação e caracteres invisíveis', () => {
  expect(() => assertAllowedContent({ body: 'Vou te MATAR!' })).toThrow('expressão bloqueada')
  expect(() => assertAllowedContent({ text: 'Ábu\u200bso deliberado' }, ['abuso deliberado'])).toThrow()
  expect(() => assertAllowedContent({ body: 'Uma discussão sobre a leitura.' })).not.toThrow()
  expect(() => assertAllowedContent({ body: 'Vou te matar' }, [])).not.toThrow()
  expect(() => assertAllowedContent({ reason: 'Denúncia de: vou te matar' })).not.toThrow()
})
