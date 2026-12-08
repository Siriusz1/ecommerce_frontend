import { useConfig } from '../services/adminStore'

// "WhatsApp ou E-mail", com os contatos cadastrados no banco. `joiner`: o texto entre os dois.
export default function ContactLinks({ joiner = ' ou ' }) {
  const { loja_whatsapp: whatsapp, loja_email: email } = useConfig()
  return (
    <>
      <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="font-bold text-green-300 underline decoration-from-font">
        WhatsApp
      </a>
      {joiner}
      <a href={`mailto:${email}`} className="whitespace-nowrap font-bold text-red-600 underline decoration-from-font">
        E-mail
      </a>
    </>
  )
}
