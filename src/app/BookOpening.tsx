import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './book-opening.css'

export const INTRO_KEY = 'clube-livro-intro-seen'

type Variant = 'full' | 'lite'

/** Decide se e como a abertura aparece. Exportado para testes. */
export function introVariant(env: {
  seen: boolean
  reducedMotion: boolean
  cores?: number
  saveData?: boolean
}): Variant | null {
  if (env.seen || env.reducedMotion) return null
  if (env.saveData || (env.cores !== undefined && env.cores <= 2)) return 'lite'
  return 'full'
}

// Mesma duração da saída em book-opening.css, com limite mesmo se o CSS não carregar.
export const introDuration: Record<Variant, number> = { full: 1600, lite: 940 }

/**
 * Quanto a página da direita precisa crescer para cobrir a tela inteira (com folga para as bordas).
 * `width` e `height` são as medidas de uma página. Exportado para testes.
 */
export function introZoom(page: { width: number; height: number }, viewport: { width: number; height: number }) {
  if (!page.width || !page.height) return 6
  const cover = Math.max(viewport.width / page.width, viewport.height / page.height)
  return Math.max(1.5, Math.round(cover * 1.12 * 100) / 100)
}

function initialVariant(): Variant | null {
  try {
    const seen = sessionStorage.getItem(INTRO_KEY) === '1'
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    return introVariant({
      seen,
      reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      cores: navigator.hardwareConcurrency,
      saveData: connection?.saveData,
    })
  } catch {
    return null
  }
}

/** Abertura única por sessão, dispensável por toque ou teclado. */
export function BookOpening() {
  const [variant] = useState(initialVariant)
  const [done, setDone] = useState(variant === null)
  const root = useRef<HTMLDivElement>(null)
  const book = useRef<HTMLDivElement>(null)

  // Mede o livro antes do primeiro desenho para o zoom final cobrir exatamente esta tela.
  useLayoutEffect(() => {
    if (!variant || !root.current || !book.current) return
    const zoom = introZoom(
      { width: book.current.offsetWidth, height: book.current.offsetHeight },
      { width: root.current.clientWidth, height: root.current.clientHeight },
    )
    root.current.style.setProperty('--zoom', String(zoom))
  }, [variant])

  useEffect(() => {
    if (!variant || done) return
    try {
      sessionStorage.setItem(INTRO_KEY, '1')
    } catch {
      /* sem armazenamento: a abertura simplesmente não se repete nesta aba */
    }
    const finish = () => setDone(true)
    const timer = window.setTimeout(finish, introDuration[variant])
    document.addEventListener('keydown', finish)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', finish)
    }
  }, [variant, done])

  if (done || !variant) return null
  return (
    <div
      ref={root}
      className={`book-intro book-intro--${variant}`}
      onClick={() => setDone(true)}
      aria-hidden="true"
      data-testid="book-intro"
    >
      <div className="book-intro__stage">
        <div className="book-intro__book" ref={book}>
          <div className="book-intro__page book-intro__page--left">
            <span className="book-intro__lines" />
          </div>
          <div className="book-intro__page book-intro__page--right">
            <div className="book-intro__title">
              <span className="book-intro__mark" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></svg>
              </span>
              <strong>Boas leituras</strong>
              <em>Leituras que aproximam</em>
              <span className="book-intro__spines" />
            </div>
          </div>
          {variant === 'full' && (
            <>
              <div className="book-intro__leaf book-intro__leaf--1" />
              <div className="book-intro__leaf book-intro__leaf--2" />
              <div className="book-intro__leaf book-intro__leaf--3" />
            </>
          )}
          <div className="book-intro__cover">
            <div className="book-intro__cover-front">
              <span className="book-intro__ribbon" />
              <span className="book-intro__emboss">CL</span>
            </div>
            <div className="book-intro__cover-back" />
          </div>
          {variant === 'full' && (
            <>
              <span className="book-intro__bird book-intro__bird--1" />
              <span className="book-intro__bird book-intro__bird--2" />
              <span className="book-intro__bird book-intro__bird--3" />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
