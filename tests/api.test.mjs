import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'

function semImports(caminho) {
  return readFileSync(new URL(caminho, import.meta.url), 'utf8')
    .replace(/^import [^;]*?from [^\r\n]*\r?\n/gms, '')
    .replace(/export /g, '')
}

/** respostas: função (url, options) => resposta ou 'rede' para simular queda. */
function cliente({ usuario = null, demo = false, falhaDeRede = false, respostas = null, armazenamento = new Map() } = {}) {
  const chamadas = []
  const codigo = semImports('../src/services/filaOffline.ts') + '\n' + semImports('../src/services/cacheOffline.ts') + '\n' + semImports('../src/services/api.ts')
    .replace('import.meta.env.VITE_API_URL', JSON.stringify('https://api.example/api'))
  const contexto = {
    auth: { currentUser: usuario, authStateReady: async () => {} },
    sessionStorage: { getItem: () => demo ? '1' : null },
    localStorage: {
      getItem: (k) => armazenamento.has(k) ? armazenamento.get(k) : null,
      setItem: (k, v) => armazenamento.set(k, String(v))
    },
    window: { dispatchEvent: () => {} },
    Event: class { constructor(tipo) { this.type = tipo } },
    handleLocalMockRequest: async (endpoint) => {
      chamadas.push({ tipo: 'demo', endpoint })
      return []
    },
    Headers,
    AbortSignal,
    URLSearchParams,
    fetch: async (url, options) => {
      chamadas.push({ tipo: 'api', url, options })
      const r = respostas ? respostas(url, options) : (falhaDeRede ? 'rede' : null)
      if (r === 'rede') throw new TypeError('Failed to fetch')
      if (r && r.name === 'TimeoutError') throw r
      return r ?? { ok: true, status: 200, json: async () => [] }
    }
  }
  const api = runInNewContext(
    stripTypeScriptTypes(codigo, { mode: 'transform' }) + '\n;({ apiFetch, ApiError, sincronizarEnviosPendentes, lerFila, lerRecusados, reenviarRecusados })',
    contexto
  )
  return { ...api, chamadas, armazenamento, contexto }
}

const usuario = { uid: 'u1', getIdToken: async () => 'token-do-usuario' }

test('conta autenticada usa a API e envia o token, sem usar demonstração', async () => {
  const c = cliente({ usuario })
  await c.apiFetch('/apiarios')
  assert.equal(c.chamadas.length, 1)
  assert.equal(c.chamadas[0].tipo, 'api')
  assert.equal(c.chamadas[0].options.headers.get('Authorization'), 'Bearer token-do-usuario')
})

test('demonstração explícita nunca acessa a API, mesmo se outra aba autenticar', async () => {
  const c = cliente({ usuario, demo: true })
  await c.apiFetch('/colmeias', { method: 'POST', body: '{}' })
  assert.equal(c.chamadas.length, 1)
  assert.equal(c.chamadas[0].tipo, 'demo')
})

test('sessão encerrada não vira demonstração automaticamente', async () => {
  const c = cliente()
  await assert.rejects(c.apiFetch('/apiarios'), error => error.status === 401)
  assert.equal(c.chamadas.length, 0)
})

test('falha de rede não grava no armazenamento de demonstração', async () => {
  const c = cliente({ usuario, falhaDeRede: true })
  await c.apiFetch('/colmeias', { method: 'POST', body: '{}' })
  assert.equal(c.chamadas.length, 1)
  assert.equal(c.chamadas[0].tipo, 'api')
})

test('leitura sem internet continua mostrando erro', async () => {
  const c = cliente({ usuario, falhaDeRede: true })
  await assert.rejects(c.apiFetch('/apiarios'), /servidor/)
  assert.equal(c.lerFila().length, 0)
})

test('gravação sem internet fica salva no localStorage com ID provisório', async () => {
  const c = cliente({ usuario, falhaDeRede: true })
  const criada = await c.apiFetch('/colmeias', { method: 'POST', body: JSON.stringify({ nome: 'C1' }) })
  assert.match(criada.id, /^offline-/)
  assert.equal(criada.nome, 'C1')
  const fila = c.lerFila()
  assert.equal(fila.length, 1)
  assert.equal(fila[0].uid, 'u1')
  assert.equal(fila[0].endpoint, '/colmeias')
  assert.ok(c.armazenamento.get('abeia_fila_offline'))
})

