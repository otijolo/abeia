import { useId, useRef, useState } from 'react'
import { formatarData, hojeNoCalendario } from '../../data/datas'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '../icons'
import { Field, type FieldProps } from './Field'
import fieldStyles from './Field.module.css'
import { SelectMenu } from './SelectMenu'
import { Button } from './Button'
import styles from './DateField.module.css'

type Props = Omit<FieldProps, 'children'> & {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

const nomeDoMes = new Intl.DateTimeFormat('pt-BR', { month: 'long' })
const nomeDoDia = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' })
const diasDaSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const hoje = () => hojeNoCalendario()

function primeiroDia(ano: number, mes: number) {
  const data = new Date(0)
  data.setHours(12, 0, 0, 0)
  data.setFullYear(ano, mes, 1)
  return data
}

export function DateField({ value, onChange, disabled, ...field }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const abrirRef = useRef<HTMLButtonElement>(null)
  const tituloId = useId()
  const [mes, setMes] = useState(() => new Date())
  const [invalida, setInvalida] = useState(false)
  const ano = mes.getFullYear()
  const mesIndice = mes.getMonth()
  const anos = Array.from({ length: Math.max(2100, ano) - Math.min(1900, ano) + 1 },
    (_, indice) => Math.min(1900, ano) + indice)
  const primeiroDiaDaSemana = primeiroDia(ano, mesIndice).getDay()
  const totalDias = new Date(ano, mesIndice + 1, 0).getDate()
  const dataDeHoje = hoje()

  function abrir() {
    const [a, m] = (value || hoje()).split('-').map(Number)
    setMes(primeiroDia(a, m - 1))
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }

  function escolher(novaData: string) {
    onChange(novaData)
    setInvalida(false)
    dialogRef.current?.close()
  }

  return (
    <Field {...field} error={field.error || (invalida && !value ? 'Selecione uma data.' : undefined)}>
      {(id) => (
        <>
          <div className={fieldStyles.inputWrap}>
            <button id={id} type="button" ref={abrirRef} disabled={disabled}
              className={`${fieldStyles.control} ${styles.trigger}`}
              aria-label={`Abrir calendário: ${field.label}`}
              aria-describedby={value ? `${id}-valor` : undefined}
              aria-invalid={Boolean(field.error || (invalida && !value))}
              aria-haspopup="dialog" onClick={abrir}>
              <span id={`${id}-valor`} className={value ? undefined : styles.placeholder}>
                {value ? formatarData(value) : 'DD/MM/AAAA'}
              </span>
              <CalendarIcon size={18} />
            </button>
            {field.required && (
              <input required value={value} disabled={disabled} onChange={() => {}}
                className={styles.validacao} tabIndex={-1} aria-hidden="true"
                onInvalid={(event) => {
                  event.preventDefault()
                  setInvalida(true)
                  abrirRef.current?.focus()
                }} />
            )}
          </div>
          <dialog ref={dialogRef} className={styles.calendar} aria-labelledby={tituloId}
            onClose={() => abrirRef.current?.focus()}
            onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
            <div className={styles.panel}>
              <h2 id={tituloId}>{field.label}</h2>
              <div className={styles.navigation}>
                <button type="button" aria-label="Mês anterior"
                  onClick={() => setMes(primeiroDia(ano, mesIndice - 1))}><ChevronLeftIcon size={18} /></button>
                <SelectMenu label="Mês" placeholder="" value={String(mesIndice)} compact
                  options={Array.from({ length: 12 }, (_, indice) => ({
                    value: String(indice), label: nomeDoMes.format(primeiroDia(ano, indice)),
                  }))}
                  onChange={(valor) => setMes(primeiroDia(ano, Number(valor)))} />
                <SelectMenu label="Ano" placeholder="" value={String(ano)} compact
                  options={anos.map((opcao) => ({ value: String(opcao), label: String(opcao) }))}
                  onChange={(valor) => setMes(primeiroDia(Number(valor), mesIndice))} />
                <button type="button" aria-label="Próximo mês"
                  onClick={() => setMes(primeiroDia(ano, mesIndice + 1))}><ChevronRightIcon size={18} /></button>
              </div>
              <div className={styles.days}>
                {diasDaSemana.map((dia) => <span key={dia} aria-hidden="true">{dia}</span>)}
                {Array.from({ length: primeiroDiaDaSemana }, (_, indice) => <span key={indice} aria-hidden="true" />)}
                {Array.from({ length: totalDias }, (_, indice) => {
                  const data = primeiroDia(ano, mesIndice)
                  data.setDate(indice + 1)
                  const iso = hojeNoCalendario(data).padStart(10, '0')
                  return (
                    <button type="button" key={iso} aria-label={nomeDoDia.format(data)}
                      aria-pressed={iso === value} aria-current={iso === dataDeHoje ? 'date' : undefined}
                      onClick={() => escolher(iso)}>{indice + 1}</button>
                  )
                })}
              </div>
              <div className={styles.actions}>
                {!field.required && value && <Button onClick={() => escolher('')}>Limpar</Button>}
                <Button onClick={() => escolher(dataDeHoje)}
                  title={formatarData(dataDeHoje)}>Hoje</Button>
                <Button onClick={() => dialogRef.current?.close()}>Fechar</Button>
              </div>
            </div>
          </dialog>
        </>
      )}
    </Field>
  )
}
