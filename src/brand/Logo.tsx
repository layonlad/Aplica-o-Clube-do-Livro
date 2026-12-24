import logo from './logo.svg'
import './logo.css'

/* Logo oficial "7 páginas": livro aberto, 7 e xícara. Vetores também em docs/marca. */
export function Logo({ width = 200 }: { width?: number }) {
  return <img className="logo" src={logo} width={width} alt="7 páginas" />
}
