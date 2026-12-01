import { auth } from './firebase'
import { handleLocalMockRequest } from './mockStore'
import {
  PREFIXO_ID_TEMPORARIO,
  adicionarNaFila,
  concluirEnvio,
  pendentesDoUsuario,
  recusarEnvio,
  registrarFalha
} from './filaOffline'
import { guardarLeitura, lerLocal, registrarGravacao } from './cacheOffline'

/** Endereço da API Java. A demonstração precisa ser escolhida na tela de login. */
export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8088/api').replace(/\/$/, '')

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const MENSAGEM_SEM_SERVIDOR = 'Não foi possível acessar o servidor. Ele pode estar iniciando; tente novamente em instantes.'

function ehTempoEsgotado(erro: unknown) {
  const nome = (erro as { name?: string } | null)?.name
  return nome === 'TimeoutError' || nome === 'AbortError'
}

/** O Firebase não conseguiu renovar o login por falta de internet. */
function ehFalhaDeRede(erro: unknown) {
  return (erro as { code?: string } | null)?.code === 'auth/network-request-failed'
}

async function enviarParaApi(token: string, endpoint: string, options: RequestInit): Promise<Response> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  headers.set('Authorization', `Bearer ${token}`)
  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    signal: options.signal ?? AbortSignal.timeout(90000)
  })
}

/**
 * Guarda a gravação no aparelho e devolve uma resposta provisória para a tela
 * seguir normalmente. Cadastros recebem um ID "offline-..." até sincronizar.
 */
function guardarParaDepois<T>(uid: string, endpoint: string, method: string, body: RequestInit['body']): T {
  let envio
  try {
    envio = adicionarNaFila({
      uid,
      endpoint,
      method,
      body: typeof body === 'string' ? body : undefined
    })
  } catch {
    // localStorage cheio ou bloqueado (ex.: navegação privada): não finge que salvou.
    throw new Error('Sem conexão e sem espaço para guardar os dados no aparelho. Tente novamente quando a internet voltar.')
  }
  if (!envio.idTemporario) return null as T
  let dados: Record<string, unknown> = {}
  try {
    dados = envio.body ? JSON.parse(envio.body) : {}
  } catch {
    // Corpo não é JSON: devolve só o ID provisório.
  }
  return { ...dados, id: envio.idTemporario } as T
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  await auth.authStateReady()
  if (sessionStorage.getItem('abeia_modo_demo') === '1') {
    return handleLocalMockRequest<T>(endpoint, options)
  }
  const usuario = auth.currentUser
  if (!usuario) throw new ApiError(401, 'Sua sessão terminou. Entre novamente na sua conta.')

  const method = (options.method || 'GET').toUpperCase()
  if (method === 'GET') return lerDados<T>(usuario, endpoint, options)

  // Se já há envios esperando, este entra no fim da fila para manter a ordem
  // (ex.: editar uma colmeia que foi cadastrada sem internet).
  const temPendentes = pendentesDoUsuario(usuario.uid).length > 0
  const usaIdTemporario = endpoint.includes(PREFIXO_ID_TEMPORARIO)
    || (typeof options.body === 'string' && options.body.includes(PREFIXO_ID_TEMPORARIO))
  if (temPendentes || usaIdTemporario) {
    const resultado = guardarParaDepois<T>(usuario.uid, endpoint, method, options.body)
    void sincronizarEnviosPendentes()
    return resultado
  }

  let response: Response
  try {
    response = await enviarParaApi(await usuario.getIdToken(), endpoint, options)
  } catch (erro) {
    // Sem internet: a gravação fica salva no aparelho e é enviada depois.
    // Tempo esgotado não entra na fila, pois o servidor pode ter recebido e
    // reenviar criaria um registro duplicado.
    if (!ehTempoEsgotado(erro)) {
      return guardarParaDepois<T>(usuario.uid, endpoint, method, options.body)
    }
    throw new Error(MENSAGEM_SEM_SERVIDOR)
  }

  if (!response.ok) {
    const dados = await response.json().catch(() => null) as { message?: string } | null
    throw new ApiError(response.status, dados?.message || `Não foi possível concluir a operação (${response.status}).`)
  }
  const resposta = response.status === 204 ? null : await response.json() as T
  registrarGravacao(usuario.uid, { endpoint, method, body: typeof options.body === 'string' ? options.body : undefined }, resposta)
  return resposta as T
}

