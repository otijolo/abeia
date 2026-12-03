export const paletasDaltonismo = [
  { value: 'padrao', label: 'Padrão' },
  { value: 'alternativa', label: 'Paleta alternativa' },
  { value: 'protanopia', label: 'Protanopia' },
  { value: 'deuteranopia', label: 'Deuteranopia' },
  { value: 'tritanopia', label: 'Tritanopia' },
] as const

export type PaletaDaltonismo = typeof paletasDaltonismo[number]['value']

function lerPaletaDaltonismo(valor: unknown): PaletaDaltonismo {
  if (valor === true) return 'alternativa'
  return paletasDaltonismo.find((opcao) => opcao.value === valor)?.value ?? 'padrao'
}

export type Preferencias = {
  texto: 'padrao' | 'grande' | 'muito-grande'
  leitura: boolean
  contraste: boolean
  daltonismo: PaletaDaltonismo
  reduzirMovimento: boolean
}

const chave = 'abeia_preferencias_acessibilidade'
export const padrao: Preferencias = {
  texto: 'padrao', leitura: false, contraste: false, daltonismo: 'padrao', reduzirMovimento: false
}

export function lerPreferencias(): Preferencias {
  try {
    const valor = JSON.parse(localStorage.getItem(chave) ?? 'null')
    return {
      texto: valor?.texto === 'grande' || valor?.texto === 'muito-grande' ? valor.texto : 'padrao',
      leitura: valor?.leitura === true,
      contraste: valor?.contraste === true,
      daltonismo: lerPaletaDaltonismo(valor?.daltonismo),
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
  raiz.dataset.daltonismo = preferencias.daltonismo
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
