import { useCallback, useState, type ReactNode } from 'react'
import { Splash } from '../../pages/auth/Splash'
import { useLocation } from 'react-router-dom'
import { AvisoAnalytics } from './AvisoAnalytics'
import { Sidebar } from './Sidebar'
import styles from './AppFrame.module.css'

/** Estrutura comum mantém a navegação montada durante a troca de telas. */
export function AppFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  // A PWA pode reabrir diretamente na última rota, sem passar por '/'.
  const [abertura, setAbertura] = useState(() => pathname !== '/' && window.matchMedia('(max-width: 839px)').matches)
  const concluirAbertura = useCallback(() => setAbertura(false), [])
  const autenticacao = ['/', '/login', '/cadastro', '/recuperar-senha', '/login/acessibilidade', '/privacidade', '/termos'].includes(pathname)
  if (abertura) return <Splash onComplete={concluirAbertura} />
  return (
    <div className={styles.frame}>
      {!autenticacao && <Sidebar />}
      {children}
      {pathname !== '/' && pathname !== '/privacidade' && pathname !== '/termos' && <AvisoAnalytics />}
    </div>
  )
}