test('tempo esgotado não entra na fila, para não duplicar registros', async () => {
  const timeout = Object.assign(new Error('timeout'), { name: 'TimeoutError' })
  const c = cliente({ usuario, respostas: () => timeout })
  await assert.rejects(c.apiFetch('/colmeias', { method: 'POST', body: '{}' }), /servidor/)
  assert.equal(c.lerFila().length, 0)
})

test('ao voltar a internet envia em ordem e troca o ID provisório pelo real', async () => {
  let online = false
  const c = cliente({
    usuario,
    respostas: (url) => {
      if (!online) return 'rede'
      if (url.endsWith('/colmeias')) return { ok: true, status: 201, json: async () => ({ id: 'real-1' }) }
      return { ok: true, status: 201, json: async () => ({ id: 'insp-1' }) }
    }
  })
  const colmeia = await c.apiFetch('/colmeias', { method: 'POST', body: '{"nome":"C1"}' })
  await c.apiFetch('/inspecoes', { method: 'POST', body: JSON.stringify({ colmeiaId: colmeia.id }) })
  assert.equal(c.lerFila().length, 2)

  online = true
  await c.sincronizarEnviosPendentes()
  assert.equal(c.lerFila().length, 0)
  const enviados = c.chamadas.filter((ch) => ch.options.body && ch.url.startsWith('https'))
  const ultima = enviados[enviados.length - 1]
  assert.equal(ultima.url, 'https://api.example/api/inspecoes')
  assert.equal(JSON.parse(ultima.options.body).colmeiaId, 'real-1')
})

test('envio recusado pelo servidor sai da fila e fica registrado', async () => {
  let online = false
  const c = cliente({
    usuario,
    respostas: () => online
      ? { ok: false, status: 400, json: async () => ({ message: 'Nome obrigatório' }) }
      : 'rede'
  })
  await c.apiFetch('/apiarios', { method: 'POST', body: '{}' })
  online = true
  await c.sincronizarEnviosPendentes()
  assert.equal(c.lerFila().length, 0)
  assert.equal(c.lerRecusados()[0].motivo, 'Nome obrigatório')
})

test('fila de outra conta não é enviada', async () => {
  const armazenamento = new Map()
  const a = cliente({ usuario, falhaDeRede: true, armazenamento })
  await a.apiFetch('/apiarios', { method: 'POST', body: '{}' })
  const b = cliente({ usuario: { uid: 'u2', getIdToken: async () => 't2' }, armazenamento })
  await b.sincronizarEnviosPendentes()
  assert.equal(b.chamadas.length, 0)
  assert.equal(b.lerFila().length, 1)
})

test('sem espaço no localStorage mostra erro em vez de fingir que salvou', async () => {
  const c = cliente({ usuario, falhaDeRede: true })
  c.contexto.localStorage.setItem = () => { throw new Error('QuotaExceededError') }
  await assert.rejects(c.apiFetch('/apiarios', { method: 'POST', body: '{}' }), /sem espaço/)
})

test('servidor com erro 500 desiste após 5 tentativas e libera os envios seguintes', async () => {
  let fase = 'offline'
  const c = cliente({
    usuario,
    respostas: (url) => {
      if (fase === 'offline') return 'rede'
      if (url.endsWith('/apiarios')) return { ok: false, status: 500, json: async () => ({ message: 'Erro interno' }) }
      return { ok: true, status: 201, json: async () => ({ id: 'a1' }) }
    }
  })
  await c.apiFetch('/apiarios', { method: 'POST', body: '{}' })
  await c.apiFetch('/alertas', { method: 'POST', body: '{}' })
  fase = 'online'
  for (let i = 1; i <= 4; i++) {
    await c.sincronizarEnviosPendentes()
    assert.equal(c.lerFila().length, 2)
    assert.equal(c.lerFila()[0].tentativas, i)
  }
  await c.sincronizarEnviosPendentes()
  assert.equal(c.lerFila().length, 0, 'o alerta seguinte foi enviado')
  assert.match(c.lerRecusados()[0].motivo, /Erro interno \(após 5 tentativas\)/)
})

test('falta de internet não conta como tentativa', async () => {
  const c = cliente({ usuario, falhaDeRede: true })
  await c.apiFetch('/apiarios', { method: 'POST', body: '{}' })
  for (let i = 0; i < 10; i++) await c.sincronizarEnviosPendentes()
  assert.equal(c.lerFila().length, 1)
  assert.equal(c.lerFila()[0].tentativas, undefined)
})

