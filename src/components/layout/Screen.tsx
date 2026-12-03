import type { ReactNode } from 'react'
import { AppHeader } from './AppHeader'
import { BottomNav, type NavSection } from './BottomNav'
import { AvisoSincronizacao } from './AvisoSincronizacao'
import styles from './Screen.module.css'

interface Props {
  children: ReactNode
  /** Título do cabeçalho; omitido = cabeçalho com a marca (tela de início) */
  title?: string
  titleBadge?: ReactNode
  /** Mostra o avatar no cabeçalho */
  avatar?: boolean
  settings?: boolean
  backTo?: string
  /** Aba ativa na navegação inferior; omitido = sem navegação inferior */
  nav?: NavSection
  /** Espaçamento lateral do conteúdo */
  padding?: 'list' | 'form' | 'none'
  /** Mapa ocupa o desktop por trás da navegação flutuante. */
  fullMap?: boolean
  contentWidth?: 'default' | 'full' | 'centered'
  /** Ações no rodapé do conteúdo no desktop. */
  desktopActions?: ReactNode
  /** Ações no final do conteúdo no celular. */
  mobileActions?: ReactNode
}

/** Estrutura padrão das telas autenticadas: cabeçalho + conteúdo rolável + navegação */
export function Screen({ children, title, titleBadge, avatar, settings, backTo, nav, padding = 'list', fullMap = false, contentWidth = 'default', desktopActions, mobileActions }: Props) {
  return (
    <div className={[styles.screen, fullMap ? styles.mapScreen : ''].filter(Boolean).join(' ')}>
      <div className={styles.mainArea}>
        <AppHeader title={title} titleBadge={titleBadge} avatar={avatar ?? Boolean(nav && !fullMap)} settings={settings} backTo={backTo} />
        <AvisoSincronizacao />
        <main className={`${styles.content} ${styles[padding]} ${styles[contentWidth] || ''}`}>
          <div className={styles.innerContainer}>
            {children}
            {desktopActions && <div className={styles.desktopActions}>{desktopActions}</div>}
            {mobileActions && <div className={styles.mobileActions}>{mobileActions}</div>}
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
