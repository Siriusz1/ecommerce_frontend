import { useEffect, useId, useState } from 'react'
import { getReviews } from '../../services/customer'
import { formatDate } from '../../utils/admin'
import Stars from '../Stars'

// As 4 abas do Figma. Os textos são os do produto no banco e os comentários, as avaliações dos clientes.
const TABS = [
  { id: 'how-to-use', label: 'COMO UTILIZAR' },
  { id: 'ingredients', label: 'INGREDIENTES' },
  { id: 'reviews', label: 'COMENTÁRIOS' },
  { id: 'sustainability', label: 'SUSTENTABILIDADE' },
]

const lines = (text) => text.split('\n').filter((line) => line.trim())

function Reviews({ productId }) {
  const [reviews, setReviews] = useState(null)
  useEffect(() => {
    let cancelled = false
    getReviews(productId).then((list) => !cancelled && setReviews(list))
    return () => {
      cancelled = true
    }
  }, [productId])

  if (!reviews) return null
  if (reviews.length === 0) return <p className="text-muted">Este produto ainda não tem comentários.</p>
  return (
    <ul className="flex flex-col gap-4">
      {reviews.map((review) => (
        <li key={review.id} className="flex flex-col gap-1.5 border-b border-card-border pb-4 last:border-b-0">
          <div className="flex items-center gap-3">
            <Stars rating={review.rating} total={5} tone="card" />
            <strong className="font-bold">{review.title}</strong>
          </div>
          {review.text && <p>{review.text}</p>}
          <p className="text-sm text-muted">
            {review.author} · {formatDate(review.date)}
          </p>
        </li>
      ))}
    </ul>
  )
}

function TabContent({ id, product }) {
  if (id === 'reviews') return <Reviews productId={product.id} />
  const text = { 'how-to-use': product.howToUse, ingredients: product.ingredients, sustainability: product.sustainability }[id]
  if (!text) return <p className="text-muted">Informação não cadastrada.</p>
  return lines(text).map((line, index) => (
    <p key={index}>
      {id === 'how-to-use' && <strong className="font-bold">Passo {index + 1}: </strong>}
      {line}
    </p>
  ))
}

export default function ProductTabs({ product }) {
  const [activeId, setActiveId] = useState(TABS[0].id)
  const baseId = useId()

  // Padrão de abas do WAI-ARIA: setas esquerda/direita (e Home/End) movem o foco E selecionam a aba.
  const handleKeyDown = (event, index) => {
    const lastIndex = TABS.length - 1
    let next
    if (event.key === 'ArrowRight') next = index === lastIndex ? 0 : index + 1
    else if (event.key === 'ArrowLeft') next = index === 0 ? lastIndex : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = lastIndex
    else return
    event.preventDefault()
    setActiveId(TABS[next].id)
    document.getElementById(`${baseId}-tab-${TABS[next].id}`)?.focus()
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <div role="tablist" aria-label="Informações do produto" className="flex items-center justify-between border-b border-red-100 px-1">
        {TABS.map((tab, index) => {
          const selected = tab.id === activeId
          return (
            <button
              key={tab.id}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              // Só a aba selecionada entra na ordem do Tab; as outras se alcançam pelas setas.
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              // -mb-px: o sublinhado de 2px da aba selecionada cobre a linha de 1px da barra, como no Figma.
              className={`-mb-px border-b-2 py-1 font-heading text-xl font-semibold transition-colors duration-200 ${
                selected ? 'border-red-300 text-red-300' : 'border-transparent text-red-100 hover:text-red-300'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {TABS.map((tab) => (
        <div
          key={tab.id}
          id={`${baseId}-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== activeId}
          className="flex flex-col gap-4 text-base text-red-100"
        >
          <TabContent id={tab.id} product={product} />
        </div>
      ))}
    </div>
  )
}
