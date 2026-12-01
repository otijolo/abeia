/** Exibe também as datas ISO da API no formato usado nas telas. */
export function formatarData(valor: string): string {
  return valor.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1')
}

/** Converte datas existentes para o valor exigido pelo calendário nativo. */
export function dataParaCalendario(valor: string): string {
  const dataInformada = valor.trim()
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dataInformada)
  const iso = br ? `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}` : dataInformada
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''

  const [ano, mes, dia] = iso.split('-')
  const data = new Date(0)
  data.setUTCFullYear(Number(ano), Number(mes) - 1, Number(dia))
  if (ano === '0000' || data.getUTCFullYear() !== Number(ano) ||
      data.getUTCMonth() !== Number(mes) - 1 || data.getUTCDate() !== Number(dia)) return ''

  return iso
}

export function dataNoIntervalo(valor: string, inicio: string, fim: string): boolean {
  if (!inicio && !fim) return true
  const data = dataParaCalendario(valor)
  return Boolean(data && (!inicio || data >= inicio) && (!fim || data <= fim))
}

export function hojeNoCalendario(agora = new Date()): string {
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function compararDatasDecrescente(a: string, b: string): number {
  const primeira = formatarData(a).split('/').reverse().join('-')
  const segunda = formatarData(b).split('/').reverse().join('-')
  return segunda.localeCompare(primeira)
}
