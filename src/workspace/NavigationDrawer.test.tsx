import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeAll, expect, it } from 'vitest'
import { NavigationDrawer } from './NavigationDrawer'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
})

function open() {
  render(<MemoryRouter initialEntries={['/app/profile']}><NavigationDrawer /></MemoryRouter>)
}

it('abre o menu lateral com destinos principais e fecha por Escape', async () => {
  const user = userEvent.setup()
  open()
  const trigger = screen.getByRole('button', { name: 'Abrir menu' })
  await user.click(trigger)
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const menu = screen.getByRole('navigation', { name: 'Menu lateral' })
  expect(menu.querySelectorAll('a')).toHaveLength(6)
  expect(screen.getByRole('link', { name: 'Perfil' })).toHaveAttribute('aria-current', 'page')
  fireEvent(screen.getByRole('dialog', { name: 'Menu de navegação' }), new Event('cancel', { cancelable: true }))
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(trigger).toHaveFocus()
  expect(screen.queryByRole('dialog', { name: 'Menu de navegação' })).not.toBeInTheDocument()
  expect(document.body.style.overflow).toBe('')
})

it('oferece pesquisa e configurações e fecha ao escolher uma rota', async () => {
  const user = userEvent.setup()
  open()
  await user.click(screen.getByRole('button', { name: 'Abrir menu' }))
  expect(screen.getByRole('link', { name: 'Pesquisa' })).toHaveAttribute('href', '/app/explore?busca=1')
  expect(screen.getByRole('link', { name: 'Configurações' })).toHaveAttribute('href', '/app/ajustes')
  await user.click(screen.getByRole('link', { name: 'Explorar' }))
  expect(screen.queryByRole('dialog', { name: 'Menu de navegação' })).not.toBeInTheDocument()
})
