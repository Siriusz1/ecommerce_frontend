import { useSyncExternalStore } from 'react'
import { api } from './api'
import { toAdminProduct, toCategory } from './adapters'

// Painel administrativo ligado ao backend: produtos e categorias vêm da API e cada ação grava no
// banco (e recarrega). Os hooks usam useSyncExternalStore, como antes, para todas as telas abertas
// refletirem a mesma lista.

let state = { products: [], categories: [], orders: [] }
const listeners = new Set()

function update(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useAdminProducts = () => useSyncExternalStore(subscribe, () => state.products)
export const useAdminCategories = () => useSyncExternalStore(subscribe, () => state.categories)
// Vendas (pedidos) não está no escopo do checklist: fica vazio por enquanto.
export const useAdminOrders = () => useSyncExternalStore(subscribe, () => state.orders)

// Busca produtos e categorias (ambas as rotas são públicas).
export async function loadAdmin() {
  const [products, categories] = await Promise.all([api.get('/produtos'), api.get('/categorias')])
  update({ products: products.map(toAdminProduct), categories: categories.map(toCategory) })
}

// ---- Produtos ----

export async function addProduct({ name, description, category, price, stock }) {
  await api.post('/produtos', {
    nome: name,
    descricao: description,
    categoriaId: Number(category),
    preco: price,
    quantidadeEstoque: stock,
  })
  await loadAdmin()
  return { ok: true }
}

export async function updateProduct(productId, changes) {
  const body = {}
  if ('name' in changes) body.nome = changes.name
  if ('description' in changes) body.descricao = changes.description
  if ('category' in changes) body.categoriaId = Number(changes.category)
  if ('price' in changes) body.preco = changes.price
  if ('stock' in changes) body.quantidadeEstoque = changes.stock
  await api.put(`/produtos/${productId}`, body)
  await loadAdmin()
  return { ok: true }
}

export async function deleteProduct(productId) {
  await api.del(`/produtos/${productId}`)
  await loadAdmin()
  return { ok: true }
}

// ---- Categorias ----

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const MAX_FEATURED = 5

export async function addCategory(name) {
  const trimmed = name.trim()
  if (!trimmed) return { ok: false, reason: 'EMPTY' }
  if (state.categories.some((c) => sameName(c.name, trimmed))) return { ok: false, reason: 'DUPLICATE' }
  await api.post('/categorias', { nome: trimmed })
  await loadAdmin()
  return { ok: true }
}

export async function renameCategory(id, name) {
  const trimmed = name.trim()
  if (!trimmed) return { ok: false, reason: 'EMPTY' }
  if (state.categories.some((c) => c.id !== id && sameName(c.name, trimmed))) return { ok: false, reason: 'DUPLICATE' }
  await api.put(`/categorias/${id}`, { nome: trimmed })
  await loadAdmin()
  return { ok: true }
}

export async function toggleCategoryFeatured(id) {
  const category = state.categories.find((c) => c.id === id)
  if (!category) return { ok: false, reason: 'NOT_FOUND' }
  const featuredCount = state.categories.filter((c) => c.featured).length
  if (!category.featured && featuredCount >= MAX_FEATURED) return { ok: false, reason: 'LIMIT' }
  await api.put(`/categorias/${id}`, { featured: !category.featured })
  await loadAdmin()
  return { ok: true }
}

export async function deleteCategory(id) {
  const used = state.products.filter((p) => p.category === id).length
  if (used > 0) return { ok: false, reason: 'IN_USE', count: used }
  await api.del(`/categorias/${id}`)
  await loadAdmin()
  return { ok: true }
}
