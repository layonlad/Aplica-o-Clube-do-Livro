import type { AnchorHTMLAttributes } from 'react'

export function ExternalLink({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...rest} href={href} target="_blank" rel="noopener noreferrer" onClick={event => {
    if (import.meta.env.VITE_APP_NATIVE !== '1') return
    event.preventDefault()
    if (href && /^https:\/\//i.test(href)) void import('@capacitor/browser').then(({ Browser }) => Browser.open({ url: href }))
  }}>{children}</a>
}