type Usuario = NonNullable<typeof auth.currentUser>

/**
 * Leitura: busca no servidor e guarda uma cópia no aparelho. Sem internet
 * (ou com o servidor fora do ar), responde com a cópia do aparelho.
 * Em ambos os casos as gravações ainda na fila aparecem no resultado.
 */
async function lerDados<T>(usuario: Usuario, endpoint: string, options: RequestInit): Promise<T> {
  const pendentes = pendentesDoUsuario(usuario.uid)
  const respostaLocal = () => {
    const local = lerLocal(usuario.uid, endpoint, pendentes)
    return local.encontrado ? local.dados as T : undefined
  }

  // Itens criados sem internet ainda não existem no servidor.
  if (endpoint.includes(PREFIXO_ID_TEMPORARIO)) {
    const local = respostaLocal()
    if (local === undefined) throw new ApiError(404, 'Registro não encontrado.')
    return local
  }

  let response: Response
  try {
    response = await enviarParaApi(await usuario.getIdToken(), endpoint, options)
  } catch {
    const local = respostaLocal()
    if (local !== undefined) return local
    throw new Error(MENSAGEM_SEM_SERVIDOR)
  }

  if (!response.ok) {
    if (response.status >= 500) {
      const local = respostaLocal()
      if (local !== undefined) return local
    }
    const dados = await response.json().catch(() => null) as { message?: string } | null
    throw new ApiError(response.status, dados?.message || `Não foi possível concluir a operação (${response.status}).`)
  }

  const dados = response.status === 204 ? null : await response.json() as T
  guardarLeitura(usuario.uid, endpoint, dados)
  if (pendentes.length === 0) return dados as T
  // Com envios esperando, mostra o servidor + o que ainda vai ser enviado.
  const combinado = respostaLocal()
  return (combinado === undefined ? dados : combinado) as T
}

let sincronizacaoEmAndamento: Promise<void> | null = null

/**
 * Reenvia, em ordem, as gravações feitas sem internet pela conta atual.
 * Para no primeiro erro de rede ou do servidor e tenta de novo depois.
 */
export function sincronizarEnviosPendentes(): Promise<void> {
  if (!sincronizacaoEmAndamento) {
    // A trava entre abas evita que duas abas abertas enviem o mesmo item.
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
    const tarefa = locks
      ? locks.request('abeia-fila-offline', () => enviarFila())
      : enviarFila()
    sincronizacaoEmAndamento = tarefa.finally(() => {
      sincronizacaoEmAndamento = null
    })
  }
  return sincronizacaoEmAndamento
}

async function enviarFila(): Promise<void> {
  await auth.authStateReady()
  if (sessionStorage.getItem('abeia_modo_demo') === '1') return
  const usuario = auth.currentUser
  if (!usuario) return

  for (;;) {
    const envio = pendentesDoUsuario(usuario.uid)[0]
    if (!envio) return

    let token: string
    try {
      token = await usuario.getIdToken()
    } catch (erro) {
      if (ehFalhaDeRede(erro)) return // Continua sem conexão.
      // Login inválido/expirado: conta como tentativa para a fila não travar.
      if (registrarFalha(envio, 'Sua sessão terminou. Entre novamente na sua conta')) return
      continue
    }

    let response: Response
    try {
      response = await enviarParaApi(token, envio.endpoint, {
        method: envio.method,
        body: envio.body
      })
    } catch {
      return // Continua sem conexão.
    }

    if (response.ok) {
      const dados = response.status === 204
        ? null
        : await response.json().catch(() => null) as { id?: string } | null
      concluirEnvio(envio, dados?.id)
      // O envio saiu da fila: grava o resultado no espelho para continuar aparecendo offline.
      registrarGravacao(usuario.uid, envio, dados)
      continue
    }

    const erro = await response.json().catch(() => null) as { message?: string } | null
    const motivo = erro?.message || `O servidor recusou o envio (${response.status})`

    // Sessão expirada, sobrecarga ou servidor fora do ar: tenta de novo depois,
    // até o limite de tentativas. Depois disso o envio sai da fila e libera os seguintes.
    if (response.status === 401 || response.status === 408 || response.status === 429 || response.status >= 500) {
      if (registrarFalha(envio, motivo)) return
      continue
    }

    // O servidor recusou o dado (ex.: 400, 404): não adianta reenviar.
    recusarEnvio(envio, motivo)
  }
}
