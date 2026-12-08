import { useState } from 'react'
import { parseMoney } from '../../utils/admin'

// Código do produto gerado a partir do nome e do volume: "Botanica Renewal" + "90 ml" = "BOT-REN-090". Por isso o campo é
// só leitura (Figma). Se o código já existir, o backend acrescenta um número no fim.
function autoSku(name, volume) {
  const words = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.slice(0, 3))
  const digits = volume.replace(/\D/g, '')
  if (words.length === 0 || !digits) return ''
  return [...words, digits.padStart(3, '0')].join('-')
}

// Lê os dois preços digitados. O promocional é opcional e precisa ser menor que o de venda.
export function readPrices(priceText, promoText) {
  const price = parseMoney(priceText)
  const promo = promoText.trim() ? parseMoney(promoText) : null
  const promoError =
    promoText.trim() && (!promo || (price !== null && promo >= price)) ? 'O preço promocional precisa ser menor que o preço de venda.' : undefined
  return { price, promo, promoError }
}

// Estado e validação dos campos de um volume NOVO. `siblings` são os outros volumes do mesmo produto (o volume não pode repetir);
// `productName` gera o código automático.
export function useVariantForm({ siblings = [], productName = '' }) {
  const [volume, setVolume] = useState('')
  const [priceText, setPriceText] = useState('')
  const [promoText, setPromoText] = useState('')
  const [stock, setStock] = useState(0)

  const { price, promo, promoError } = readPrices(priceText, promoText)
  const volumeError = siblings.some((item) => item.volume.trim().toLowerCase() === volume.trim().toLowerCase())
    ? 'Este produto já tem esse volume.'
    : undefined
  const sku = autoSku(productName, volume)
  const valid = Boolean(volume.trim() && !volumeError && price !== null && price > 0 && !promoError)

  return {
    volume,
    setVolume,
    priceText,
    setPriceText,
    promoText,
    setPromoText,
    stock,
    setStock,
    price,
    promo,
    sku,
    volumeError,
    promoError,
    valid,
    data: { volume: volume.trim(), price, promoPrice: promo, sku, stock },
  }
}

