import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import arrowLeft from '../assets/icons/auth/arrow-left.svg'
import arrowRight from '../assets/icons/auth/arrow-right.svg'
import Button from '../components/Button'
import PasswordField from '../components/PasswordField'
import TextField from '../components/TextField'
import AccountNotice from '../components/auth/AccountNotice'
import AuthLayout from '../components/auth/AuthLayout'
import AuthLinks from '../components/auth/AuthLinks'
import PrimaryButton from '../components/auth/PrimaryButton'
import { useAuth } from '../context/useAuth'
import { register } from '../services/auth'
import { MIN_PASSWORD_LENGTH, hasFullName, messages, validateEmail } from '../utils/authValidation'
import { formatCpf, formatPhone, isValidCpf, onlyDigits } from '../utils/format'

const EMPTY = { name: '', cpf: '', phone: '', email: '', password: '', confirmPassword: '' }

// Cada etapa valida só os campos dela, todos de uma vez (o Figma mostra os erros juntos).
function validatePersonal({ name, cpf, phone }) {
  const errors = {}
  if (!hasFullName(name)) errors.name = messages.nameIncomplete
  if (!isValidCpf(cpf)) errors.cpf = messages.cpfInvalid
  if (phone && ![10, 11].includes(onlyDigits(phone).length)) errors.phone = messages.phoneInvalid
  return errors
}

function validateAccess({ email, password, confirmPassword }) {
  const errors = {}
  const emailError = validateEmail(email.trim())
  if (emailError) errors.email = emailError
  if (password.length < MIN_PASSWORD_LENGTH) errors.password = messages.passwordTooShort
  if (confirmPassword !== password) errors.confirmPassword = messages.passwordsDiffer
  return errors
}

// Cadastro em duas etapas: dados pessoais (nome, CPF e telefone) e dados de acesso (e-mail e senha). O que foi digitado
// continua ao ir e voltar. O CPF repetido só é descoberto ao cadastrar, e aí a tela volta para a 1ª etapa com o erro nele.
export default function Register() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { signIn } = useAuth()
  const [step, setStep] = useState('personal')
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const formRef = useRef(null)

  // O foco vai para o primeiro campo com erro.
  useEffect(() => {
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [errors])

  const bind = (field, format = (value) => value) => ({
    id: field,
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (event) => {
      const value = format(event.target.value)
      setValues((current) => ({ ...current, [field]: value }))
      if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
    },
  })

  const submitPersonal = (event) => {
    event.preventDefault()
    const found = validatePersonal(values)
    setErrors(found)
    if (Object.keys(found).length === 0) setStep('access')
  }

  const submitAccess = async (event) => {
    event.preventDefault()
    const found = validateAccess(values)
    setErrors(found)
    if (Object.keys(found).length > 0 || sending) return

    setSending(true)
    const result = await register({ ...values, name: values.name.trim(), email: values.email.trim() })
    setSending(false)
    if (!result.ok) {
      if (result.reason === 'CPF_TAKEN') {
        setStep('personal')
        setErrors({ cpf: messages.cpfTaken })
      } else setErrors({ email: result.reason === 'EMAIL_TAKEN' ? messages.emailTaken : messages.serverError })
      return
    }
    // Conta criada = já entrou (sem passar pelo login) e volta para a última tela de antes de começar o cadastro/login
    // (`from`: o botão "Login" da navbar e a barreira do checkout o informam); sem isso, a Home.
    signIn({ id: result.id, name: result.name, email: result.email, role: result.role })
    navigate(state?.from ?? '/', { replace: true })
  }

  const personal = step === 'personal'
  return (
    <AuthLayout>
      {state?.needsAccount && <AccountNotice />}
      <h1 className="text-4xl font-semibold text-red-300">{personal ? 'Dados pessoais' : 'Dados de acesso'}</h1>

      {/* `key`: cada etapa é um formulário próprio. */}
      <form key={step} ref={formRef} onSubmit={personal ? submitPersonal : submitAccess} noValidate className="flex w-full flex-col gap-10">
        {personal ? (
          <>
            <div className="flex flex-col gap-4">
              <TextField label="Nome e sobrenome" placeholder="Nome e Sobrenome*" autoComplete="name" {...bind('name')} />
              <TextField label="CPF" placeholder="CPF*" inputMode="numeric" autoComplete="off" {...bind('cpf', formatCpf)} />
              <TextField label="Telefone" placeholder="Telefone" inputMode="tel" autoComplete="tel" {...bind('phone', formatPhone)} />
              <AuthLinks
                links={[
                  { to: '/login', label: 'Realizar login' },
                  { to: '/esqueci-senha', label: 'Não consigo iniciar a sessão' },
                ]}
              />
            </div>
            <PrimaryButton>
              Próximo
              <img src={arrowRight} alt="" className="size-6" />
            </PrimaryButton>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-4">
              <TextField type="email" label="E-mail" placeholder="Digite seu e-mail*" autoComplete="email" {...bind('email')} />
              {/* A dica de tamanho é fixa (não some ao digitar); o erro a substitui, como no Figma. */}
              <PasswordField label="Senha" placeholder="Digite sua senha*" autoComplete="new-password" hint={messages.passwordGuide} {...bind('password')} />
              <PasswordField label="Confirme sua senha" placeholder="Confirme sua senha*" autoComplete="new-password" {...bind('confirmPassword')} />
            </div>
            <div className="flex flex-col gap-4">
              <PrimaryButton disabled={sending}>Realizar cadastro</PrimaryButton>
              <Button
                size="large"
                variant="outline"
                onClick={() => {
                  setErrors({})
                  setStep('personal')
                }}
                className="group h-14! w-full gap-2!"
              >
                <img src={arrowLeft} alt="" className="size-6 group-hover:brightness-0 group-hover:invert" />
                Dados pessoais
              </Button>
            </div>
          </>
        )}
      </form>
    </AuthLayout>
  )
}
