// Períodos dos filtros de Vendas e Relatórios. `from`/`to` são limites em milissegundos.
const DAY = 24 * 60 * 60 * 1000

const monthLabel = (date) => {
  const name = date.toLocaleDateString('pt-BR', { month: 'long' })
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${date.getFullYear()}`
}

export function buildPeriods(now = new Date()) {
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return {
    month: { label: `Este mês · ${monthLabel(thisMonth)}`, from: thisMonth.getTime(), to: nextMonth.getTime() - 1 },
    'last-month': { label: `Mês passado · ${monthLabel(lastMonth)}`, from: lastMonth.getTime(), to: thisMonth.getTime() - 1 },
    '7d': { label: 'Últimos 7 dias', from: now.getTime() - 7 * DAY, to: now.getTime() },
    '30d': { label: 'Últimos 30 dias', from: now.getTime() - 30 * DAY, to: now.getTime() },
    all: { label: 'Todo o período', from: -Infinity, to: Infinity },
  }
}

export const inPeriod = (orders, period) => orders.filter((order) => order.date >= period.from && order.date <= period.to)

// O filtro começa neste mês; sem nenhum pedido nele, em todo o período (em vez de abrir uma tela zerada).
export const defaultPeriod = (orders, periods) => (inPeriod(orders, periods.month).length > 0 ? 'month' : 'all')
