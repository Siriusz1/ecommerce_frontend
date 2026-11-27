// Adaptadores backend -> front. O back devolve os campos em português e com um modelo mais simples
// (sem variantes, filtros, telefone nem rastreio ainda); estas funções traduzem para a forma que o
// front já consome. Elas não fazem rede — só transformam objetos — e são usadas junto com services/api.js.
//
// Os trechos marcados com TODO(schema) sintetizam o que ainda não existe no back; somem quando o
// ecommerce-data ganhar variantes, atributos de busca, telefone e rastreio.

// ---- Produto ----
// back:  { id, categoriaId, nome, descricao, preco, quantidadeEstoque, ativo, notaMedia, totalAvaliacoes }
// front (admin): { id, name, description, category, filters, photos, rating, reviews, variants }
// A vitrine (Home/Search/ProductPage) usa outra forma (slug, image, gallery, page, type, skinType/hairType):
// a foto vem de GET /api/imagens?produtoId=N e o conteúdo editorial (gallery/page) ainda é do front.
export function toProduct(back) {
  return {
    id: String(back.id),
    name: back.nome,
    description: back.descricao,
    category: String(back.categoriaId),
    rating: back.notaMedia ?? 0,
    reviews: back.totalAvaliacoes ?? 0,
    // TODO(schema): variantes reais (volume, SKU, preço promocional e estoque por volume) ainda não
    // existem. Enquanto isso, uma variante única sintetizada a partir do próprio produto.
    variants: [
      {
        id: back.id,
        volume: null,
        price: back.preco,
        promoPrice: null,
        sku: null,
        stock: back.quantidadeEstoque,
      },
    ],
    photos: [],
    filters: {}, // TODO(schema): atributos de busca (área/pele/cabelo) ainda não existem
  }
}

// ---- Categoria ----
// back: { id, nome }
export function toCategory(back) {
  return { id: String(back.id), name: back.nome, featured: back.featured ?? false }
}

// ---- Usuário ----
// back: { id, nome, email, cpf, administrador, ativo }
export function toUser(back) {
  return {
    id: back.id,
    name: back.nome,
    email: back.email,
    cpf: back.cpf ?? '',
    phone: back.telefone ?? '',
    role: back.administrador ? 'admin' : 'customer',
  }
}

// ---- Endereço ----
// front: { street, number, complement, district, city, uf, cep }
// back:  { logradouro, numero, complemento, bairro, cidade, estado, cep }
export function toAddress(back) {
  return {
    id: back.id,
    street: back.logradouro,
    number: back.numero,
    complement: back.complemento ?? '',
    district: back.bairro,
    city: back.cidade,
    uf: back.estado,
    cep: back.cep,
  }
}

export function fromAddress(front) {
  return {
    cep: front.cep,
    logradouro: front.street,
    numero: front.number,
    complemento: front.complement ?? '',
    bairro: front.district,
    cidade: front.city,
    estado: front.uf,
  }
}

// ---- Carrinho ----
// back: { id, usuarioId, itens: [{ produtoId, nome, quantidade, precoUnitario, subtotal }], total }
export function toCartItem(back) {
  return {
    key: String(back.produtoId),
    product: { id: String(back.produtoId), name: back.nome, price: back.precoUnitario },
    volume: null, // TODO(schema): o carrinho ainda não guarda o volume
    quantity: back.quantidade,
    selected: true, // o back não tem a caixinha de seleção: todos os itens entram
  }
}

export function toCart(back) {
  const items = (back.itens ?? []).map(toCartItem)
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  return { items, subtotal, total: back.total ?? subtotal }
}

// ---- Pedido ----
// back: { id, usuarioId, enderecoId, dataHora, status, valorFrete, desconto, valorTotal,
//         itens: [{ produtoId, nome, quantidade, precoUnitario, subtotal }], pagamento }
// As telas usam três formas de pedido (confirmação do checkout, "Meus pedidos" e Vendas do admin):
// esta é a base; os campos extras (nome/email do cliente em Vendas, timeline em Meus pedidos) vêm depois.
export function toOrderItem(back) {
  return { id: String(back.produtoId), name: back.nome, quantity: back.quantidade, price: back.precoUnitario }
}

export function toOrder(back) {
  const frete = back.valorFrete ?? 0
  const desconto = back.desconto ?? 0
  return {
    id: back.id,
    status: back.status, // 'PAGO' | 'ENVIADO' | 'ENTREGUE' | 'AGUARDANDO_PAGAMENTO' | 'CANCELADO'
    date: back.dataHora,
    items: (back.itens ?? []).map(toOrderItem),
    shipping: frete,
    discount: desconto,
    total: back.valorTotal,
    // total = produtos + frete - desconto  =>  produtos = total - frete + desconto
    productsTotal: back.valorTotal != null ? back.valorTotal - frete + desconto : null,
    payment: back.pagamento ? toPayment(back.pagamento) : null,
    trackingCode: null, // TODO(schema): código de rastreio ainda não existe
  }
}

export function toPayment(back) {
  return { method: back.metodo, status: back.status, value: back.valor, date: back.dataPagamento }
}

// ---- Produto (vitrine) ----
// Devolve o mínimo que a Home precisa para mostrar nome, descrição e preço.
export function toCatalogProduct(back) {
  return {
    id: String(back.id),
    name: back.nome,
    description: back.descricao,
    price: Number(back.preco),
    rating: back.notaMedia ?? 0,
    reviews: back.totalAvaliacoes ?? 0,
  }
}

// ---- Produto (admin, modelo simples) ----
export function toAdminProduct(back) {
  return {
    id: String(back.id),
    name: back.nome,
    description: back.descricao,
    category: String(back.categoriaId),
    price: Number(back.preco),
    stock: back.quantidadeEstoque,
  }
}
