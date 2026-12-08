import { useEffect, useRef, useState } from 'react'
import bagLight from '../assets/icons/bag-nav.svg'
import closeIcon from '../assets/icons/profile/close.svg'
import { useCart } from '../context/useCart'
import Button from './Button'
import ProductInfo from './ProductInfo'
import ProductPicture from './ProductPicture'

const ADDED_FEEDBACK_MS = 1800

// Card da tela Favoritos (302x507): o "✕" tira dos favoritos e o botão adiciona à sacola.
export default function FavoriteCard({ product, onRemove }) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const soldOut = product.stock === 0

  const add = () => {
    addItem(product)
    setAdded(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setAdded(false), ADDED_FEEDBACK_MS)
  }

  return (
    <article className="relative h-[507px] min-w-0 rounded-card border-2 border-sand-300 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-red-300">
      <div className="absolute -inset-0.5 flex flex-col items-center gap-3.5 px-3 pb-5 pt-3">
        <ProductPicture image={product.image} alt={product.name} />
        <div className="flex w-full flex-col gap-3">
          <ProductInfo product={product} />
          <Button icon={soldOut ? undefined : bagLight} disabled={soldOut} onClick={add} className="relative z-10 w-full gap-2! px-5!">
            <span aria-live="polite">{soldOut ? 'Sem estoque' : added ? 'Adicionado à sacola' : 'Adicionar à sacola'}</span>
          </Button>
        </div>
      </div>
      <button
        type="button"
        aria-label={`Remover ${product.name} dos favoritos`}
        onClick={onRemove}
        className="absolute right-3 top-2 z-10 flex h-11 w-[46px] items-center justify-center rounded-card"
      >
        <img src={closeIcon} alt="" className="size-6" />
      </button>
    </article>
  )
}
