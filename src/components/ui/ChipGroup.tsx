import { useId } from 'react'
import styles from './ChipGroup.module.css'

interface Props<T extends string> {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  /** Rótulo acessível do grupo */
  label: string
  size?: 'md' | 'lg'
  gap?: number
}

/** Grupo de opções exclusivas (filtros e escolhas de formulário) */
export function ChipGroup<T extends string>({ options, value, onChange, label, size = 'md', gap = 8 }: Props<T>) {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={styles.group}
      style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)`, gap }}
    >
      {options.map((o) => (
        <label key={o.value} className={styles.option}>
          <input type="radio" name={name} value={o.value} checked={o.value === value}
            onChange={() => onChange(o.value)} />
          <span className={[styles.chip, styles[size]].join(" ")}>{o.label}</span>
        </label>
      ))}
    </div>
  )
}
