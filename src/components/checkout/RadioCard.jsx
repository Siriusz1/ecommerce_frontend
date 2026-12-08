import check from '../../assets/icons/search/check.svg'
import ActionMenu from '../ActionMenu'

// Cartão selecionável (endereço, cartão de crédito, PIX). O cartão INTEIRO seleciona ao clicar, menos os controles que ele
// traz dentro (menu "•••", "Editar", parcelas), que cuidam do próprio clique. O marcador é um quadrado, como no Figma, mas só
// um do grupo fica marcado: o botão com `role="radio"` é o que o teclado e o leitor de tela enxergam, e as setas navegam
// entre as opções. Quem usa este componente envolve os cartões de um grupo num <div role="radiogroup">.
//   actions: itens do menu "•••" (ver ActionMenu); sem eles o menu não aparece.
export default function RadioCard({ checked, label, onSelect, actions, children, className = '' }) {
  return (
    <div
      onClick={(event) => {
        if (!event.target.closest('button, select, a, input')) onSelect()
      }}
      className={`flex cursor-pointer items-start gap-5 rounded-[10px] border-2 border-red-300 p-3 ${className}`}
    >
      {/* Só o cartão selecionado entra no Tab (padrão "roving tabindex"); as setas trocam a seleção. */}
      <button
        type="button"
        role="radio"
        aria-checked={checked}
        aria-label={label}
        tabIndex={checked ? 0 : -1}
        onClick={onSelect}
        className={`relative size-6 shrink-0 rounded-[4px] border-2 border-red-200 ${checked ? 'bg-red-200' : ''}`}
      >
        {checked && <img src={check} alt="" className="absolute -left-0.5 -top-0.5 size-6 max-w-none" />}
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-2">{children}</div>
      {actions && <ActionMenu label={`Opções de ${label}`} items={actions} />}
    </div>
  )
}
