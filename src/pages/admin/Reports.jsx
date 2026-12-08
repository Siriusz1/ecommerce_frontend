import { useEffect, useRef, useState } from 'react'
import sortIcon from '../../assets/icons/admin/chevron-down-sm.svg'
import downloadIcon from '../../assets/icons/admin/download.svg'
import customersIcon from '../../assets/icons/admin/report-customers.svg'
import dailyIcon from '../../assets/icons/admin/report-daily.svg'
import outIcon from '../../assets/icons/admin/report-out.svg'
import { Field, Select } from '../../components/admin/AdminField'
import StatCard from '../../components/admin/StatCard'
import StatusChip from '../../components/admin/StatusChip'
import Button from '../../components/Button'
import { loadSales, useCatalogStatus, useProducts, useSales, useSalesStatus } from '../../services/adminStore'
import { formatDate } from '../../utils/admin'
import { downloadText, printTable } from '../../utils/download'
import { formatPrice } from '../../utils/format'
import { buildPeriods, defaultPeriod, inPeriod } from '../../utils/periods'

const DAY = 24 * 60 * 60 * 1000
const TABS = [
  { id: 'customers', label: 'Compras por cliente', icon: customersIcon },
  { id: 'out', label: 'Produtos em falta', icon: outIcon },
  { id: 'daily', label: 'Valor recebido por dia', icon: dailyIcon },
]

// Barra proporcional ao maior valor da coluna.
function Bar({ value, max }) {
  return (
    <span aria-hidden className="block h-2 w-[360px] shrink-0 overflow-hidden rounded-[4px] bg-field-readonly">
      <span className="block h-full rounded-[4px] bg-link" style={{ width: `${(value / max) * 100}%` }} />
    </span>
  )
}

// Cada relatório vira { title, description, kpis, grid, columns, rows, footer, note, empty }: a tela desenha e a exportação
// usa os mesmos dados (`rows[].export` é a linha em texto). `sorted` marca a coluna que ordena a lista.

function customersReport(paid) {
  const byCustomer = Map.groupBy(paid, (order) => order.customer.id)
  const list = [...byCustomer.values()]
    .map((orders) => ({ ...orders[0].customer, count: orders.length }))
    .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'))
  const top = list[0]
  return {
    title: 'Total de compras por cliente',
    description: 'Clientes que mais compraram primeiro. Cada venda efetivada no período conta como uma compra.',
    kpis: [
      { label: 'Clientes no período', value: list.length, hint: 'Com pelo menos uma compra' },
      { label: 'Compras no período', value: paid.length, hint: 'Vendas efetivadas' },
      {
        label: 'Maior comprador',
        value: top?.name.split(/\s+/).slice(0, 2).join(' ') ?? '—',
        hint: top ? `${top.count} ${top.count === 1 ? 'compra' : 'compras'} · ID ${top.id}` : 'Sem compras no período',
      },
    ],
    grid: 'grid-cols-[140px_360px_minmax(0,1fr)]',
    columns: [{ label: 'ID do cliente' }, { label: 'Nome do cliente' }, { label: 'Quantidade de compras', sorted: true }],
    rows: list.map((customer) => ({
      key: customer.id,
      export: [customer.id, customer.name, customer.count],
      cells: [
        <span key="0" className="text-muted">{customer.id}</span>,
        <span key="1" className="truncate font-semibold">{customer.name}</span>,
        <span key="2" className="flex items-center gap-4 font-bold">
          <Bar key="3" value={customer.count} max={top.count} />
          {customer.count}
        </span>,
      ],
    })),
    note: 'Ordenado da maior para a menor quantidade de compras.',
    empty: 'Nenhuma compra no período.',
  }
}