test('sessão inválida conta tentativa; renovar login sem internet não conta', async () => {
  let erroToken = null
  const u = { uid: 'u1', getIdToken: async () => { if (erroToken) throw erroToken; return 't' } }
  const c = cliente({ usuario: u, falhaDeRede: true })
  await c.apiFetch('/apiarios', { method: 'POST', body: '{}' })
  erroToken = Object.assign(new Error('rede'), { code: 'auth/network-request-failed' })
  await c.sincronizarEnviosPendentes()
  assert.equal(c.lerFila()[0].tentativas, undefined)
  erroToken = Object.assign(new Error('expirou'), { code: 'auth/user-token-expired' })
  await c.sincronizarEnviosPendentes()
  assert.equal(c.lerFila()[0].tentativas, 1)
})

test('"tentar de novo" devolve os recusados para a fila na ordem original', async () => {
  let online = false
  const c = cliente({
    usuario,
    respostas: () => online ? { ok: false, status: 400, json: async () => ({}) } : 'rede'
  })
  await c.apiFetch('/apiarios', { method: 'POST', body: '{"n":1}' })
  await new Promise((r) => setTimeout(r, 2))
  await c.apiFetch('/apiarios', { method: 'POST', body: '{"n":2}' })
  online = true
  await c.sincronizarEnviosPendentes()
  assert.equal(c.lerRecusados().length, 2)
  c.reenviarRecusados('u1')
  assert.equal(c.lerRecusados().length, 0)
  assert.equal(c.lerFila().map((e) => JSON.parse(e.body).n).join(), "1,2")
  assert.equal(c.lerFila()[0].tentativas, 0)
})

// ---------- Leitura offline (espelho local) ----------

function servidor() {
  const estado = { online: true, apiarios: [{ id: 'a1', nome: 'Sítio' }], colmeias: [{ id: 'c1', apiarioId: 'a1', nome: 'C1' }] }
  let seq = 0
  const resp = (status, corpo) => ({ ok: status < 400, status, json: async () => corpo })
  const respostas = (url, options = {}) => {
    if (!estado.online) return 'rede'
    const caminho = url.replace('https://api.example/api', '')
    const metodo = options.method || 'GET'
    const [base, id] = caminho.split('?')[0].split('/').filter(Boolean)
    if (metodo === 'GET') {
      const filtro = new URLSearchParams(caminho.split('?')[1] || '')
      let lista = estado[base] || []
      for (const [k, v] of filtro) lista = lista.filter((i) => i[k] === v)
      if (!id) return resp(200, lista)
      const item = lista.find((i) => i.id === id)
      return item ? resp(200, item) : resp(404, {})
    }
    if (metodo === 'POST') {
      const novo = { ...JSON.parse(options.body), id: `srv-${++seq}` }
      estado[base].push(novo)
      return resp(201, novo)
    }
    if (metodo === 'DELETE') {
      estado[base] = estado[base].filter((i) => i.id !== id)
      return resp(204, null)
    }
    return resp(200, {})
  }
  return { estado, respostas }
}

const nomes = (lista) => Array.from(lista, (i) => i.nome).sort().join(',')

test('sem internet, a lista vem da cópia salva no aparelho', async () => {
  const s = servidor()
  const c = cliente({ usuario, respostas: s.respostas })
  await c.apiFetch('/apiarios')
  s.estado.online = false
  assert.equal(nomes(await c.apiFetch('/apiarios')), 'Sítio')
})

test('sem internet e sem nada salvo, a leitura continua dando erro', async () => {
  const s = servidor()
  s.estado.online = false
  const c = cliente({ usuario, respostas: s.respostas })
  await assert.rejects(c.apiFetch('/colmeias'), /servidor/)
})

test('o que foi criado offline aparece nas listas, nos filtros e no detalhe', async () => {
  const s = servidor()
  const c = cliente({ usuario, respostas: s.respostas })
  await c.apiFetch('/apiarios')
  await c.apiFetch('/colmeias')
  s.estado.online = false
  const apiario = await c.apiFetch('/apiarios', { method: 'POST', body: JSON.stringify({ nome: 'Novo' }) })
  await c.apiFetch('/colmeias', { method: 'POST', body: JSON.stringify({ nome: 'C2', apiarioId: apiario.id }) })
  assert.equal(nomes(await c.apiFetch('/apiarios')), 'Novo,Sítio')
  assert.equal(nomes(await c.apiFetch(`/colmeias?apiarioId=${apiario.id}`)), 'C2')
  const chamadasAntes = c.chamadas.length
  assert.equal((await c.apiFetch(`/apiarios/${apiario.id}`)).nome, 'Novo')
  assert.equal(c.chamadas.length, chamadasAntes, 'ID provisório não vai ao servidor')
})

