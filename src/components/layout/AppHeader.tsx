import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandWithBee } from '../brand/Brand'
import { ChevronLeftIcon, ProfileIcon } from '../icons'
import { SettingsLink } from './SettingsLink'
import styles from './AppHeader.module.css'

interface Props {
  /** Título da tela; sem título o cabeçalho mostra a marca Abeia */
  title?: string
  titleBadge?: ReactNode
  /** Mostra o avatar do usuário à direita (padrão: true) */
  avatar?: boolean
  settings?: boolean
  /** Rota de retorno; por padrão volta no histórico */
  backTo?: string
  /** Botões de ação mostrados à direita do título (desktop) */
  actions?: ReactNode
}

export function AppHeader({ title, titleBadge, avatar = true, settings = avatar, backTo, actions }: Props) {
  const navigate = useNavigate()
  const goBack = () => {
    if (backTo) navigate(backTo)
    else if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/inicio')
  }

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        {title ? (
          <div className={titleBadge ? `${styles.titleRow} ${styles.withBadge}` : styles.titleRow}>
            <button type="button" className={styles.back} onClick={goBack} aria-label="Voltar">
              <ChevronLeftIcon size={20} />
            </button>
            <h1 className={styles.title}>{title}</h1>
            {titleBadge && <div className={styles.titleBadge}>{titleBadge}</div>}
          </div>
        ) : null}
        {title && actions ? <div className={styles.actions}>{actions}</div> : null}
        {title ? null : (
          <div className={styles.brandWrapper}>
            <div className={styles.brandMobile}>
              <BrandWithBee width={79} />
            </div>
            <div className={styles.contextDesktop}>
              <h1 className={styles.title}>Início</h1>
            </div>
          </div>
        )}
        {(avatar || settings) && (
          <div className={styles.avatar}>
            {settings && <SettingsLink />}
            {avatar && (
              <Link to="/perfil" aria-label="Abrir perfil" className={styles.avatarLink}>
                <ProfileIcon size={26} />
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