function outOfStockReport(products) {
  const out = products.filter((product) => product.stock === 0).toSorted((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const categories = [...new Set(out.map((product) => product.categoryName))]
  return {
    title: 'Produtos em falta no estoque',
    description: 'Produtos cadastrados com quantidade 0. Eles não aparecem na página inicial até o estoque ser reposto.',
    kpis: [
      { label: 'Produtos em falta', value: out.length, hint: 'Precisam de reposição', tone: out.length > 0 ? 'alert' : 'white' },
      { label: 'Categorias afetadas', value: categories.length, hint: categories.join(', ') || 'Nenhuma' },
      { label: 'Produtos ativos na loja', value: products.length - out.length, hint: 'Com estoque maior que zero' },
    ],
    grid: 'grid-cols-[100px_500px_160px_minmax(0,1fr)]',
    columns: [{ label: 'ID' }, { label: 'Descrição', sorted: true }, { label: 'Preço' }, { label: 'Situação' }],
    rows: out.map((product) => {
      const name = `${product.name} ${product.volumes.join(', ')}`
      return {
        key: product.id,
        export: [product.id, name, formatPrice(product.price), 'Sem estoque'],
        cells: [
          <span key="0" className="text-muted">{product.id}</span>,
          <span key="1" className="truncate font-semibold">{name}</span>,
          <span key="2" className="font-semibold">{formatPrice(product.price)}</span>,
          <span key="3">
            <StatusChip tone="out">Sem estoque</StatusChip>
          </span>,
        ],
      }
    }),
    note: 'Ordenado pela descrição do produto (A–Z).',
    empty: 'Todos os produtos têm estoque.',
  }
}

function dailyReport(paid, period) {
  const days = [...Map.groupBy(paid, (order) => new Date(order.date).setHours(0, 0, 0, 0))]
    .map(([day, orders]) => ({ day, total: orders.reduce((sum, order) => sum + order.total, 0) }))
    .toSorted((a, b) => a.day - b.day)
  const total = days.reduce((sum, { total: value }) => sum + value, 0)
  const max = Math.max(...days.map((item) => item.total))
  // No "todo o período" o intervalo vai da primeira à última venda.
  const from = Number.isFinite(period.from) ? period.from : days[0]?.day
  const to = Number.isFinite(period.to) ? period.to : days.at(-1)?.day
  const length = days.length > 0 ? Math.round((new Date(to).setHours(0, 0, 0, 0) - new Date(from).setHours(0, 0, 0, 0)) / DAY) + 1 : 0
  return {
    title: 'Valor recebido por dia',
    description: 'Soma das vendas pagas em cada dia do período. Dias sem vendas não aparecem na lista.',
    kpis: [
      { label: 'Total recebido', value: formatPrice(total), hint: days.length > 0 ? `${formatDate(from)} a ${formatDate(to)}` : 'Sem vendas no período' },
      { label: 'Dias com vendas', value: days.length, hint: length > 0 ? `De ${length} ${length === 1 ? 'dia' : 'dias'} no período` : 'Sem vendas no período' },
      { label: 'Média por dia', value: formatPrice(days.length ? total / days.length : 0), hint: 'Considerando dias com vendas' },
    ],
    grid: 'grid-cols-[200px_minmax(0,1fr)_140px]',
    columns: [{ label: 'Data', sorted: true }, { label: 'Valor total recebido' }, { label: '' }],
    exportColumns: ['Data', 'Valor total recebido'],
    rows: days.map((item) => ({
      key: item.day,
      export: [formatDate(item.day), formatPrice(item.total)],
      cells: [<span key="0">{formatDate(item.day)}</span>, <Bar key="1" value={item.total} max={max} />, <span key="2" className="text-right font-bold">{formatPrice(item.total)}</span>],
    })),
    footer: ['Total no período', formatPrice(total)],
    note: 'Ordenado pela data, da mais antiga para a mais recente.',
    empty: 'Nenhuma venda paga no período.',
  }
}

// "Exportar dados": PDF (pela impressão do navegador) ou texto.
function ExportButton({ report, periodLabel }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (event) => {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !rootRef.current?.contains(event.target))) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const columns = report.exportColumns ?? report.columns.map((column) => column.label)
  const rows = report.rows.map((row) => row.export)
  const getSubtitle = () => `${periodLabel} · Gerado em ${formatDate(Date.now())}`
  const options = [
    { label: 'Salvar em PDF', run: () => printTable({ title: report.title, subtitle: getSubtitle(), columns, rows, footer: report.footer }) },
    {
      label: 'Salvar em texto',
      run: () => {
        const lines = [columns, ...rows, ...(report.footer ? [report.footer] : [])].map((row) => row.join('\t'))
        downloadText(`${report.title.toLowerCase().replaceAll(' ', '-')}.txt`, [report.title, getSubtitle(), '', ...lines].join('\r\n'))
      },
    },
  ]

  return (
    <div ref={rootRef} className="relative shrink-0">
      <Button icon={downloadIcon} disabled={rows.length === 0} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="gap-2! px-5!">
        Exportar dados
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-20 mt-2 flex min-w-full animate-dropdown flex-col rounded-card border border-card-border bg-neutral-700 p-1 shadow-[0_8px_24px_rgb(33_18_15/0.15)]">
          {options.map((option) => (
            <button
              key={option.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                option.run()
              }}
              className="flex h-9 items-center whitespace-nowrap rounded-card px-3 text-base font-medium text-ink hover:bg-neutral-500"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Relatórios gerenciais (/admin/relatorios): compras por cliente, produtos em falta e valor recebido por dia.
export default function Reports() {
  const products = useProducts()
  const orders = useSales()
  const catalogStatus = useCatalogStatus()
  const salesStatus = useSalesStatus()
  const [periods] = useState(() => buildPeriods())
  const [chosenPeriod, setChosenPeriod] = useState(null)
  const [tab, setTab] = useState('customers')

  useEffect(() => {
    loadSales()
  }, [])

  const periodKey = chosenPeriod ?? defaultPeriod(orders, periods)
  const period = periods[periodKey]
  const paid = inPeriod(orders, period).filter((order) => order.saleStatus === 'pago')
  const byStock = tab === 'out' // o estoque é o de agora: não tem período
  const report = byStock ? outOfStockReport(products) : tab === 'daily' ? dailyReport(paid, period) : customersReport(paid)
  const status = byStock ? catalogStatus : salesStatus

  return (
    <div className="flex flex-col gap-7">
      <div className="flex items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-heading font-semibold text-red-300">Relatórios gerenciais</h1>
          <p className="text-base text-muted">Escolha um relatório, defina o período e exporte em PDF ou texto.</p>
        </div>
        <ExportButton report={report} periodLabel={byStock ? 'Estoque atual' : period.label} />
      </div>

      <div role="group" aria-label="Relatório" className="flex gap-3">
        {TABS.map((item) => {
          const active = item.id === tab
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(item.id)}
              className={`flex h-10 items-center gap-2 rounded-card border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300 ${
                active ? 'border-red-800 bg-red-800 text-neutral-700' : 'border-red-300 text-red-300 hover:bg-neutral-500'
              }`}
            >
              {/* O ícone é escuro; na aba ativa ele fica claro como o texto. */}
              <img src={item.icon} alt="" className={`size-4 ${active ? 'brightness-0 invert' : ''}`} />
              {item.label}
            </button>
          )
        })}
      </div>

      <section aria-labelledby="report-title" className="flex flex-col gap-6">
        <div className="flex h-[76px] items-end justify-between gap-6">
          <div className="flex h-full flex-col gap-1.5">
            <h2 id="report-title" className="text-2xl font-bold text-red-300">
              {report.title}
            </h2>
            <p className="max-w-[500px] text-sm text-muted">{report.description}</p>
          </div>
          {!byStock && (
            <Field label="Período" labelClassName="text-base" className="w-[367px] shrink-0">
              {(fieldProps) => (
                <Select
                  {...fieldProps}
                  inputClassName="bg-transparent!"
                  value={periodKey}
                  onChange={(event) => setChosenPeriod(event.target.value)}
                  options={Object.entries(periods).map(([value, item]) => ({ value, label: item.label }))}
                />
              )}
            </Field>
          )}
        </div>

        <div className="flex gap-5">
          {report.kpis.map((kpi) => (
            <StatCard key={kpi.label} tone="white" {...kpi} />
          ))}
        </div>

        <div role="table" aria-labelledby="report-title" className="rounded-card border-2 border-card-border bg-card p-3 text-[15px] leading-[19px] text-red-300">
          <div role="row" className={`grid ${report.grid} gap-5 border-b border-card-border px-4 py-3 text-xs font-bold text-muted uppercase`}>
            {report.columns.map((column) => (
              <span key={column.label} role="columnheader" className="flex items-center gap-1.5">
                {column.label}
                {column.sorted && <img src={sortIcon} alt="" className="size-3.5" />}
              </span>
            ))}
          </div>
          {report.rows.length === 0 && (
            <p className="px-4 py-8 text-base text-muted">
              {status === 'loading' ? 'Carregando…' : status === 'error' ? 'Não foi possível carregar os dados. Saia e entre de novo na conta.' : report.empty}
            </p>
          )}
          {report.rows.map((row) => (
            <div key={row.key} role="row" className={`grid ${report.grid} items-center gap-5 border-b border-card-border p-4 last:border-b-0`}>
              {row.cells.map((cell, index) => (
                <div key={index} role="cell" className="flex min-w-0 flex-col">
                  {cell}
                </div>
              ))}
            </div>
          ))}
          {report.footer && report.rows.length > 0 && (
            <div role="row" className="flex items-center justify-between bg-row-open p-4">
              <span role="cell" className="text-base font-bold">
                {report.footer[0]}
              </span>
              <span role="cell" className="text-xl font-bold">
                {report.footer[1]}
              </span>
            </div>
          )}
        </div>
        <p className="text-[13px] text-muted">{report.note}</p>
      </section>
    </div>
  )
}
