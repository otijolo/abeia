import { BeeButton } from './BeeButton'
import wordmarkUrl from '../../assets/figma/marca.png'
import styles from './Brand.module.css'

/** Ícone do app: abelha dentro de um quadrado branco arredondado */
export function AppIcon({ size = 90 }: { size?: number }) {
  return (
    <span className={styles.icon} style={{ width: size, height: size, borderRadius: size * 0.26 }}>
      <BeeButton size={size * 0.69} />
    </span>
  )
}

export function Wordmark({ width = 159 }: { width?: number }) {
  return <img src={wordmarkUrl} alt="Abeia" className={styles.wordmark} style={{ width }} />
}

/** A abelha se inclina em direção ao ponto do i. */
export function BrandWithBee({
  width = 159,
  interactive = true,
}: { width?: number; interactive?: boolean }) {
  return (
    <div className={styles.brandWithBee}>
      <Wordmark width={width} />
      <div className={styles.pollinatingBee}>
        <BeeButton proportional interactive={interactive} />
      </div>
    </div>
  )
}
