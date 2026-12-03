
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Columns, Screen, Stack } from '../../components/layout/Screen'
import { ActionBar } from '../../components/ui/ActionBar'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { ChipGroup } from '../../components/ui/ChipGroup'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { Field, TextArea, TextField } from '../../components/ui/Field'
import { MultiSelectField } from '../../components/ui/MultiSelectField'
import { Stepper } from '../../components/ui/Stepper'

import { hojeNoCalendario } from '../../data/datas'
import { opcoes } from '../../data/mock'
import { buscarColmeia } from '../../services/colmeiaService'
import { buscarApiario } from '../../services/apiarioService'
import { ControlesAcessibilidade } from '../perfil/Acessibilidade'
import { criarInspecao } from '../../services/inspecaoService'

type Forca = 'fraca' | 'media' | 'forte'
type Postura = 'ruim' | 'padrao' | 'boa'
type Nivel = 'baixo' | 'medio' | 'alto'

const forcaOptions: { value: Forca; label: string }[] = [
  { value: 'fraca', label: 'Fraca' },
  { value: 'media', label: 'Média' },
  { value: 'forte', label: 'Forte'
  }
]

const posturaOptions: { value: Postura; label: string }[] = [
  { value: 'ruim', label: 'Ruim' },
  { value: 'padrao', label: 'Padrão' },
  { value: 'boa', label: 'Boa' }
]

const nivelOptions: { value: Nivel; label: string }[] = [
  { value: 'baixo', label: 'Baixo' },
  { value: 'medio', label: 'Médio' },
  { value: 'alto', label: 'Alto' }
]

