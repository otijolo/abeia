import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppIcon, Wordmark } from '../../components/brand/Brand'
import styles from './Splash.module.css'

import { auth } from '../../services/firebase'

const SPLASH_DURATION_MS = 3000

function Hexagon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 60 66" className={`${styles.hex} ${className}`} aria-hidden="true">
      <path d="M32.6 5.5 52.4 17Q55 18.5 55 21.5V44.5Q55 47.5 52.4 49L32.6 60.5Q30 62 27.4 60.5L7.6 49Q5 47.5 5 44.5V21.5Q5 18.5 7.6 17L27.4 5.5Q30 4 32.6 5.5Z" />
    </svg>
  )
}

/** 0 - Tela de Título: logo + loader de hexágonos, depois segue para o cadastro ou início */
export function Splash({ onComplete }: { onComplete?: () => void } = {}) {
  const navigate = useNavigate()
  const reduzirMovimento = document.documentElement.hasAttribute('data-reduzir-movimento') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [estagio, setEstagio] = useState(reduzirMovimento ? 'honeycomb' : 'joined')

  useEffect(() => {
    if (reduzirMovimento) return
    // Pausas visíveis entre as formas unidas, separadas e o favo completo.
    const separar = setTimeout(() => setEstagio('spread'), 1000)
    const juntar = setTimeout(() => setEstagio('honeycomb'), 2000)
    return () => { clearTimeout(separar); clearTimeout(juntar) }
  }, [reduzirMovimento])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = auth.onAuthStateChanged((user) => {
      const temUsuario = Boolean(user || sessionStorage.getItem('abeia_modo_demo') === '1')
      const destino = temUsuario ? '/inicio' : '/login'
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (onComplete) onComplete()
        else navigate(destino, { replace: true, viewTransition: !temUsuario })
      }, reduzirMovimento ? 0 : SPLASH_DURATION_MS)
    })
    return () => {
      unsubscribe()
      clearTimeout(timer)
    }
  }, [navigate, onComplete, reduzirMovimento])

  const temUsuario = Boolean(auth.currentUser || sessionStorage.getItem('abeia_modo_demo') === '1')

  return (
    <main className={styles.splash} onClick={() => onComplete ? onComplete() : navigate(temUsuario ? '/inicio' : '/login', { replace: true, viewTransition: !temUsuario })}>
      <div className={styles.brandIcon}>
        <AppIcon size={178} />
      </div>
      <div className={styles.wordmark}>
        <Wordmark width={326} />
      </div>
      <div className={styles.loader} data-stage={estagio} role="progressbar" aria-label="Carregando">
        <Hexagon className={styles.top} />
        <Hexagon className={styles.left} />
        <Hexagon className={styles.right} />
      </div>
    </main>
  )
}
