// Constantes do checkout. Os endereços e cartões "salvos" de cada conta ficam em services/checkoutData.js (uma conta nova
// começa sem nenhum).

// Frete igual ao do backend (CheckoutService): R$ 15,00, grátis a partir de R$ 80,00 de subtotal.
export const SHIPPING_PRICE = 15
export const FREE_SHIPPING_MIN = 80
export const DELIVERY_DAYS = 5 // a entrega prevista é sempre daqui a 5 dias

// Frete do subtotal: grátis quando alcança FREE_SHIPPING_MIN; senão, o valor fixo.
export function shippingFor(subtotal) {
  return subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_PRICE
}

// "Rua Paula Ney, 700, 1502 - Aldeota - Fortaleza, CE - CEP: 60140-200"
export function formatAddress({ street, number, complement, district, city, uf, cep }) {
  const line = [street, number, complement].filter(Boolean).join(', ')
  return `${line} - ${district} - ${city}, ${uf} - CEP: ${cep}`
}

// Parcelamento: 1x é "Preço à vista"; as demais são sem juros.
export const INSTALLMENT_OPTIONS = [1, 2, 3, 4, 5, 6]

// "Rua Paula Ney, 700, 1502 - Aldeota, Fortaleza - CE, CEP 60140-200" (tela do PIX)
export function formatDeliveryAddress({ street, number, complement, district, city, uf, cep }) {
  const line = [street, number, complement].filter(Boolean).join(', ')
  return `${line} - ${district}, ${city} - ${uf}, CEP ${cep}`
}

// "Rua Paula Ney, 700, 1502 - Aldeota, Fortaleza - CE" (confirmação do pedido, sem o CEP)
export function formatShortAddress({ street, number, complement, district, city, uf }) {
  const line = [street, number, complement].filter(Boolean).join(', ')
  return `${line} - ${district}, ${city} - ${uf}`
}
