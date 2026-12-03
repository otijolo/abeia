import { useEffect, useState } from 'react'
import { onAuthStateChanged, sendEmailVerification } from 'firebase/auth'
import { auth } from '../../services/firebase'
import { CloseIcon } from '../icons'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import styles from './AvisoVerificacaoEmail.module.css'

const CHAVE_FECHADO = 'abeia_aviso_email_fechado'

/** Lembra de confirmar o e-mail, sem bloquear o uso do app. */
export function AvisoVerificacaoEmail() {
  const [pendente, setPendente] = useState<string | null>(null)
  const [fechadoPara, setFechadoPara] = useState(() => sessionStorage.getItem(CHAVE_FECHADO))
  const [enviando, setEnviando] = useState(false)
  const [mensagem, setMensagem] = useState('')

  useEffect(() => {
    let ativo = true
    const mostrar = () => {
      const usuario = auth.currentUser
      const demo = sessionStorage.getItem('abeia_modo_demo') === '1'
      if (ativo) setPendente(usuario && !demo && !usuario.emailVerified ? usuario.uid : null)
    }
    // O link é aberto fora do app: confere de novo ao voltar para ele.
    const conferir = async () => {
      const usuario = auth.currentUser
      if (!usuario || usuario.emailVerified || !navigator.onLine) return mostrar()
      try {
        await usuario.reload()
        if (auth.currentUser?.emailVerified) await auth.currentUser.getIdToken(true)
      } catch {
        // Sem conexão: mantém o que já se sabe.
      }
      mostrar()
    }
    const pararAuth = onAuthStateChanged(auth, () => void conferir())
    window.addEventListener('focus', conferir)
    return () => {
      ativo = false
      pararAuth()
      window.removeEventListener('focus', conferir)
    }
  }, [])

  async function reenviar() {
    const usuario = auth.currentUser
    if (!usuario || enviando) return
    setEnviando(true)
    try {
      await sendEmailVerification(usuario)
      setMensagem('E-mail enviado. Confira também a caixa de spam.')
    } catch (erro) {
      const codigo = (erro as { code?: string }).code
      setMensagem(codigo === 'auth/too-many-requests'
        ? 'Muitas tentativas. Aguarde um pouco antes de reenviar.'
        : 'Não foi possível enviar. Confira sua conexão e tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  if (!pendente || fechadoPara === pendente) return null

  return (
    <Card className={styles.notice} role="region" aria-labelledby="titulo-verificacao-email">
      <div className={styles.heading}>
        <h2 id="titulo-verificacao-email">Confirme seu e-mail</h2>
        <button type="button" className={styles.close} aria-label="Fechar aviso de verificação"
          onClick={() => {
            sessionStorage.setItem(CHAVE_FECHADO, pendente)
            setFechadoPara(pendente)
          }}>
          <CloseIcon size={18} />
        </button>
      </div>
      <p role="status">{mensagem || 'Abra o link de confirmação no seu e-mail ou solicite um novo envio.'}</p>
      <Button className={styles.send} disabled={enviando} onClick={() => void reenviar()}>
        {enviando ? 'Enviando...' : 'Reenviar link'}
      </Button>
    </Card>
  )
}
