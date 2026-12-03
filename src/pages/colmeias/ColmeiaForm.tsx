import { useState, type FormEvent } from 'react'
import { Columns, Stack } from '../../components/layout/Screen'
import { ActionBar } from '../../components/ui/ActionBar'
import { Button } from '../../components/ui/Button'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { SelectField, TextArea, TextField } from '../../components/ui/Field'
import { DateField } from '../../components/ui/DateField'
import styles from './ColmeiaForm.module.css'
import { dataParaCalendario, formatarData, hojeNoCalendario } from '../../data/datas'
import { opcoes } from '../../data/mock'
import type { Apiario, Colmeia } from '../../data/types'

interface Props {
  colmeia?: Colmeia
  apiarios: Apiario[]
  apiarioInicialId?: string
  submitLabel: string
  desabilitado?: boolean
  onSubmit: (dados: Omit<Colmeia, 'id'>) => void | Promise<void>
}

/** Formulário compartilhado entre "Nova Colmeia" e "Editar Colmeia" */
export function ColmeiaForm({
  colmeia,
  apiarios,
  apiarioInicialId = '',
  submitLabel,
  desabilitado = false,
  onSubmit
}: Props) {
  const [nome, setNome] = useState(colmeia?.nome ?? '')
  const [apiarioId, setApiarioId] = useState(colmeia?.apiarioId ?? apiarioInicialId)
  const [tipo, setTipo] = useState(colmeia?.tipo ?? 'Langstroth')
  const [posicao, setPosicao] = useState(colmeia?.posicao ?? '')
  const [instaladaEm, setInstaladaEm] = useState(() => dataParaCalendario(colmeia?.instaladaEm ?? ''))
  const dataLegada = colmeia?.instaladaEm && !dataParaCalendario(colmeia.instaladaEm)
    ? colmeia.instaladaEm : ''
  const [observacoes, setObservacoes] = useState(colmeia?.observacoes ?? '')
  const [erro, setErro] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro('')

    if (!nome.trim()) {
      setErro('Informe a identificação da colmeia.')
      return
    }

    const apiarioSelecionado = apiarios.find((apiario) => apiario.id === apiarioId)

    if (!apiarioSelecionado) {
      setErro('Selecione um apiário válido para a colmeia.')
      return
    }

    if (!tipo) {
      setErro('Selecione o tipo de colmeia.')
      return
    }

    try {
      await onSubmit({
        nome: nome.trim(),
        apiarioId: apiarioSelecionado.id,
        tipo,
        posicao: posicao.trim(),
        instaladaEm: instaladaEm ? formatarData(instaladaEm) : dataLegada || formatarData(hojeNoCalendario()),
        observacoes: observacoes.trim(),
        status: colmeia?.status ?? 'normal',
        prazoInspecao: colmeia?.prazoInspecao ?? 'Não definida',
        resumoInspecao: colmeia?.resumoInspecao ?? 'Sem inspeções',
        producaoPeriodoKg: colmeia?.producaoPeriodoKg ?? 0,
        ...(colmeia?.ultimaInspecao ? { ultimaInspecao: colmeia.ultimaInspecao } : {}),
        problemas: colmeia?.problemas ?? []
      })
    } catch (error) {
      console.error('Erro ao enviar formulário:', error)
      setErro('Não foi possível salvar a colmeia. Tente novamente.')
    }
  }

  const opcoesApiario = apiarios.map((a) => ({
    value: a.id,
    label: `${a.nome} (${a.cidade} - ${a.uf})`
  }))

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap={20}>
        {erro && <AlertBanner variant="error">{erro}</AlertBanner>}

        <TextField
          label="Identificação da colmeia"
          placeholder="Ex: Colmeia P03"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          disabled={desabilitado}
        />

        <SelectField
          label="Apiário"
          options={opcoesApiario}
          value={apiarioId}
          onChange={setApiarioId}
          placeholder="Selecione o apiário..."
          required
          disabled={desabilitado}
        />

        <SelectField
          label="Tipo de colmeia"
          options={
            tipo && !opcoes.tipoColmeia.includes(tipo)
              ? [tipo, ...opcoes.tipoColmeia]
              : opcoes.tipoColmeia
          }
          value={tipo}
          onChange={setTipo}
          required
          disabled={desabilitado}
        />

        <Columns gap={12} className={styles.installation}>
          <TextField
            label="Posição"
            placeholder="Ex: 07"
            value={posicao}
            onChange={(e) => setPosicao(e.target.value)}
            inputMode="numeric"
            disabled={desabilitado}
            optional
          />

          <DateField
            label="Data de instalação"
            value={instaladaEm}
            onChange={setInstaladaEm}
            helperText={dataLegada && !instaladaEm ? `Data cadastrada: ${dataLegada}` : undefined}
            disabled={desabilitado}
            optional
          />
        </Columns>

        <TextArea
          label="Observações"
          placeholder="Ex: Próxima à linha de árvores, rainha jovem introduzida"
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          disabled={desabilitado}
          optional
        />

        <ActionBar cancelar>
          <Button type="submit" disabled={desabilitado}>
            {submitLabel}
          </Button>
        </ActionBar>
      </Stack>
    </form>
  )
}
