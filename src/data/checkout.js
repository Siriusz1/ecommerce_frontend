// Formatos de endereço usados no checkout.

// "Rua Paula Ney, 700, 1502 - Aldeota - Fortaleza, CE - CEP: 60140-200"
export function formatAddress({ street, number, complement, district, city, uf, cep }) {
  const line = [street, number, complement].filter(Boolean).join(', ')
  return `${line} - ${district} - ${city}, ${uf} - CEP: ${cep}`
}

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
