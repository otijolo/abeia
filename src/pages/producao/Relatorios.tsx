import { useEffect, useState, type FormEvent } from 'react'
import { Columns, Screen, Stack } from '../../components/layout/Screen'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SelectField, TextField } from '../../components/ui/Field'
import { SectionTitle } from '../../components/ui/SectionTitle'
import { opcoes } from '../../data/mock'
import { dataNoIntervalo, formatarData } from '../../data/datas'
import { listarApiarios } from '../../services/apiarioService'
import { listarColmeias } from '../../services/colmeiaService'
import { listarProducoes } from '../../services/producaoService'
import { listarAlertas } from '../../services/alertaService'
import { quantidadeEmKg } from '../../data/producao'
import type { Apiario, Colmeia, Producao as ProducaoType, Alerta } from '../../data/types'
import styles from './Relatorios.module.css'

/** Tela de Relatórios */
export function Relatorios() {
  const [apiarios, setApiarios] = useState<Apiario[]>([])
  const [colmeias, setColmeias] = useState<Colmeia[]>([])
  const [producoes, setProducoes] = useState<ProducaoType[]>([])
  const [alertas, setAlertas] = useState<Alerta[]>([])

  const [tipo, setTipo] = useState(opcoes.tipoRelatorio[0])
  const [dataInicial, setDataInicial] = useState('')
  const [dataFinal, setDataFinal] = useState('')
  const [apiario, setApiario] = useState('')
  const [relatorio, setRelatorio] = useState<{
    titulo: string; periodo: string; resumo: string; linhas: string[]
  } | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [erroPeriodo, setErroPeriodo] = useState('')

  useEffect(() => {
    async function carregar() {
      try {
        const [dadosApiarios, dadosColmeias, dadosProducoes, dadosAlertas] =
          await Promise.all([
            listarApiarios(),
            listarColmeias(),
            listarProducoes(),
            listarAlertas(),
          ])
        setApiarios(dadosApiarios)
        setColmeias(dadosColmeias)
        setProducoes(dadosProducoes)
        setAlertas(dadosAlertas)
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
    const totalAlertas = alertas.filter((a) =>
      dataNoIntervalo(a.data, dataInicial, dataFinal) && (!apiarioObj || (a.colmeiaId
        ? idsColmeias.has(a.colmeiaId)
        : a.origem.includes(apiarioObj.nome)))
    ).length

    const intervalo = [
      dataInicial && `De ${formatarData(dataInicial)}`,
      dataFinal && `até ${formatarData(dataFinal)}`
    ].filter(Boolean).join(' ')

    setRelatorio({
      titulo: `Relatório de ${tipo} - ${apiarioObj?.nome ?? 'Todos os apiários'}`,
      periodo: intervalo || 'Todo o período',
      resumo: `${apiarioObj?.nome ?? `${apiarios.length} apiários`} • ${colmeiasFiltradas.length} colmeias monitoradas`,
      linhas: [
        `Produção apurada: ${somaKg.toFixed(1)} kg`,
        `Colheitas registradas: ${producoesFiltradas.length} registros`,
        `Ocorrências e alertas: ${totalAlertas} no escopo`,
      ],
    })
  }

  return (
    <Screen title="Relatórios" avatar={false}>
      <form onSubmit={handleSubmit} className={styles.form}>
        <Stack gap={20}>
          <SelectField
            label="Tipo de relatório"
            options={opcoes.tipoRelatorio}
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
          />
          <Columns gap={12}>
            <TextField label="Data inicial" type="date" value={dataInicial}
              onChange={(e) => {
                setDataInicial(e.target.value)
                setErroPeriodo('')
              }} optional />
            <TextField label="Data final" type="date" value={dataFinal}
              onChange={(e) => {
                setDataFinal(e.target.value)
                setErroPeriodo('')
              }} optional />
          </Columns>
          <SelectField
            label="Apiário"
            options={apiarios.map((a) => ({ value: a.id, label: a.nome }))}
            placeholder="Todos os apiários"
            value={apiario}
            onChange={(e) => setApiario(e.target.value)}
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
      </Stack>}
    </Screen>
  )
}
