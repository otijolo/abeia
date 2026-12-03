import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { CheckIcon, ChevronDownIcon } from '../icons'
import styles from './SelectMenu.module.css'

export type SelectOption = { value: string; label: string }

type Props = {
  id?: string
  label: string
  value: string
  options: SelectOption[]
  placeholder: string
  onChange: (value: string) => void
  disabled?: boolean
  required?: boolean
  invalid?: boolean
  compact?: boolean
  className?: string
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function SelectMenu({
  id, label, value, options, placeholder, onChange, disabled, required, invalid, compact, className,
}: Props) {
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const procura = useRef({ texto: '', quando: 0 })
  const [popup, setPopup] = useState<{ host: HTMLElement; style: CSSProperties } | null>(null)
  const [indice, setIndice] = useState(-1)
  const [invalido, setInvalido] = useState(false)
  const itens = placeholder && !required ? [{ value: '', label: placeholder }, ...options] : options
  const selecionado = itens.findIndex((item) => item.value === value)
  const itemAtivo = itens[indice]

  function abrir(indiceInicial = Math.max(selecionado, 0)) {
    const gatilho = triggerRef.current
    if (!gatilho || disabled) return
    const rect = gatilho.getBoundingClientRect()
    const margem = 8
    const abaixo = window.innerHeight - rect.bottom - margem
    const acima = rect.top - margem
    const altura = Math.min(272, itens.length * 40 + 12)
    const sobe = abaixo < altura && acima > abaixo
    setIndice(indiceInicial)
    setPopup({
      host: gatilho.closest('dialog') ?? document.body,
      style: {
        left: rect.left,
        width: rect.width,
        maxHeight: Math.max(0, Math.min(272, sobe ? acima : abaixo)),
        ...(sobe ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
      },
    })
  }

  function fechar() {
    procura.current = { texto: '', quando: 0 }
    setPopup(null)
  }

  function escolher(proximo: SelectOption | undefined) {
    if (proximo) {
      onChange(proximo.value)
      setInvalido(false)
    }
    fechar()
  }

  useEffect(() => {
    if (!popup) return
    const fora = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return
      if (!triggerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) fechar()
    }
    const rolar = (event: Event) => {
      if (!(event.target instanceof Node) || !menuRef.current?.contains(event.target)) fechar()
    }
    document.addEventListener('pointerdown', fora)
    window.addEventListener('scroll', rolar, true)
    window.addEventListener('resize', fechar)
    return () => {
      document.removeEventListener('pointerdown', fora)
      window.removeEventListener('scroll', rolar, true)
      window.removeEventListener('resize', fechar)
    }
  }, [popup])

  useEffect(() => {
    const menu = menuRef.current
    const opcao = document.getElementById(`${menuId}-${indice}`)
    if (!popup || !menu || !opcao) return
    const { offsetTop, offsetHeight } = opcao
    if (offsetTop < menu.scrollTop) menu.scrollTop = offsetTop
    else if (offsetTop + offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = offsetTop + offsetHeight - menu.clientHeight
    }
  }, [indice, menuId, popup])

  function tecla(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape' && popup) {
      event.preventDefault()
      event.stopPropagation()
      fechar()
    } else if (event.key === 'Tab' && popup) {
      escolher(itemAtivo)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (popup) escolher(itemAtivo)
      else abrir()
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const ultimo = Math.max(0, itens.length - 1)
      const proximo = event.key === 'Home' ? 0 : event.key === 'End' ? ultimo
        : !popup ? (selecionado >= 0 ? selecionado : event.key === 'ArrowUp' ? ultimo : 0)
          : Math.min(ultimo, Math.max(0, indice + (event.key === 'ArrowUp' ? -1 : 1)))
      if (popup) setIndice(proximo)
      else abrir(proximo)
    } else if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault()
      const agora = Date.now()
      const anterior = agora - procura.current.quando < 650 ? procura.current.texto : ''
      const letra = fold(event.key)
      const texto = anterior === letra ? letra : anterior + letra
      procura.current = { texto, quando: agora }
      const inicio = anterior && texto.length > 1 ? indice : indice + 1
      const orientado = itens.findIndex((_, i) => fold(itens[(Math.max(0, inicio) + i) % itens.length].label).startsWith(texto))
      const achado = orientado === -1 ? -1 : (Math.max(0, inicio) + orientado) % itens.length
      if (!popup) abrir(achado < 0 ? Math.max(selecionado, 0) : achado)
      else if (achado >= 0) setIndice(achado)
    }
  }

  return (
    <div className={[styles.wrap, className].filter(Boolean).join(' ')}>
      <button id={id} ref={triggerRef} type="button" role="combobox" aria-label={label}
        aria-expanded={Boolean(popup)} aria-haspopup="listbox" aria-required={required}
        aria-controls={popup ? menuId : undefined}
        aria-activedescendant={popup && itemAtivo ? `${menuId}-${indice}` : undefined}
        aria-invalid={invalid || (invalido && !value) || undefined}
        aria-describedby={invalido && !value ? `${menuId}-erro` : undefined}
        className={[styles.trigger, compact ? styles.compact : '', !value && !compact ? styles.placeholder : ''].join(' ')}
        disabled={disabled} onClick={() => popup ? fechar() : abrir()} onKeyDown={tecla} onBlur={fechar}>
        <span>{itens[selecionado]?.label || placeholder}</span>
        <ChevronDownIcon size={compact ? 14 : 16} />
      </button>
      {required && (
        <input required disabled={disabled} value={value} onChange={() => {}}
          tabIndex={-1} aria-hidden="true" className={styles.validacao}
          onInvalid={(event) => {
            event.preventDefault()
            setInvalido(true)
            triggerRef.current?.focus()
          }} />
      )}
      {invalido && !value && <p id={`${menuId}-erro`} className={styles.erro}>Selecione uma opção.</p>}
      {popup && createPortal(
        <div id={menuId} role="listbox" aria-label={label} ref={menuRef} className={styles.menu}
          style={popup.style} onMouseDown={(event) => event.preventDefault()}>
          {itens.map((item, i) => (
            <div key={item.value} id={`${menuId}-${i}`} role="option" aria-selected={item.value === value}
              data-active={i === indice || undefined} className={styles.option}
              onClick={() => escolher(item)}>
              <span>{item.label}</span>
              {item.value === value && <CheckIcon size={15} />}
            </div>
          ))}
          {itens.length === 0 && <p className={styles.option}>Nenhuma opção disponível.</p>}
        </div>,
        popup.host,
      )}
    </div>
  )
}
