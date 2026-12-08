// Regras da vitrine sobre os produtos que vêm do banco (services/adminStore.js).

// O frasco de exemplo (arte com fundo transparente, servida pela API) ganha sombras próprias no card; as demais fotos
// preenchem o espaço. Ver ProductPicture e ProductThumb.
export const isBottle = (image) => Boolean(image?.endsWith('/imagens/produtos/frasco.png'))

// ---- Vitrines da Home ----
// O banco não marca "lançamento" nem "kit": as vitrines são montadas a partir dos produtos em estoque.
const isKit = (product) => /\bkit\b|\bduo\b/i.test(`${product.name} ${product.volumes.join(' ')}`)
const SHELF_SIZE = 6

export function buildShelves(products) {
  const available = products.filter((product) => product.stock > 0)
  const singles = available.filter((product) => !isKit(product))
  const kits = available.filter(isKit)
  const sunscreen = singles.find((product) => /fps|protetor/i.test(product.name))
  const moisturizer = singles.find((product) => product !== sunscreen && /hidrat/i.test(product.name))

  // "Sua rotina": um produto de cada categoria por vez (limpeza, tratamento, hidratação...).
  const byCategory = Object.values(Object.groupBy(singles, (product) => product.category))
  const routine = Array.from({ length: SHELF_SIZE }, (_, round) => byCategory.map((list) => list[round])).flat().filter(Boolean)

  return {
    launches: available.toReversed().slice(0, SHELF_SIZE),
    // Com menos de 3 kits cadastrados, a fileira se completa com produtos da mesma categoria, que combinam com eles.
    kits: [...kits, ...(kits.length > 0 && kits.length < 3 ? singles.filter((product) => product.category === kits[0].category) : [])].slice(0, Math.max(3, kits.length)),
    duo: sunscreen && moisturizer ? [sunscreen, moisturizer] : [],
    routine: routine.slice(0, SHELF_SIZE),
  }
}
