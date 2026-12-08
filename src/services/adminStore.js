import { useSyncExternalStore } from 'react'
import { api } from './api'
import { toCategory, toFilterGroup, toOrder, toProduct } from './adapters'

// Dados da loja vindos do backend: catálogo (produtos, categorias e filtros, públicos) e vendas (só administrador). A loja e
// o painel leem a mesma lista pelos hooks; cada ação grava no banco e recarrega, e todas as telas abertas se atualizam.
// Toda ação devolve `{ ok: true, ... }` ou `{ ok: false, reason, message }`.

let state = { status: 'loading', config: {}, products: [], categories: [], filterGroups: [], orders: [], ordersStatus: 'loading' }
const listeners = new Set()

function update(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useCatalogStatus = () => useSyncExternalStore(subscribe, () => state.status) // 'loading' | 'ready' | 'error'
// Informações da loja da tabela `configuracao` (contatos, frete, prazos, textos), todas em texto. Vazio até carregar.
export const useConfig = () => useSyncExternalStore(subscribe, () => state.config)
export const configList = (text) => (text ? text.split('|') : [])
export const useProducts = () => useSyncExternalStore(subscribe, () => state.products)
export const useCategories = () => useSyncExternalStore(subscribe, () => state.categories)
export const useFilterGroups = () => useSyncExternalStore(subscribe, () => state.filterGroups)
export const useSales = () => useSyncExternalStore(subscribe, () => state.orders)
export const useSalesStatus = () => useSyncExternalStore(subscribe, () => state.ordersStatus)

export async function loadCatalog() {
  try {
    const [products, categories, groups, config] = await Promise.all(['/produtos', '/categorias', '/filtros', '/configuracao'].map(api.get))
    const lists = { categories: categories.map(toCategory), filterGroups: groups.map(toFilterGroup) }
    update({
      ...lists,
      config,
      // Produto desativado (excluído, mas com vendas no histórico) não aparece nem na loja nem no painel.
      products: products.filter((product) => product.ativo && product.variantes.length > 0).map((product) => toProduct(product, lists)),
      status: 'ready',
    })
  } catch {
    // Com um catálogo já carregado, uma falha passageira não apaga o que está na tela.
    if (state.status !== 'ready') update({ status: 'error' })
  }
  return state.products
}

export async function loadSales() {
  try {
    update({ orders: (await api.get('/pedidos?todos=true')).map(toOrder), ordersStatus: 'ready' })
  } catch {
    update({ ordersStatus: 'error' })
  }
}

// Executa uma gravação e recarrega a lista afetada. `message` é o erro que o backend devolveu.
async function save(action, reload = loadCatalog) {
  try {
    const result = await action()
    await reload()
    return { ok: true, result }
  } catch (error) {
    return { ok: false, reason: 'ERROR', message: error.status ? error.message : 'Não foi possível falar com o servidor. Tente novamente.' }
  }
}

// ---------- Produtos ----------
// Nome, descrição, categoria, filtros e fotos são do produto; preço, promoção e estoque são de cada volume.

const fromVariant = (variant) => {
  const body = {}
  if ('volume' in variant) body.volume = variant.volume
  if ('price' in variant) body.preco = variant.price
  if ('promoPrice' in variant) body.precoPromocional = variant.promoPrice
  if ('sku' in variant) body.sku = variant.sku
  if ('stock' in variant) body.quantidadeEstoque = variant.stock
  return body
}

// As fotos novas (`file`) sobem antes; as que já estavam no produto mantêm o caminho.
async function fromProduct({ name, description, category, filters, photos, howToUse, ingredients, sustainability }) {
  const images = []
  for (const photo of photos) images.push({ caminho: photo.file ? (await api.post('/imagens/upload', photo.file)).caminho : photo.path })
  return {
    nome: name,
    descricao: description,
    categoriaId: Number(category),
    opcoes: Object.values(filters).flat().map(Number),
    imagens: images,
    modoUso: howToUse,
    ingredientes: ingredients,
    sustentabilidade: sustainability,
  }
}

export const addProduct = ({ variant, ...product }) =>
  save(async () => api.post('/produtos', { ...(await fromProduct(product)), variantes: [fromVariant(variant)] }))

// `variants`: só os volumes alterados, cada um com o `id` e os campos novos.
export const updateProduct = (productId, product, variants = []) =>
  save(async () => {
    await api.put(`/produtos/${productId}`, await fromProduct(product))
    for (const { id, ...changes } of variants) await api.put(`/produtos/${productId}/variantes/${id}`, fromVariant(changes))
  })

export const deleteProduct = (productId) => save(() => api.del(`/produtos/${productId}`))
export const addVariant = (productId, variant) => save(() => api.post(`/produtos/${productId}/variantes`, fromVariant(variant)))
export const deleteVariant = (productId, variantId) => save(() => api.del(`/produtos/${productId}/variantes/${variantId}`))

// Ajuste rápido (estoque e preço na lista): o número muda na hora; vários cliques seguidos no "+" viram uma gravação só.
const pending = new Map()
export function updateVariant(productId, variantId, changes) {
  update({
    products: state.products.map((product) => {
      if (product.id !== productId) return product
      const variants = product.variants.map((variant) => (variant.id === variantId ? { ...variant, ...changes } : variant))
      return { ...product, variants, stock: variants.reduce((sum, variant) => sum + variant.stock, 0) }
    }),
  })
  return new Promise((resolve) => {
    const waiting = pending.get(variantId)
    clearTimeout(waiting?.timer)
    const merged = { ...waiting?.changes, ...changes }
    const callbacks = [...(waiting?.callbacks ?? []), resolve]
    const timer = setTimeout(async () => {
      pending.delete(variantId)
      const result = await save(
        () => api.put(`/produtos/${productId}/variantes/${variantId}`, fromVariant(merged)),
        // Com outro ajuste na fila, recarregar agora traria de volta o valor antigo dele.
        () => pending.size === 0 && loadCatalog(),
      )
      if (!result.ok) await loadCatalog()
      callbacks.forEach((callback) => callback(result))
    }, 400)
    pending.set(variantId, { timer, changes: merged, callbacks })
  })
}

// ---------- Categorias ----------

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

// Nome vazio ou repetido nem chega ao servidor. `others`: a lista com que o nome não pode coincidir.
function checkName(name, others) {
  if (!name.trim()) return { ok: false, reason: 'EMPTY' }
  if (others.some((other) => sameName(other, name))) return { ok: false, reason: 'DUPLICATE' }
  return null
}

// Categorias principais = as do menu do topo da loja (Header). No máximo MAX_FEATURED: marcar mais uma é recusado.
export const MAX_FEATURED = 5

export const addCategory = async (name) =>
  checkName(name, state.categories.map((item) => item.name)) ?? save(() => api.post('/categorias', { nome: name.trim() }))

export const renameCategory = async (id, name) =>
  checkName(name, state.categories.filter((item) => item.id !== id).map((item) => item.name)) ??
  save(() => api.put(`/categorias/${id}`, { nome: name.trim() }))

export async function toggleCategoryFeatured(id) {
  const category = state.categories.find((item) => item.id === id)
  if (!category) return { ok: false, reason: 'NOT_FOUND' }
  if (!category.featured && state.categories.filter((item) => item.featured).length >= MAX_FEATURED) return { ok: false, reason: 'LIMIT' }
  return save(() => api.put(`/categorias/${id}`, { featured: !category.featured }))
}

export const deleteCategory = (id) => save(() => api.del(`/categorias/${id}`))

// ---------- Filtros por característica ----------

export async function addFilterGroup(name) {
  const invalid = checkName(name, state.filterGroups.map((group) => group.name))
  if (invalid) return invalid
  const saved = await save(() => api.post('/filtros', { nome: name.trim() }))
  return saved.ok ? { ok: true, id: String(saved.result.id) } : saved
}

export const renameFilterGroup = async (id, name) =>
  checkName(name, state.filterGroups.filter((group) => group.id !== id).map((group) => group.name)) ??
  save(() => api.put(`/filtros/${id}`, { nome: name.trim() }))

// Excluir um grupo ou uma opção também os tira dos produtos (cascade no banco).
export const deleteFilterGroup = (id) => save(() => api.del(`/filtros/${id}`))

export async function addFilterOption(groupId, label) {
  const group = state.filterGroups.find((item) => item.id === groupId)
  return checkName(label, group.options.map((option) => option.label)) ?? save(() => api.post(`/filtros/${groupId}/opcoes`, { label: label.trim() }))
}

export const deleteFilterOption = (groupId, optionId) => save(() => api.del(`/filtros/${groupId}/opcoes/${optionId}`))

// ---------- Vendas ----------

export const deleteSale = (id) => save(() => api.del(`/pedidos/${id}`), loadSales)
