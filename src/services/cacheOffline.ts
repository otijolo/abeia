/**
 * Espelho local (localStorage) dos dados lidos da API, para as telas abrirem
 * sem internet. Cada conta tem o seu espelho. As gravações que ainda estão na
 * fila offline são aplicadas por cima na hora da leitura, então um apiário
 * criado sem internet já aparece nas listas e pode ser escolhido nos formulários.
 */

type Item = Record<string, unknown> & { id: string }

interface Espelho {
  colecoes: Record<string, Record<string, Item>>
  perfil: Record<string, unknown> | null
  /** Leituras já feitas com sucesso: só elas podem ser respondidas offline. */
  carregadas: string[]
}

interface GravacaoPendente {
  endpoint: string
  method: string
  body?: string
  idTemporario?: string
}

type Consulta =
  | { tipo: 'perfil' }
  | { tipo: 'lista'; colecao: string; filtro?: [string, string] }
  | { tipo: 'item'; colecao: string; id: string; sufixo?: string }

const COLECOES = ['apiarios', 'colmeias', 'inspecoes', 'alertas', 'producoes']

function chave(uid: string) {
  return `abeia_espelho_${uid}`
}

function espelhoVazio(): Espelho {
  return { colecoes: {}, perfil: null, carregadas: [] }
}

function lerEspelho(uid: string): Espelho {
  try {
    const salvo = localStorage.getItem(chave(uid))
    if (!salvo) return espelhoVazio()
    const dados = JSON.parse(salvo) as Espelho
    return { ...espelhoVazio(), ...dados }
  } catch {
    return espelhoVazio()
  }
}

function gravarEspelho(uid: string, espelho: Espelho) {
  try {
    localStorage.setItem(chave(uid), JSON.stringify(espelho))
  } catch {
    // Sem espaço: o app continua funcionando online, só perde a cópia offline.
  }
}

/** Traduz o endereço da API para o que ele representa nos dados. */
export function interpretarEndpoint(endpoint: string): Consulta | null {
  const [caminho, query = ''] = endpoint.split('?')
  const partes = caminho.split('/').filter(Boolean).map(decodeURIComponent)
  if (partes[0] === 'perfil') return { tipo: 'perfil' }
  const colecao = partes[0]
  if (!COLECOES.includes(colecao)) return null

  if (partes.length === 1) {
    const parametros = [...new URLSearchParams(query).entries()]
    return parametros.length === 1
      ? { tipo: 'lista', colecao, filtro: parametros[0] }
      : parametros.length === 0 ? { tipo: 'lista', colecao } : null
  }
  if (partes.length === 3 && colecao === 'producoes' && partes[1] === 'colmeia') {
    return { tipo: 'lista', colecao, filtro: ['colmeiaId', partes[2]] }
  }
  if (partes.length === 2) return { tipo: 'item', colecao, id: partes[1] }
  if (partes.length === 3) return { tipo: 'item', colecao, id: partes[1], sufixo: partes[2] }
  return null
}

function chaveLeitura(consulta: Consulta) {
  if (consulta.tipo === 'perfil') return 'perfil'
  if (consulta.tipo === 'item') return `${consulta.colecao}/${consulta.id}`
  return consulta.filtro ? `${consulta.colecao}?${consulta.filtro[0]}=${consulta.filtro[1]}` : consulta.colecao
}

function ehItem(valor: unknown): valor is Item {
  return typeof valor === 'object' && valor !== null && typeof (valor as Item).id === 'string'
}

/** O servidor apaga junto os registros da colmeia; a cópia do aparelho acompanha. */
function removerRegistrosDaColmeia(espelho: Espelho, colmeiaId: string) {
  for (const nome of ['inspecoes', 'producoes', 'alertas']) {
    const itens = espelho.colecoes[nome] ?? {}
    for (const item of Object.values(itens)) if (item.colmeiaId === colmeiaId) delete itens[item.id]
  }
}

