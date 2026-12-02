import type { ReactNode } from 'react'
import { AppHeader } from './AppHeader'
import { BottomNav, type NavSection } from './BottomNav'
import styles from './Screen.module.css'

interface Props {
  children: ReactNode
  /** Título do cabeçalho; omitido = cabeçalho com a marca (tela de início) */
  title?: string
  /** Mostra o avatar no cabeçalho */
  avatar?: boolean
  backTo?: string
  /** Aba ativa na navegação inferior; omitido = sem navegação inferior */
  nav?: NavSection
  /** Espaçamento lateral do conteúdo */
  padding?: 'list' | 'form' | 'none'
  /** Mapa ocupa o desktop por trás da navegação flutuante. */
  fullMap?: boolean
  contentWidth?: 'default' | 'full' | 'centered'
  /** Ações principais da tela: no cabeçalho (desktop) e no topo do conteúdo (celular) */
  actions?: ReactNode
}

/** Estrutura padrão das telas autenticadas: cabeçalho + conteúdo rolável + navegação */
export function Screen({ children, title, avatar = true, backTo, nav, padding = 'list', fullMap = false, contentWidth = 'default', actions }: Props) {
  return (
    <div className={[styles.screen, fullMap ? styles.mapScreen : ''].filter(Boolean).join(' ')}>
      <div className={styles.mainArea}>
        <AppHeader title={title} avatar={avatar} backTo={backTo} actions={actions} />
        <main className={`${styles.content} ${styles[padding]} ${styles[contentWidth] || ''}`}>
          <div className={styles.innerContainer}>
            {actions && <div className={styles.mobileActions}>{actions}</div>}
            {children}
          </div>
        </main>
        {nav && <BottomNav active={nav} />}
      </div>
    </div>
  )
}

/** Coluna vertical com espaçamento uniforme entre blocos */
export function Stack({ children, gap = 16, className }: { children: ReactNode; gap?: number; className?: string }) {
  return (
    <div className={[styles.stack, className].filter(Boolean).join(' ')} style={{ gap }}>
      {children}
    </div>
  )
}

/** Grade de colunas iguais (campos lado a lado, botões em linha, cards de resumo) */
export function Columns({
  children,
  gap = 16,
  rowGap,
  count = 2,
  desktopCount,
  className
}: {
  children: ReactNode
  gap?: number
  rowGap?: number
  count?: number
  desktopCount?: number
  className?: string
}) {
  return (
    <div
      className={[
        styles.columns,
        desktopCount ? styles[`desktopCols${desktopCount}`] : '',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        columnGap: gap,
        rowGap: rowGap ?? gap,
        gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`
      }}
    >
      {children}
    </div>
  )
}
