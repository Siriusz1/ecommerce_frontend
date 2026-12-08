import boxIcon from '../../assets/icons/checkout/box.svg'
import { configList, useConfig } from '../../services/adminStore'
import ContactLinks from '../ContactLinks'

// Cada parágrafo tem uma barra vertical de 4px à esquerda (36px de altura, como no Figma).
function Term({ children }) {
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden className="h-9 w-1 shrink-0 bg-red-300" />
      <p className="text-base text-black">{children}</p>
    </div>
  )
}

// "Termos de Troca e Devolução": os textos e os contatos vêm do banco.
export default function TermsBox() {
  const terms = configList(useConfig().termos_troca)
  return (
    <section aria-labelledby="terms-title" className="flex w-[410px] max-w-full flex-col gap-[17px]">
      <div className="flex items-center">
        <img src={boxIcon} alt="" className="size-6" />
        <h2 id="terms-title" className="p-2.5 font-heading text-2xl font-semibold text-red-300">
          Termos de Troca e Devolução
        </h2>
      </div>

      <div className="flex flex-col gap-[19px]">
        {terms.map((term) => (
          <Term key={term}>{term}</Term>
        ))}
        <Term>
          Entre em contato através do nosso <ContactLinks /> informando o número do pedido e o motivo da solicitação.
        </Term>
      </div>

      <a href="#" className="w-fit text-sm text-black underline decoration-from-font">
        Confira os termos completos
      </a>
    </section>
  )
}
