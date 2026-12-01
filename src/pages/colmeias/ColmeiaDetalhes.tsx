import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { Screen, Stack } from '../../components/layout/Screen'
import { Button } from '../../components/ui/Button'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { PositiveNote } from '../../components/ui/InfoCard'
import { SectionTitle } from '../../components/ui/SectionTitle'
import { StatusBadge } from '../../components/ui/StatusBadge'

import { buscarApiario } from '../../services/apiarioService'
import {
  buscarColmeia,
  excluirColmeia
} from '../../services/colmeiaService'
import { listarInspecoesDaColmeia } from '../../services/inspecaoService'

import { compararDatasDecrescente } from '../../data/datas'
import type { Apiario, Colmeia, Inspecao } from '../../data/types'
import { NotFound } from '../NotFound'
import { DetailHeading } from '../shared/DetailHeading'

import styles from './ColmeiaDetalhes.module.css'

/** Tela de Detalhes da Colmeia */
export function ColmeiaDetalhes() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [colmeia, setColmeia] = useState<Colmeia | null>(null)
  const [ultimaInspecao, setUltimaInspecao] = useState<Inspecao | null>(null)
  const [apiario, setApiario] = useState<Apiario | null>(null)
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

        const [colmeiaEncontrada, inspecoes] = await Promise.all([
          buscarColmeia(id),
          listarInspecoesDaColmeia(id).catch(() => [])
        ])

        if (!ativo) return

        if (!colmeiaEncontrada) {
          setColmeia(null)
          setApiario(null)
          return
        }

        const ordenadas = [...inspecoes].sort((a, b) => compararDatasDecrescente(a.data, b.data))
        setUltimaInspecao(ordenadas[0] ?? null)
        setColmeia(colmeiaEncontrada)

        const apiarioEncontrado = await buscarApiario(
          colmeiaEncontrada.apiarioId
        )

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
        <p style={{ color: 'var(--color-text-muted)', padding: '20px 0' }}>
          Carregando dados da colmeia...
        </p>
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

  const inspecao = ultimaInspecao
    ? { resumo: ultimaInspecao.resumo, detalhes: [`${ultimaInspecao.quadrosCria} quadros com cria`], saude: undefined }
    : colmeia.ultimaInspecao
  const sintomas = ultimaInspecao ? ultimaInspecao.pragas : colmeia.problemas
  const problemas = Array.isArray(sintomas) ? [...new Set(sintomas)] : []
  const statusInspecao = ultimaInspecao?.status ?? colmeia.status

  return (
    <Screen
      title="Detalhes da Colmeia"
      backTo={apiario ? `/apiarios/${apiario.id}` : '/colmeias'}
    >
      <div className={styles.layout}>
        {/* Coluna Principal: Informações e Diagnósticos */}
        <div className={styles.mainCol}>
          {erro && <AlertBanner variant="error">{erro}</AlertBanner>}

          <DetailHeading
            title={colmeia.nome}
            status={colmeia.status}
          />

          {/* Cartão de Informações Gerais */}
          <div className={styles.cardBox}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Dados da Colmeia</h2>
              {apiario && (
                <Link to={`/apiarios/${apiario.id}`} className={styles.apiarioLink}>
                  Ver apiário
                </Link>
              )}
            </div>
            <div className={styles.specGrid}>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Apiário</span>
                <strong className={styles.specValue}>
                  {apiario?.nome ?? 'Não encontrado'}
                </strong>
              </div>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Tipo de Caixa</span>
                <strong className={styles.specValue}>{colmeia.tipo || 'Langstroth'}</strong>
              </div>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Posição</span>
                <strong className={styles.specValue}>
                  {colmeia.posicao || 'Não informada'}
                </strong>
              </div>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Instalada em</span>
                <strong className={styles.specValue}>
                  {colmeia.instaladaEm || 'Não informada'}
                </strong>
              </div>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Prazo de Inspeção</span>
                <strong className={styles.specValue}>{colmeia.prazoInspecao || 'Não definido'}</strong>
              </div>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Produção do Período</span>
                <strong className={styles.specValue}>
                  {(colmeia.producaoPeriodoKg ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg
                </strong>
              </div>
            </div>
            {colmeia.observacoes && (
              <p className={styles.observacoesText}>
                <strong>Observações:</strong> {colmeia.observacoes}
              </p>
            )}
          </div>

          {/* Última Inspeção */}
          {inspecao && (
            <Stack gap={14}>
              <SectionTitle>Última inspeção</SectionTitle>
              <div className={styles.cardBox}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.cardTitle}>{inspecao.resumo}</h3>
                  <StatusBadge
                    status={statusInspecao}
                    label={inspecao.saude}
                  />
                </div>
                <ul className={styles.bulletList}>
                  {(inspecao.detalhes ?? []).map((det, i) => (
                    <li key={i} className={styles.bulletItem}>
                      <span className={styles.bulletDot} />
                      <span>{det}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Stack>
          )}

          {(ultimaInspecao || problemas.length > 0) && (
            <Stack gap={14}>
              <SectionTitle>{ultimaInspecao ? 'Sintomas da última inspeção' : 'Problemas registrados'}</SectionTitle>
              <div className={styles.cardBox}>
                {problemas.length === 0 ? (
                  <PositiveNote>
                    Nenhum sintoma registrado nesta inspeção.
                  </PositiveNote>
                ) : (
                  <div className={styles.problemList}>
                    {problemas.map((prob) => (
                      <div
                        key={prob}
                        className={`${styles.problemTag} ${styles[statusInspecao] || ''}`}
                      >
                        <span className={styles.problemDot} />
                        <span>{prob}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Stack>
          )}
        </div>

        {/* Ações após as informações da colmeia */}
        <aside className={styles.sideCol}>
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

        </aside>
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
