import { useState } from 'react'
import Button from '../Button'
import ConfirmDialog from '../ConfirmDialog'
import { useAuth } from '../../context/useAuth'
import { deleteAccount, isAdminAccount } from '../../services/auth'

// "Excluir meu cadastro" (fim da tela Meus dados): cartão de borda vermelha, com a confirmação em modal. Limpar a sessão
// depois de apagar basta: o ProfileLayout exige login e leva ao login.
export default function DeleteAccountCard() {
  const { user, signOut } = useAuth()
  const [confirmation, setConfirmation] = useState(null)

  const askToDelete = () =>
    setConfirmation({
      title: 'Excluir meu cadastro?',
      description: 'Você sai da conta e não consegue mais entrar com este e-mail.',
      note: 'Essa ação não pode ser desfeita.',
      confirmLabel: 'Excluir cadastro',
      onConfirm: async () => {
        setConfirmation(null)
        await deleteAccount({ id: user.id })
        signOut()
      },
    })

  return (
    <section aria-labelledby="delete-account-title" className="flex items-center justify-between gap-6 rounded-card border border-error p-6">
      <div className="flex max-w-[640px] flex-col gap-3">
        <h2 id="delete-account-title" className="text-xl font-bold text-error">
          Excluir meu cadastro
        </h2>
        <p className="text-base text-red-300">
          {isAdminAccount(user)
            ? 'Sua conta de administrador é apagada e a sessão termina. Novos administradores só podem ser criados direto no banco de dados.'
            : 'Sua conta é apagada e a sessão termina. Os pedidos já feitos continuam registrados na loja.'}
        </p>
      </div>
      <Button type="button" variant="danger-outline" onClick={askToDelete}>
        Excluir cadastro
      </Button>
      <ConfirmDialog request={confirmation} onCancel={() => setConfirmation(null)} />
    </section>
  )
}
