import emptyHeart from '../../assets/icons/profile/nav-heart.svg'
import EmptyState from '../../components/EmptyState'
import FavoriteCard from '../../components/FavoriteCard'
import { useFavorites } from '../../context/useFavorites'
import { useCatalogStatus } from '../../services/adminStore'

// Favoritos (/perfil/favoritos): grade de 3 colunas.
export default function Favorites() {
  const { products, toggle } = useFavorites()
  const status = useCatalogStatus()

  if (products.length === 0) {
    if (status === 'loading') return null
    return (
      <EmptyState icon={emptyHeart} title="Você ainda não tem favoritos">
        Toque no coração de um produto para guardá-lo aqui.
      </EmptyState>
    )
  }

  return (
    <ul className="grid grid-cols-3 gap-6">
      {products.map((product) => (
        <li key={product.id}>
          <FavoriteCard product={product} onRemove={() => toggle(product)} />
        </li>
      ))}
    </ul>
  )
}
