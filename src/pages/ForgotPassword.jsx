import { useState } from 'react'
import TextField from '../components/TextField'
import AuthLayout from '../components/auth/AuthLayout'
import AuthLinks from '../components/auth/AuthLinks'
import PrimaryButton from '../components/auth/PrimaryButton'
import SocialLogin from '../components/auth/SocialLogin'
import { requestPasswordReset } from '../services/auth'
import { messages, validateEmail } from '../utils/authValidation'
import { formatCpf, isValidCpf, maskEmail } from '../utils/format'

// Recuperação de acesso. /esqueci-senha pede o e-mail; /esqueci-email (`byCpf`), o CPF. Depois de enviar, a tela inteira
// troca para a confirmação. O backend ainda não envia e-mails: requestPasswordReset é um stub que sempre dá certo.
export default function ForgotPassword({ byCpf = false }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState()
  const [sent, setSent] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const input = event.currentTarget.elements.identifier
    const invalid = byCpf ? (isValidCpf(value) ? null : messages.cpfInvalid) : validateEmail(value.trim())
    if (invalid) {
      setError(invalid)
      input.focus()
      return
    }
    const result = await requestPasswordReset(byCpf ? { cpf: value } : { email: value.trim() })
    if (!result.ok) {
      setError(messages.emailNotFound)
      input.focus()
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <AuthLayout>
        <div className="flex w-full flex-col gap-10">
          <p role="status" className="text-center text-2xl font-semibold">
            E-mail de recuperação enviado para {byCpf ? 'o endereço do seu cadastro' : maskEmail(value.trim())}. Verifique sua caixa de entrada.
          </p>
          <PrimaryButton to="/login">Ir para o Login</PrimaryButton>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <div className="flex w-full flex-col items-center gap-8">
        <form onSubmit={handleSubmit} noValidate className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-4">
            <TextField
              id="identifier"
              name="identifier"
              {...(byCpf
                ? { label: 'CPF', placeholder: 'Digite seu CPF', inputMode: 'numeric', autoComplete: 'off' }
                : { label: 'E-mail', placeholder: 'Digite seu e-mail', type: 'email', autoComplete: 'email' })}
              value={value}
              error={error}
              onChange={(event) => {
                setValue(byCpf ? formatCpf(event.target.value) : event.target.value)
                setError(undefined)
              }}
            />
            <AuthLinks
              links={[
                ...(byCpf ? [] : [{ to: '/esqueci-email', label: 'Esqueci meu e-mail' }]),
                { to: '/login', label: 'Realizar login' },
                { to: '/cadastro', label: 'Não tenho conta cadastrada' },
              ]}
            />
          </div>
          <PrimaryButton>Recuperar senha</PrimaryButton>
        </form>
        <SocialLogin />
      </div>
    </AuthLayout>
  )
}
