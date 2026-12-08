import { Link } from 'react-router'
import { formatPrice } from '../utils/format'
import Stars from './Stars'

// Texto do card de produto: avaliação, nome, descrição e preço. Nome e descrição têm altura fixa (1 e 2 linhas, com
// reticências): um nome comprido não empurra o preço nem desalinha o card dos vizinhos.
export default function ProductInfo({ product, linked = true }) {
  return (
    <div className="flex w-full flex-col gap-2 text-red-800">
      <div className="flex items-end gap-[5px]">
        <Stars rating={product.rating} total={5} tone="card" />
        <span className="text-base text-ink-soft">({product.reviews})</span>
      </div>
      <div className="flex h-[60px] flex-col">
        <h3 title={product.name} className="-mt-0.5 h-[30px] shrink-0 truncate font-heading text-2xl leading-[30px]">
          {/*
            "Link esticado": o ::after cobre o card inteiro, então o card todo leva à tela do produto. Os botões do card
            ficam por cima dele (z-10), e não dentro do link, porque um botão dentro de <a> é HTML inválido.
          */}
          {linked ? (
            <Link to={`/produto/${product.id}`} className="outline-none after:absolute after:inset-0 after:z-[1] after:content-['']">
              {product.name}
            </Link>
          ) : (
            product.name
          )}
        </h3>
        <p className="line-clamp-2 max-w-80 shrink-0 text-sm leading-[18px] font-medium">{product.description}</p>
      </div>
      <p className="font-heading text-2xl font-semibold">{formatPrice(product.price)}</p>
    </div>
  )
}
