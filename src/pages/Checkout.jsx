import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import receipt from '../assets/icons/checkout/receipt.svg'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import OrderSummary from '../components/cart/OrderSummary'
import AddressSection from '../components/checkout/AddressSection'
import BagSection from '../components/checkout/BagSection'
import PaymentSection, { PIX } from '../components/checkout/PaymentSection'
import TermsBox from '../components/checkout/TermsBox'
import Header from '../components/header/Header'
import SectionHeading from '../components/SectionHeading'
import { useAuth } from '../context/useAuth'
import { useCart } from '../context/useCart'
import { loadCatalog } from '../services/adminStore'
import { addCard, deleteAddress, deleteCard, getAddresses, getCards, placeOrder, saveAddress } from '../services/customer'

// Checkout (/checkout). Esquerda: endereço, pagamento e revisão dos itens; direita: resumo da compra e termos.
// Endereços, cartões, itens e valores são os da conta, no banco. A compra é fechada pelo backend a partir da sacola e só com uma
// sessão válida (ver RequireAuth). Com uma lista vazia o formulário correspondente já abre sozinho.
export default function Checkout() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { ready, busy, selectedItems, selectedCount, subtotal, discount, shipping, total, couponCode, applyCoupon, removeCoupon, setQuantity, refresh } =
    useCart()

  const [addresses, setAddresses] = useState(null) // null = ainda carregando
  const [addressId, setAddressId] = useState(null)
  const [cards, setCards] = useState(null)
  const [payment, setPayment] = useState(null) // id de um cartão, 'pix' ou nenhum ainda
  const [sending, setSending] = useState(false)
  const [error, setError] = useState()

  // Busca os endereços da conta. `preferredId`: o que deve ficar selecionado (o que acabou de ser salvo).
  const refreshAddresses = async (preferredId) => {
    const list = await getAddresses()
    setAddresses(list)
    setAddressId((current) => [preferredId, current].find((id) => list.some((address) => address.id === id)) ?? list[0]?.id ?? null)
  }

  useEffect(() => {
    let cancelled = false
    Promise.all([getAddresses(), getCards()])
      .then(([addressList, cardList]) => {
        if (cancelled) return
        setAddresses(addressList)
        setAddressId(addressList[0]?.id ?? null)
        setCards(cardList)
        setPayment(cardList[0]?.id ?? null)
      })
      .catch((failure) => {
        // 401: o AuthProvider limpa a sessão e o RequireAuth leva ao login, voltando para cá depois.
        if (!cancelled && failure.status !== 401) setError('Não foi possível carregar seus dados. Recarregue a página.')
      })
    return () => {
      cancelled = true
    }
  }, [user.id])

  // Pedido de confirmação em andamento (null = nenhum modal aberto). Excluir endereço, cartão ou item da sacola só
  // acontece depois do "Excluir"/"Remover" do modal.
  const [confirmation, setConfirmation] = useState(null)
  // Ao finalizar, a sacola é esvaziada e a tela navega para a confirmação: sem isto, o "sem itens" abaixo mandaria de
  // volta para a sacola no mesmo instante.
  const [finished, setFinished] = useState(false)

  // Sem itens marcados não há o que pagar (ex.: a página foi aberta direto): volta para a sacola.
  if (finished || !ready) return null
  if (selectedItems.length === 0) return <Navigate to="/sacola" replace />

  const handleSaveAddress = async (address) => {
    const result = await saveAddress(address)
    setError(result.ok ? undefined : result.message)
    if (result.ok) await refreshAddresses(result.id) // o endereço que acabou de ser salvo já fica selecionado
    return result.ok
  }

  const askToConfirm = ({ title, description, note, confirmLabel, action }) =>
    setConfirmation({
      title,
      description,
      note,
      confirmLabel,
      onConfirm: () => {
        setConfirmation(null)
        action()
      },
    })

  const removeAddress = async (id) => {
    const result = await deleteAddress(id)
    setError(result.ok ? undefined : result.message)
    if (result.ok) await refreshAddresses()
  }

  const handleAddCard = async (card) => {
    const result = await addCard(card)
    setError(result.ok ? undefined : result.message)
    if (result.ok) {
      setCards((current) => [...current, result.card])
      setPayment(result.card.id)
    }
    return result.ok
  }

  const removeCard = async (id) => {
    const result = await deleteCard(id)
    setError(result.ok ? undefined : result.message)
    if (!result.ok) return
    setCards((current) => current.filter((card) => card.id !== id))
    if (payment === id) setPayment(null)
  }

  const finish = async () => {
    if (sending || busy) return
    if (!addressId) return setError('Escolha ou cadastre um endereço de entrega.')
    if (!payment) return setError('Escolha uma forma de pagamento.')
    setError(undefined)
    const isPix = payment === PIX
    setSending(true)
    const result = await placeOrder({
      addressId,
      method: isPix ? 'pix' : 'card',
      installments: isPix ? 1 : cards.find((item) => item.id === payment).installments,
      total,
    })
    setSending(false)
    loadCatalog() // o estoque mudou (com a compra, ou por alguém ter comprado antes)
    if (!result.ok) {
      refresh() // mostra os preços e o estoque de agora
      return setError(result.message)
    }
    setFinished(true) // antes do refresh: a sacola vazia mandaria de volta para /sacola
    refresh()
    // PIX ainda precisa ser pago (tela com o código); cartão já sai aprovado.
    navigate(`${isPix ? '/pagamento-pix' : '/pedido-concluido'}?pedido=${result.order.id}`, { replace: true })
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-neutral-700">
      <Header />

      <main className="mx-auto max-w-content pb-16 pt-[105px]">
        <div className="grid grid-cols-[845px_minmax(0,1fr)] items-start gap-x-6">
          <div className="flex flex-col gap-[30px]">
            {addresses && (
            <AddressSection
              addresses={addresses}
              selectedId={addressId}
              onSelect={(id) => {
                setAddressId(id)
                setError(undefined)
              }}
              onSave={handleSaveAddress}
              onRemove={(id) => {
                const address = addresses.find((item) => item.id === id)
                askToConfirm({
                  title: 'Excluir endereço?',
                  description: `O endereço “${address.label}” será excluído da sua conta.`,
                  note: 'Essa ação não pode ser desfeita.',
                  confirmLabel: 'Excluir',
                  action: () => removeAddress(id),
                })
              }}
            />
            )}
            {cards && (
            <PaymentSection
              cards={cards}
              selected={payment}
              onSelect={(id) => {
                setPayment(id)
                setError(undefined)
              }}
              onAddCard={handleAddCard}
              onRemoveCard={(id) => {
                const card = cards.find((item) => item.id === id)
                askToConfirm({
                  title: 'Excluir cartão?',
                  description: `O cartão ${card.brand} final ${card.last4} será excluído.`,
                  note: 'Essa ação não pode ser desfeita.',
                  confirmLabel: 'Excluir',
                  action: () => removeCard(id),
                })
              }}
              onInstallments={(id, installments) =>
                setCards((current) => current.map((card) => (card.id === id ? { ...card, installments } : card)))
              }
              total={total}
            />
            )}
            {/* 17px a mais que o gap das outras seções: é a distância que o Figma deixa até "Sua sacola". */}
            <div className="mt-[17px]">
              <BagSection
                items={selectedItems}
                onQuantityChange={(key, quantity) => {
                  // Diminuir de 1 para 0 (a lixeira do contador) tira o item da sacola: antes, pede confirmação.
                  if (quantity > 0) return setQuantity(key, quantity)
                  const { product, volume } = selectedItems.find((item) => item.key === key)
                  askToConfirm({
                    title: 'Remover da sacola?',
                    description: `“${product.name}” (${volume}) sairá da sua sacola.`,
                    confirmLabel: 'Remover',
                    action: () => setQuantity(key, 0),
                  })
                }}
              />
            </div>
          </div>

          <aside className="flex flex-col gap-[29px]">
            <section aria-labelledby="summary-title" className="flex flex-col gap-3">
              <SectionHeading icon={receipt}>
                <span id="summary-title">Resumo da compra</span>
              </SectionHeading>
              <OrderSummary
                itemCount={selectedCount}
                productsTotal={subtotal}
                shipping={shipping}
                discount={discount}
                couponCode={couponCode}
                total={total}
                onApplyCoupon={applyCoupon}
                onRemoveCoupon={removeCoupon}
              >
                <div className="flex flex-col gap-3">
                  <Button type="button" size="large" onClick={finish} disabled={sending || busy} className="w-full">
                    {sending ? 'Finalizando…' : 'Finalizar compra'}
                  </Button>
                  {/* role="alert": o leitor de tela anuncia o que falta assim que o botão é acionado. */}
                  {error && (
                    <p role="alert" className="text-base font-semibold text-error">
                      {error}
                    </p>
                  )}
                </div>
              </OrderSummary>
            </section>
            <TermsBox />
          </aside>
        </div>
      </main>

      <ConfirmDialog request={confirmation} onCancel={() => setConfirmation(null)} />
    </div>
  )
}
