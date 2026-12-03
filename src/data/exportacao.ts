export interface Tabela {
  titulo: string
  colunas: string[]
  linhas: (string | number)[][]
}

function celula(valor: string | number): string {
  // Número com vírgula, como o Excel em português espera.
  if (typeof valor === 'number') return String(valor).replace('.', ',')
  // Texto que começa com estes símbolos seria executado como fórmula na planilha.
  const texto = /^[\s]*[=+\-@]/.test(valor) ? `'${valor}` : valor
  return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

/** CSV para Excel em português: separador ";" e BOM para os acentos. */
export function gerarCsv(cabecalho: string[], tabelas: Tabela[]): string {
  const linhas = cabecalho.map(celula)
  for (const tabela of tabelas) {
    linhas.push('', celula(tabela.titulo), tabela.colunas.map(celula).join(';'))
    if (tabela.linhas.length === 0) linhas.push('Nenhum registro')
    for (const linha of tabela.linhas) linhas.push(linha.map(celula).join(';'))
  }
  return '﻿' + linhas.join('\r\n') + '\r\n'
}

/** "Relatório de Produção - Sítio" -> "relatorio-de-producao-sitio" */
export function nomeDeArquivo(titulo: string): string {
  return titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'relatorio'
}

export function baixarCsv(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${nome}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
