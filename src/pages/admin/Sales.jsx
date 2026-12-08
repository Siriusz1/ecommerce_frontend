import { useEffect, useState } from 'react'
import downloadIcon from '../../assets/icons/admin/download.svg'
import collapsedIcon from '../../assets/icons/admin/row-collapsed.svg'
import expandedIcon from '../../assets/icons/admin/row-expanded.svg'
import ActionMenu from '../../components/ActionMenu'
import { Field, SearchInput, Select } from '../../components/admin/AdminField'
import AdminPagination from '../../components/admin/AdminPagination'
import PageTitle from '../../components/admin/PageTitle'
import StatCard from '../../components/admin/StatCard'
import StatusChip from '../../components/admin/StatusChip'
import Button from '../../components/Button'
import ConfirmDialog from '../../components/ConfirmDialog'
import { deleteSale, loadSales, useSales, useSalesStatus } from '../../services/adminStore'
import { formatDate, formatTime, pad } from '../../utils/admin'
import { downloadText } from '../../utils/download'
import { formatMoney, formatPrice } from '../../utils/format'
import { buildPeriods, defaultPeriod, inPeriod } from '../../utils/periods'

const STATUSES = {
  pago: { label: 'Pago', tone: 'ok' },
  aguardando: { label: 'Aguardando', tone: 'wait' },
  cancelado: { label: 'Cancelado', tone: 'alert' },
}
const FILTER_FILL = 'bg-transparent!'
const ROW = 'grid grid-cols-[16px_86px_minmax(0,1fr)_106px_140px_128px_44px] items-center gap-5 px-4'

const countItems = (order) => order.items.reduce((sum, item) => sum + item.quantity, 0)
const itemsLabel = (count) => `${count} ${count === 1 ? 'item' : 'itens'}`

// Planilha dos pedidos mostrados (todas as páginas). Separador ";": é o que o Excel em português espera.
function exportCsv(orders) {
  const quote = (value) => `"${String(value).replace(/"/g, '""')}"`
  const rows = [
    ['Pedido', 'Cliente', 'E-mail', 'Data', 'Hora', 'Valor', 'Pagamento', 'Situação', 'Itens'],
    ...orders.map((order) => [
      `#${order.id}`,
      order.customer.name,
      order.customer.email,
      formatDate(order.date),
      formatTime(order.date),
      order.total.toFixed(2).replace('.', ','),
      order.payment,
      STATUSES[order.saleStatus].label,
      order.items.map((item) => `${item.quantity}x ${item.name} ${item.volume}`).join(' + '),
    ]),
  ]
  const now = new Date()
  downloadText(`vendas-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`, rows.map((row) => row.map(quote).join(';')).join('\r\n'), 'text/csv')
}

