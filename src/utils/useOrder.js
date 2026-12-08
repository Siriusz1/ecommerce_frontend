import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getOrder } from '../services/customer'

// O pedido do endereço (?pedido=10), lido do banco: recarregar a página não perde nada.
// order: undefined = carregando, null = não existe ou não é desta conta.
export function useOrder() {
  const id = useSearchParams()[0].get('pedido')
  const [order, setOrder] = useState(id ? undefined : null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    getOrder(id).then(
      (result) => !cancelled && setOrder(result),
      () => !cancelled && setOrder(null),
    )
    return () => {
      cancelled = true
    }
  }, [id])

  return [order, setOrder]
}
