export type Configuracoes = {
  temaEscuro: boolean
  sons: boolean
  notificacoes: boolean
}

const chave = 'abeia_configuracoes'
const padrao = { temaEscuro: false, sons: false, notificacoes: false }
export const eventoConfiguracoes = 'abeia:configuracoes'
let configuracoes = lerConfiguracoesSalvas()
let audio: AudioContext | undefined

function lerConfiguracoesSalvas(): Configuracoes {
  try {
    const valor = JSON.parse(localStorage.getItem(chave) ?? 'null')
    return {
      temaEscuro: valor?.temaEscuro === true,
      sons: valor?.sons === true,
      notificacoes: valor?.notificacoes === true,
    }
  } catch {
    return padrao
  }
}

export function lerConfiguracoes() {
  return configuracoes
}

export function aplicarConfiguracoes() {
  if (configuracoes.temaEscuro) document.documentElement.dataset.tema = 'escuro'
  else delete document.documentElement.dataset.tema
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content', configuracoes.temaEscuro ? '#232321' : '#FFFFFF',
  )
}

export function salvarConfiguracoes(novas: Configuracoes) {
  configuracoes = novas
  aplicarConfiguracoes()
  try {
    localStorage.setItem(chave, JSON.stringify(novas))
  } catch {
    // As preferências continuam ativas enquanto esta aba estiver aberta.
  }
  window.dispatchEvent(new Event(eventoConfiguracoes))
}

window.addEventListener('storage', (event) => {
  if (event.key !== chave && event.key !== null) return
  configuracoes = lerConfiguracoesSalvas()
  aplicarConfiguracoes()
  window.dispatchEvent(new Event(eventoConfiguracoes))
})

export function tocarCliques(event: MouseEvent) {
  if (!configuracoes.sons || !event.isTrusted || !(event.target instanceof Element)) return
  const botao = event.target.closest('button, a[data-som-clique], [role="button"]')
  if (!botao || botao.matches(':disabled, [aria-disabled="true"]')) return
  if (!window.AudioContext) return

  try {
    audio ??= new AudioContext()
    const contexto = audio
    void contexto.resume().then(() => {
      if (!configuracoes.sons) return
      const inicio = contexto.currentTime
      const oscilador = contexto.createOscillator()
      const volume = contexto.createGain()
      oscilador.frequency.setValueAtTime(540, inicio)
      oscilador.frequency.exponentialRampToValueAtTime(300, inicio + 0.055)
      volume.gain.setValueAtTime(0.06, inicio)
      volume.gain.exponentialRampToValueAtTime(0.001, inicio + 0.055)
      oscilador.connect(volume).connect(contexto.destination)
      oscilador.start(inicio)
      oscilador.stop(inicio + 0.06)
      oscilador.onended = () => {
        oscilador.disconnect()
        volume.disconnect()
      }
    }).catch(() => {})
  } catch {
    // Navegação e ações continuam disponíveis mesmo sem áudio.
  }
}
