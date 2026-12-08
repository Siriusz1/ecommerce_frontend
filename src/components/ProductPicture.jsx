import shadowLeft from '../assets/icons/product-shadow-1.svg'
import shadowRight from '../assets/icons/product-shadow-2.svg'
import { isBottle } from '../data/products'

// Imagem do card de produto (181x275). O frasco de exemplo tem sombras próprias; as fotos enviadas pelo painel
// preenchem o espaço. Sem imagem (cadastro de produto), fica o retângulo vazio do Figma.
export default function ProductPicture({ image, alt = '' }) {
  return (
    <div className="relative h-[275px] w-[181px] shrink-0">
      {isBottle(image) ? (
        <>
          {/* Sombras do frasco: ficam atrás da foto e a da direita passa da largura do bloco. */}
          <div className="absolute left-[77.5px] top-[238px] h-[9px] w-[37.5px]">
            <div className="absolute inset-[-55.56%_-13.33%]">
              <img src={shadowLeft} alt="" className="block size-full max-w-none" />
            </div>
          </div>
          <div className="absolute left-[143px] top-[240.5px] h-[7.5px] w-[71.5px]">
            <div className="absolute inset-[-66.67%_-6.99%]">
              <img src={shadowRight} alt="" className="block size-full max-w-none" />
            </div>
          </div>
          <img src={image} alt={alt} className="absolute left-0 top-0 h-[255px] w-[181px] max-w-none" />
        </>
      ) : (
        <div className="absolute left-0 top-0 h-[255px] w-[181px] overflow-hidden bg-neutral-500">
          {image && <img src={image} alt={alt} className="size-full object-cover" />}
        </div>
      )}
    </div>
  )
}
