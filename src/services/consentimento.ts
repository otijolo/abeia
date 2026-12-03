export type Consentimento = 'aceito' | 'recusado'

const CHAVE = 'abeia_consentimento_analytics'
export const EVENTO_CONSENTIMENTO = 'abeia:consentimento'
let memoria: Consentimento | null = null

/** Escolha sobre o Google Analytics; null = ainda não respondeu. */
export function lerConsentimento(): Consentimento | null {
  try {
    const valor = localStorage.getItem(CHAVE)
    return valor === 'aceito' || valor === 'recusado' ? valor : null
  } catch {
    return memoria // armazenamento bloqueado: vale só até fechar a página
  }
}

/** Salva a escolha; null faz o aviso aparecer de novo. */
export function salvarConsentimento(valor: Consentimento | null) {
  memoria = valor
  try {
    if (valor) localStorage.setItem(CHAVE, valor)
    else localStorage.removeItem(CHAVE)
  } catch {
    // Sem armazenamento: segue com o valor em memória.
  }
  window.dispatchEvent(new Event(EVENTO_CONSENTIMENTO))
}
