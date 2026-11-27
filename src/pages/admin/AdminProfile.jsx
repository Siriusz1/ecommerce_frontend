import { useEffect, useState } from 'react'
import PageTitle from '../../components/admin/PageTitle'
import AccessDataCard from '../../components/profile/AccessDataCard'
import DeleteAccountCard from '../../components/profile/DeleteAccountCard'
import PersonalDataCard from '../../components/profile/PersonalDataCard'
import { useAuth } from '../../context/useAuth'
import { getProfile } from '../../services/auth'

// "Meus dados" do administrador (/admin/meus-dados): dados pessoais, senha (o e-mail fica travado)
// e exclusão da própria conta — exatamente o que o checklist pede (item 3.3).
export default function AdminProfile() {
  const { user, signOut } = useAuth()
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    let cancelled = false
    getProfile({ id: user.id }).then((result) => {
      if (cancelled) return
      if (result.ok) setProfile(result.profile)
      else signOut() // a sessão guardada no navegador não existe mais no "servidor"
    })
    return () => {
      cancelled = true
    }
  }, [user.id, signOut])

  if (!profile) return null

  return (
    <div className="flex flex-col gap-8">
      <PageTitle title="Meus dados" description="Altere seus dados pessoais, senha ou exclua a conta." />
      <PersonalDataCard profile={profile} onProfileChange={setProfile} />
      <AccessDataCard profile={profile} onProfileChange={setProfile} emailLocked />
      <DeleteAccountCard />
    </div>
  )
}
