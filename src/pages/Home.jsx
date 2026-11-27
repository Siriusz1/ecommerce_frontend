import { useEffect, useRef, useState } from 'react'
import Footer from '../components/Footer'
import Hero from '../components/Hero'
import Header from '../components/header/Header'
import { getProducts } from '../services/catalog'
import { formatPrice } from '../utils/format'

export default function Home() {
  // O Header é fixo e transparente sobre o hero; ele observa este marcador (o topo do conteúdo) para
  // saber quando a página rolou além do banner e o fundo escuro deve entrar.
  const heroEndRef = useRef(null)

  return (
    <div className="overflow-x-clip">
      <Header heroRef={heroEndRef} />
      <Hero />

      <div className="relative z-10 -mt-5 rounded-t-[24px] bg-neutral-600 pt-5 shadow-[0_-18px_40px_-14px_rgb(0_0_0/0.4)]">
        <div ref={heroEndRef} aria-hidden />
        <Content />
      </div>
    </div>
  )
}

function Content() {
  const [products, setProducts] = useState([])

  // Os produtos vêm do banco (GET /api/produtos): é o que o checklist pede na página inicial.
  useEffect(() => {
    let cancelled = false
    getProducts()
      .then((items) => {
        if (!cancelled) setProducts(items)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="mx-auto max-w-page px-12 pb-16 pt-11">
      <h1 className="font-heading text-heading font-semibold text-red-300">Produtos em estoque</h1>

      <ul className="mt-8 grid grid-cols-3 gap-6">
        {products.map((product) => (
          <li key={product.id} className="flex flex-col gap-2 rounded-card border-2 border-card-border bg-card p-5">
            <h2 className="font-heading text-xl font-semibold text-red-300">{product.name}</h2>
            <p className="text-base text-red-300">{product.description}</p>
            <p className="mt-1 font-heading text-2xl font-semibold text-red-300">{formatPrice(product.price)}</p>
          </li>
        ))}
      </ul>
      {products.length === 0 && <p className="text-base text-muted">Nenhum produto em estoque.</p>}

      <div className="mt-16">
        <Footer />
      </div>
    </div>
  )
}
