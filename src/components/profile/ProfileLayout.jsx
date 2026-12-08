import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../context/useAuth'
import Breadcrumb from '../Breadcrumb'
import Header from '../header/Header'
import ProfileSidebar from './ProfileSidebar'

const TITLES = { '/perfil': 'Meus dados', '/perfil/pedidos': 'Pedidos', '/perfil/favoritos': 'Favoritos' }

// Moldura das telas de perfil: título, menu lateral de 217px e a coluna de conteúdo de 954px
// (80 + 217 + 109 + 954 + 80 = 1440). Só usuários logados chegam aqui.
export default function ProfileLayout() {
  const { user, ready } = useAuth()
  const { pathname } = useLocation()

  if (!ready) return null
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />

  return (
    <div className="min-h-screen bg-neutral-700">
      {/* Sem `heroRef`: nesta tela a navbar é sempre a escura. */}
      <Header />
      {/* pt-[92px]: a trilha começa 20px abaixo da navbar fixa (72px). O título fica na coluna da direita e o menu começa
          73px abaixo dele, na altura do 1º cartão. */}
      <main className="mx-auto max-w-content pb-16 pt-[92px]">
        <Breadcrumb items={[{ label: 'Página Inicial', to: '/' }, { label: 'Perfil' }]} />
        <div className="mt-5 grid grid-cols-[217px_minmax(0,1fr)] items-start gap-x-[109px]">
          <div className="pt-[73px]">
            <ProfileSidebar />
          </div>
          <div className="flex flex-col gap-6">
            <h1 className="font-heading text-heading font-semibold text-red-300">{TITLES[pathname.replace(/\/$/, '')] ?? 'Perfil'}</h1>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  )
}
