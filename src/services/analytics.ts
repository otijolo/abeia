import { getAnalytics, isSupported, setAnalyticsCollectionEnabled, type Analytics } from 'firebase/analytics'
import { app } from './firebase'
import { EVENTO_CONSENTIMENTO, lerConsentimento } from './consentimento'

let analytics: Analytics | null = null

function apagarCookies() {
  for (const cookie of document.cookie.split(';')) {
    const nome = cookie.split('=')[0].trim()
    if (!/^_ga(_|$)/.test(nome)) continue
    document.cookie = `${nome}=; Max-Age=0; path=/`
    const partes = location.hostname.split('.')
    for (let i = 0; i < partes.length - 1; i++) {
      document.cookie = `${nome}=; Max-Age=0; path=/; domain=.${partes.slice(i).join('.')}`
    }
  }
}

async function aplicar() {
  if (lerConsentimento() !== 'aceito') {
    if (analytics) setAnalyticsCollectionEnabled(analytics, false)
    apagarCookies()
    return
  }
  try {
    if (!analytics) {
      if (!(await isSupported())) return
      // A pessoa pode ter mudado de ideia enquanto o suporte era verificado.
      if (lerConsentimento() !== 'aceito') return
      analytics = getAnalytics(app)
    }
    setAnalyticsCollectionEnabled(analytics, true)
  } catch (erro) {
    console.warn('Analytics não iniciado:', erro)
  }
}

/** O Google Analytics só é carregado depois do aceite. */
export function iniciarAnalyticsComConsentimento() {
  window.addEventListener(EVENTO_CONSENTIMENTO, () => void aplicar())
  void aplicar()
}
