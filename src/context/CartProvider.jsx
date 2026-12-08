import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadCatalog, useCatalogStatus, useProducts } from '../services/adminStore'
import { api } from '../services/api'
import { effectivePrice } from '../utils/admin'
import { CartContext } from './cartContext'
import { useAuth } from './useAuth'

// A sacola de quem está logado fica no banco (/api/carrinho): itens, marcação, cupom e valores vêm sempre de lá, e é dela que
// o backend fecha a compra. O visitante ainda não tem conta no banco: guardamos no navegador só QUAIS volumes ele escolheu
// (nome, preço e estoque vêm do catálogo) e, ao entrar, eles vão para a sacola da conta.
const STORAGE_KEY = 'fysikos:cart:v3'
const EMPTY = { itens: [], cupom: null, subtotal: 0, desconto: 0, frete: 0, total: 0 }

function readGuestLines() {
  try {
    return (JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []).filter((line) => line.quantity > 0)
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const { user, ready: authReady } = useAuth()
  const userId = user?.id ?? null
  const products = useProducts()
  const catalogStatus = useCatalogStatus()
  const [guestLines, setGuestLines] = useState(readGuestLines) // [{ variantId, quantity, selected }]
  const [server, setServer] = useState(null) // resposta de /api/carrinho; null = ainda não carregou
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  const guestRef = useRef(guestLines)
  useEffect(() => {
    guestRef.current = guestLines
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(guestLines))
    } catch {
      // sem storage (aba anônima): a sacola do visitante vive só com a página aberta
    }
  }, [guestLines])

  // As gravações vão uma de cada vez. Só a resposta da última entra na tela: as do meio trariam valores já ultrapassados.
  const queue = useRef(Promise.resolve())
  const pending = useRef(0)
  const owner = useRef(null)
  const send = useCallback((request) => {
    const forUser = owner.current
    pending.current += 1
    setBusy(true)
    const result = queue.current.then(async () => {
      let answer
      try {
        answer = { ok: true, cart: await request() }
      } catch (error) {
        answer = { ok: false, status: error.status, message: error.status ? error.message : 'Não foi possível falar com o servidor.' }
      }
      pending.current -= 1
      if (pending.current > 0) return answer
      // Deu errado: volta a mostrar o que está mesmo no banco.
      const cart = answer.cart ?? (await api.get('/carrinho').catch(() => null))
      if (pending.current === 0 && owner.current === forUser) {
        if (cart) setServer(cart)
        setFailed(!cart)
        setBusy(false)
      }
      return answer
    })
    queue.current = result
    return result
  }, [])

  useEffect(() => {
    owner.current = userId
    if (!userId) return
    // Tira os itens do visitante ANTES de enviar: se o efeito rodar duas vezes, eles não entram em dobro.
    const lines = guestRef.current
    guestRef.current = []
    queueMicrotask(() => setGuestLines([]))
    for (const line of lines) {
      send(() => api.post('/carrinho/itens', { varianteId: line.variantId, quantidade: line.quantity })).then((answer) => {
        // Sem conexão: devolve o item para tentar na próxima vez. Volume que não existe mais (400) é descartado.
        if (!answer.ok && answer.status !== 400) setGuestLines((current) => [...current, line])
      })
    }
    send(() => api.get('/carrinho'))
    return () => {
      owner.current = null
      setServer(null)
    }
  }, [userId, send])

  const value = useMemo(() => {
    const cart = server ?? EMPTY
    const findVariant = (variantId) => {
      const product = products.find((item) => item.variants.some((variant) => variant.id === variantId))
      return product && { product, variant: product.variants.find((variant) => variant.id === variantId) }
    }

    // Cada linha: { key, product, variant, volume, quantity, selected, overStock }. `overStock` = pediu mais do que há.
    const items = userId
      ? cart.itens.map((line) => ({
          key: line.varianteId,
          // Foto e descrição são do catálogo; nome e preço, os da sacola.
          product: { ...findVariant(line.varianteId)?.product, id: String(line.produtoId), name: line.nome, price: line.precoUnitario },
          variant: { id: line.varianteId, stock: line.estoque },
          volume: line.volume,
          quantity: line.quantidade,
          selected: line.selecionado,
          overStock: line.quantidade > line.estoque,
        }))
      : guestLines.flatMap((line) => {
          const found = findVariant(line.variantId)
          if (!found) return []
          const { product, variant } = found
          return [{ key: variant.id, product: { ...product, price: effectivePrice(variant) }, variant, volume: variant.volume, quantity: line.quantity, selected: line.selected, overStock: line.quantity > variant.stock }]
        })
    const selectedItems = items.filter((item) => item.selected)
    const guestSubtotal = Math.round(selectedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0) * 100) / 100

    const patchGuest = (variantId, changes) =>
      setGuestLines((current) => current.map((line) => (line.variantId === variantId ? { ...line, ...changes } : line)).filter((line) => line.quantity > 0))
    // A linha muda na tela na hora; os valores chegam com a resposta do banco.
    const patchServer = (variantId, changes) => {
      setServer((current) => current && { ...current, itens: current.itens.map((line) => (line.varianteId === variantId ? { ...line, ...changes } : line)).filter((line) => line.quantidade > 0) })
      return send(() => api.put(`/carrinho/itens/${variantId}`, changes))
    }

    return {
      ready: authReady && catalogStatus !== 'loading' && (!userId || server !== null),
      failed: Boolean(userId) && failed,
      busy: Boolean(userId) && busy, // gravando: os valores da tela ainda podem mudar
      items,
      selectedItems,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      selectedCount: selectedItems.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: userId ? cart.subtotal : guestSubtotal,
      discount: userId ? cart.desconto : 0,
      shipping: cart.frete,
      total: cart.total,
      couponCode: userId ? (cart.cupom?.codigo ?? null) : null,

      // Adicionar o mesmo volume de novo soma a quantidade. Os cards adicionam 1 unidade do volume principal; a tela de
      // produto informa a quantidade e o volume escolhido.
      addItem: (product, quantity = 1, variantId = product.mainVariantId) => {
        if (userId) return send(() => api.post('/carrinho/itens', { varianteId: variantId, quantidade: quantity }))
        setGuestLines((current) =>
          current.some((line) => line.variantId === variantId)
            ? current.map((line) => (line.variantId === variantId ? { ...line, quantity: line.quantity + quantity, selected: true } : line))
            : [...current, { variantId, quantity, selected: true }],
        )
      },
      // Chegar a 0 remove a linha (é o que a lixeira do contador faz quando a quantidade é 1).
      setQuantity: (key, quantity) => (userId ? patchServer(key, { quantidade: quantity }) : patchGuest(key, { quantity })),
      toggleSelected: (key) => {
        const selected = !items.find((item) => item.key === key).selected
        return userId ? patchServer(key, { selecionado: selected }) : patchGuest(key, { selected })
      },

      // Busca o estado atual e diz se há estoque para tudo o que está marcado.
      checkStock: async () => {
        if (userId) {
          const { cart: fresh } = await send(() => api.get('/carrinho'))
          return Boolean(fresh) && fresh.itens.every((line) => !line.selecionado || line.quantidade <= line.estoque)
        }
        const stock = new Map((await loadCatalog()).flatMap((product) => product.variants.map((variant) => [variant.id, variant.stock])))
        return selectedItems.every((item) => item.quantity <= (stock.get(item.key) ?? 0))
      },
      refresh: () => send(() => api.get('/carrinho')),

      // { ok: true } | { ok: false, message }
      applyCoupon: async (code) => {
        if (!code.trim()) return { ok: false, message: 'Digite o código do cupom.' }
        if (!userId) return { ok: false, message: 'Entre na sua conta para usar um cupom.' }
        return send(() => api.put('/carrinho/cupom', { codigo: code }))
      },
      removeCoupon: () => send(() => api.del('/carrinho/cupom')),
    }
  }, [userId, authReady, catalogStatus, server, failed, busy, guestLines, products, send])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
