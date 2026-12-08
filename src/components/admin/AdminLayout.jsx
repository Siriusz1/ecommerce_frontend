import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../context/useAuth'
import { isAdminAccount } from '../../services/auth'
import AdminHeader from './AdminHeader'
import AdminSidebar from './AdminSidebar'

// Moldura das telas do painel (/admin/*): barra no topo, menu lateral de 189px e a coluna da tela. É também a barreira:
// só entra quem está logado com a conta de administrador. Sem sessão, vai ao login e volta para a tela pedida; um cliente
// logado volta para a loja.
export default function AdminLayout() {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return null
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!isAdminAccount(user)) return <Navigate to="/" replace />

  return (
    // `admin-shell`: o index.css reserva o espaço da barra de rolagem nas telas do painel, para o menu não se mexer de uma
    // tela para outra (umas rolam e outras não).
    <div className="admin-shell min-h-screen bg-neutral-700">
      <AdminHeader />
      {/* pt-[116px]: os 72px da barra + 44px de respiro para o menu lateral. A coluna da direita sobra 79px à direita
          e fica a 24px do menu (273px de menu no Figma, o conteúdo começa em 297px). */}
      <div className="mx-auto flex max-w-page items-start gap-[60px] pb-14 pl-12 pr-[79px] pt-[116px]">
        <AdminSidebar />
        {/* Distância da barra ao topo do conteúdo (Figma): 70px em Produtos e Categorias, 44px nas demais e 32px nos
            formulários de produto, que começam pela trilha de navegação. */}
        <main
          className={`min-w-0 flex-1 ${
            /\/(novo|editar)$/.test(location.pathname) ? '-mt-3' : /\/(produtos|categorias)$/.test(location.pathname) ? 'pt-[26px]' : ''
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
