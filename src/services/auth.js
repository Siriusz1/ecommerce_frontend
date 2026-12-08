import { api, ApiError } from './api'
import { toUser } from './adapters'

// Sessão real: o login guarda o usuário num cookie JSESSIONID (HttpOnly) no backend. Aqui só
// traduzimos as chamadas para o contrato `{ ok: true, ... } | { ok: false, reason }` que as
// telas já esperam. O backend chaveia o usuário pelo `id` numérico — por isso o login guarda
// esse id na sessão do front (AuthProvider) e as demais funções recebem `{ id }`.

// O cadastro cria a conta e já entra: o backend não abre sessão no cadastro, então fazemos o
// login em seguida para preservar o fluxo de "criou a conta e já está logado".
export async function register({ name, email, password, cpf, phone }) {
  try {
    await api.post('/usuarios', { nome: name, email, senha: password, cpf, telefone: phone || null })
    return await login({ email, password })
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) return { ok: false, reason: /cpf/i.test(e.message) ? 'CPF_TAKEN' : 'EMAIL_TAKEN' }
    return { ok: false, reason: 'ERROR' }
  }
}

export async function login({ email, password }) {
  try {
    const user = await api.post('/usuarios/login', { email, senha: password })
    return {
      ok: true,
      id: user.id,
      name: user.nome,
      email: user.email,
      role: user.administrador ? 'admin' : 'customer',
    }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return { ok: false, reason: 'INVALID_CREDENTIALS' }
    return { ok: false, reason: 'ERROR' }
  }
}

// O usuário da sessão atual do backend (null = visitante).
export async function getSession() {
  try {
    const user = await api.get('/usuarios/sessao')
    return { ok: true, user: user && { id: user.id, name: user.nome, email: user.email, role: user.administrador ? 'admin' : 'customer' } }
  } catch {
    return { ok: false }
  }
}

// Sem backend de e-mail ainda: mantém o stub.
export async function requestPasswordReset() {
  return { ok: true }
}

export async function getProfile({ id }) {
  try {
    return { ok: true, profile: toUser(await api.get(`/usuarios/${id}`)) }
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 401)) return { ok: false, reason: 'NOT_FOUND' }
    return { ok: false, reason: 'ERROR' }
  }
}

// `changes` aceita name, phone e/ou cpf (traduzidos para nome/telefone/cpf no corpo da requisição).
export async function updateProfile({ id, changes }) {
  const body = {}
  if ('name' in changes) body.nome = changes.name
  if ('phone' in changes) body.telefone = changes.phone
  if ('cpf' in changes) body.cpf = changes.cpf
  try {
    return { ok: true, profile: toUser(await api.put(`/usuarios/${id}`, body)) }
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return { ok: false, reason: 'NOT_FOUND' }
    if (e instanceof ApiError && e.status === 409) return { ok: false, reason: 'EMAIL_TAKEN' }
    return { ok: false, reason: 'ERROR' }
  }
}

export async function changeEmail({ id, password, newEmail }) {
  try {
    return { ok: true, profile: toUser(await api.put(`/usuarios/${id}`, { email: newEmail, senhaAtual: password })) }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return { ok: false, reason: 'WRONG_PASSWORD' }
    if (e instanceof ApiError && e.status === 409) return { ok: false, reason: 'EMAIL_TAKEN' }
    if (e instanceof ApiError && e.status === 404) return { ok: false, reason: 'NOT_FOUND' }
    return { ok: false, reason: 'ERROR' }
  }
}

export async function changePassword({ id, currentPassword, newPassword }) {
  try {
    await api.put(`/usuarios/${id}`, { senha: newPassword, senhaAtual: currentPassword })
    return { ok: true }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return { ok: false, reason: 'WRONG_PASSWORD' }
    if (e instanceof ApiError && e.status === 404) return { ok: false, reason: 'NOT_FOUND' }
    return { ok: false, reason: 'ERROR' }
  }
}

// Excluir é exclusão lógica (o backend marca ativo = FALSE e encerra a sessão). Vale para a
// própria conta, inclusive a do administrador (o checklist pede essa opção).
export async function deleteAccount({ id }) {
  try {
    await api.del(`/usuarios/${id}`)
    return { ok: true }
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return { ok: false, reason: 'NOT_FOUND' }
    return { ok: false, reason: 'ERROR' }
  }
}

// Quem é admin é decidido no login (`role === 'admin'`); o e-mail específico deixou de importar.
export const isAdminAccount = (user) => user?.role === 'admin'
