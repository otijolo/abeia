import { useEffect, useState, type ReactNode } from 'react'
import { Bloco, Loading } from '../../components/ui/Loading'
import { Columns, Screen, Stack } from '../../components/layout/Screen'
import { AvisoAnalytics } from '../../components/layout/AvisoAnalytics'
import { AvisoVerificacaoEmail } from '../../components/layout/AvisoVerificacaoEmail'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { DesignIcon } from '../../components/ui/DesignIcon'
import { EmptyState } from '../../components/ui/EmptyState'
import { ListCard, ListStack } from '../../components/ui/ListCard'
import { SectionTitle } from '../../components/ui/SectionTitle'
import { StatCard } from '../../components/ui/StatCard'
import { findApiario } from '../../data/mock'
import { auth } from '../../services/firebase'
import { quantidadeEmKg, tendenciaDaProducao } from '../../data/producao'
import { listarApiarios } from '../../services/apiarioService'
import { listarColmeias } from '../../services/colmeiaService'
import { listarProducoes } from '../../services/producaoService'
import { listarAlertas } from '../../services/alertaService'
import { buscarPerfil } from '../../services/perfilService'
import type { Apiario, Colmeia } from '../../data/types'
import setaUrl from '../../assets/figma/tendencia.svg'
import styles from './Inicio.module.css'

