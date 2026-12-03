import { NavLink } from 'react-router-dom'
import { SettingsIcon } from '../icons'
import styles from './SettingsLink.module.css'

export function SettingsLink() {
  return (
    <NavLink to="/configuracoes" aria-label="Configurações" title="Configurações" className={styles.link}>
      <SettingsIcon size={28} />
    </NavLink>
  )
}
