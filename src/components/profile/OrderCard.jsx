import { useId, useState } from 'react'
import { Link } from 'react-router'
import chevronDown from '../../assets/icons/profile/chevron-down-sm.svg'
import chevronUp from '../../assets/icons/profile/chevron-up-sm.svg'
import { useProducts } from '../../services/adminStore'
import { formatTime } from '../../utils/admin'
import { formatMoney } from '../../utils/format'
import Button from '../Button'
import ProductThumb from './ProductThumb'
import SectionCard from './SectionCard'
import TrackingDetails from './TrackingDetails'

const longDate = (time) => new Date(time).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = (time) => new Date(time).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })

// Texto e cor da situação, no canto do cartão. `last`: o evento mais recente do rastreio.
function describe(order, last) {
  switch (order.status) {
    case 'ENTREGUE':
      return { label: `Entregue ${longDate(last?.date ?? order.date)}`, color: 'text-green-200' }
    case 'ENVIADO':
      return { label: `Última atualização: ${last ? last.title.toLowerCase() : 'pedido enviado'}`, color: 'text-warning' }
    case 'AGUARDANDO_PAGAMENTO':
      return { label: 'Aguardando pagamento', color: 'text-warning' }
    case 'CANCELADO':
      return { label: 'Pedido cancelado', color: 'text-error' }
    default:
      return { label: 'Pagamento confirmado', color: 'text-green-200' }
  }
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between text-base font-medium text-ink">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export default function OrderCard({ order }) {
  const products = useProducts()
  // Pedidos a caminho já abrem com os detalhes de entrega (é o que o Figma mostra); os demais, fechados.
  const [expanded, setExpanded] = useState(order.status === 'ENVIADO')
  const detailsId = useId()

  // Rastreio: do evento mais recente para o mais antigo. A caminho, a entrega aparece no topo como prevista.
  const events = order.events.toSorted((a, b) => b.date - a.date)
  const steps = [
    ...(order.status === 'ENVIADO' ? [{ status: 'pending', date: 'Previsto', title: 'Entregue', place: [order.address && `${order.address.street}, ${order.address.number}`, shortDate(order.deliveryDate)].filter(Boolean).join(' - ') }] : []),
    ...events.map((event) => ({
      status: event.status,
      date: shortDate(event.date),
      title: event.title,
      place: [event.place, formatTime(event.date)].filter(Boolean).join(' - '),
    })),
  ]
  const status = describe(order, events[0])

  return (
    <SectionCard aria-labelledby={`order-${order.id}-title`}>
      <div className="flex flex-col gap-7">
        <header className="flex items-center justify-between gap-6 text-2xl font-semibold">
          <h2 id={`order-${order.id}-title`}>Pedido N° {order.id}</h2>
          <p className={`text-right ${status.color}`}>{status.label}</p>
        </header>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col">
            <ul className="flex flex-col gap-4">
              {order.items.map((item) => {
                // A descrição e a foto são do catálogo atual; um produto excluído depois da compra fica só com o nome.
                const product = products.find((candidate) => candidate.id === item.id)
                return (
                  <li key={`${item.id}-${item.volume}`} className="flex items-center gap-[26px] border-b border-neutral-400 pb-3">
                    <ProductThumb image={product?.image} />
                    <div className="flex w-[387px] max-w-full flex-col gap-[9px]">
                      <p className="text-xl font-semibold">{item.name}</p>
                      {product && <p className="text-sm font-medium">{product.description}</p>}
                      <p className="text-sm font-medium">Quantidade: {item.quantity} · {item.volume}</p>
                    </div>
                  </li>
                )
              })}
            </ul>

            {/* A margem muda de 8px (fechado) para 28px (aberto): é a diferença de espaçamento entre os dois pedidos do Figma. */}
            <div className={`transition-[margin] duration-300 motion-reduce:transition-none ${expanded ? 'mt-7' : 'mt-2'}`}>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={detailsId}
                onClick={() => setExpanded((current) => !current)}
                className={`flex w-full items-center gap-2 text-xl font-medium ${expanded ? '' : 'border-b border-neutral-400 pb-2'}`}
              >
                Detalhes da entrega
                <img src={expanded ? chevronUp : chevronDown} alt="" className="size-5" />
              </button>

              {/* Anima a altura (grid-rows 0fr -> 1fr); `inert` evita que o botão de copiar escondido receba foco. */}
              <div
                id={detailsId}
                inert={!expanded}
                className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
                  expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                }`}
              >
                <div className="overflow-hidden">
                  {order.trackingCode || steps.length > 0 ? (
                    <TrackingDetails trackingCode={order.trackingCode} steps={steps} />
                  ) : (
                    <p className="mt-2 border-b border-neutral-400 pb-2 text-base font-medium">
                      {order.status === 'CANCELADO' ? 'Este pedido foi cancelado.' : 'O código de rastreio aparece aqui assim que o pedido for enviado.'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <dl className="flex flex-col gap-2">
            <Row label="Frete">{order.shipping > 0 ? formatMoney(order.shipping) : 'Grátis'}</Row>
            {order.discount > 0 && <Row label="Cupom">-{formatMoney(order.discount)}</Row>}
            <div className="flex items-center justify-between text-xl font-semibold text-red-800">
              <dt>{['AGUARDANDO_PAGAMENTO', 'CANCELADO'].includes(order.status) ? 'Total' : 'Total Pago'}</dt>
              <dd>{formatMoney(order.total)}</dd>
            </div>
          </dl>
          {order.status === 'AGUARDANDO_PAGAMENTO' && (
            <Button as={Link} to={`/pagamento-pix?pedido=${order.id}`} className="self-end px-5!">
              Pagar com Pix
            </Button>
          )}
        </div>
      </div>
    </SectionCard>
  )
}
