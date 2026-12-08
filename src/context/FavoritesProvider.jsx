import { useEffect, useMemo, useRef, useState } from 'react'
import { useProducts } from '../services/adminStore'
import { api } from '../services/api'
import { FavoritesContext } from './favoritesContext'
import { useAuth } from './useAuth'

// Favoritos. Logado, ficam no banco; visitante, só em memória, e são levados para a conta quando ele entra.
export function FavoritesProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const catalog = useProducts()
  const [ids, setIds] = useState([]) // ids dos produtos, na ordem em que foram marcados
  const idsRef = useRef(ids)
  useEffect(() => {
    idsRef.current = ids
  }, [ids])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    const load = async () => {
      await Promise.allSettled(idsRef.current.map((id) => api.post('/favoritos', { produtoId: Number(id) })))
      const saved = await api.get('/favoritos')
      if (!cancelled) setIds(saved.map((product) => String(product.id)))
    }
    load().catch(() => {})
    return () => {
      cancelled = true
      setIds([]) // saiu da conta: os favoritos dela não ficam para o próximo
    }
  }, [userId])

  const value = useMemo(() => {
    const products = ids.map((id) => catalog.find((product) => product.id === id)).filter(Boolean)
    return {
      products,
      count: products.length,
      isFavorite: (id) => ids.includes(id),
      // Marca se ainda não está nos favoritos; desmarca se já está. A tela muda na hora e volta atrás se o servidor recusar.
      toggle: async ({ id }) => {
        const adding = !ids.includes(id)
        const apply = (add) => setIds((current) => (add ? [...current.filter((item) => item !== id), id] : current.filter((item) => item !== id)))
        apply(adding)
        if (!userId) return
        try {
          await (adding ? api.post('/favoritos', { produtoId: Number(id) }) : api.del(`/favoritos/${id}`))
        } catch {
          apply(!adding)
        }
      },
    }
  }, [ids, catalog, userId])

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}
