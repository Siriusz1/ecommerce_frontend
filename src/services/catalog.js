import { api } from './api'
import { toCatalogProduct } from './adapters'

// Catálogo da vitrine: produtos vindos do backend (a Home mostra nome, descrição e preço).
export async function getProducts() {
  const products = await api.get('/produtos')
  return products.map(toCatalogProduct)
}
