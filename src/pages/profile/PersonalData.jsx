import { useEffect, useState } from 'react'
import AccessDataCard from '../../components/profile/AccessDataCard'
import DeleteAccountCard from '../../components/profile/DeleteAccountCard'
import PersonalDataCard from '../../components/profile/PersonalDataCard'
import { useAuth } from '../../context/useAuth'
import { getProfile } from '../../services/auth'

// "Meus dados": dados pessoais, dados de acesso e "Excluir minha conta", empilhados com 32px entre eles.
export default function PersonalData() {
  const { user, signOut } = useAuth()
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    let cancelled = false
    getProfile({ id: user.id }).then((result) => {
      if (cancelled) return
      // NOT_FOUND = a sessão guardada no navegador não existe mais no "servidor": volta para o login.
      if (result.ok) setProfile(result.profile)
      else signOut()
    })
    return () => {
      cancelled = true
    }
  }, [user.id, signOut])

  if (!profile) return null

  return (
    <div className="flex flex-col gap-8">
      <PersonalDataCard profile={profile} onProfileChange={setProfile} />
      <AccessDataCard profile={profile} onProfileChange={setProfile} />
      <DeleteAccountCard />
    </div>
  )
}
