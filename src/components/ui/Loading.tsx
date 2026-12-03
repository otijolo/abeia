import styles from './Loading.module.css'

type Variante = 'detalhe' | 'lista' | 'form'

interface Props {
  /** Formato do esqueleto: imita a tela que vai aparecer. */
  variante?: Variante
  /** Texto lido por leitores de tela (não aparece visualmente). */
  rotulo?: string
}

/** Esqueleto de carregamento: blocos cinza com brilho suave no formato da tela. */
export function Loading({ variante = 'detalhe', rotulo = 'Carregando' }: Props) {
  return (
    <div className={styles.wrap} role="status" aria-live="polite" aria-busy="true">
      <span className={styles.srOnly}>{rotulo}</span>
      {variante === 'detalhe' && <Detalhe />}
      {variante === 'lista' && <Lista />}
      {variante === 'form' && <Form />}
    </div>
  )
}

/** Spinner amarelo para áreas pequenas (mapa, painéis). */
export function Spinner({ rotulo = 'Carregando' }: { rotulo?: string }) {
  return (
    <span className={styles.spinnerWrap} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden />
      <span className={styles.srOnly}>{rotulo}</span>
    </span>
  )
}

/** Bloco cinza animado avulso, para encaixar no lugar de um valor. */
export const Bloco = ({ w, h = 14, r }: { w: string; h?: number; r?: number }) => (
  <span className={styles.bloco} style={{ width: w, height: h, borderRadius: r }} aria-hidden />
)

function Detalhe() {
  return (
    <>
      <div className={styles.cabecalho}>
        <div className={styles.coluna}>
          <Bloco w="45%" h={26} />
          <Bloco w="30%" />
        </div>
        <Bloco w="72px" h={26} r={999} />
      </div>
      {[0, 1].map((card) => (
        <div key={card} className={styles.card}>
          <Bloco w="28%" h={16} />
          <div className={styles.grade}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={styles.coluna}>
                <Bloco w="40%" h={10} />
                <Bloco w="65%" h={16} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}

function Lista() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`${styles.card} ${styles.linha}`}>
          <Bloco w="44px" h={44} r={12} />
          <div className={`${styles.coluna} ${styles.cresce}`}>
            <Bloco w="50%" h={16} />
            <Bloco w="32%" h={12} />
          </div>
          <Bloco w="64px" h={24} r={999} />
        </div>
      ))}
    </>
  )
}

function Form() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={styles.coluna}>
          <Bloco w="25%" h={12} />
          <Bloco w="100%" h={48} r={12} />
        </div>
      ))}
      <div className={styles.rodape}>
        <Bloco w="110px" h={44} r={999} />
        <Bloco w="140px" h={44} r={999} />
      </div>
    </>
  )
}
