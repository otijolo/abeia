import { lazy, Suspense, useCallback, useEffect, useState, type FormEvent } from 'react'
import { Columns, Stack } from '../../components/layout/Screen'
import { ActionBar } from '../../components/ui/ActionBar'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { Field, SelectField, TextField } from '../../components/ui/Field'
import mapStyles from '../../components/ui/MapPreview.module.css'
import { LocateIcon, MapPinIcon } from '../../components/icons'
import { opcoes } from '../../data/mock'
import { opcoesEstados, municipiosDaUf } from '../../data/estados'
import { coordenadasDoApiario } from '../../data/coordenadas'
import { municipioNoMapa } from '../../data/municipioNoMapa'
import type { Apiario } from '../../data/types'
import { Spinner } from '../../components/ui/Loading'

const MapaLocalizacao = lazy(() => import('./MapaLocalizacao'))

interface Props {
  /** Valores iniciais para edição; vazio para cadastro */
  apiario?: Apiario
  submitLabel: string
  onSubmit: (
    dados: Omit<Apiario, 'id' | 'totalColmeias' | 'status'>
  ) => void | Promise<void>
  desabilitado?: boolean
}

/** Formulário compartilhado entre "Novo Apiário" e "Editar Apiário" */
export function ApiarioForm({
  apiario,
  submitLabel,
  onSubmit,
  desabilitado = false
}: Props) {
  const [nome, setNome] = useState(apiario?.nome ?? '')
  const [cidade, setCidade] = useState(apiario?.cidade ?? '')
  const ufOriginal = apiario?.uf?.trim().toUpperCase() ?? ''
  const [uf, setUf] = useState(apiario ? ufOriginal : 'CE')
  const [descricao, setDescricao] = useState(apiario?.descricao ?? '')
  const [vegetacao, setVegetacao] = useState(apiario?.vegetacao ?? '')
  const [fonteAgua, setFonteAgua] = useState(apiario?.fonteAgua ?? false)
  const [latitude, setLatitude] = useState(apiario?.latitude ?? '')
  const [longitude, setLongitude] = useState(apiario?.longitude ?? '')
  const [observacoes, setObservacoes] = useState(apiario?.observacoes ?? '')
  const [erro, setErro] = useState('')
  const [obtendoGps, setObtendoGps] = useState(false)
  const [feedbackGps, setFeedbackGps] = useState<{ tipo: 'success' | 'warning'; texto: string } | null>(null)
  const [verificarPonto, setVerificarPonto] = useState(false)
  const [localizacao, setLocalizacao] = useState<{ ponto: string; erro?: string } | null>(null)
  const pontoAtual = latitude.trim() || longitude.trim() ? `${latitude.trim()};${longitude.trim()}` : ''
  const consultandoLocalizacao = verificarPonto && !!pontoAtual &&
    localizacao?.ponto !== pontoAtual && !!coordenadasDoApiario({ latitude, longitude })
  const erroLocalizacao = localizacao?.ponto === pontoAtual ? localizacao.erro : undefined
  const municipios = municipiosDaUf(uf)
  // Mantém acessíveis os nomes livres salvos antes de existir o seletor.
  const cidadeAntiga = uf === ufOriginal ? apiario?.cidade : undefined
  const opcoesCidades = cidadeAntiga && !municipios.includes(cidadeAntiga)
    ? [cidadeAntiga, ...municipios]
    : municipios

  const atualizarPonto = useCallback((lat: string, lng: string) => {
    setVerificarPonto(true)
    setLatitude(lat)
    setLongitude(lng)
    setFeedbackGps(null)
  }, [])

  useEffect(() => {
    const coordenadas = coordenadasDoApiario({ latitude, longitude })
    if (!verificarPonto || !coordenadas) return

    let ativo = true
    const timer = window.setTimeout(async () => {
      try {
        const municipio = await municipioNoMapa(...coordenadas)
        if (!ativo) return
        if (municipio) {
          setUf(municipio.uf)
          setCidade(municipio.cidade)
          setLocalizacao({ ponto: pontoAtual })
        } else {
          setUf('')
          setCidade('')
          setLocalizacao({ ponto: pontoAtual, erro: 'O ponto não está dentro de um município identificado. Ajuste o pino ou limpe as coordenadas.' })
        }
      } catch {
        if (ativo) {
          setLocalizacao({ ponto: pontoAtual, erro: 'Não foi possível identificar a cidade agora. Mova o pino para tentar de novo ou limpe as coordenadas.' })
        }
      }
    }, 350)

    return () => {
      ativo = false
      window.clearTimeout(timer)
    }
  }, [latitude, longitude, pontoAtual, verificarPonto])

  function handleObterLocalizacao() {
    if (!navigator.geolocation) {
      setFeedbackGps({ tipo: 'warning', texto: 'Geolocalização não suportada neste dispositivo.' })
      return
    }

    setObtendoGps(true)
    setFeedbackGps(null)

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        atualizarPonto(pos.coords.latitude.toFixed(5), pos.coords.longitude.toFixed(5))
        setObtendoGps(false)
        setFeedbackGps({ tipo: 'success', texto: 'Coordenadas obtidas com sucesso via GPS!' })
      },
      (err) => {
        setObtendoGps(false)
        console.warn('Erro ao obter GPS:', err)
        setFeedbackGps({
          tipo: 'warning',
          texto: 'Permissão de localização negada ou GPS indisponível no momento.'
        })
      },
      { timeout: 10000, enableHighAccuracy: true }
    )
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro('')

    if (!nome.trim()) {
      setErro('Informe o nome do apiário.')
      return
    }

    if (verificarPonto && pontoAtual) {
      if (!coordenadasDoApiario({ latitude, longitude })) {
        setErro('Preencha latitude e longitude válidas ou limpe os dois campos.')
        return
      }
      if (consultandoLocalizacao || erroLocalizacao) {
        setErro(erroLocalizacao ?? 'Aguarde a identificação do estado e da cidade.')
        return
      }
    }

    if (!uf || !opcoesCidades.includes(cidade)) {
      setErro('Selecione o estado e uma cidade desse estado.')
      return
    }

    try {
      await onSubmit({
        nome: nome.trim(),
        cidade: cidade.trim(),
        uf: uf.trim().toUpperCase(),
        descricao: descricao.trim(),
        vegetacao,
        fonteAgua,
        latitude: latitude.trim(),
        longitude: longitude.trim(),
        observacoes: observacoes.trim()
      })
    } catch (error) {
      console.error('Erro ao enviar o formulário:', error)
      setErro('Não foi possível enviar os dados. Tente novamente.')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap={20}>
        {erro && <AlertBanner variant="error">{erro}</AlertBanner>}

        <TextField
          label="Nome do apiário"
          placeholder="Ex: Apiário de Aquiraz"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          disabled={desabilitado}
        />

        <Columns gap={12}>
          <SelectField
            label="Estado (UF)"
            options={opcoesEstados}
            value={uf}
            onChange={(valor) => {
              setUf(valor)
              setCidade('')
              setLocalizacao(null)
              atualizarPonto('', '')
            }}
            placeholder="Selecione o estado..."
            required
            disabled={desabilitado}
          />
          <SelectField
            label="Cidade"
            options={opcoesCidades}
            value={cidade}
            onChange={(valor) => {
              setCidade(valor)
              setLocalizacao(null)
              atualizarPonto('', '')
            }}
            placeholder={uf ? 'Selecione a cidade...' : 'Selecione o estado primeiro'}
            required
            disabled={desabilitado || !uf}
          />
        </Columns>

        <TextField
          label="Descrição"
          placeholder="Ex: Área principal de produção"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          disabled={desabilitado}
          optional
        />

        <Field label="Localização no mapa" optional>
          {() => (
            <Suspense fallback={<div className={mapStyles.map}><Spinner rotulo="Carregando mapa" /></div>}>
              <MapaLocalizacao
                uf={uf}
                cidade={cidade}
                latitude={latitude}
                longitude={longitude}
                onMover={atualizarPonto}
                statusLegenda={consultandoLocalizacao ? "Identificando estado e cidade…" : ""}
              />
            </Suspense>
          )}
        </Field>

        <div>
          <Columns gap={12}>
            <TextField
              label="Latitude"
              placeholder="Ex: -3.8907"
              value={latitude}
              onChange={(e) => atualizarPonto(e.target.value, longitude)}
              inputMode="decimal"
              disabled={desabilitado}
              startAdornment={<MapPinIcon size={16} />}
              optional
            />

            <TextField
              label="Longitude"
              placeholder="Ex: -38.3905"
              value={longitude}
              onChange={(e) => atualizarPonto(latitude, e.target.value)}
              inputMode="decimal"
              disabled={desabilitado}
              startAdornment={<MapPinIcon size={16} />}
              optional
            />
          </Columns>

          {erroLocalizacao && (
            <div style={{ marginBlock: 12 }}>
              <AlertBanner variant="warning">{erroLocalizacao}</AlertBanner>
            </div>
          )}

          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={handleObterLocalizacao}
              disabled={desabilitado || obtendoGps}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'none',
                border: 'none',
                color: 'var(--color-link)',
                fontSize: 13,
                fontWeight: 600,
                padding: '4px 6px',
                cursor: 'pointer'
              }}
            >
              <LocateIcon size={14} />
              {obtendoGps ? 'Obtendo GPS...' : 'Usar minha localização atual (GPS)'}
            </button>
          </div>

          {feedbackGps && (
            <div style={{ marginTop: 8 }}>
              <AlertBanner
                variant={feedbackGps.tipo === 'success' ? 'success' : 'warning'}
                onClose={() => setFeedbackGps(null)}
              >
                {feedbackGps.texto}
              </AlertBanner>
            </div>
          )}
        </div>

        <SelectField
          label="Tipo de vegetação"
          options={opcoes.vegetacao}
          value={vegetacao}
          onChange={setVegetacao}
          placeholder="Selecione o bioma/vegetação..."
          disabled={desabilitado}
          optional
        />

        <Checkbox
          label="Fonte de água próxima"
          checked={fonteAgua}
          onChange={(e) => setFonteAgua(e.target.checked)}
          disabled={desabilitado}
        />

        <TextField
          label="Observações"
          placeholder="Ex: Acesso pela estrada lateral km 14"
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          disabled={desabilitado}
          optional
        />

        <ActionBar cancelar>
          <Button type="submit" disabled={desabilitado || obtendoGps || consultandoLocalizacao}>
            {submitLabel}
          </Button>
        </ActionBar>
      </Stack>
    </form>
  )
}
