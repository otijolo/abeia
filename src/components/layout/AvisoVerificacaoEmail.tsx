import { useEffect, useState } from 'react'
import { onAuthStateChanged, sendEmailVerification } from 'firebase/auth'
import { auth } from '../../services/firebase'
import { AlertBanner } from '../ui/AlertBanner'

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
    <div style={{ marginBottom: 16 }}>
      <AlertBanner
        variant="info"
        title="Confirme seu e-mail"
        action={{ label: enviando ? 'Enviando...' : 'Enviar link', onClick: () => void reenviar() }}
        onClose={() => {
          sessionStorage.setItem(CHAVE_FECHADO, pendente)
          setFechadoPara(pendente)
        }}
      >
        {mensagem || 'Abra o link recebido por e-mail ou toque em Enviar link.'}
      </AlertBanner>
    </div>
  )
}
