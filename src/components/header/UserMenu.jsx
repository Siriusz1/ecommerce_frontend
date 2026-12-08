import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import chevronDown from '../../assets/icons/chevron-down.svg'
import dataIcon from '../../assets/icons/header/menu-data.svg'
import logoutIcon from '../../assets/icons/header/menu-logout.svg'
import userIcon from '../../assets/icons/user.svg'

const iconBox = 'flex size-11 items-center justify-center'
const itemClass = 'flex h-9 w-full items-center gap-3 whitespace-nowrap rounded-card px-3 text-left transition-colors hover:bg-neutral-500 focus-visible:bg-neutral-500'

// Visitante: o bloco inteiro é um link para o login ("Login ⌄").
// Logado: vira um botão "Olá, <nome>! ⌄" que abre um menu com a opção de sair.
export default function UserMenu({ user, onSignOut }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const location = useLocation()

  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePress)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  if (!user) {
    return (
      // `from`: a tela de onde a pessoa saiu. Depois de entrar ou criar a conta, ela volta para lá.
      <Link
        to="/login"
        state={{ from: location.pathname + location.search }}
        className="flex items-center text-base text-neutral-700"
      >
        <span className={iconBox}>
          <img src={userIcon} alt="" className="size-6" />
        </span>
        <span className="flex items-center gap-1">
          Login
          <img src={chevronDown} alt="" className="size-6" />
        </span>
      </Link>
    )
  }

  // O design mostra só o primeiro nome ("Olá, Letícia!").
  const firstName = user.name.trim().split(/\s+/)[0]

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex items-center text-base text-neutral-700"
      >
        <span className={iconBox}>
          <img src={userIcon} alt="" className="size-6" />
        </span>
        <span className="flex items-center gap-1">
          <span>
            Olá, <span className="font-semibold">{firstName}!</span>
          </span>
          {/* A seta gira ao abrir para indicar o estado do menu. */}
          <img
            src={chevronDown}
            alt=""
            className={`size-6 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 min-w-[207px] animate-dropdown rounded-card bg-neutral-700 px-3 py-1 text-base font-medium text-ink shadow-[0_8px_24px_rgb(33_18_15/0.2)]"
        >
          {/* A conta de administrador não tem perfil de cliente (pedidos, endereços): ela tem o painel. */}
          <Link
            to={user.role === 'admin' ? '/admin/produtos' : '/perfil'}
            role="menuitem"
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            <img src={dataIcon} alt="" className="size-4" />
            {user.role === 'admin' ? 'Painel administrativo' : 'Meus Dados'}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
            className={itemClass}
          >
            <img src={logoutIcon} alt="" className="size-4" />
            Sair
          </button>
        </div>
      )}
    </div>
  )
}
