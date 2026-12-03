import { useEffect, useId, useRef, useState } from 'react'
import { EVENTO_CONSENTIMENTO, lerConsentimento, salvarConsentimento } from '../../services/consentimento'
import { Button } from '../ui/Button'
import { TextLink } from '../ui/TextLink'
import styles from './AvisoAnalytics.module.css'

export function AvisoAnalytics({ mostrarLink = true }: { mostrarLink?: boolean }) {
  const [escolha, setEscolha] = useState(lerConsentimento)
  const dialogo = useRef<HTMLDialogElement>(null)
  const recusar = useRef<HTMLButtonElement>(null)
  const titulo = useId()
  const descricao = useId()

  useEffect(() => {
    const atualizar = () => setEscolha(lerConsentimento())
    window.addEventListener(EVENTO_CONSENTIMENTO, atualizar)
    return () => window.removeEventListener(EVENTO_CONSENTIMENTO, atualizar)
  }, [])

  useEffect(() => {
    const modal = dialogo.current
    if (!modal) return
    if (escolha) {
      if (modal.open) modal.close()
    } else if (!modal.open) {
      modal.showModal()
      recusar.current?.focus()
    }
  }, [escolha])

  return (
    <dialog ref={dialogo} className={styles.modal} aria-labelledby={titulo} aria-describedby={descricao}>
      <div className={styles.panel}>
        <h2 id={titulo}>Dados de uso</h2>
        <p id={descricao}>Você permite o uso do Google Analytics pra entender como o Abeia é usado? A escolha é opcional.</p>
        {mostrarLink && <TextLink to="/privacidade">Política de Privacidade</TextLink>}
        <div className={styles.botoes}>
          <Button ref={recusar} variant="secondary" onClick={() => salvarConsentimento('recusado')}>Recusar</Button>
          <Button variant="secondary" onClick={() => salvarConsentimento('aceito')}>Aceitar</Button>
        </div>
      </div>
    </dialog>
  )
}