/** Aplica uma gravação (feita ou pendente) sobre o espelho. */
function aplicar(espelho: Espelho, gravacao: GravacaoPendente, resposta?: unknown) {
  const consulta = interpretarEndpoint(gravacao.endpoint)
  if (!consulta) return
  let corpo: Record<string, unknown> = {}
  try {
    corpo = gravacao.body ? JSON.parse(gravacao.body) : {}
  } catch {
    // Corpo inválido: só remoções fazem sentido.
  }
  const method = gravacao.method.toUpperCase()

  if (consulta.tipo === 'perfil') {
    if (method === 'DELETE') espelho.perfil = null
    else espelho.perfil = { ...(espelho.perfil ?? {}), ...corpo, ...(ehItem(resposta) ? resposta : {}) }
    return
  }

  const colecao = (espelho.colecoes[consulta.colecao] ??= {})
  if (consulta.tipo === 'lista' && method === 'POST') {
    const novo = ehItem(resposta)
      ? resposta
      : { ...corpo, id: gravacao.idTemporario ?? String(corpo.id ?? '') } as Item
    if (novo.id) colecao[novo.id] = novo
  } else if (consulta.tipo === 'item') {
    if (method === 'DELETE' && !consulta.sufixo) {
      delete colecao[consulta.id]
      if (consulta.colecao === 'colmeias') removerRegistrosDaColmeia(espelho, consulta.id)
    }
    else if (colecao[consulta.id]) colecao[consulta.id] = { ...colecao[consulta.id], ...corpo, id: consulta.id }
  }
}

/** Guarda o resultado de uma leitura feita com sucesso no servidor. */
export function guardarLeitura(uid: string, endpoint: string, dados: unknown) {
  const consulta = interpretarEndpoint(endpoint)
  if (!consulta) return
  const espelho = lerEspelho(uid)

  if (consulta.tipo === 'perfil') {
    espelho.perfil = (dados as Record<string, unknown> | null) ?? null
  } else if (consulta.tipo === 'item') {
    if (ehItem(dados)) (espelho.colecoes[consulta.colecao] ??= {})[dados.id] = dados
  } else if (Array.isArray(dados)) {
    const atual = espelho.colecoes[consulta.colecao] ?? {}
    // A lista completa substitui tudo (assim exclusões feitas em outro aparelho somem);
    // a lista filtrada substitui só os itens daquele filtro.
    const mantidos = consulta.filtro
      ? Object.fromEntries(Object.entries(atual).filter(([, item]) => String(item[consulta.filtro![0]]) !== consulta.filtro![1]))
      : {}
    for (const item of dados) if (ehItem(item)) mantidos[item.id] = item
    espelho.colecoes[consulta.colecao] = mantidos
  } else {
    return
  }

  const lida = chaveLeitura(consulta)
  if (!espelho.carregadas.includes(lida)) espelho.carregadas.push(lida)
  gravarEspelho(uid, espelho)
}

/** Atualiza o espelho depois que o servidor aceitou uma gravação. */
export function registrarGravacao(uid: string, gravacao: GravacaoPendente, resposta?: unknown) {
  const espelho = lerEspelho(uid)
  aplicar(espelho, gravacao, resposta)
  gravarEspelho(uid, espelho)
}

/**
 * Responde uma leitura com os dados do aparelho + gravações pendentes.
 * `encontrado: false` quando o aparelho não tem como responder.
 */
export function lerLocal(uid: string, endpoint: string, pendentes: GravacaoPendente[]): { encontrado: boolean; dados?: unknown } {
  const consulta = interpretarEndpoint(endpoint)
  if (!consulta) return { encontrado: false }
  const espelho = lerEspelho(uid)
  for (const pendente of pendentes) aplicar(espelho, pendente)

  if (consulta.tipo === 'perfil') {
    return espelho.carregadas.includes('perfil') || espelho.perfil
      ? { encontrado: true, dados: espelho.perfil }
      : { encontrado: false }
  }

  const colecao = espelho.colecoes[consulta.colecao] ?? {}
  if (consulta.tipo === 'item') {
    const item = colecao[consulta.id]
    return item ? { encontrado: true, dados: item } : { encontrado: false }
  }

  const listaCompleta = espelho.carregadas.includes(consulta.colecao)
  const listaFiltrada = espelho.carregadas.includes(chaveLeitura(consulta))
  const temPendente = pendentes.some((p) => interpretarEndpoint(p.endpoint)?.tipo === 'lista'
    && (interpretarEndpoint(p.endpoint) as { colecao: string }).colecao === consulta.colecao)
  if (!listaCompleta && !listaFiltrada && !temPendente) return { encontrado: false }

  const itens = Object.values(colecao)
  const filtro = consulta.filtro
  return { encontrado: true, dados: filtro ? itens.filter((item) => String(item[filtro[0]]) === filtro[1]) : itens }
}
