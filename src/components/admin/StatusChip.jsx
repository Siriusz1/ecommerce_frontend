const TONES = {
  stock: 'bg-card-border text-badge px-3 py-1 text-sm', // "Em estoque", na lista de produtos
  ok: 'border border-photo-border/45 bg-field-readonly text-green-200 px-2.5 py-[5px] text-[13px]', // Pago
  wait: 'border border-[#d9c38c]/55 bg-wait-bg text-wait px-2.5 py-[5px] text-[13px]', // Aguardando
  alert: 'border border-danger-border/50 bg-danger-bg text-link px-2.5 py-[5px] text-[13px]', // Cancelado
  out: 'border border-danger-border bg-danger-bg text-error px-2.5 py-[5px] text-[13px]', // Sem estoque
}

export default function StatusChip({ tone = 'ok', children }) {
  return <span className={`inline-flex whitespace-nowrap rounded-[4px] font-semibold leading-4 ${TONES[tone]}`}>{children}</span>
}