/** 4 - Tela de Início */
export function Inicio() {
  const [nome, setNome] = useState<string>(() => {
    return (
      localStorage.getItem('abeia_nome') ||
      auth.currentUser?.displayName ||
      (auth.currentUser?.email ? auth.currentUser.email.split('@')[0] : '') ||
      'Produtor'
    )
  })
  const [totalApiarios, setTotalApiarios] = useState(0)
  const [totalColmeias, setTotalColmeias] = useState(0)
  const [totalProducaoKg, setTotalProducaoKg] = useState(0)
  const [tendencia, setTendencia] = useState<ReturnType<typeof tendenciaDaProducao>>(null)
  const [totalAlertas, setTotalAlertas] = useState(0)
  const [colmeiasPendentes, setColmeiasPendentes] = useState<Colmeia[]>([])
  const [carregando, setCarregando] = useState(true)
  const [apiariosMap, setApiariosMap] = useState<Map<string, string>>(new Map())
  const [falhaCarga, setFalhaCarga] = useState(false)

  useEffect(() => {
    let ativo = true

    async function carregarDados() {
      try {
        // Sem internet as listas falham: marca a falha para não exibir "0" como se a conta estivesse vazia.
        let falhou = false
        const vazio = <T,>(valor: T) => () => { falhou = true; return valor }
        const [apiarios, colmeias, producoes, alertas, perfil] = await Promise.all([
          listarApiarios().catch(vazio<Apiario[]>([])),
          listarColmeias().catch(vazio<Colmeia[]>([])),
          listarProducoes().catch(vazio([] as Awaited<ReturnType<typeof listarProducoes>>)),
          listarAlertas().catch(vazio([] as Awaited<ReturnType<typeof listarAlertas>>)),
          buscarPerfil().catch(() => null)
        ])

        if (!ativo) return
        setFalhaCarga(falhou)

        if (perfil?.nome) {
          setNome(perfil.nome)
          localStorage.setItem('abeia_nome', perfil.nome)
          if (perfil.iniciais) {
            localStorage.setItem('abeia_iniciais', perfil.iniciais)
          }
        } else {
          const nomeAuth =
            auth.currentUser?.displayName ||
            (auth.currentUser?.email ? auth.currentUser.email.split('@')[0] : '')
          if (nomeAuth) {
            setNome(nomeAuth)
            localStorage.setItem('abeia_nome', nomeAuth)
          }
        }

        // Apiários
        setTotalApiarios(apiarios.length)
        const map = new Map<string, string>()
        apiarios.forEach((a: Apiario) => map.set(a.id, a.nome))
        setApiariosMap(map)

        // Colmeias
        setTotalColmeias(colmeias.length)
        const pendentes = colmeias.filter(
          (c) => c.status === 'critico' || c.status === 'atencao'
        )
        setColmeiasPendentes(
          pendentes.length > 0 ? pendentes.slice(0, 4) : colmeias.slice(0, 4)
        )

        // Produção total em kg
        const somaKg = producoes.reduce(
          (acc, p) => acc + quantidadeEmKg(p),
          0
        )
        setTotalProducaoKg(somaKg)
        setTendencia(tendenciaDaProducao(producoes))

        // Alertas ativos
        const ativos = alertas.filter((a) => a.estado === 'ativo').length
        setTotalAlertas(ativos)
      } catch (err) {
        console.error('Erro ao sincronizar dashboard de início:', err)
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    void carregarDados()
    // Quando a internet volta, recarrega o resumo sozinho.
    const aoReconectar = () => void carregarDados()
    window.addEventListener('online', aoReconectar)

    return () => {
      ativo = false
      window.removeEventListener('online', aoReconectar)
    }
  }, [])

  // Enquanto carrega, mostra um bloco animado no lugar do número (evita exibir "0" falso).
  const valor = (v: ReactNode) => (carregando ? <Bloco w="56px" h={28} /> : v)

  const primeiroNome = (nome || 'Produtor').split(' ')[0]

  return (
    <Screen nav="inicio">
      <AvisoVerificacaoEmail />
      <Stack gap={0}>
        <hgroup className={styles.greeting}>
          <h1>Olá, {primeiroNome}!</h1>
          <p>Resumo do seu apiário hoje.</p>
        </hgroup>

        <AvisoAnalytics className={styles.analytics} />

        {falhaCarga && (
          <AlertBanner variant="warning" title="Não foi possível carregar seus dados">
            {navigator.onLine
              ? 'O servidor não respondeu. Os números abaixo podem estar incompletos.'
              : 'Você está sem internet. Os números abaixo serão atualizados quando a conexão voltar.'}
          </AlertBanner>
        )}

        <div className={styles.stats}>
          <Columns gap={20} rowGap={16} desktopCount={4}>
            <StatCard
              to="/apiarios"
              icon={<DesignIcon name="resumo-apiarios" />}
              label="Apiários"
              value={valor(totalApiarios)}
            />
            <StatCard
              to="/colmeias"
              icon={<DesignIcon name="resumo-colmeias" />}
              label="Colmeias"
              value={valor(totalColmeias)}
            />
            <StatCard
              to="/producao"
              icon={<DesignIcon name="resumo-producao" />}
              label="Produção"
              indicator={!carregando && tendencia && (
                <span
                  role="img"
                  aria-label={tendencia === 'subiu' ? 'Produção em alta nos últimos 30 dias' : 'Produção em queda nos últimos 30 dias'}
                  className={tendencia === 'caiu' ? styles.trendDown : styles.trendUp}
                >
                  <span className={styles.trend} style={{ maskImage: `url("${setaUrl}")` }} />
                </span>
              )}
              value={valor(`${totalProducaoKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`)}
            />
            <StatCard
              to="/alertas"
              icon={<DesignIcon name="resumo-alertas" />}
              label="Alertas"
              value={valor(totalAlertas)}
            />
          </Columns>
        </div>

        <section className={styles.section}>
          <SectionTitle action={{ label: 'Ver todas', to: '/colmeias' }}>
            Inspeções pendentes
          </SectionTitle>
          <ListStack gap={9}>
            {carregando ? (
              <Loading variante="lista" rotulo="Carregando inspeções pendentes" />
            ) : colmeiasPendentes.length > 0 ? (
              colmeiasPendentes.map((c) => {
                const nomeApiario =
                  apiariosMap.get(c.apiarioId) ||
                  findApiario(c.apiarioId)?.nome ||
                  'Apiário'
                return (
                  <ListCard
                    key={c.id}
                    to={`/colmeias/${c.id}`}
                    title={c.nome}
                    subtitle={`${nomeApiario} • ${c.prazoInspecao || 'Inspeção pendente'}`}
                    status={c.status}
                  />
                )
              })
            ) : (
              <EmptyState
                className={styles.empty}
                icon={null}
                description="Não há colmeias com inspeções pendentes ou sob atenção no momento."
              />
            )}
          </ListStack>
        </section>
      </Stack>
    </Screen>
  )
}
