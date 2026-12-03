import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase'
import { apiFetch, sincronizarEnviosPendentes } from './api'
import { lerFila } from './filaOffline'

const INTERVALO_TENTATIVAS_MS = 30_000

/** Tudo o que as telas leem; baixar de uma vez deixa o aparelho pronto para ficar sem internet. */
const LEITURAS_PARA_GUARDAR = ['/apiarios', '/colmeias', '/inspecoes', '/alertas', '/producoes', '/perfil']

let ultimaCopia = 0

/** Baixa os dados da conta para a cópia do aparelho (no máximo a cada 5 minutos). */
async function atualizarCopiaLocal() {
  if (!navigator.onLine || !auth.currentUser) return
  if (sessionStorage.getItem('abeia_modo_demo') === '1') return
  if (Date.now() - ultimaCopia < 5 * 60_000) return
  ultimaCopia = Date.now()
  // Envia o que está na fila antes, para a cópia já vir com o resultado.
  await sincronizarEnviosPendentes()
  await Promise.allSettled(LEITURAS_PARA_GUARDAR.map((endpoint) => apiFetch(endpoint)))
}

/** Tenta enviar a fila offline ao abrir o app, ao entrar na conta e quando a internet volta. */
export function iniciarSincronizacaoOffline() {
  const tentar = () => {
    if (navigator.onLine && lerFila().length > 0) void sincronizarEnviosPendentes()
  }

  window.addEventListener('online', () => {
    ultimaCopia = 0 // a conexão voltou: vale atualizar a cópia na hora
    tentar()
    void atualizarCopiaLocal()
  })
  window.addEventListener('focus', tentar)
  onAuthStateChanged(auth, (usuario) => {
    tentar()
    if (usuario) {
      ultimaCopia = 0
      void atualizarCopiaLocal()
    }
  })
  // O evento "online" não dispara quando a rede existe mas o servidor estava fora.
  setInterval(tentar, INTERVALO_TENTATIVAS_MS)
}