// Vendas (/admin/vendas): indicadores do período, busca e filtros e a lista de pedidos. Cada pedido abre e mostra os
// produtos. Os indicadores acompanham só o PERÍODO (não mudam ao filtrar a lista por situação ou busca).
export default function Sales() {
  const orders = useSales()
  const loadStatus = useSalesStatus()
  const [periods] = useState(() => buildPeriods())

  const [query, setQuery] = useState('')
  const [chosenPeriod, setChosenPeriod] = useState(null)
  const [status, setStatus] = useState('all')
  const [expanded, setExpanded] = useState(() => new Set())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [confirmation, setConfirmation] = useState(null)
  const [error, setError] = useState()

  useEffect(() => {
    loadSales()
  }, [])

  const periodKey = chosenPeriod ?? defaultPeriod(orders, periods)
  const period = periods[periodKey]
  const current = inPeriod(orders, period)
  const paid = current.filter((order) => order.saleStatus === 'pago')
  const waiting = current.filter((order) => order.saleStatus === 'aguardando')
  const sum = (list) => list.reduce((total, order) => total + order.total, 0)
  // A lista vem da mais recente para a mais antiga: no "todo o período" o intervalo é o dos próprios pedidos.
  const range =
    periodKey === 'all'
      ? orders.length > 0
        ? `${formatDate(orders.at(-1).date)} a ${formatDate(orders[0].date)}`
        : 'Nenhum pedido ainda'
      : `${formatDate(period.from)} a ${formatDate(period.to)}`

  const term = query.trim().toLowerCase().replace(/^#/, '')
  const filtered = current.filter(
    (order) =>
      (status === 'all' || order.saleStatus === status) &&
      (!term || [String(order.id), order.customer.name, order.customer.email].some((text) => text.toLowerCase().includes(term))),
  )
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pages)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const toggle = (id) =>
    setExpanded((set) => {
      const next = new Set(set)
      if (!next.delete(id)) next.add(id)
      return next
    })

  // Qualquer filtro volta para a primeira página.
  const filter = (set) => (event) => {
    set(event.target.value)
    setPage(1)
  }

  const askToDelete = (order) =>
    setConfirmation({
      title: `Excluir a venda #${order.id}?`,
      description: `A compra de ${order.customer.name} (${formatDate(order.date)} às ${formatTime(order.date)} · ${formatPrice(order.total)}) e ${
        countItems(order) === 1 ? 'seu item serão removidos' : `seus ${countItems(order)} itens serão removidos`
      } do sistema e dos relatórios.`,
      note: 'Essa ação não pode ser desfeita.',
      confirmLabel: 'Excluir venda',
      onConfirm: async () => {
        setConfirmation(null)
        const result = await deleteSale(order.id)
        setError(result.ok ? undefined : result.message)
      },
    })

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-8">
        <PageTitle
          title="Vendas"
          action={
            <Button disabled={filtered.length === 0} icon={downloadIcon} onClick={() => exportCsv(filtered)} className="gap-2! px-5!">
              Exportar dados
            </Button>
          }
        />
        <div className="flex gap-5">
          <StatCard label="Total em vendas" value={formatPrice(sum(paid))} hint="Valor dos pedidos pagos" />
          <StatCard label="Pedidos no período" value={current.length} hint={range} />
          <StatCard label="Ticket médio" value={formatPrice(paid.length ? sum(paid) / paid.length : 0)} hint="Média por pedido pago" />
          <StatCard label="Aguardando pagamento" value={waiting.length} hint={`${formatPrice(sum(waiting))} a receber`} />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-5">
          <Field label="Buscar pedido" labelClassName="text-base" className="flex-1">
            {(fieldProps) => (
              <SearchInput
                {...fieldProps}
                inputClassName={FILTER_FILL}
                value={query}
                placeholder="Número do pedido, nome ou e-mail"
                onChange={filter(setQuery)}
                onClear={() => setQuery('')}
              />
            )}
          </Field>
          <Field label="Período" labelClassName="text-base" className="w-[280px] shrink-0">
            {(fieldProps) => (
              <Select
                {...fieldProps}
                inputClassName={FILTER_FILL}
                value={periodKey}
                onChange={filter(setChosenPeriod)}
                options={Object.entries(periods).map(([value, item]) => ({ value, label: item.label }))}
              />
            )}
          </Field>
          <Field label="Situação" labelClassName="text-base" className="w-[260px] shrink-0">
            {(fieldProps) => (
              <Select
                {...fieldProps}
                inputClassName={FILTER_FILL}
                value={status}
                onChange={filter(setStatus)}
                options={[{ value: 'all', label: 'Todas as situações' }, ...Object.entries(STATUSES).map(([value, item]) => ({ value, label: item.label }))]}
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
          <div className={`${ROW} border-b border-card-border py-3 text-xs font-bold text-muted`}>
            <span />
            <span>PEDIDO</span>
            <span>CLIENTE</span>
            <span>DATA</span>
            <span>VALOR TOTAL</span>
            <span>SITUAÇÃO</span>
            <span>AÇÕES</span>
          </div>

          {visible.length === 0 && (
            <p className="px-4 py-8 text-base text-muted">
              {loadStatus === 'loading' ? 'Carregando…' : loadStatus === 'error' ? 'Não foi possível carregar as vendas. Saia e entre de novo na conta.' : 'Nenhum pedido encontrado.'}
            </p>
          )}

          {visible.map((order) => {
            const open = expanded.has(order.id)
            const panelId = `order-${order.id}`
            const chip = STATUSES[order.saleStatus]
            return (
              <div key={order.id}>
                {/* A linha inteira abre o pedido; a seta é o botão para teclado e leitor de tela (o clique sobe até a linha). */}
                <div onClick={() => toggle(order.id)} className={`${ROW} h-[70px] cursor-pointer border-b border-card-border`}>
                  <button type="button" aria-expanded={open} aria-controls={panelId} aria-label={`${open ? 'Ocultar' : 'Ver'} os produtos do pedido #${order.id}`} className="rounded-card">
                    <img src={open ? expandedIcon : collapsedIcon} alt="" className="size-4" />
                  </button>
                  <div className="flex flex-col gap-[5px] whitespace-nowrap">
                    <p className="text-[15px] leading-[19px] font-bold text-red-300">#{order.id}</p>
                    <p className="text-xs text-muted">{itemsLabel(countItems(order))}</p>
                  </div>
                  <div className="flex min-w-0 flex-col gap-[5px]">
                    <p className="truncate text-[15px] leading-[19px] font-semibold text-red-300">{order.customer.name}</p>
                    <p className="truncate text-xs text-muted">{order.customer.email}</p>
                  </div>
                  <div className="flex flex-col gap-[5px] whitespace-nowrap">
                    <p className="text-sm text-red-300">{formatDate(order.date)}</p>
                    <p className="text-xs text-muted">{formatTime(order.date)}</p>
                  </div>
                  <div className="flex flex-col gap-[5px] whitespace-nowrap">
                    <p className="text-[15px] leading-[19px] font-semibold text-red-300">{formatPrice(order.total)}</p>
                    <p className="text-xs text-muted">{order.payment}</p>
                  </div>
                  <div>
                    <StatusChip tone={chip.tone}>{chip.label}</StatusChip>
                  </div>
                  <ActionMenu
                    className="justify-self-start"
                    label={`Ações do pedido #${order.id}`}
                    items={[{ label: 'Excluir venda', onSelect: () => askToDelete(order), danger: true }]}
                  />
                </div>

                {open && (
                  <div id={panelId} className="bg-row-open px-6 py-3">
                    <table className="w-full text-left text-base font-medium text-red-300">
                      <thead>
                        <tr className="border-b border-card-border text-row-head">
                          <th scope="col" className="p-2.5 font-semibold">Produto</th>
                          <th scope="col" className="w-[60px] p-2.5 text-center font-semibold">Qtd</th>
                          <th scope="col" className="w-[110px] p-2.5 text-right font-semibold">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items.map((item) => (
                          <tr key={`${item.id}-${item.volume}`}>
                            <td className="p-2.5">
                              {item.name} {item.volume}
                            </td>
                            <td className="p-2.5 text-center">{item.quantity}</td>
                            <td className="p-2.5 text-right">{formatMoney(item.price * item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="mt-3">
          <AdminPagination
            page={currentPage}
            pageSize={pageSize}
            total={filtered.length}
            noun="pedidos"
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
