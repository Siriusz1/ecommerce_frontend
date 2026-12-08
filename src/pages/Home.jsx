import { useRef } from 'react'
import BenefitsStrip from '../components/BenefitsStrip'
import CategoriesSection from '../components/CategoriesSection'
import EditorialSection from '../components/EditorialSection'
import FeaturedDuo from '../components/FeaturedDuo'
import Footer from '../components/Footer'
import Hero from '../components/Hero'
import ProductCarousel from '../components/ProductCarousel'
import Header from '../components/header/Header'
import { buildShelves } from '../data/products'
import { useCatalogStatus, useProducts } from '../services/adminStore'

export default function Home() {
  // O Header é fixo e transparente sobre o hero; ele observa este marcador (o topo do conteúdo, que cobre o banner no
  // scroll) para saber quando a página rolou além do banner e o fundo escuro deve entrar.
  const heroEndRef = useRef(null)

  return (
    // overflow-x-clip: a página não tem layout para telas estreitas (o design é desktop). Sem isto, o rodapé, fora do
    // container de 1440px, faria a página rolar na horizontal quando a janela é menor que o conteúdo.
    <div className="overflow-x-clip">
      <Header heroRef={heroEndRef} />
      {/* O banner e o rodapé ocupam a largura toda da tela; por isso ficam FORA do container de 1440px abaixo. */}
      <Hero />

      {/*
        Conteúdo da página: uma "folha" opaca que sobe por cima do banner no scroll (o banner rola mais devagar, ver
        Hero.jsx). Ela já começa 20px sobre a base do banner, com cantos arredondados e uma sombra para cima que marca a
        sobreposição. O pt-5 devolve esses 20px ao espaçamento do Figma.
      */}
      <div className="relative z-10 -mt-5 rounded-t-[24px] bg-neutral-600 pt-5 shadow-[0_-18px_40px_-14px_rgb(0_0_0/0.4)]">
        <div ref={heroEndRef} aria-hidden />
        <Content />
      </div>
    </div>
  )
}

function Content() {
  // Só produtos em estoque entram na página inicial (ver buildShelves).
  const { launches, kits, duo, routine } = buildShelves(useProducts())
  const status = useCatalogStatus()

  return (
    <>
      {/* Cada seção se centraliza na largura do frame de 1440px do Figma; só a faixa de fotos (CategoriesSection) ocupa a tela
          inteira, como o banner e o rodapé. */}
      {/* 44px entre as seções, que é o espaçamento padrão do Figma. */}
      <main className="flex flex-col gap-11 pt-11">
        {status === 'error' && (
          <p role="alert" className="mx-auto w-full max-w-content rounded-card border border-l-4 border-danger-border bg-danger-bg px-5 py-3.5 text-base text-red-300">
            Não foi possível carregar os produtos. Verifique sua conexão e recarregue a página.
          </p>
        )}
        {/* A altura reservada evita que a página "pule" quando os produtos chegam. */}
        {status === 'loading' && <div aria-busy className="h-[513px]" />}
        {launches.length > 0 && <ProductCarousel title="Lançamentos" products={launches} to="/busca?ordem=recente" />}
        <EditorialSection />
        {/* Kits e a vitrine do duo são um bloco só: ficam a 32px, e não a 44px, um do outro. */}
        {(kits.length > 0 || duo.length > 0) && (
          <div className="flex flex-col gap-8">
            {kits.length > 0 && <ProductCarousel title="Kits" products={kits} to="/busca?q=kit" />}
            {duo.length > 0 && <FeaturedDuo products={duo} />}
          </div>
        )}
        <CategoriesSection />
        {routine.length > 0 && <ProductCarousel title="Sua rotina" products={routine} to="/busca" />}
        {/* O Figma deixa 60px acima desta faixa: 44px do gap + 16px extra. */}
        <div className="mt-4">
          <BenefitsStrip />
        </div>
      </main>

      {/* mt-11 refaz os 44px que o `gap-11` do <main> dava antes de o rodapé sair de dentro dele. */}
      <div className="mt-11">
        <Footer />
      </div>
    </>
  )
}
