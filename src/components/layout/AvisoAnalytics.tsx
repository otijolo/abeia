import { useEffect, useState } from 'react'
import { EVENTO_CONSENTIMENTO, lerConsentimento, salvarConsentimento } from '../../services/consentimento'
import { Button } from '../ui/Button'
import { TextLink } from '../ui/TextLink'
import styles from './AvisoAnalytics.module.css'

/** Pergunta sobre o Google Analytics; some depois da resposta. */
export function AvisoAnalytics({ comNavegacao }: { comNavegacao: boolean }) {
  const [escolha, setEscolha] = useState(lerConsentimento)

  useEffect(() => {
    const atualizar = () => setEscolha(lerConsentimento())
    window.addEventListener(EVENTO_CONSENTIMENTO, atualizar)
    return () => window.removeEventListener(EVENTO_CONSENTIMENTO, atualizar)
  }, [])

  if (escolha) return null
  return (
    <section className={[styles.aviso, comNavegacao && styles.comNavegacao].filter(Boolean).join(' ')}
      aria-label="Aviso de privacidade">
      <p>
        Podemos usar o Google Analytics para entender o uso do site? O Abeia funciona igual se você recusar.
        <TextLink to="/privacidade">Saiba mais</TextLink>
      </p>
      <div className={styles.botoes}>
        <Button variant="secondary" onClick={() => salvarConsentimento('recusado')}>Recusar</Button>
        <Button variant="secondary" onClick={() => salvarConsentimento('aceito')}>Aceitar</Button>
      </div>
    </section>
  )
}
