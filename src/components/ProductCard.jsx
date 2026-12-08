import { useState } from 'react'
import AddToCartButton from './AddToCartButton'
import CardGallery from './CardGallery'
import FavoriteButton from './FavoriteButton'
import ProductInfo from './ProductInfo'
import ProductPicture from './ProductPicture'

// `preview`: o cartão como a loja vai mostrar, sem interação (usado nas telas de produto do painel): sem sacola, favorito,
// link nem fotos no hover.
export default function ProductCard({ product, className = '', preview = false }) {
  // As fotos da tela de produto entram por cima da imagem do card enquanto o mouse (ou o foco do teclado) está nele.
  // Só o mouse conta como hover: num toque o "hover" ficaria preso depois de tocar no card.
  const [pointerOver, setPointerOver] = useState(false)
  const [focusInside, setFocusInside] = useState(false)
  const hovered = pointerOver || focusInside

  return (
    <article
      onPointerEnter={(event) => event.pointerType === 'mouse' && setPointerOver(true)}
      onPointerLeave={() => setPointerOver(false)}
      onFocus={() => setFocusInside(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocusInside(false)}
      className={`relative h-[440px] min-w-0 rounded-card border-2 border-sand-300 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-red-300 ${className}`}
    >
      {/*
        O conteúdo cobre a borda inteira (-inset-0.5 compensa os 2px do border-2) para que a
        imagem fique centralizada no card, e não no espaço interno. Os botões de ação vêm
        depois no DOM para ficarem por cima dele.
      */}
      <div className="absolute -inset-0.5 flex flex-col items-center justify-between pb-5 pt-3">
        <ProductPicture image={product.image} alt={preview ? '' : product.name} />
        <div className="w-full px-3">
          <ProductInfo product={product} linked={!preview} />
        </div>
      </div>

      {!preview && (
        <>
          {/* Fotos da tela de produto no hover. Vem antes dos botões de ação, que continuam por cima. */}
          <CardGallery images={product.gallery} active={hovered} />

          {/* No hover os botões ganham um painel claro (46x88) para continuarem legíveis sobre a foto, como no Figma. */}
          <div
            className={`absolute right-3 top-2 z-10 flex flex-col rounded-card transition-colors duration-300 motion-reduce:transition-none ${
              hovered ? 'bg-neutral-500' : 'bg-transparent'
            }`}
          >
            <AddToCartButton product={product} />
            <FavoriteButton product={product} />
          </div>
        </>
      )}
    </article>
  )
}
