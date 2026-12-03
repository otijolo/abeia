import { useEffect, useState, type FormEvent } from 'react'
import { Columns, Screen, Stack } from '../../components/layout/Screen'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SelectField } from '../../components/ui/Field'
import { DateField } from '../../components/ui/DateField'
import { RelatorioImpresso } from '../../components/ui/RelatorioImpresso'
import { SectionTitle } from '../../components/ui/SectionTitle'
import { opcoes } from '../../data/mock'
import { dataNoIntervalo, formatarData } from '../../data/datas'
import { baixarCsv, gerarCsv, nomeDeArquivo, type Tabela } from '../../data/exportacao'
import { listarApiarios } from '../../services/apiarioService'
import { listarColmeias } from '../../services/colmeiaService'
import { listarProducoes } from '../../services/producaoService'
import { listarInspecoes } from '../../services/inspecaoService'
import { listarAlertas } from '../../services/alertaService'
import { quantidadeEmKg } from '../../data/producao'
import type { Apiario, Colmeia, Producao as ProducaoType, Alerta, Inspecao, Status } from '../../data/types'
import styles from './Relatorios.module.css'

const rotuloStatus: Record<Status, string> = { normal: 'Normal', atencao: 'Atenção', critico: 'Crítico' }
const rotuloEstado = { ativo: 'Ativo', resolvido: 'Resolvido', ignorado: 'Ignorado' }

