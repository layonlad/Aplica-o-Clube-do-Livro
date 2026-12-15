import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BookOpen, Compass, House, Library, Menu, Search, Settings, UserRound, UsersRound, X } from 'lucide-react'
import { lockPageScroll } from '../components/scroll-lock'
import './navigation-drawer.css'

const destinations = [
  { to: '/app', label: 'Início', icon: House },
  { to: '/app/explore', label: 'Explorar', icon: Compass },
  { to: '/app/library', label: 'Biblioteca', icon: BookOpen },
  { to: '/app/community', label: 'Comunidade', icon: UsersRound },
  { to: '/app/clubs', label: 'Clubes', icon: Library },
  { to: '/app/profile', label: 'Perfil', icon: UserRound },
]

/** Complementa as abas inferiores com todos os caminhos principais em um painel lateral. */
export function NavigationDrawer() {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    if (!open) return
    const element = dialog.current
    const unlock = lockPageScroll()
    element?.showModal()
    return () => { element?.close(); unlock(); trigger.current?.focus({ preventScroll: true }) }
  }, [open])

  useEffect(() => { setOpen(false) }, [pathname])

  return <>
    <button ref={trigger} type="button" className="hero-icon" aria-label="Abrir menu" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Menu size={20} aria-hidden="true" />
    </button>
    {open && <dialog ref={dialog} className="navigation-drawer" aria-label="Menu de navegação"
      onCancel={(event) => { event.preventDefault(); setOpen(false) }}
      onClick={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
      <div className="navigation-drawer__body">
        <header><span><BookOpen size={22} aria-hidden="true" /> Leitura e clubes</span>
          <button type="button" className="icon-button" autoFocus aria-label="Fechar menu" onClick={() => setOpen(false)}><X size={21} /></button>
        </header>
        <nav aria-label="Menu lateral">
          {destinations.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined} onClick={() => setOpen(false)}>
              <Icon size={20} aria-hidden="true" /> {label}
            </Link>
          ))}
        </nav>
        <div className="navigation-drawer__footer">
          <Link to="/app/explore?busca=1" onClick={() => setOpen(false)}><Search size={19} aria-hidden="true" /> Pesquisa</Link>
          <Link to="/app/ajustes" onClick={() => setOpen(false)}><Settings size={19} aria-hidden="true" /> Configurações</Link>
        </div>
      </div>
    </dialog>}
  </>
}
