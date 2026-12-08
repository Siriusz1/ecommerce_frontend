import { api, ApiError } from './api'
import { fromAddress, toAddresses, toOrder } from './adapters'

// Dados do cliente logado no backend: endereços, cartões, pedidos e a compra.

const failure = (error) => ({
  ok: false,
  message: error instanceof ApiError && error.status < 500 ? error.message : 'Não foi possível concluir. Tente novamente em instantes.',
})

export const getAddresses = async () => toAddresses(await api.get('/enderecos'))

export async function saveAddress(address) {
  try {
    const body = fromAddress(address)
    const saved = address.id ? await api.put(`/enderecos/${address.id}`, body) : await api.post('/enderecos', body)
    return { ok: true, id: saved.id }
  } catch (error) {
    return failure(error)
  }
}

export async function deleteAddress(id) {
  try {
    await api.del(`/enderecos/${id}`)
    return { ok: true }
  } catch (error) {
    // Um pedido aponta para o endereço de entrega dele: o banco não deixa apagar.
    if (error instanceof ApiError && error.status >= 500) return { ok: false, message: 'Este endereço já foi usado em um pedido e não pode ser excluído.' }
    return failure(error)
  }
}

// ---- Cartões: só bandeira, final, titular e validade. O número e o código de segurança não saem do formulário.
const toCard = (back) => ({ id: back.id, brand: back.bandeira, last4: back.ultimosDigitos, holder: back.titular, expiry: back.validade, installments: 1 })

export const getCards = async () => (await api.get('/cartoes')).map(toCard)

export async function addCard({ brand, last4, holder, expiry }) {
  try {
    return { ok: true, card: toCard(await api.post('/cartoes', { bandeira: brand, ultimosDigitos: last4, titular: holder, validade: expiry })) }
  } catch (error) {
    return failure(error)
  }
}

export async function deleteCard(id) {
  try {
    await api.del(`/cartoes/${id}`)
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

// ---- Avaliações do produto (públicas)
export async function getReviews(productId) {
  try {
    return (await api.get(`/avaliacoes?produtoId=${productId}`)).map((back) => ({
      id: back.usuarioId,
      rating: back.nota,
      title: back.descricao,
      text: back.comentario,
      author: back.autor,
      date: new Date(`${back.data}T12:00:00`).getTime(),
    }))
  } catch {
    return []
  }
}

// ---- Pedidos
export const getOrders = async () => (await api.get('/pedidos')).map(toOrder)
export const getOrder = async (id) => toOrder(await api.get(`/pedidos/${id}`))

const orderAction = async (path, body) => {
  try {
    return { ok: true, order: toOrder(await api.post(path, body)) }
  } catch (error) {
    return failure(error)
  }
}

// Compra o que está marcado na sacola do banco, para o usuário da sessão. `total` é o valor que a pessoa viu: se mudou, o
// backend recusa em vez de cobrar outro.
export const placeOrder = ({ addressId, method, installments, total }) =>
  orderAction('/pedidos/checkout', {
    enderecoId: addressId,
    metodoPagamento: method === 'pix' ? 'PIX' : 'CARTAO_CREDITO',
    parcelas: installments,
    totalEsperado: total,
  })

export const renewPix = (id) => orderAction(`/pedidos/${id}/pix`)
// Simula o aviso do banco: o pagamento não é de verdade.
export const confirmPix = (id) => orderAction(`/pedidos/${id}/pagamento`)
