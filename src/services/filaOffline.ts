/**
 * Fila de envios feitos sem internet, guardada no localStorage do aparelho.
 * Cada item é uma chamada de gravação (POST/PUT/PATCH/DELETE) que será
 * reenviada para a API, na mesma ordem, quando a conexão voltar.
 */

export interface EnvioPendente {
  id: string
  /** Dono do envio: outra conta no mesmo aparelho nunca envia esta fila. */
  uid: string
  endpoint: string
  method: string
  body?: string
  criadoEm: string
  /** Em cadastros (POST), o ID provisório devolvido à tela até o servidor criar o real. */
  idTemporario?: string
  /** Quantas vezes o servidor respondeu com erro (falta de internet não conta). */
  tentativas?: number
}

/** Depois disso o envio sai da fila, para não segurar as gravações seguintes. */
export const MAXIMO_TENTATIVAS = 5

export interface EnvioRecusado extends EnvioPendente {
  motivo: string
}

const CHAVE_FILA = 'abeia_fila_offline'
const CHAVE_RECUSADOS = 'abeia_envios_recusados'
export const PREFIXO_ID_TEMPORARIO = 'offline-'
/** Disparado na janela sempre que a fila muda, para a tela atualizar o aviso. */
export const EVENTO_FILA_ALTERADA = 'abeia-fila-alterada'

function ler<T>(chave: string): T[] {
  try {
    const salvo = localStorage.getItem(chave)
    const lista = salvo ? JSON.parse(salvo) : []
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}

function gravar<T>(chave: string, lista: T[]) {
  localStorage.setItem(chave, JSON.stringify(lista))
  window.dispatchEvent(new Event(EVENTO_FILA_ALTERADA))
}

function novoId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function lerFila(): EnvioPendente[] {
  return ler<EnvioPendente>(CHAVE_FILA)
}

export function lerRecusados(): EnvioRecusado[] {
  return ler<EnvioRecusado>(CHAVE_RECUSADOS)
}

export function pendentesDoUsuario(uid: string): EnvioPendente[] {
  return lerFila().filter((envio) => envio.uid === uid)
}

export function recusadosDoUsuario(uid: string): EnvioRecusado[] {
  return lerRecusados().filter((envio) => envio.uid === uid)
}

/** Guarda o envio e devolve o item criado (com ID provisório, se for cadastro). */
export function adicionarNaFila(dados: Omit<EnvioPendente, 'id' | 'criadoEm' | 'idTemporario'>): EnvioPendente {
  const envio: EnvioPendente = {
    ...dados,
    id: novoId(),
    criadoEm: new Date().toISOString(),
    ...(dados.method === 'POST' ? { idTemporario: PREFIXO_ID_TEMPORARIO + novoId() } : {})
  }
  gravar(CHAVE_FILA, [...lerFila(), envio])
  return envio
}

/**
 * Tira da fila um envio que o servidor aceitou. Se era um cadastro, troca o ID
 * provisório pelo ID real nos envios seguintes (ex.: inspeção de uma colmeia
 * que também foi criada sem internet).
 */
export function concluirEnvio(envio: EnvioPendente, idReal?: string) {
  const restantes = lerFila()
    .filter((item) => item.id !== envio.id)
    .map((item) => {
      if (!envio.idTemporario || !idReal) return item
      return {
        ...item,
        endpoint: item.endpoint.split(envio.idTemporario).join(idReal),
        body: item.body?.split(envio.idTemporario).join(idReal)
      }
    })
  gravar(CHAVE_FILA, restantes)
}

/** O servidor recusou o envio (ex.: dado inválido): sai da fila para não travar os demais. */
export function recusarEnvio(envio: EnvioPendente, motivo: string) {
  gravar(CHAVE_FILA, lerFila().filter((item) => item.id !== envio.id))
  gravar(CHAVE_RECUSADOS, [...lerRecusados(), { ...envio, motivo }])
}

/**
 * O servidor respondeu com erro passageiro (sessão, sobrecarga, fora do ar).
 * Conta a tentativa e, ao chegar no limite, recusa o envio.
 * Devolve true se o envio ainda continua na fila.
 */
export function registrarFalha(envio: EnvioPendente, motivo: string): boolean {
  const tentativas = (envio.tentativas ?? 0) + 1
  if (tentativas >= MAXIMO_TENTATIVAS) {
    recusarEnvio(envio, `${motivo} (após ${tentativas} tentativas)`)
    return false
  }
  gravar(CHAVE_FILA, lerFila().map((item) => item.id === envio.id ? { ...item, tentativas } : item))
  return true
}

/** Devolve os envios recusados da conta para a fila, na ordem em que foram feitos. */
export function reenviarRecusados(uid: string) {
  const recusados = recusadosDoUsuario(uid).map(({ motivo: _motivo, ...envio }) => ({ ...envio, tentativas: 0 }))
  if (recusados.length === 0) return
  const fila = [...recusados, ...lerFila()]
    .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
  gravar(CHAVE_FILA, fila)
  limparRecusados(uid)
}

export function limparRecusados(uid: string) {
  gravar(CHAVE_RECUSADOS, lerRecusados().filter((envio) => envio.uid !== uid))
}
