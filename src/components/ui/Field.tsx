import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes
} from 'react'
import { EyeIcon, EyeOffIcon } from '../icons'
import { SelectMenu, type SelectOption } from './SelectMenu'
import styles from './Field.module.css'

export interface FieldProps {
  label: string
  children: (id: string) => ReactNode
  className?: string
  helperText?: ReactNode
  error?: ReactNode
  required?: boolean
  optional?: boolean
}

/** Label + controle + feedbacks. Usado por todos os campos de formulário. */
export function Field({
  label,
  children,
  className,
  helperText,
  error,
  required,
  optional
}: FieldProps) {
  const id = useId()
  const helperId = `${id}-helper`
  const errorId = `${id}-error`

  return (
    <div
      className={[
        styles.field,
        error ? styles.hasError : '',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && <span className={styles.requiredStar} aria-hidden="true">*</span>}
        </label>
        {optional && <span className={styles.optionalBadge}>Opcional</span>}
      </div>

      {children(id)}

      {error ? (
        <p id={errorId} role="alert" className={styles.errorMessage}>
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className={styles.helperMessage}>
          {helperText}
        </p>
      ) : null}
    </div>
  )
}

export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  helperText?: ReactNode
  error?: ReactNode
  optional?: boolean
  startAdornment?: ReactNode
  endAdornment?: ReactNode
  showPasswordToggle?: boolean
}

export function TextField({
  label,
  className,
  helperText,
  error,
  required,
  optional,
  startAdornment,
  endAdornment,
  type = 'text',
  showPasswordToggle = true,
  ...input
}: TextFieldProps) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const resolvedType = isPassword && showPassword ? 'text' : type

  return (
    <Field
      label={label}
      className={className}
      helperText={helperText}
      error={error}
      required={required}
      optional={optional}
    >
      {(id) => (
        <div className={styles.inputWrap}>
          {startAdornment && <div className={styles.startAdornment}>{startAdornment}</div>}
          <input
            id={id}
            type={resolvedType}
            required={required}
            aria-invalid={Boolean(error)}
            className={[
              styles.control,
              startAdornment ? styles.hasStart : '',
              endAdornment || isPassword ? styles.hasEnd : '',
              error ? styles.controlError : ''
            ]
              .filter(Boolean)
              .join(' ')}
            {...input}
          />
          {isPassword && showPasswordToggle ? (
            <button
              type="button"
              className={styles.passwordToggle}
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
              tabIndex={-1}
            >
              {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
            </button>
          ) : endAdornment ? (
            <div className={styles.endAdornment}>{endAdornment}</div>
          ) : null}
        </div>
      )}
    </Field>
  )
}

export type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  helperText?: ReactNode
  error?: ReactNode
  optional?: boolean
}

export function TextArea({
  label,
  className,
  helperText,
  error,
  required,
  optional,
  ...textarea
}: TextAreaProps) {
  return (
    <Field
      label={label}
      className={className}
      helperText={helperText}
      error={error}
      required={required}
      optional={optional}
    >
      {(id) => (
        <textarea
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          className={[
            styles.control,
            styles.textarea,
            error ? styles.controlError : ''
          ]
            .filter(Boolean)
            .join(' ')}
          {...textarea}
        />
      )}
    </Field>
  )
}

export type SelectFieldProps = Omit<FieldProps, 'children'> & {
  options: (string | SelectOption)[]
  placeholder?: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export function SelectField({
  options, placeholder = 'Selecione...', value, onChange, disabled, ...field
}: SelectFieldProps) {
  return (
    <Field {...field}>
      {(id) => (
        <SelectMenu id={id} label={field.label} value={value} onChange={onChange}
          options={options.map((item) => typeof item === 'string' ? { value: item, label: item } : item)}
          placeholder={placeholder} required={field.required} disabled={disabled} invalid={Boolean(field.error)} />
      )}
    </Field>
  )
}
