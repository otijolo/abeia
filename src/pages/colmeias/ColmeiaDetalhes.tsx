import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Screen, Stack } from '../../components/layout/Screen'
import { Button } from '../../components/ui/Button'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SectionTitle } from '../../components/ui/SectionTitle'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { buscarApiario } from '../../services/apiarioService'
import { buscarColmeia, excluirColmeia } from '../../services/colmeiaService'
import { listarInspecoesDaColmeia } from '../../services/inspecaoService'
import { atualizarEstadoAlerta, listarAlertas } from '../../services/alertaService'
import { compararDatasDecrescente, dataParaCalendario, formatarData, hojeNoCalendario } from '../../data/datas'
import type { Alerta, Apiario, Colmeia, Inspecao } from '../../data/types'
import { NotFound } from '../NotFound'
import { DetailHeading } from '../shared/DetailHeading'
import styles from './ColmeiaDetalhes.module.css'
import { Loading } from '../../components/ui/Loading'

const rotulos: Record<string, string> = {
  fraca: 'Fraca', media: 'Média', forte: 'Forte',
  ruim: 'Ruim', padrao: 'Padrão', boa: 'Boa'
}
const rotulo = (valor?: string) => (valor ? rotulos[valor] ?? valor : 'Não informado')

/** "hoje", "há 1 dia", "há 5 dias" a partir de uma data ISO ou dd/mm/aaaa. */
function haQuantoTempo(data: string): string {
  const iso = dataParaCalendario(data)
  if (!iso) return ''
  const dias = Math.round((Date.parse(hojeNoCalendario()) - Date.parse(iso)) / 86400000)
  if (dias <= 0) return 'hoje'
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`
}

/** Tela de Detalhes da Colmeia */
export function ColmeiaDetalhes() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [colmeia, setColmeia] = useState<Colmeia | null>(null)
  const [ultimaInspecao, setUltimaInspecao] = useState<Inspecao | null>(null)
  const [apiario, setApiario] = useState<Apiario | null>(null)
  const [alertas, setAlertas] = useState<Alerta[]>([])
  const [resolvendo, setResolvendo] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [confirmando, setConfirmando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregarDados() {
      if (!id) {
        setCarregando(false)
        setErro('O identificador da colmeia não foi informado.')
        return
      }

      try {
        setCarregando(true)
        setErro('')

        const [colmeiaEncontrada, inspecoes, todosAlertas] = await Promise.all([
          buscarColmeia(id),
          listarInspecoesDaColmeia(id).catch(() => []),
          listarAlertas().catch(() => [] as Alerta[])
        ])

        if (!ativo) return

        if (!colmeiaEncontrada) {
          setColmeia(null)
          setApiario(null)
          return
        }

        const ordenadas = [...inspecoes].sort((a, b) => compararDatasDecrescente(a.data, b.data))
        setUltimaInspecao(ordenadas[0] ?? null)
        // Só as pendências desta colmeia que ainda estão abertas.
        setAlertas(todosAlertas.filter((a) => a.colmeiaId === id && a.estado === 'ativo'))
        setColmeia(colmeiaEncontrada)

        const apiarioEncontrado = await buscarApiario(colmeiaEncontrada.apiarioId)
        if (ativo) {
          setApiario(apiarioEncontrado)
        }
      } catch (error) {
        console.error('Erro ao carregar detalhes da colmeia:', error)
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar os dados da colmeia.'
          )
        }
      } finally {
        if (ativo) {
          setCarregando(false)
        }
      }
    }

    carregarDados()

    return () => {
      ativo = false
    }
  }, [id])

  async function handleResolver(alertaId: string) {
    try {
      setResolvendo(alertaId)
      await atualizarEstadoAlerta(alertaId, 'resolvido')
      setAlertas((lista) => lista.filter((a) => a.id !== alertaId))
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível resolver o alerta.')
    } finally {
      setResolvendo('')
    }
  }

  async function handleExcluir() {
    if (!id) return

    try {
      setExcluindo(true)
      setErro('')
      await excluirColmeia(id)
      navigate(apiario ? `/apiarios/${apiario.id}` : '/colmeias', {
        replace: true
      })
    } catch (error) {
      console.error('Erro ao excluir colmeia:', error)
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível excluir a colmeia.'
      )
    } finally {
      setExcluindo(false)
      setConfirmando(false)
    }
  }

  if (carregando) {
    return (
      <Screen title="Detalhes da Colmeia">
        <Loading variante="detalhe" rotulo="Carregando dados da colmeia" />
      </Screen>
    )
  }

  if (erro && !colmeia) {
    return (
      <Screen title="Detalhes da Colmeia">
        <AlertBanner variant="error">{erro}</AlertBanner>
        <div style={{ marginTop: 16 }}>
          <Button onClick={() => window.location.reload()}>Tentar novamente</Button>
        </div>
      </Screen>
    )
  }

  if (!colmeia) {
    return <NotFound />
  }

  const ultima = ultimaInspecao
  const sintomas = ultima ? ultima.pragas ?? [] : colmeia.problemas ?? []
  const problemas = [...new Set(sintomas)]
  const statusAtual = ultima?.status ?? colmeia.status
  const quando = ultima ? haQuantoTempo(ultima.data) : ''
  const prazo = dataParaCalendario(colmeia.prazoInspecao ?? '') ? formatarData(colmeia.prazoInspecao) : ''

  return (
    <Screen
      mobileActions={
          <div className={styles.actionPanel}>
            <div className={styles.actionList}>
              <div className={styles.primaryActions}>
              <Button to={`/colmeias/${colmeia.id}/inspecoes/nova`}>
                + Nova Inspeção
              </Button>

              <Button to={`/alertas/novo?colmeiaId=${colmeia.id}`}>
                + Novo Alerta
              </Button>
              </div>

              <div className={styles.actionGrid}>
                <Button
                  variant="secondary"
                  to={`/colmeias/${colmeia.id}/inspecoes`}
                >
                  Histórico
                </Button>

                <Button
                  variant="secondary"
                  to={`/producao/registrar?colmeiaId=${colmeia.id}`}
                >
                  Produção
                </Button>


                <Button
                  variant="secondary"
                  to={`/colmeias/${colmeia.id}/editar`}
                >
                  Editar
                </Button>
              </div>

              <div className={styles.actionDivider} />

              <Button
                variant="danger"
                disabled={excluindo}
                onClick={() => setConfirmando(true)}
              >
                Excluir Colmeia
              </Button>
            </div>
          </div>
      }
      actions={
        <>
          <Button variant="dangerGhost" disabled={excluindo} onClick={() => setConfirmando(true)}>
          Excluir
          </Button>
          <Button variant="secondary" to={`/colmeias/${colmeia.id}/editar`}>Editar</Button>
          <Button variant="secondary" to={`/producao/registrar?colmeiaId=${colmeia.id}`}>Produção</Button>
          <Button variant="secondary" to={`/alertas/novo?colmeiaId=${colmeia.id}`}>Alerta manual</Button>
          <Button to={`/colmeias/${colmeia.id}/inspecoes/nova`}>+ Nova inspeção</Button>
        </>
      }
      title="Detalhes da Colmeia"
      backTo={apiario ? `/apiarios/${apiario.id}` : '/colmeias'}
    >
      <div className={styles.layout}>
        <div className={styles.mainCol}>
          {erro && <AlertBanner variant="error">{erro}</AlertBanner>}

          {/* 1. Cabeçalho: quem é, onde está e quando foi vista */}
          <div>
            <DetailHeading title={colmeia.nome} status={colmeia.status} />
            <p className={styles.subtitulo}>
              {apiario?.nome ?? 'Apiário não encontrado'}
              {' · '}
              {ultima
                ? `Última inspeção ${quando} (${formatarData(ultima.data)})`
                : 'Nenhuma inspeção registrada'}
              {prazo && ` · Próxima até ${prazo}`}
            </p>
          </div>

          {/* 2. Alertas abertos: o que ainda exige ação */}
          <Stack gap={14}>
            <SectionTitle>Alertas abertos ({alertas.length})</SectionTitle>
            <div className={styles.cardBox}>
              {alertas.length === 0 ? (
                <p className={styles.textoNeutro}>Nenhuma pendência aberta para esta colmeia.</p>
              ) : (
                <ul className={styles.alertaLista}>
                  {alertas.map((alerta) => (
                    <li key={alerta.id} className={`${styles.alertaItem} ${styles[alerta.status] || ''}`}>
                      <span className={styles.alertaPonto} aria-hidden />
                      <div className={styles.alertaTexto}>
                        <div className={styles.alertaLinha}>
                          <strong>{alerta.titulo}</strong>
                          <span className={styles.alertaGravidade}>
                            {alerta.status === 'critico' ? 'Crítico' : alerta.status === 'atencao' ? 'Atenção' : 'Normal'}
                          </span>
                        </div>
                        <p className={styles.alertaMotivo}>{alerta.motivo}</p>
                      </div>
                      <div className={styles.alertaAcoes}>
                        <Link to={`/alertas/${alerta.id}`} className={styles.acaoLink}>Ver</Link>
                        <button
                          type="button"
                          className={styles.acaoResolver}
                          disabled={resolvendo === alerta.id}
                          onClick={() => handleResolver(alerta.id)}
                        >
                          {resolvendo === alerta.id ? 'Resolvendo…' : '✓ Resolver'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Stack>

          {/* 3. Última inspeção completa */}
          <Stack gap={14}>
            <SectionTitle>Última inspeção</SectionTitle>
            <div className={styles.cardBox}>
              {!ultima ? (
                <p className={styles.textoNeutro}>
                  {colmeia.ultimaInspecao?.resumo ?? 'Esta colmeia ainda não foi inspecionada.'}
                </p>
              ) : (
                <>
                  <div className={styles.cardHeader}>
                    <h3 className={styles.cardTitle}>{formatarData(ultima.data)}</h3>
                    <StatusBadge status={statusAtual} />
                  </div>

                  <div className={styles.specGrid}>
                    <Info label="Força da colônia" valor={rotulo(ultima.forcaColonia)} />
                    <Info label="Rainha" valor={ultima.rainhaObservada ? 'Observada' : 'Não observada'} />
                    <Info label="Postura" valor={rotulo(ultima.postura)} />
                    <Info
                      label="Quadros"
                      valor={`${ultima.quadrosAbelhas ?? 0} de abelhas · ${ultima.quadrosCria ?? 0} de cria`}
                    />
                  </div>

                  <span className={`${styles.specLabel} ${styles.blocoTitulo}`}>Sintomas</span>
                  {problemas.length > 0 ? (
                    <div className={styles.chips}>
                      {problemas.map((prob) => (
                        <span key={prob} className={`${styles.problemTag} ${styles[statusAtual] || ''}`}>
                          <span className={styles.problemDot} />
                          {prob}
                        </span>
                      ))}
                    </div>
                  ) : (
                    // Sem sintomas: verde só quando a colmeia está normal; senão, texto neutro.
                    <p className={statusAtual === 'normal' ? styles.textoPositivo : styles.textoNeutro}>
                      {statusAtual === 'normal'
                        ? 'Nenhum sintoma observado.'
                        : 'Nível de problema informado sem sintomas marcados. Confira as observações.'}
                    </p>
                  )}

                  {ultima.observacoes && (
                    <p className={styles.observacoesText}>
                      <strong>Observações:</strong> {ultima.observacoes}
                    </p>
                  )}

                  <div className={styles.linkHistorico}>
                    <Link to={`/colmeias/${colmeia.id}/inspecoes`} className={styles.apiarioLink}>
                      Ver histórico de inspeções
                    </Link>
                  </div>
                </>
              )}
            </div>
          </Stack>

          {/* 5. Ficha fixa da colmeia, por último e recolhível */}
          <details className={styles.cardBox}>
            <summary className={styles.fichaResumo}>Ficha da colmeia</summary>
            <div className={`${styles.specGrid} ${styles.fichaConteudo}`}>
              <Info label="Apiário" valor={apiario?.nome ?? 'Não encontrado'} />
              <Info label="Tipo de caixa" valor={colmeia.tipo || 'Langstroth'} />
              <Info label="Posição" valor={colmeia.posicao || 'Não informada'} />
              <Info
                label="Instalada em"
                valor={colmeia.instaladaEm ? formatarData(colmeia.instaladaEm) : 'Não informada'}
              />
              <Info
                label="Prazo de inspeção"
                valor={prazo || 'Não definido'}
              />
              <Info
                label="Produção do período"
                valor={`${(colmeia.producaoPeriodoKg ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`}
              />
            </div>
            {colmeia.observacoes && (
              <p className={styles.observacoesText}>
                <strong>Observações:</strong> {colmeia.observacoes}
              </p>
            )}
          </details>

        </div>
      </div>

      <ConfirmDialog
        open={confirmando}
        title={`Excluir ${colmeia.nome}?`}
        description={
          excluindo
            ? 'Excluindo colmeia...'
            : 'Essa ação removerá a colmeia permanentemente do banco de dados. Confirme para continuar.'
        }
        onConfirm={handleExcluir}
        onCancel={() => {
          if (!excluindo) setConfirmando(false)
        }}
      />
    </Screen>
  )
}

function Info({ label, valor }: { label: string; valor: string }) {
  return (
    <div className={styles.specItem}>
      <span className={styles.specLabel}>{label}</span>
      <strong className={styles.specValue}>{valor}</strong>
    </div>
  )
}
