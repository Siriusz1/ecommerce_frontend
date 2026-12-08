import { useNavigate } from 'react-router'
import bagTitle from '../assets/icons/checkout/bag-title.svg'
import receipt from '../assets/icons/checkout/receipt.svg'
import Breadcrumb from '../components/Breadcrumb'
import emptyBag from '../assets/icons/empty-bag.svg'
import Button from '../components/Button'
import CartItemRow from '../components/cart/CartItemRow'
import OrderSummary from '../components/cart/OrderSummary'
import EmptyState from '../components/EmptyState'
import SectionHeading from '../components/SectionHeading'
import Header from '../components/header/Header'
import { useAuth } from '../context/useAuth'
import { useCart } from '../context/useCart'
import { isAdminAccount } from '../services/auth'

// Tela de sacola (/sacola). Duas colunas: à esquerda a lista de itens (845px); à direita o resumo da compra (411px).
// O "(3)" do título e o "Produtos (3)" do resumo contam unidades: o resumo só conta as linhas marcadas.
export default function Cart() {
  const navigate = useNavigate()
  const { ready, failed, checkStock, items, selectedItems, count, selectedCount, subtotal, discount, couponCode, setQuantity, toggleSelected, applyCoupon, removeCoupon } =
    useCart()
  const { user } = useAuth()
  // A conta de administrador vai até a sacola (pode montá-la), mas não compra: daqui em diante só clientes.
  const isAdmin = isAdminAccount(user)
  const outOfStock = selectedItems.some((item) => item.overStock)
  const cannotCheckout = selectedCount === 0 || isAdmin || outOfStock

  // O estoque é conferido de novo no clique: alguém pode ter comprado a última unidade com esta tela aberta. Sem sessão, o
  // /checkout leva ao login e volta para lá.
  const goToCheckout = async () => {
    if (await checkStock()) navigate('/checkout')
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-neutral-700">
      <Header />

      {/* pt-[92px]: a trilha começa 20px abaixo da navbar fixa; o conteúdo vem 12px depois dela (y=124). */}
      <main className="mx-auto max-w-content pb-16 pt-[92px]">
        <Breadcrumb className="mb-3" items={[{ label: 'Página Inicial', to: '/' }, { label: 'Sua sacola' }]} />

        {failed && (
          <p role="alert" className="mb-4 text-base font-semibold text-error">
            Não foi possível carregar sua sacola. Recarregue a página.
          </p>
        )}
        {items.length === 0 ? (
          // Enquanto carrega não dá para saber se a sacola está mesmo vazia.
          ready && (
            <div className="flex flex-col gap-[38px]">
              <SectionHeading icon={bagTitle}>Sua sacola (0)</SectionHeading>
              <EmptyState icon={emptyBag} title="Sua sacola está vazia" className="py-[88px]">
                Explore nossos produtos e adicione seus favoritos à sacola para continuar.
              </EmptyState>
            </div>
          )
        ) : (
        <div className="grid grid-cols-[845px_minmax(0,1fr)] items-start gap-x-6">
          <section aria-labelledby="bag-title" className="flex flex-col gap-3">
            <SectionHeading icon={bagTitle}>
              <span id="bag-title">Sua sacola({count})</span>
            </SectionHeading>

            {outOfStock && (
              <div role="alert" className="flex flex-col gap-1 rounded-card border border-l-4 border-danger-border bg-danger-bg px-5 py-3.5">
                <p className="text-base font-bold text-link">Alguns itens não têm estoque suficiente</p>
                <p className="max-w-[780px] text-sm text-red-300">
                  Ajuste as quantidades destacadas para finalizar a compra. O estoque é conferido novamente ao clicar em “Finalizar compra”.
                </p>
              </div>
            )}
            <ul className="flex flex-col">
              {items.map((item) => (
                <CartItemRow
                  key={item.key}
                  item={item}
                  onToggle={() => toggleSelected(item.key)}
                  onQuantityChange={(quantity) => setQuantity(item.key, quantity)}
                />
              ))}
            </ul>
          </section>

          <aside aria-labelledby="summary-title" className="flex flex-col gap-3">
            <SectionHeading icon={receipt}>
              <span id="summary-title">Resumo da compra</span>
            </SectionHeading>
            <OrderSummary
              itemCount={selectedCount}
              productsTotal={subtotal}
              discount={discount}
              couponCode={couponCode}
              total={subtotal - discount}
              onApplyCoupon={applyCoupon}
              onRemoveCoupon={removeCoupon}
            >
              {/* Sem nada marcado (ou numa conta de administrador) não há compra: o botão fica cinza, como o "Disable" do botão-base. */}
              <div className="flex flex-col gap-3">
                <Button size="large" disabled={cannotCheckout} onClick={goToCheckout} className="w-full">
                  Finalizar compra
                </Button>
                {isAdmin && (
                  <p role="status" className="text-base font-semibold text-red-300">
                    Contas de administrador não finalizam compras. Entre com uma conta de cliente para comprar.
                  </p>
                )}
              </div>
            </OrderSummary>
          </aside>
        </div>
        )}
      </main>
    </div>
  )
}
