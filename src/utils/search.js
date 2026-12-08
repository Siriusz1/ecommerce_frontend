// 18 fecha as linhas tanto na grade de 3 colunas (filtros ocultos) quanto na de 2 (filtros à mostra).
export const PAGE_SIZE = 18

// As opções do Figma, na ordem dele. "Mais recente" = o fim do catálogo primeiro (os itens novos entram no fim da lista).
export const SORTS = [
  { value: 'relevancia', label: 'Relevância' },
  { value: 'recente', label: 'Mais recente' },
  { value: 'maior-preco', label: 'Maior preço' },
  { value: 'menor-preco', label: 'Menor preço' },
]

// Notas do filtro "Avaliação" (Figma: de 5 a 1 estrela). Marcar várias soma os resultados (ex.: 5 e 4 estrelas).
export const RATINGS = [5, 4, 3, 2, 1]

// Sem acento e em minúsculas: "hidratação" encontra "Hidratacao" e vice-versa.
const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

// Tudo na tela vem do endereço (/busca?q=...&tipo=Limpeza&filtro=2&estrelas=5...): recarregar, voltar e compartilhar o link
// mantêm a busca. Esta função traduz os parâmetros em filtros, ignorando valores que não existem mais no catálogo.
//   types: nomes das categorias; options: { idDoGrupo: [idDaOpção] } dos "filtros por característica" do painel.
export function readFilters(params, { categories, filterGroups }) {
  const sort = params.get('ordem')
  const chosen = params.getAll('filtro')
  return {
    query: (params.get('q') ?? '').trim(),
    types: categories.map((category) => category.name).filter((name) => params.getAll('tipo').includes(name)),
    options: Object.fromEntries(
      visibleGroups(filterGroups, chosen)
        .map((group) => [group.id, group.options.map((option) => option.id).filter((id) => chosen.includes(id))])
        .filter(([, ids]) => ids.length > 0),
    ),
    ratings: RATINGS.filter((stars) => params.getAll('estrelas').includes(String(stars))),
    sort: SORTS.some((option) => option.value === sort) ? sort : SORTS[0].value,
    page: Math.max(1, Math.floor(Number(params.get('pagina')) || 1)),
  }
}

// "Tipo de cabelo" só aparece (e só filtra) com a opção Cabelo marcada em outro grupo. Grupo sem opções não aparece.
export function visibleGroups(groups, chosen) {
  const hairChosen = groups.some((group) => group.options.some((option) => /^cabelos?$/i.test(option.label) && chosen.includes(option.id)))
  return groups.filter((group) => group.options.length > 0 && (hairChosen || !/cabelo/i.test(group.name)))
}

export const selectedOptions = (filters) => Object.values(filters.options).flat()

// Quantos filtros estão marcados (o botão "Mostrar filtros" mostra esse número quando o painel está fechado).
export const activeFilterCount = (filters) => filters.types.length + selectedOptions(filters).length + filters.ratings.length

// Aplica `changes` (ex.: { tipo: ['Limpeza'], estrelas: [5], filtro: null }) sobre os parâmetros atuais.
// `null`/vazio remove o parâmetro, e qualquer mudança volta para a página 1 (a menos que `pagina` venha junto).
export function buildParams(current, changes) {
  const next = new URLSearchParams(current)
  if (!('pagina' in changes)) next.delete('pagina')
  for (const [key, value] of Object.entries(changes)) {
    next.delete(key)
    const values = Array.isArray(value) ? value : [value]
    for (const item of values) {
      if (item !== null && item !== undefined && item !== '') next.append(key, String(item))
    }
  }
  return next
}

export function searchProducts(products, filters) {
  // Plural simples: "hidratantes" também encontra "hidratante".
  const terms = normalize(filters.query)
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => (term.length > 3 ? term.replace(/s$/, '') : term))

  const matches = products.filter((product) => {
    // Cada palavra digitada precisa aparecer no nome, na descrição, na categoria ou nos volumes.
    const haystack = normalize([product.name, product.description, product.categoryName, ...product.volumes].join(' '))
    if (!terms.every((term) => haystack.includes(term))) return false
    if (filters.types.length > 0 && !filters.types.includes(product.categoryName)) return false
    // Opções do mesmo grupo somam (Seca ou Mista); grupos diferentes restringem (Rosto e Seca).
    if (!Object.entries(filters.options).every(([groupId, ids]) => ids.some((id) => product.filters[groupId]?.includes(id)))) return false
    return filters.ratings.length === 0 || filters.ratings.includes(product.rating)
  })

  // O JS mantém a ordem original em empates: "Relevância" é a ordem do catálogo.
  if (filters.sort === 'recente') return matches.toReversed()
  if (filters.sort === 'menor-preco') return matches.toSorted((a, b) => a.price - b.price)
  if (filters.sort === 'maior-preco') return matches.toSorted((a, b) => b.price - a.price)
  return matches
}

// Números que a paginação mostra (Figma): na 1ª página, "1 2 3 ... 50"; nas demais, a primeira, a atual, a SEGUINTE e a
// última, com reticências (null) em todo buraco: "1 ... 3 4 ... 50". Na página 2 isso dá "1 2 3 ... 50"; perto do fim,
// "1 ... 49 50". Com poucas páginas o mesmo padrão vale (sem buracos, não há reticências).
export function pageNumbers(current, total) {
  const wanted = new Set(current === 1 ? [1, 2, 3, total] : [1, current, current + 1, total])
  const pages = [...wanted].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  return pages.flatMap((page, index) => (index > 0 && page - pages[index - 1] > 1 ? [null, page] : [page]))
}
