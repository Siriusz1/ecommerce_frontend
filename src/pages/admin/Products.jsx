import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import plusIcon from '../../assets/icons/admin/plus.svg'
import plusWhite from '../../assets/icons/admin/plus-white-sm.svg'
import collapsedIcon from '../../assets/icons/admin/row-collapsed.svg'
import expandedIcon from '../../assets/icons/admin/row-expanded.svg'
import statOut from '../../assets/icons/admin/stat-out.svg'
import statProducts from '../../assets/icons/admin/stat-products.svg'
import statUnits from '../../assets/icons/admin/stat-units.svg'
import ActionMenu from '../../components/ActionMenu'
import { Field, SearchInput, Select } from '../../components/admin/AdminField'
import AdminPagination from '../../components/admin/AdminPagination'
import PageTitle from '../../components/admin/PageTitle'
import StatCard from '../../components/admin/StatCard'
import StatusChip from '../../components/admin/StatusChip'
import StockStepper from '../../components/admin/StockStepper'
import Button from '../../components/Button'
import ConfirmDialog from '../../components/ConfirmDialog'
import ProductThumb from '../../components/profile/ProductThumb'
import { deleteProduct, deleteVariant, updateVariant, useCatalogStatus, useCategories, useProducts } from '../../services/adminStore'
import { effectivePrice } from '../../utils/admin'
import { formatMoney } from '../../utils/format'

// Barra de filtros: sem preenchimento, só a borda, como no Figma. O `!` vence o fundo branco padrão.
const FILTER_FILL = 'bg-transparent!'
// Colunas dos volumes de um produto aberto: volume, código, preço, estoque, situação e ações.
const GRID = 'grid grid-cols-[145px_235px_124px_191px_191px_minmax(0,1fr)] items-center px-6'
const UNDO_NOTE = 'Essa ação não pode ser desfeita.'

// Busca sem acento, sem maiúsculas e sem espaços: "Botânica Renewal 60ml" encontra o volume "60 ml" da "Botanica Renewal".
const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '')

