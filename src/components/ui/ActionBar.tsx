import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from './Button'
import styles from './ActionBar.module.css'

interface Props {
  /** Botões à direita. O último deve ser a ação principal. */
  children: ReactNode
  /** Ação destrutiva, alinhada à esquerda (ex.: Excluir). */
  inicio?: ReactNode
  /** Mostra "Cancelar", que volta para a tela anterior. */
  cancelar?: boolean
  desabilitado?: boolean
  className?: string
}

/**
 * Barra de ações em uma linha: destrutiva à esquerda, secundárias e principal à direita.
 * No celular os botões empilham com a ação principal em cima.
 */
export function ActionBar({ children, inicio, cancelar, desabilitado, className }: Props) {
  const navigate = useNavigate()
  return (
    <div className={[styles.bar, className].filter(Boolean).join(' ')}>
      {inicio && <div className={styles.inicio}>{inicio}</div>}
      <div className={styles.fim}>
        {cancelar && (
          <Button variant="secondary" onClick={() => navigate(-1)} disabled={desabilitado}>
            Cancelar
          </Button>
        )}
        {children}
      </div>
    </div>
  )
}
