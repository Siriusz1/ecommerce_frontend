import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, SESSION_EXPIRED } from '../services/api'
import { getSession } from '../services/auth'
import { AuthContext } from './authContext'

// Quem está logado é sempre o que a sessão do backend diz (cookie JSESSIONID + GET /usuarios/sessao): nada do usuário fica
// guardado no navegador. A sessão é conferida ao abrir a página, ao voltar para a aba (a pessoa pode ter entrado com outra
// conta em outra) e sempre que a API responde que ela não vale mais.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null) // { id, name, email, role } ou null
  const [ready, setReady] = useState(false) // false até a primeira resposta do backend

  const signOut = useCallback(() => {
    setUser(null)
    api.post('/usuarios/logout').catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    const check = async () => {
      const session = await getSession()
      if (cancelled) return
      // Sem resposta (API fora do ar) não dá para afirmar nada: mantém como está.
      if (session.ok) setUser((current) => (JSON.stringify(current) === JSON.stringify(session.user) ? current : session.user))
      setReady(true)
    }
    const expire = () => setUser(null)
    check()
    window.addEventListener('focus', check)
    window.addEventListener(SESSION_EXPIRED, expire)
    return () => {
      cancelled = true
      window.removeEventListener('focus', check)
      window.removeEventListener(SESSION_EXPIRED, expire)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      ready,
      signIn: setUser,
      signOut,
      // Atualiza só alguns campos (ex.: o nome mostrado no Header depois de editar o perfil).
      updateUser: (changes) => setUser((current) => current && { ...current, ...changes }),
    }),
    [user, ready, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
