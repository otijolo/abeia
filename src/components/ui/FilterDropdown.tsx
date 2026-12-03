import { SelectMenu } from './SelectMenu'

interface Props {
  label: string
  options: string[]
  value: string
  onChange: (value: string) => void
  className?: string
}

export function FilterDropdown({ label, options, value, onChange, className }: Props) {
  return (
    <SelectMenu label={label} placeholder={label} value={value} onChange={onChange}
      options={options.map((item) => ({ value: item, label: item }))}
      className={className} compact disabled={options.length === 0} />
  )
}
