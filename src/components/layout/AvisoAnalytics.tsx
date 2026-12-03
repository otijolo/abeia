import { useEffect, useState } from 'react'
import { EVENTO_CONSENTIMENTO, lerConsentimento, salvarConsentimento } from '../../services/consentimento'
import { Button } from '../ui/Button'
import { TextLink } from '../ui/TextLink'
import styles from './AvisoAnalytics.module.css'

/** Pergunta sobre o Google Analytics; some depois da resposta. */
export function AvisoAnalytics({ className }: { className?: string }) {
  const [escolha, setEscolha] = useState(lerConsentimento)

  useEffect(() => {
    const atualizar = () => setEscolha(lerConsentimento())
    window.addEventListener(EVENTO_CONSENTIMENTO, atualizar)
    return () => window.removeEventListener(EVENTO_CONSENTIMENTO, atualizar)
  }, [])

  if (escolha) return null
  return (
    <section className={[styles.aviso, className].filter(Boolean).join(' ')}
      aria-label="Aviso de privacidade">
      <div className={styles.copy}>
        <h2>Dados de uso</h2>
        <p>Ajude a entender o uso do Abeia permitindo o Google Analytics. A escolha é opcional.</p>
        <TextLink to="/privacidade">Saiba mais</TextLink>
      </div>
      <div className={styles.botoes}>
        <Button variant="secondary" onClick={() => salvarConsentimento('recusado')}>Recusar</Button>
        <Button variant="secondary" onClick={() => salvarConsentimento('aceito')}>Aceitar</Button>
      </div>
    </section>
  )
}
