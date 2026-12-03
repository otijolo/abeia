import { createPortal } from 'react-dom'
import type { Tabela } from '../../data/exportacao'
import './RelatorioImpresso.css'

interface Props {
  titulo: string
  linhas: string[]
  tabelas: Tabela[]
}

/** Versão do relatório que só aparece na impressão ("Salvar como PDF"). */
export function RelatorioImpresso({ titulo, linhas, tabelas }: Props) {
  return createPortal(
    <div className="relatorio-impresso">
      <h1>Abeia · {titulo}</h1>
      {linhas.map((linha) => <p key={linha}>{linha}</p>)}
      {tabelas.map((tabela) => (
        <section key={tabela.titulo}>
          <h2>{tabela.titulo}</h2>
          {tabela.linhas.length === 0 ? <p>Nenhum registro</p> : (
            <table>
              <thead><tr>{tabela.colunas.map((coluna) => <th key={coluna}>{coluna}</th>)}</tr></thead>
              <tbody>
                {tabela.linhas.map((linha, i) => (
                  <tr key={i}>
                    {linha.map((valor, j) => (
                      <td key={j}>{typeof valor === 'number' ? valor.toLocaleString('pt-BR') : valor}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ))}
    </div>,
    document.body
  )
}
