import { listarAlertas } from './alertaService'
import { eventoConfiguracoes, lerConfiguracoes } from './configuracoes'
import { auth } from './firebase'

const atraso = 24 * 60 * 60 * 1000
const intervalo = 15 * 60 * 1000

type Lembrete = { versao: string; vistoEm: number; avisado: boolean }

export function suportaLembretes() {
  return window.isSecureContext && 'Notification' in window && 'serviceWorker' in navigator
}

function mostrarNotificacao(registro: ServiceWorkerRegistration, tag: string) {
  return registro.showNotification('Abeia · Alerta pendente', {
    body: 'Um alerta está pendente há pelo menos 24 horas. Toque para revisar.',
    icon: '/icons/icon-192.png',
    tag,
    data: { tipo: 'abeia-alerta' },
  })
}

export async function testarNotificacao() {
  const registro = await navigator.serviceWorker.getRegistration()
  if (!registro?.active) {
    throw new Error('O Abeia ainda está preparando as notificações neste aparelho. Reabra o app e tente de novo.')
  }
  await mostrarNotificacao(registro, 'abeia-teste-notificacao')
}

export function iniciarLembretes() {
  if (!suportaLembretes()) return

  let verificando = false
  let intervaloId: number | undefined

  async function verificar() {
    if (verificando || !lerConfiguracoes().notificacoes || Notification.permission !== 'granted'
        || !navigator.onLine || document.hidden || sessionStorage.getItem('abeia_modo_demo') === '1') return
    const usuario = auth.currentUser
    if (!usuario) return

    verificando = true
    const chave = `abeia_lembretes_${usuario.uid}`
    try {
      const alertas = await listarAlertas()
      const registro = await navigator.serviceWorker.getRegistration()
      if (auth.currentUser?.uid !== usuario.uid || !lerConfiguracoes().notificacoes
          || sessionStorage.getItem('abeia_modo_demo') === '1') return

      const atualizarLembretes = async () => {
        const anteriores = JSON.parse(localStorage.getItem(chave) ?? '{}') as Record<string, Lembrete>
        const atuais: Record<string, Lembrete> = Object.create(null)
        const agora = Date.now()

        for (const alerta of alertas) {
          if (alerta.estado !== 'ativo') continue
          const versao = JSON.stringify([alerta.data, alerta.status, alerta.titulo, alerta.motivo])
          const anterior = anteriores[alerta.id]
          const lembrete = anterior?.versao === versao
            ? anterior : { versao, vistoEm: agora, avisado: false }
          atuais[alerta.id] = lembrete

          if (!registro?.active || lembrete.avisado || agora - lembrete.vistoEm < atraso) continue
          if (!lerConfiguracoes().notificacoes || auth.currentUser?.uid !== usuario.uid) return
          await mostrarNotificacao(registro, `abeia-alerta-${alerta.id}`)
          lembrete.avisado = true
          anteriores[alerta.id] = lembrete
          localStorage.setItem(chave, JSON.stringify(anteriores))
        }

        localStorage.setItem(chave, JSON.stringify(atuais))
      }

      if (navigator.locks) await navigator.locks.request(chave, atualizarLembretes)
      else await atualizarLembretes()
    } catch {
      // A próxima checagem tenta novamente após falha de rede, permissão ou armazenamento.
    } finally {
      verificando = false
    }
  }

  function sincronizar() {
    if (intervaloId !== undefined) window.clearInterval(intervaloId)
    intervaloId = undefined
    if (!lerConfiguracoes().notificacoes) return
    intervaloId = window.setInterval(() => { void verificar() }, intervalo)
    void verificar()
  }

  window.addEventListener(eventoConfiguracoes, sincronizar)
  window.addEventListener('online', () => { void verificar() })
  document.addEventListener('visibilitychange', () => { void verificar() })
  auth.onAuthStateChanged(() => { void verificar() })
  sincronizar()
}
