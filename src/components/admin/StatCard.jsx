const TONES = {
  // O fundo da própria página, só com a borda (Produtos e Vendas).
  plain: 'border-2 border-card-border bg-neutral-600',
  // Cartão branco de borda fina (Relatórios).
  white: 'border border-sand-300 bg-white',
  // Pede ação: "Sem estoque", "Produtos em falta".
  alert: 'border-2 border-danger-border/60 bg-danger-bg',
}

// Indicador do topo das telas do painel: rótulo, valor grande e (opcional) uma linha de apoio. Com `icon` (Produtos), o ícone
// e o rótulo ficam numa linha e o valor traz a unidade ao lado ("8 Itens").
// Com `onClick` o cartão é um botão que liga/desliga um filtro da tela; `pressed` marca o filtro ligado.
export default function StatCard({ label, value, hint, icon, unit, tone = 'plain', onClick, pressed = false }) {
  const Component = onClick ? 'button' : 'div'
  return (
    <Component
      {...(onClick ? { type: 'button', 'aria-pressed': pressed, onClick, title: pressed ? 'Mostrar todos' : 'Mostrar só estes' } : {})}
      className={`flex min-w-0 flex-1 flex-col self-stretch rounded-card text-left text-red-800 transition-[box-shadow,border-color] duration-200 motion-reduce:transition-none ${
        icon ? 'gap-3 p-3' : 'gap-3.5 p-4'
      } ${TONES[tone]} ${pressed ? 'shadow-ring' : ''} ${onClick ? 'hover:border-red-300 focus-visible:shadow-ring focus-visible:outline-none' : ''}`}
    >
      {icon ? (
        <>
          <span className="flex items-start gap-2 text-xl font-medium text-ink-soft">
            <img src={icon} alt="" className="size-6 shrink-0" />
            {label}
          </span>
          <span className="font-bold">
            <span className="text-4xl">{value}</span> {unit && <span className="text-xl font-medium text-ink-soft">{unit}</span>}
          </span>
        </>
      ) : (
        <>
          <span className="text-base font-medium">{label}</span>
          <span title={String(value)} className="truncate text-[2rem] leading-10 font-bold">
            {value}
          </span>
        </>
      )}
      {hint && <span className="truncate text-[13px] leading-4 text-muted">{hint}</span>}
    </Component>
  )
}