/** Tela de Nova Inspeção */
export function NovaInspecao() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [data, setData] = useState(hojeNoCalendario)
  const [forca, setForca] = useState<Forca>('fraca')
  const [postura, setPostura] = useState<Postura>('ruim')
  const [nivel, setNivel] = useState<Nivel>('baixo')
  const [sintomas, setSintomas] = useState<string[]>([])
  const [abelhas, setAbelhas] = useState(6)
  const [cria, setCria] = useState(4)
  const [rainhaObservada, setRainhaObservada] = useState(false)
  const [observacoes, setObservacoes] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [revisando, setRevisando] = useState(false)
  const [identificacao, setIdentificacao] = useState('')
  const sintomasRef = useRef<HTMLDivElement>(null)
  const tituloRevisao = useRef<HTMLHeadingElement>(null)
  const revisarBotao = useRef<HTMLButtonElement>(null)
  const voltouDaRevisao = useRef(false)
  const envioEmAndamento = useRef(false)

  useEffect(() => {
    if (!id) return
    let ativo = true
    async function identificar(colmeiaId: string) {
      const colmeia = await buscarColmeia(colmeiaId)
      if (!ativo || !colmeia) return
      const partes = [colmeia.nome, colmeia.posicao && 'Posição ' + colmeia.posicao].filter(Boolean)
      setIdentificacao(partes.join(' · '))
      const apiario = colmeia.apiarioId ? await buscarApiario(colmeia.apiarioId) : null
      if (ativo && apiario) setIdentificacao([colmeia.nome, apiario.nome, ...partes.slice(1)].join(' · '))
    }
    void identificar(id).catch(() => {})
    return () => { ativo = false }
  }, [id])

  useEffect(() => {
    if (revisando) tituloRevisao.current?.focus()
    else if (voltouDaRevisao.current) revisarBotao.current?.focus()
  }, [revisando])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (envioEmAndamento.current) return
    setErro('')

    if (!id) {
      setErro('Não foi possível identificar a colmeia desta inspeção.')
      return
    }

    // Nível Médio/Alto precisa de justificativa: sem isso a colmeia fica crítica "sem motivo".
    if (nivel !== 'baixo' && sintomas.length === 0 && !observacoes.trim()) {
      setErro('Marque um sintoma ou explique nas observações por que escolheu o nível Médio ou Alto.')
      sintomasRef.current?.querySelector('button')?.focus()
      return
    }

    if (!revisando) {
      setRevisando(true)
      return
    }

    envioEmAndamento.current = true
    try {
      setSalvando(true)

      const status =
        nivel === 'baixo'
          ? 'normal'
          : nivel === 'medio'
            ? 'atencao'
            : 'critico'

      const resumo =
        nivel === 'baixo'
          ? 'Inspeção sem problemas graves'
          : nivel === 'medio'
            ? 'Inspeção com pontos de atenção'
            : 'Inspeção com problemas críticos'

      await criarInspecao({
        colmeiaId: id,
        data,
        resumo,
        status,
        forcaColonia: forca,
        rainhaObservada,
        quadrosAbelhas: abelhas,
        quadrosCria: cria,
        postura,
        pragas: sintomas,
        observacoes
      })

      navigate(`/colmeias/${id}/inspecoes`, { replace: true })
    } catch (error) {
      console.error('Erro ao registrar inspeção:', error)

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar a inspeção.'
      )
    } finally {
      envioEmAndamento.current = false
      setSalvando(false)
    }
  }

  return (
    <Screen title="Nova Inspeção" padding="form" contentWidth="full">
      <form onSubmit={handleSubmit}>
        <Stack gap={20}>
          <p><strong>{identificacao || (id ? 'Colmeia ' + id : 'Colmeia não identificada')}</strong></p>
          <details>
            <summary>Ajustar leitura e contraste</summary>
            <div style={{ paddingBlock: 16 }}><ControlesAcessibilidade /></div>
          </details>
          <div hidden={revisando}>
            <Stack gap={20}>
              <TextField
                label="Data da inspeção"
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                required
                disabled={salvando}
              />

              <Field label="Força da colônia">
                {() => (
                  <ChipGroup
                    label="Força da colônia"
                    options={forcaOptions}
                    value={forca}
                    onChange={setForca}
                    gap={12}
                  />
                )}
              </Field>

              <Field label="Qualidade da postura">
                {() => (
                  <ChipGroup
                    label="Qualidade da postura"
                    options={posturaOptions}
                    value={postura}
                    onChange={setPostura}
                    gap={12}
                  />
                )}
              </Field>

              <div ref={sintomasRef}>
                <MultiSelectField
                  label="Sintomas notados"
                  options={opcoes.sintomas}
                  value={sintomas}
                  onChange={setSintomas}
                  disabled={salvando}
                />
              </div>

              <Columns gap={30}>
                <Stepper
                  label="Quadros com abelhas"
                  value={abelhas}
                  onChange={setAbelhas}
                />

                <Stepper
                  label="Quadros com cria"
                  value={cria}
                  onChange={setCria}
                />
              </Columns>

              <Field label="Nível do problema">
                {() => (
                  <ChipGroup
                    label="Nível do problema"
                    options={nivelOptions}
                    value={nivel}
                    onChange={setNivel}
                    gap={12}
                  />
                )}
              </Field>

              <Checkbox
                label="Rainha observada"
                checked={rainhaObservada}
                onChange={(e) => setRainhaObservada(e.target.checked)}
                disabled={salvando}
              />

              <TextArea
                label="Observações"
                placeholder="Ex: Colônia ativa e comportamento normal."
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                disabled={salvando}
                optional
              />
            </Stack>
          </div>

          {revisando && (
            <Stack gap={12}>
              <h2 ref={tituloRevisao} tabIndex={-1}>Revise antes de registrar</h2>
              <dl>
                <dt>Data da inspeção</dt><dd>{data.split('-').reverse().join('/')}</dd>
                <dt>Força da colônia</dt><dd>{forcaOptions.find((opcao) => opcao.value === forca)?.label}</dd>
                <dt>Qualidade da postura</dt><dd>{posturaOptions.find((opcao) => opcao.value === postura)?.label}</dd>
                <dt>Quadros com abelhas</dt><dd>{abelhas}</dd>
                <dt>Quadros com cria</dt><dd>{cria}</dd>
                <dt>Rainha observada</dt><dd>{rainhaObservada ? 'Sim' : 'Não'}</dd>
                <dt>Nível do problema</dt><dd>{nivelOptions.find((opcao) => opcao.value === nivel)?.label}</dd>
                <dt>Sintomas marcados</dt><dd>{sintomas.join(', ') || 'Nenhum sintoma marcado'}</dd>
                {observacoes.trim() && <><dt>Observações</dt><dd>{observacoes}</dd></>}
              </dl>
            </Stack>
          )}
          {erro && <AlertBanner variant="error">{erro}</AlertBanner>}
          <ActionBar cancelar={!revisando}>
            {revisando ? (
              <>
                <Button variant="secondary" type="button" disabled={salvando} onClick={() => {
                  voltouDaRevisao.current = true
                  setErro('')
                  setRevisando(false)
                }}>Editar respostas</Button>
                <Button type="submit" disabled={salvando}>
                  {salvando ? 'Salvando inspeção...' : 'Registrar inspeção'}
                </Button>
              </>
            ) : (
              <Button ref={revisarBotao} type="submit">Revisar inspeção</Button>
            )}
          </ActionBar>
        </Stack>
      </form>
    </Screen>
  )
}
