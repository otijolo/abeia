import type { InputHTMLAttributes } from 'react'
import styles from './Checkbox.module.css'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string }

export function Checkbox({ label, className, role = 'switch', ...input }: Props) {
  return (
    <label className={[styles.checkbox, className].filter(Boolean).join(' ')}>
      <input type="checkbox" role={role} className={styles.input} {...input} />
      <span className={styles.track} aria-hidden="true" />
      {label}
    </label>
  )
}
