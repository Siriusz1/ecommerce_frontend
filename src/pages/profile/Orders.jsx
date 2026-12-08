import { useEffect, useState } from 'react'
import emptyBox from '../../assets/icons/empty-box.svg'
import EmptyState from '../../components/EmptyState'
import OrderCard from '../../components/profile/OrderCard'
import { useAuth } from '../../context/useAuth'
import { getOrders } from '../../services/customer'

// Pedidos do cliente (/perfil/pedidos), do mais recente para o mais antigo.
export default function Orders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    getOrders()
      .then((list) => !cancelled && setOrders(list))
      .catch((error) => {
        if (!cancelled && error.status !== 401) setFailed(true) // 401: o AuthProvider já leva ao login
      })
    return () => {
      cancelled = true
    }
  }, [user.id])

  if (failed) {
    return (
      <p role="alert" className="text-xl font-semibold text-red-300">
        Não foi possível carregar os pedidos. Recarregue a página.
      </p>
    )
  }
  if (!orders) return null
  if (orders.length === 0) {
    return (
      <EmptyState icon={emptyBox} title="Você ainda não fez nenhuma compra">
        Quando você finalizar uma compra, ela aparece aqui com data, itens e valor total.
      </EmptyState>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}
    </div>
  )
}
