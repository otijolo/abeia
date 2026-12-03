import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Screen, Stack } from '../../components/layout/Screen'
import { Button } from '../../components/ui/Button'
import { ActionBar } from '../../components/ui/ActionBar'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SectionTitle } from '../../components/ui/SectionTitle'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { buscarApiario } from '../../services/apiarioService'
import { buscarColmeia, excluirColmeia } from '../../services/colmeiaService'
import { listarInspecoesDaColmeia } from '../../services/inspecaoService'
import { atualizarEstadoAlerta, listarAlertas } from '../../services/alertaService'
import { compararDatasDecrescente, formatarData } from '../../data/datas'
import type { Alerta, Apiario, Colmeia, Inspecao } from '../../data/types'
import { NotFound } from '../NotFound'
import styles from './ColmeiaDetalhes.module.css'
import { Loading } from '../../components/ui/Loading'

const rotulos: Record<string, string> = {
  fraca: 'Fraca', media: 'Média', forte: 'Forte',
  ruim: 'Ruim', padrao: 'Padrão', boa: 'Boa'
}
const rotulo = (valor?: string) => (valor ? rotulos[valor] ?? valor : 'Não informado')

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
        <Button className="retry-action" onClick={() => window.location.reload()}>Tentar novamente</Button>
      </Screen>
    )
  }

  if (!colmeia) {
    return <NotFound />
  }

  const ultima = ultimaInspecao
  const problemas = [...new Set(ultima?.pragas ?? [])]
  const historico = `/colmeias/${colmeia.id}/inspecoes`

  return (
    <Screen
      mobileActions={
        <div className={styles.actionList}>
          <Button to={`/colmeias/${colmeia.id}/inspecoes/nova`}>
            + Nova Inspeção
          </Button>

          <div className={styles.actionGrid}>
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
      }
      desktopActions={
        <ActionBar inicio={
          <Button variant="danger" disabled={excluindo} onClick={() => setConfirmando(true)}>Excluir</Button>
        }>
          <Button variant="secondary" to={`/colmeias/${colmeia.id}/editar`}>Editar</Button>
          <Button variant="secondary" to={`/producao/registrar?colmeiaId=${colmeia.id}`}>Produção</Button>
          <Button to={`/colmeias/${colmeia.id}/inspecoes/nova`}>+ Nova inspeção</Button>
        </ActionBar>
      }
      title={colmeia.nome}
      titleBadge={<StatusBadge status={colmeia.status} />}
      backTo={apiario ? `/apiarios/${apiario.id}` : '/colmeias'}
    >
      <div className={styles.mainCol}>
        {erro && <AlertBanner variant="error">{erro}</AlertBanner>}

        {alertas.length > 0 && (
          <Stack gap={10}>
            <SectionTitle>Alertas abertos ({alertas.length})</SectionTitle>
            <ul className={`${styles.cardBox} ${styles.alertaLista}`}>
              {alertas.map((alerta) => (
                <li key={alerta.id} className={styles.alertaItem}>
                  <div className={styles.alertaTexto}>
                    <Link to={`/alertas/${alerta.id}`} className={styles.alertaLink}>
                      {alerta.titulo}
                    </Link>
                    {alerta.status !== colmeia.status && <StatusBadge status={alerta.status} plain />}
                  </div>
                  <button type="button" className={styles.acaoResolver}
                    aria-label={`Resolver: ${alerta.titulo}`} disabled={Boolean(resolvendo)}
                    onClick={() => void handleResolver(alerta.id)}>
                    {resolvendo === alerta.id ? 'Resolvendo…' : 'Resolver'}
                  </button>
                </li>
              ))}
            </ul>
          </Stack>
        )}

        <Stack gap={10}>
          <SectionTitle action={{ label: 'Histórico', to: historico }}>Última inspeção</SectionTitle>
          {ultima ? (
            <details className={styles.cardBox}>
              <summary>
                <span className={styles.resumoLinha}>
                  <time>{formatarData(ultima.data)}</time>
                  {ultima.status !== colmeia.status && <StatusBadge status={ultima.status} />}
                </span>
              </summary>
              <div className={styles.conteudoRecolhivel}>
                <div className={styles.specGrid}>
                  <Info label="Força da colônia" valor={rotulo(ultima.forcaColonia)} />
                  <Info label="Rainha" valor={ultima.rainhaObservada ? 'Observada' : 'Não observada'} />
                  <Info label="Postura" valor={rotulo(ultima.postura)} />
                  <Info label="Quadros"
                    valor={`${ultima.quadrosAbelhas ?? 0} de abelhas · ${ultima.quadrosCria ?? 0} de cria`} />
                </div>
                <div className={styles.sintomas}>
                  <h3>Sintomas</h3>
                  {problemas.length > 0
                    ? <ul>{problemas.map((sintoma) => <li key={sintoma}>{sintoma}</li>)}</ul>
                    : <p className={styles.textoNeutro}>Nenhum sintoma registrado.</p>}
                </div>
                {ultima.observacoes && (
                  <p className={styles.observacoesText}><strong>Observações:</strong> {ultima.observacoes}</p>
                )}
              </div>
            </details>
          ) : (
            <p className={styles.textoNeutro}>
              {colmeia.ultimaInspecao?.resumo ?? 'Nenhuma inspeção registrada.'}
            </p>
          )}
        </Stack>

        <details className={styles.cardBox}>
          <summary>Ficha da colmeia</summary>
          <div className={styles.conteudoRecolhivel}>
            <div className={styles.specGrid}>
              <Info label="Apiário" valor={apiario
                ? <Link to={`/apiarios/${apiario.id}`} className={styles.apiarioLink}>{apiario.nome}</Link>
                : 'Não encontrado'} />
              <Info label="Tipo de caixa" valor={colmeia.tipo || 'Langstroth'} />
              <Info label="Posição" valor={colmeia.posicao || 'Não informada'} />
              <Info label="Instalada em"
                valor={colmeia.instaladaEm ? formatarData(colmeia.instaladaEm) : 'Não informada'} />
              <Info label="Prazo de inspeção" valor={formatarData(colmeia.prazoInspecao || 'Não definido')} />
              <Info label="Produção do período"
                valor={`${(colmeia.producaoPeriodoKg ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`} />
            </div>
            {colmeia.observacoes && (
              <p className={styles.observacoesText}><strong>Observações:</strong> {colmeia.observacoes}</p>
            )}
          </div>
        </details>
      </div>

      <ConfirmDialog
        open={confirmando}
        title={`Excluir ${colmeia.nome}?`}
        description={
          excluindo
            ? 'Excluindo colmeia...'
            : 'A colmeia será removida permanentemente, junto com suas inspeções, colheitas e alertas. Confirme para continuar.'
        }
        onConfirm={handleExcluir}
        onCancel={() => {
          if (!excluindo) setConfirmando(false)
        }}
      />
    </Screen>
  )
}

function Info({ label, valor }: { label: string; valor: ReactNode }) {
  return (
    <div className={styles.specItem}>
      <span className={styles.specLabel}>{label}</span>
      <strong className={styles.specValue}>{valor}</strong>
    </div>
  )
}
