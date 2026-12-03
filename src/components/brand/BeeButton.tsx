import { useState, type MouseEvent } from 'react'
import beeUrl from '../../assets/abeia-logo.png'
import styles from './BeeButton.module.css'

/** Bate as asas somente quando acionada, sem mudar de tela. */
export function BeeButton({
  size = 34,
  proportional = false,
  interactive = true,
}: { size?: number; proportional?: boolean; interactive?: boolean }) {
  const [batida, setBatida] = useState(0)

  const figura = (
    <span key={batida} className={[styles.bee, batida ? styles.flapping : ''].filter(Boolean).join(' ')}
      style={proportional ? undefined : { width: size * 27 / 34, height: size }} aria-hidden="true">
      <img src={beeUrl} alt="" className={styles.beeStill} />
      {interactive && (
        <>
          <img src={beeUrl} alt="" className={styles.beeBody} />
          <img src={beeUrl} alt="" className={styles.upperWing} />
          <img src={beeUrl} alt="" className={styles.lowerWing} />
        </>
      )}
    </span>
  )

  const dimensoes = proportional ? undefined : { width: size + 14, height: size + 14 }
  if (!interactive) return <span className={styles.display} style={dimensoes} aria-hidden="true">{figura}</span>

  function baterAsas(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    setBatida((anterior) => anterior + 1)
  }

  return (
    <button type="button" className={`${styles.display} ${styles.beeButton}`}
      style={dimensoes} aria-label="Bater as asas da abelha" onClick={baterAsas}
      onAnimationEnd={() => setBatida(0)}>
      {figura}
    </button>
  )
}
