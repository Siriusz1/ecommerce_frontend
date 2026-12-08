import { Link, useLocation } from 'react-router'

// Links abaixo dos campos, um por linha. Repassa o estado da navegação (o destino `from` de quem foi barrado na sacola) entre
// login, cadastro e recuperação, para a pessoa não perder o caminho.
export default function AuthLinks({ links }) {
  const { state } = useLocation()
  return (
    <div className="flex flex-col items-start gap-3 text-xl font-semibold text-red-300">
      {links.map((link) => (
        <Link key={link.to} to={link.to} state={state} className="hover:underline">
          {link.label}
        </Link>
      ))}
    </div>
  )
}
