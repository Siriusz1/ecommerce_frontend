import { Link } from 'react-router'
import arrowRight from '../assets/icons/arrow-right.svg'

// Link "texto + seta" do site ("Ver mais" nos carrosséis, "Confira as regras" nos benefícios). A seta fica sempre à mostra
// (Figma) e desliza um pouco no hover. Sem `to` (a página ainda não existe), vira só um texto.
export default function RevealArrowLink({ to, className = '', children }) {
  const Component = to ? Link : 'span'
  return (
    <Component to={to} className={`group flex items-center gap-3 ${className}`}>
      {children}
      <img
        src={arrowRight}
        alt=""
        className="size-6 transition-transform duration-400 ease-reveal group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none"
      />
    </Component>
  )
}