// Produtos (/admin/produtos): indicadores, busca, filtro de categoria e a tabela. Cada produto abre e mostra os volumes dele
// (código, preço, estoque e situação). O estoque se ajusta ali mesmo; o resto, no menu "•••" do volume.
export default function Products() {
  const navigate = useNavigate()
  const products = useProducts()
  const categories = useCategories()
  const status = useCatalogStatus()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [onlySoldOut, setOnlySoldOut] = useState(false) // ligado pelo cartão "Sem estoque"
  const [expanded, setExpanded] = useState(() => new Set())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [confirmation, setConfirmation] = useState(null)
  const [error, setError] = useState()

  const totalUnits = products.reduce((sum, product) => sum + product.stock, 0)
  const soldOut = products.filter((product) => product.stock === 0).length

  const term = normalize(query)
  // Quando a busca acerta um volume específico (e não o nome do produto), o produto já abre mostrando só esse volume.
  const rows = products
    .filter((product) => (category === 'all' || product.category === category) && (!onlySoldOut || product.stock === 0))
    .map((product) => {
      if (!term) return { product, variants: product.variants, autoOpen: false }
      if (normalize(product.name).includes(term)) return { product, variants: product.variants, autoOpen: false }
      const matching = product.variants.filter((variant) => normalize(`${product.name}${variant.volume}|${variant.sku ?? ''}`).includes(term))
      return matching.length > 0 ? { product, variants: matching, autoOpen: true } : null
    })
    .filter(Boolean)

  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, pages)
  const visible = rows.slice((current - 1) * pageSize, current * pageSize)

  const toggle = (id) =>
    setExpanded((set) => {
      const next = new Set(set)
      if (!next.delete(id)) next.add(id)
      return next
    })

  const run = async (action) => {
    const result = await action
    setError(result.ok ? undefined : result.message)
  }
  const ask = ({ action, ...request }) =>
    setConfirmation({
      ...request,
      note: UNDO_NOTE,
      onConfirm: () => {
        setConfirmation(null)
        run(action())
      },
    })
  const askToDeleteVariant = (product, variant) =>
    ask({
      title: 'Excluir volume?',
      description: `O volume ${variant.volume} de “${product.name}” será excluído.`,
      confirmLabel: 'Excluir volume',
      action: () => deleteVariant(product.id, variant.id),
    })
  const askToDeleteProduct = (product) =>
    ask({
      title: 'Excluir produto?',
      description: `“${product.name}” e ${product.variants.length === 1 ? 'o volume dele' : `os ${product.variants.length} volumes dele`} saem da loja e do painel.`,
      confirmLabel: 'Excluir produto',
      action: () => deleteProduct(product.id),
    })

  const changeQuery = (value) => {
    setQuery(value)
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Produtos"
        action={
          <Button as={Link} to="/admin/produtos/novo" icon={plusWhite} className="gap-2! px-5!">
            Novo produto
          </Button>
        }
      />

      <div className="flex flex-col gap-8">
        <div className="flex gap-[25px]">
          <StatCard icon={statProducts} label="Produtos cadastrados" value={products.length} unit="Itens" />
          <StatCard icon={statUnits} label="Unidades em estoque" value={totalUnits} unit="Itens" />
          {/* Com produtos sem estoque, o cartão também é um atalho: mostra só eles na tabela (e, ligado, desfaz o filtro). */}
          <StatCard
            icon={statOut}
            label="Sem estoque"
            value={soldOut}
            unit="Itens"
            tone="alert"
            pressed={onlySoldOut}
            onClick={
              soldOut > 0 || onlySoldOut
                ? () => {
                    setOnlySoldOut((on) => !on)
                    setPage(1)
                  }
                : undefined
            }
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-end gap-5">
            <Field label="Buscar" labelClassName="text-xl font-medium" className="flex-1">
              {(fieldProps) => (
                <SearchInput
                  {...fieldProps}
                  height="h-[46px]"
                  inputClassName={FILTER_FILL}
                  value={query}
                  onChange={(event) => changeQuery(event.target.value)}
                  onClear={() => changeQuery('')}
                  placeholder="Buscar por nome ou código do produto"
                />
              )}
            </Field>
            <Field label="Categoria" labelClassName="text-xl font-medium" className="w-[282px] shrink-0">
              {(fieldProps) => (
                <Select
                  {...fieldProps}
                  height="h-[46px]"
                  inputClassName={FILTER_FILL}
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value)
                    setPage(1)
                  }}
                  options={[{ value: 'all', label: 'Todas as categorias' }, ...categories.map((item) => ({ value: item.id, label: item.name }))]}
                />
              )}
            </Field>
          </div>

          {error && (
            <p role="alert" className="text-base font-semibold text-error">
              {error}
            </p>
          )}

          <div className="rounded-card border-2 border-card-border bg-card p-3">
            {visible.length === 0 && (
              <p className="px-3 py-8 text-base text-muted">
                {status === 'loading' ? 'Carregando…' : status === 'error' ? 'Não foi possível carregar os produtos. Recarregue a página.' : 'Nenhum produto encontrado.'}
              </p>
            )}

            {visible.map(({ product, variants, autoOpen }) => {
              const open = autoOpen || expanded.has(product.id)
              const panelId = `variants-${product.id}`
              return (
                <div key={product.id}>
                  {/* A linha inteira abre e fecha os volumes. A seta continua sendo o botão para teclado e leitor de tela: o
                      clique (ou Enter/Espaço) nela sobe até a linha, então não precisa de um onClick próprio. */}
                  <div
                    onClick={autoOpen ? undefined : () => toggle(product.id)}
                    className={`flex h-16 items-center gap-[15px] border-b border-card-border px-3 py-2 ${autoOpen ? '' : 'cursor-pointer'}`}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={panelId}
                      aria-label={`${open ? 'Recolher' : 'Ver'} os volumes de ${product.name}`}
                      disabled={autoOpen}
                      className="rounded-card"
                    >
                      <img src={open ? expandedIcon : collapsedIcon} alt="" className="size-4" />
                    </button>
                    <ProductThumb image={product.image} scale={44 / 113} />
                    <div className="flex min-w-0 flex-col gap-px font-medium">
                      <p className="text-xs text-ink-soft">{product.categoryName}</p>
                      <p className="truncate text-base text-red-800">{product.name}</p>
                    </div>
                    {product.stock === 0 && <StatusChip tone="out">Sem estoque</StatusChip>}
                  </div>

                  {open && (
                    <div id={panelId} className="bg-row-open">
                      <div className={`${GRID} border-b border-card-border py-2.5 text-base font-semibold text-row-head`}>
                        <span>Volume</span>
                        <span>Código do Produto</span>
                        <span>Preço</span>
                        <span>Estoque</span>
                        <span>Situação</span>
                        <span>Ações</span>
                      </div>
                      <ul>
                        {variants.map((variant) => (
                          <li key={variant.id} className={`${GRID} py-3 text-base font-medium text-red-800`}>
                            <span className="justify-self-start rounded-card border-2 border-card-border bg-field-readonly p-2.5">{variant.volume}</span>
                            <span>{variant.sku || '—'}</span>
                            <span className="flex flex-col">
                              {formatMoney(effectivePrice(variant))}
                              {variant.promoPrice && <s className="text-xs text-muted">{formatMoney(variant.price)}</s>}
                            </span>
                            <div>
                              <StockStepper
                                label={`estoque de ${product.name} ${variant.volume}`}
                                value={variant.stock}
                                onChange={(stock) => run(updateVariant(product.id, variant.id, { stock }))}
                              />
                            </div>
                            <div>
                              <StatusChip tone={variant.stock > 0 ? 'stock' : 'out'}>{variant.stock > 0 ? 'Em estoque' : 'Sem estoque'}</StatusChip>
                            </div>
                            <ActionMenu
                              className="justify-self-start"
                              label={`Ações do volume ${variant.volume} de ${product.name}`}
                              items={[
                                { label: 'Editar produto', onSelect: () => navigate(`/admin/produtos/${product.id}/editar?volume=${variant.id}`) },
                                // Um produto precisa de pelo menos um volume: o último só sai excluindo o produto.
                                ...(product.variants.length > 1
                                  ? [{ label: 'Excluir volume', onSelect: () => askToDeleteVariant(product, variant), danger: true }]
                                  : []),
                                { label: 'Excluir produto', onSelect: () => askToDeleteProduct(product), danger: true },
                              ]}
                            />
                          </li>
                        ))}
                      </ul>
                      <Link
                        to={`/admin/produtos/${product.id}/volumes/novo`}
                        className="flex w-max items-center gap-3 rounded-card px-6 py-3 text-base font-medium text-red-800 hover:underline"
                      >
                        <img src={plusIcon} alt="" className="size-5" />
                        Adicionar volume
                      </Link>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <AdminPagination
            page={current}
            pageSize={pageSize}
            total={rows.length}
            noun="produtos"
            onPage={setPage}
            onPageSize={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        </div>
      </div>

      <ConfirmDialog request={confirmation} onCancel={() => setConfirmation(null)} />
    </div>
  )
}