test('edição e exclusão offline já aparecem na leitura', async () => {
  const s = servidor()
  const c = cliente({ usuario, respostas: s.respostas })
  await c.apiFetch('/colmeias')
  s.estado.online = false
  await c.apiFetch('/colmeias/c1', { method: 'PUT', body: JSON.stringify({ nome: 'C1 editada' }) })
  assert.equal((await c.apiFetch('/colmeias/c1')).nome, 'C1 editada')
  await c.apiFetch('/colmeias/c1', { method: 'DELETE' })
  assert.equal((await c.apiFetch('/colmeias')).length, 0)
})

test('depois de sincronizar, o item criado continua aparecendo offline com o ID real', async () => {
  const s = servidor()
  const c = cliente({ usuario, respostas: s.respostas })
  await c.apiFetch('/apiarios')
  s.estado.online = false
  await c.apiFetch('/apiarios', { method: 'POST', body: JSON.stringify({ nome: 'Novo' }) })
  s.estado.online = true
  await c.sincronizarEnviosPendentes()
  s.estado.online = false
  const lista = await c.apiFetch('/apiarios')
  assert.equal(nomes(lista), 'Novo,Sítio')
  assert.ok(Array.from(lista).every((a) => !a.id.startsWith('offline-')))
})

test('online, com envios esperando, a lista mostra servidor + pendentes', async () => {
  const s = servidor()
  const c = cliente({ usuario, respostas: s.respostas })
  s.estado.online = false
  await c.apiFetch('/apiarios', { method: 'POST', body: JSON.stringify({ nome: 'Pendente' }) })
  // Servidor de volta, mas o envio ainda não foi feito (fila travada por erro 500).
  const c2respostas = (u, o) => (o?.method === 'POST' ? { ok: false, status: 500, json: async () => ({}) } : s.respostas(u, o))
  s.estado.online = true
  c.contexto.fetch = async (url, options) => {
    c.chamadas.push({ tipo: 'api', url, options })
    return c2respostas(url, options)
  }
  assert.equal(nomes(await c.apiFetch('/apiarios')), 'Pendente,Sítio')
})

test('exclusão feita online sai da cópia do aparelho', async () => {
  const s = servidor()
  const c = cliente({ usuario, respostas: s.respostas })
  await c.apiFetch('/colmeias')
  await c.apiFetch('/colmeias/c1', { method: 'DELETE' })
  s.estado.online = false
  assert.equal((await c.apiFetch('/colmeias')).length, 0)
})

test('servidor fora do ar (erro 502) também usa a cópia do aparelho', async () => {
  const s = servidor()
  let fora = false
  const c = cliente({ usuario, respostas: (u, o) => fora ? { ok: false, status: 502, json: async () => ({}) } : s.respostas(u, o) })
  await c.apiFetch('/apiarios')
  fora = true
  assert.equal(nomes(await c.apiFetch('/apiarios')), 'Sítio')
})

test('cópias de contas diferentes não se misturam', async () => {
  const s = servidor()
  const armazenamento = new Map()
  const a = cliente({ usuario, respostas: s.respostas, armazenamento })
  await a.apiFetch('/apiarios')
  s.estado.online = false
  const b = cliente({ usuario: { uid: 'u2', getIdToken: async () => 't2' }, respostas: s.respostas, armazenamento })
  await assert.rejects(b.apiFetch('/apiarios'), /servidor/)
})

test('excluir colmeia offline some com os registros dela, e só dela', async () => {
  const s = servidor()
  for (const k of ['inspecoes', 'producoes', 'alertas']) {
    s.estado[k] = [{ id: 'dela', colmeiaId: 'c1' }, { id: 'outra', colmeiaId: 'c2' }]
  }
  const c = cliente({ usuario, respostas: s.respostas })
  for (const e of ['/colmeias', '/inspecoes', '/producoes', '/alertas']) await c.apiFetch(e)
  s.estado.online = false
  await c.apiFetch('/colmeias/c1', { method: 'DELETE' })
  for (const e of ['/inspecoes', '/producoes', '/alertas']) {
    assert.equal(Array.from(await c.apiFetch(e), (i) => i.id).join(','), 'outra')
  }
})
