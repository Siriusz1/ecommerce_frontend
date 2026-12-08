import { useEffect, useRef, useState } from 'react'
import moreIcon from '../assets/icons/more.svg'

// Botão "•••" com as ações de uma linha ou cartão (editar, excluir...). Fecha ao escolher, com Esc ou clicando fora.
//   items: [{ label, onSelect, danger }]
export default function ActionMenu({ label, items, className = '' }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!open) return
    rootRef.current.querySelector('[role="menuitem"]')?.focus()
    const closeOnOutsidePress = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePress)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress)
  }, [open])

  const handleKeyDown = (event) => {
    if (!open) return
    if (event.key === 'Escape') {
      event.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const options = [...rootRef.current.querySelectorAll('[role="menuitem"]')]
      const step = event.key === 'ArrowDown' ? 1 : -1
      options[(options.indexOf(document.activeElement) + step + options.length) % options.length].focus()
    }
  }

  return (
    // stopPropagation: dentro de uma linha ou cartão clicável, abrir o menu não aciona a linha.
    <div ref={rootRef} onKeyDown={handleKeyDown} onClick={(event) => event.stopPropagation()} className={`relative shrink-0 ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
        // -m-2.5 p-2.5: área de clique de 44px em volta do ícone de 24px.
        className="-m-2.5 flex rounded-card p-2.5 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-red-300"
      >
        <img src={moreIcon} alt="" className="size-6" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 flex min-w-[183px] animate-dropdown flex-col rounded-card border border-card-border bg-neutral-700 p-1 shadow-[0_8px_24px_rgb(33_18_15/0.15)] motion-reduce:animate-none"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
              className={`flex h-9 items-center whitespace-nowrap rounded-card px-3 text-left text-base font-medium outline-none hover:bg-neutral-500 focus-visible:bg-neutral-500 ${
                item.danger ? 'text-error' : 'text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