/** Tela de Relatórios */
export function Relatorios() {
  const [apiarios, setApiarios] = useState<Apiario[]>([])
  const [colmeias, setColmeias] = useState<Colmeia[]>([])
  const [producoes, setProducoes] = useState<ProducaoType[]>([])
  const [alertas, setAlertas] = useState<Alerta[]>([])
  const [inspecoes, setInspecoes] = useState<Inspecao[] | null>(null)

  const [tipo, setTipo] = useState(opcoes.tipoRelatorio[0])
  const [dataInicial, setDataInicial] = useState('')
  const [dataFinal, setDataFinal] = useState('')
  const [apiario, setApiario] = useState('')
  const [relatorio, setRelatorio] = useState<{
    titulo: string; periodo: string; resumo: string; linhas: string[]; tabelas: Tabela[]
  } | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [erroPeriodo, setErroPeriodo] = useState('')

  useEffect(() => {
    async function carregar() {
      try {
        const [dadosApiarios, dadosColmeias, dadosProducoes, dadosAlertas, dadosInspecoes] =
          await Promise.all([
            listarApiarios(),
            listarColmeias(),
            listarProducoes(),
            listarAlertas(),
            listarInspecoes().catch(() => null),
          ])
        setApiarios(dadosApiarios)
        setColmeias(dadosColmeias)
        setProducoes(dadosProducoes)
        setAlertas(dadosAlertas)
        // Só a exportação usa as inspeções; se falhar, o relatório continua funcionando.
        setInspecoes(dadosInspecoes)
      } catch {
        setErroCarga('Não foi possível carregar os dados do relatório. Atualize a página para tentar novamente.')
      } finally {
        setCarregando(false)
      }
    }
    void carregar()
  }, [])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (carregando || erroCarga) return
    if (dataInicial && dataFinal && dataInicial > dataFinal) {
      setErroPeriodo('A data final deve ser igual ou posterior à data inicial.')
      return
    }
    setErroPeriodo('')

    const apiarioObj = apiarios.find((a) => a.id === apiario)
    const colmeiasFiltradas = apiarioObj
      ? colmeias.filter((c) => c.apiarioId === apiarioObj.id)
      : colmeias

    const idsColmeias = new Set(colmeiasFiltradas.map((c) => c.id))
    const producoesFiltradas = producoes.filter((p) =>
      dataNoIntervalo(p.data, dataInicial, dataFinal) && (!apiarioObj || idsColmeias.has(p.colmeiaId))
    )

    const somaKg = producoesFiltradas.reduce(
      (acc, p) => acc + quantidadeEmKg(p),
      0
    )
    const alertasFiltrados = alertas.filter((a) =>
      dataNoIntervalo(a.data, dataInicial, dataFinal) && (!apiarioObj || (a.colmeiaId
        ? idsColmeias.has(a.colmeiaId)
        : a.origem.includes(apiarioObj.nome)))
    )
    const totalAlertas = alertasFiltrados.length
    const inspecoesFiltradas = inspecoes?.filter((i) =>
      dataNoIntervalo(i.data, dataInicial, dataFinal) && (!apiarioObj || idsColmeias.has(i.colmeiaId))
    )

    const nomeColmeia = (id?: string) => colmeias.find((c) => c.id === id)?.nome ?? ''
    const nomeApiario = (id?: string) => apiarios.find((a) => a.id === id)?.nome ?? ''
    const todas: Record<string, Tabela> = {
      Produção: {
        titulo: 'Colheitas', colunas: ['Data', 'Colmeia', 'Quantidade', 'Unidade', 'Observações'],
        linhas: producoesFiltradas.map((p) => [formatarData(p.data), nomeColmeia(p.colmeiaId),
          Number(p.quantidade) || 0, p.unidade, p.observacoes ?? ''])
      },
      Alertas: {
        titulo: 'Alertas', colunas: ['Data', 'Título', 'Origem', 'Gravidade', 'Situação'],
        linhas: alertasFiltrados.map((a) => [formatarData(a.data ?? ''), a.titulo, a.origem ?? '',
          rotuloStatus[a.status] ?? '', rotuloEstado[a.estado] ?? ''])
      },
      Colmeias: {
        titulo: 'Colmeias', colunas: ['Colmeia', 'Apiário', 'Tipo', 'Situação', 'Instalada em'],
        linhas: colmeiasFiltradas.map((c) => [c.nome, nomeApiario(c.apiarioId), c.tipo ?? '',
          rotuloStatus[c.status] ?? '', formatarData(c.instaladaEm ?? '')])
      }
    }
    if (inspecoesFiltradas) todas.Inspeções = {
      titulo: 'Inspeções', colunas: ['Data', 'Colmeia', 'Resultado', 'Resumo', 'Sintomas', 'Observações'],
      linhas: inspecoesFiltradas.map((i) => [formatarData(i.data ?? ''), nomeColmeia(i.colmeiaId),
        rotuloStatus[i.status] ?? '', i.resumo ?? '', (i.pragas ?? []).join(', '), i.observacoes ?? ''])
    }
    const tabelas = tipo === 'Geral' ? Object.values(todas) : todas[tipo] ? [todas[tipo]] : []

    const intervalo = [
      dataInicial && `De ${formatarData(dataInicial)}`,
      dataFinal && `até ${formatarData(dataFinal)}`
    ].filter(Boolean).join(' ')

    setRelatorio({
      titulo: `Relatório de ${tipo} - ${apiarioObj?.nome ?? 'Todos os apiários'}`,
      periodo: intervalo || 'Todo o período',
      resumo: `${apiarioObj?.nome ?? `${apiarios.length} ${apiarios.length === 1 ? 'apiário' : 'apiários'}`} • ${colmeiasFiltradas.length} ${colmeiasFiltradas.length === 1 ? 'colmeia monitorada' : 'colmeias monitoradas'}`,
      linhas: [
        `Produção apurada: ${somaKg.toFixed(1)} kg`,
        `Colheitas registradas: ${producoesFiltradas.length} registros`,
        `Ocorrências e alertas: ${totalAlertas} no escopo`,
        ...(!inspecoesFiltradas && (tipo === 'Inspeções' || tipo === 'Geral')
          ? ['A lista de inspeções não pôde ser carregada e não está neste relatório.'] : []),
      ],
      tabelas,
    })
  }

  function exportarCsv() {
    if (!relatorio) return
    baixarCsv(nomeDeArquivo(relatorio.titulo),
      gerarCsv([relatorio.titulo, relatorio.periodo, ...relatorio.linhas], relatorio.tabelas))
  }

  function exportarPdf() {
    if (!relatorio) return
    // O navegador usa o título da página como nome sugerido do PDF.
    const tituloOriginal = document.title
    document.title = nomeDeArquivo(relatorio.titulo)
    window.addEventListener('afterprint', () => { document.title = tituloOriginal }, { once: true })
    window.print()
  }

  return (
    <Screen title="Relatórios" avatar={false}>
      <form onSubmit={handleSubmit} className={styles.form}>
        <Stack gap={20}>
          <SelectField
            label="Tipo de relatório"
            options={opcoes.tipoRelatorio}
            value={tipo}
            onChange={setTipo}
          />
          <Columns gap={12}>
            <DateField label="Data inicial" value={dataInicial}
              onChange={(valor) => {
                setDataInicial(valor)
                setErroPeriodo('')
              }} optional />
            <DateField label="Data final" value={dataFinal}
              onChange={(valor) => {
                setDataFinal(valor)
                setErroPeriodo('')
              }} optional />
          </Columns>
          <SelectField
            label="Apiário"
            options={apiarios.map((a) => ({ value: a.id, label: a.nome }))}
            placeholder="Todos os apiários"
            value={apiario}
            onChange={setApiario}
          />

          {(erroCarga || erroPeriodo) && <AlertBanner variant="error">{erroCarga || erroPeriodo}</AlertBanner>}

          <div style={{ marginTop: 10 }}>
            <Button type="submit" disabled={carregando || Boolean(erroCarga)}>
              {carregando ? 'Carregando dados...' : 'Gerar relatório'}
            </Button>
          </div>
        </Stack>
      </form>

      {relatorio && <Stack gap={18} className={styles.latest}>
        <SectionTitle>Último relatório</SectionTitle>
        <Card to="/producao" className={styles.report}>
          <div className={styles.reportHead}>
            <strong>{relatorio.titulo}</strong>
            <span>{relatorio.periodo}</span>
          </div>
          <span className={styles.reportSummary}>{relatorio.resumo}</span>
          <div className={styles.reportLines}>
            {relatorio.linhas.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
        </Card>
        <Columns gap={12}>
          <Button variant="secondary" onClick={exportarCsv}>Exportar CSV</Button>
          <Button variant="secondary" onClick={exportarPdf}>Salvar em PDF</Button>
        </Columns>
        <RelatorioImpresso titulo={relatorio.titulo}
          linhas={[relatorio.periodo, relatorio.resumo, ...relatorio.linhas]} tabelas={relatorio.tabelas} />
      </Stack>}
    </Screen>
  )
}
