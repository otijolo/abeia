import { useEffect, useMemo, useState } from 'react'
import { Screen } from '../../components/layout/Screen'
import { Button } from '../../components/ui/Button'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { ChipGroup } from '../../components/ui/ChipGroup'
import { ListCard, ListStack } from '../../components/ui/ListCard'
import { listarAlertas, origemDoAlerta } from '../../services/alertaService'
import type { Alerta, AlertaEstado } from '../../data/types'
import styles from '../shared/ListPage.module.css'
import { Loading } from '../../components/ui/Loading'

const abas: { value: AlertaEstado; label: string }[] = [
  { value: 'ativo', label: 'Ativos' },
  { value: 'resolvido', label: 'Resolvidos' },
  { value: 'ignorado', label: 'Ignorados' },
]

/** Tela de Alertas */
export function Alertas() {
  const [aba, setAba] = useState<AlertaEstado>('ativo')
  const [alertas, setAlertas] = useState<Alerta[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregarAlertas() {
      try {
        setCarregando(true)
        setErro('')

        const dados = await listarAlertas()

        if (ativo) {
          setAlertas(dados)
        }
      } catch (error) {
        console.error('Erro ao carregar alertas:', error)

        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar os alertas.'
          )
        }
      } finally {
        if (ativo) {
          setCarregando(false)
        }
      }
    }

    void carregarAlertas()

    return () => {
      ativo = false
    }
  }, [])

  const lista = useMemo(() => {
    return alertas.filter((a) => a.estado === aba)
  }, [alertas, aba])

  return (
    <Screen title="Alertas" nav="alertas">
      <div className={styles.topBar}>
        <div className={styles.alertFilters}>
          <ChipGroup label="Situação dos alertas" options={abas} value={aba} onChange={setAba} gap={12} size="lg" />
        </div>

        <div className={styles.topActions}>
          <Button to="/alertas/novo" className={styles.topActionBtn}>
            + Novo Alerta
          </Button>
        </div>
      </div>

      <div className={styles.results}>
        <ListStack gap={15}>
          {carregando && (
            <Loading variante="lista" rotulo="Carregando alertas" />
          )}

          {!carregando && erro && (
            <div>
              <AlertBanner variant="error" title="Erro ao carregar alertas">
                {erro}
              </AlertBanner>
              <Button className="retry-action" onClick={() => window.location.reload()}>Tentar novamente</Button>
            </div>
          )}

          {!carregando && !erro && (
            <>
              {lista.map((a) => (
                <ListCard
                  key={a.id}
                  to={`/alertas/${a.id}`}
                  title={a.titulo}
                  subtitle={`${a.origem} • ${a.quando || a.data}`}
                  note={origemDoAlerta(a)}
                  status={a.status}
                />
              ))}
            </>
          )}
        </ListStack>

        <div className={`${styles.cta} ${styles.alertCta}`}>
          <Button to="/alertas/novo">+ Novo Alerta</Button>
        </div>
      </div>
    </Screen>
  )
}
