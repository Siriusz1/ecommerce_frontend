import { Link } from 'react-router'
import Button from './Button'

// Quadro de lista vazia (sacola, pedidos, favoritos): ícone, título, uma frase e o botão "Ver produtos".
export default function EmptyState({ icon, title, children, className = 'py-20' }) {
  return (
    <div className={`flex flex-col items-center gap-4 rounded-card border-2 border-card-border bg-card px-10 text-center ${className}`}>
      <img src={icon} alt="" className="size-12" />
      <h2 className="font-heading text-[1.75rem] font-semibold leading-[normal] text-red-300">{title}</h2>
      <p className="text-base text-muted">{children}</p>
      <Button as={Link} to="/busca" className="mt-2 px-5!">
        Ver produtos
      </Button>
    </div>
  )
}
