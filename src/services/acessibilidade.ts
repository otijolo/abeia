export type Preferencias = {
  texto: 'padrao' | 'grande' | 'muito-grande'
  leitura: boolean
  contraste: boolean
  reduzirMovimento: boolean
}

const chave = 'abeia_preferencias_acessibilidade'
export const padrao: Preferencias = {
  texto: 'padrao', leitura: false, contraste: false, reduzirMovimento: false
}

export function lerPreferencias(): Preferencias {
  try {
    const valor = JSON.parse(localStorage.getItem(chave) ?? 'null')
    return {
      texto: valor?.texto === 'grande' || valor?.texto === 'muito-grande' ? valor.texto : 'padrao',
      leitura: valor?.leitura === true,
      contraste: valor?.contraste === true,
      reduzirMovimento: valor?.reduzirMovimento === true
    }
  } catch {
    return padrao
  }
}

export function aplicarPreferencias(preferencias: Preferencias) {
  const raiz = document.documentElement
  raiz.dataset.texto = preferencias.texto
  raiz.toggleAttribute('data-leitura', preferencias.leitura)
  raiz.toggleAttribute('data-contraste', preferencias.contraste)
  raiz.toggleAttribute('data-reduzir-movimento', preferencias.reduzirMovimento)
}

export function salvarPreferencias(preferencias: Preferencias) {
  aplicarPreferencias(preferencias)
  try {
    localStorage.setItem(chave, JSON.stringify(preferencias))
  } catch {
    // A personalização segue ativa mesmo quando o navegador bloqueia a gravação.
  }
}
