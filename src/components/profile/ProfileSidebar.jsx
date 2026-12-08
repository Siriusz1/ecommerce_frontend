import { NavLink } from 'react-router'
import card from '../../assets/icons/profile/nav-card.svg'
import heart from '../../assets/icons/profile/nav-heart.svg'
import logout from '../../assets/icons/profile/nav-logout.svg'
import orders from '../../assets/icons/profile/nav-package.svg'
import pin from '../../assets/icons/profile/nav-pin.svg'
import user from '../../assets/icons/profile/nav-user.svg'
import { useAuth } from '../../context/useAuth'

const itemClass = 'flex h-9 w-full items-center gap-3 px-3 text-xl text-red-800'
// Os itens do menu têm 8px de folga embaixo (o texto sobe 4px); "Sair da conta" é centrado na caixa.
const navItemClass = `${itemClass} border-l-2 pb-2`

// Item ativo = barra de 2px à esquerda e texto mais forte.
function SidebarLink({ to, end, icon, children }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `${navItemClass} ${isActive ? 'border-red-800 font-semibold' : 'border-transparent font-medium'}`}
    >
      <img src={icon} alt="" className="size-5" />
      {children}
    </NavLink>
  )
}

// Seções do menu que existem no Figma como item, mas ainda não têm tela desenhada.
function SoonItem({ icon, children }) {
  return (
    <span aria-disabled="true" title="Em breve" className={`${navItemClass} cursor-not-allowed border-transparent font-medium opacity-60`}>
      <img src={icon} alt="" className="size-5" />
      {children}
    </span>
  )
}

export default function ProfileSidebar() {
  const { signOut } = useAuth()

  return (
    <aside className="flex flex-col gap-10">
      <nav aria-label="Perfil" className="flex flex-col gap-5">
        <SidebarLink to="/perfil" end icon={user}>
          Meus dados
        </SidebarLink>
        <SidebarLink to="/perfil/pedidos" icon={orders}>
          Pedidos
        </SidebarLink>
        <SidebarLink to="/perfil/favoritos" icon={heart}>
          Favoritos
        </SidebarLink>
        <SoonItem icon={card}>Cartões salvos</SoonItem>
        <SoonItem icon={pin}>Endereços</SoonItem>
      </nav>
      <button type="button" onClick={signOut} className={`${itemClass} rounded-card font-medium`}>
        <img src={logout} alt="" className="size-5" />
        Sair da conta
      </button>
    </aside>
  )
}
