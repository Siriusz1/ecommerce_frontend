import { isBottle } from '../data/products'
import { effectivePrice } from '../utils/admin'
import { onlyDigits } from '../utils/format'
import { apiUrl } from './api'

// Adaptadores backend -> front. O back devolve os campos em português; estas funções traduzem para a forma que as telas
// consomem. Elas não fazem rede, só transformam objetos.

// ---- Produto ----

// Caminho da foto no banco: um arquivo da API ("/...") ou um endereço completo.
export const photoUrl = (path) => (path.startsWith('/') ? apiUrl(path) : path)

const toVariant = (back) => ({
  id: back.id,
  volume: back.volume,
  price: Number(back.preco),
  promoPrice: back.precoPromocional == null ? null : Number(back.precoPromocional),
  sku: back.sku,
  stock: back.quantidadeEstoque,
})

// Um formato só para a loja e para o painel. `filters`: { idDoGrupo: [idDaOpção] }.
export function toProduct(back, { categories, filterGroups }) {
  const variants = back.variantes.map(toVariant)
  // A vitrine mostra (e o botão da sacola adiciona) o primeiro volume com estoque.
  const main = variants.find((variant) => variant.stock > 0) ?? variants[0]
  // A foto principal vem primeiro.
  const photos = back.imagens
    .toSorted((a, b) => Number(b.principal) - Number(a.principal))
    .map(({ caminho }) => ({ path: caminho, url: photoUrl(caminho) }))
  // O frasco de exemplo é a arte do card; com outras fotos, ele fica fora da galeria.
  const urls = photos.map((photo) => photo.url)
  const gallery = urls.filter((url) => !isBottle(url))
  const category = String(back.categoriaId)
  const categoryName = categories.find((item) => item.id === category)?.name ?? ''

  return {
    id: String(back.id),
    name: back.nome,
    description: back.descricao,
    category,
    categoryName,
    rating: Math.round(back.notaMedia ?? 0),
    reviews: back.totalAvaliacoes ?? 0,
    variants,
    mainVariantId: main?.id,
    volumes: variants.map((variant) => variant.volume),
    price: main ? effectivePrice(main) : Number(back.preco),
    stock: variants.reduce((sum, variant) => sum + variant.stock, 0),
    photos,
    image: urls[0],
    gallery: gallery.length > 0 ? gallery : urls,
    filters: Object.fromEntries(
      filterGroups
        .map((group) => [group.id, group.options.map((option) => option.id).filter((id) => back.opcoes.includes(Number(id)))])
        .filter(([, ids]) => ids.length > 0),
    ),
    howToUse: back.modoUso ?? '',
    ingredients: back.ingredientes ?? '',
    sustainability: back.sustentabilidade ?? '',
  }
}

// ---- Categoria e filtros ----
export const toCategory = (back) => ({ id: String(back.id), name: back.nome, featured: back.featured ?? false })

export const toFilterGroup = (back) => ({
  id: String(back.id),
  name: back.nome,
  options: (back.opcoes ?? []).map((option) => ({ id: String(option.id), label: option.label })),
})

// ---- Usuário ----
export function toUser(back) {
  return {
    id: back.id,
    name: back.nome,
    email: back.email,
    cpf: back.cpf ?? '',
    phone: onlyDigits(back.telefone ?? ''),
    role: back.administrador ? 'admin' : 'customer',
  }
}

// ---- Endereço ----
// O banco não guarda um apelido: o principal vira "Endereço principal" e os demais são numerados.
export const toAddresses = (list) =>
  list.map((back, index) => ({
    id: back.id,
    label: back.principal ? 'Endereço principal' : `Endereço ${index + 1}`,
    street: back.logradouro,
    number: back.numero,
    complement: back.complemento ?? '',
    district: back.bairro,
    city: back.cidade,
    uf: back.estado,
    cep: back.cep,
  }))

export const fromAddress = (front) => ({
  cep: front.cep,
  logradouro: front.street,
  numero: front.number,
  complemento: front.complement ?? '',
  bairro: front.district,
  cidade: front.city,
  estado: front.uf,
})

// ---- Pedido ----
const PAYMENT_LABELS = { PIX: 'Pix', CARTAO_CREDITO: 'Cartão de crédito', BOLETO: 'Boleto' }
// Situações do painel: um pedido enviado ou entregue também já foi pago.
const SALE_STATUS = { PAGO: 'pago', ENVIADO: 'pago', ENTREGUE: 'pago', AGUARDANDO_PAGAMENTO: 'aguardando', CANCELADO: 'cancelado' }

export function toOrder(back) {
  return {
    id: back.id,
    status: back.status,
    saleStatus: SALE_STATUS[back.status] ?? 'aguardando',
    date: new Date(back.dataHora).getTime(),
    customer: { id: back.usuarioId, name: back.clienteNome ?? '', email: back.clienteEmail ?? '' },
    method: back.pagamento?.metodo ?? null,
    installments: back.pagamento?.parcelas ?? 1,
    pixCode: back.pagamento?.pixCodigo ?? null,
    pixExpiresAt: back.pagamento?.expiraEm ? new Date(back.pagamento.expiraEm).getTime() : 0,
    address: back.endereco ? toAddresses([back.endereco])[0] : null,
    couponCode: back.cupomCodigo ?? null,
    deliveryDate: back.previsaoEntrega ? new Date(`${back.previsaoEntrega}T12:00:00`).getTime() : null,
    payment: back.pagamento ? (PAYMENT_LABELS[back.pagamento.metodo] ?? back.pagamento.metodo) : '—',
    items: back.itens.map((item) => ({
      id: String(item.produtoId),
      name: item.nome,
      volume: item.volume,
      quantity: item.quantidade,
      price: Number(item.precoUnitario),
    })),
    shipping: Number(back.valorFrete ?? 0),
    discount: Number(back.desconto ?? 0),
    total: Number(back.valorTotal),
    trackingCode: back.codigoRastreio ?? null,
    events: (back.eventos ?? []).map((event) => ({
      status: event.etapa,
      title: event.titulo,
      place: event.local,
      date: new Date(event.data).getTime(),
    })),
  }
}
