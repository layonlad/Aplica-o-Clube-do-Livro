import { HttpError } from './errors.js'
const defaultTerms = ['vou te matar', 'morte a todos os']
const normalize = (value: string) => value.normalize('NFKD').replace(/[\u0300-\u036f\u200b-\u200f\ufeff]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** A bounded phrase filter supplements reports and human moderation. */
export function assertAllowedContent(input: unknown, terms = process.env.MODERATION_BLOCKED_TERMS?.split('|') ?? defaultTerms) {
  if (!input || typeof input !== 'object') return
  const values = input as Record<string, unknown>
  const phrases = terms.map(normalize).filter(Boolean)
  const texts = ['body', 'text', 'title', 'quote', 'caption'].flatMap(key => typeof values[key] === 'string' ? [values[key] as string] : [])
  if (texts.some(text => phrases.some(term => (' ' + normalize(text) + ' ').includes(' ' + term + ' '))))
    throw new HttpError(422, 'CONTENT_BLOCKED', 'Este texto contém uma expressão bloqueada pelas regras de convivência. Revise antes de publicar.')
}
