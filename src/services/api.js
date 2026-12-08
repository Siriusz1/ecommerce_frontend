// Acesso HTTP à API do Fysikos (http://localhost:8081/api). É a rede dos stubs: cada serviço
// (auth.js, adminStore.js, checkoutData.js, ...) passa a chamar `api.get/post/put/del` e traduz o
// resultado — ou a ApiError — para o `{ ok: true, ... } | { ok: false, reason }` que as telas já esperam.
//
// A sessão NÃO usa token: o login guarda o usuário num cookie JSESSIONID (HttpOnly). Por isso toda
// requisição precisa de `credentials: 'include'`, e a origem do front precisa estar em FRONTEND_ORIGIN
// (o CORS do back nunca responde `*`, porque o navegador recusa `*` junto com credenciais).

// Troque por uma URL real em produção. Em dev, 8081 é a porta do Jetty do back.
const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8081/api'

// Erro de requisição. O back devolve HTTP status + corpo {"erro": "mensagem"}; aqui vira
// `.status` (número) e `.message` (a mensagem), para cada serviço mapear no `reason` que quiser
// (os códigos de reason das telas — EMAIL_NOT_FOUND, WRONG_PASSWORD, ... — não vêm do back, então
// essa tradução fica por conta de cada serviço).
export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const SESSION_EXPIRED = 'fysikos:session-expired'

// Endereço completo de um caminho que a API devolve começando com "/" (as fotos dos produtos).
export const apiUrl = (path) => new URL(path, new URL(API_BASE, window.location.href)).href

async function request(method, path, { body, headers } = {}) {
  // Um arquivo (upload de foto) vai como está; o resto vira JSON.
  const isFile = body instanceof Blob
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: body !== undefined && !isFile ? { 'Content-Type': 'application/json', ...headers } : headers,
    body: body === undefined || isFile ? body : JSON.stringify(body),
  })

  if (response.status === 204) return null // No Content (ex.: DELETE)

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    // O backend não reconhece a sessão (venceu, saiu em outra aba ou a conta foi excluída): o AuthProvider limpa o usuário.
    // Senha errada também responde 401, mas com outra mensagem.
    if (response.status === 401 && data?.erro === 'Faca login para continuar') window.dispatchEvent(new Event(SESSION_EXPIRED))
    throw new ApiError(response.status, data?.erro ?? `Erro ${response.status}`)
  }

  return data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  del: (path) => request('DELETE', path),
}
