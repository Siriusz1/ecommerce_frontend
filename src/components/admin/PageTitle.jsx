// Título de cada tela do painel: Fraunces 40px + (opcional) descrição em 20px, e (opcional) a ação principal à direita.
export default function PageTitle({ title, description, action }) {
  return (
    <div className={`flex justify-between gap-6 ${description ? 'items-end' : 'items-center'}`}>
      <div className="flex max-w-[790px] flex-col gap-[17px] text-red-300">
        <h1 className="font-heading text-heading font-semibold">{title}</h1>
        {description && <p className="text-xl font-medium">{description}</p>}
      </div>
      {action}
    </div>
  )
}
