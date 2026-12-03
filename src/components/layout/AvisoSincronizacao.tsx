import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../../services/firebase'
import { sincronizarEnviosPendentes } from '../../services/api'
import {
  EVENTO_FILA_ALTERADA,
  MAXIMO_TENTATIVAS,
  limparRecusados,
  pendentesDoUsuario,
  recusadosDoUsuario,
  reenviarRecusados
} from '../../services/filaOffline'
import { AlertBanner } from '../ui/AlertBanner'
import styles from './AvisoSincronizacao.module.css'

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`
}

/** Mostra quantas gravações estão guardadas no aparelho esperando a internet. */
export function AvisoSincronizacao() {
  const [uid, setUid] = useState(auth.currentUser?.uid ?? null)
  const [, setVersao] = useState(0)

  useEffect(() => {
    const atualizar = () => setVersao((v) => v + 1)
    const pararAuth = onAuthStateChanged(auth, (u) => setUid(u?.uid ?? null))
    window.addEventListener(EVENTO_FILA_ALTERADA, atualizar)
    window.addEventListener('storage', atualizar) // mudanças feitas em outra aba
    window.addEventListener('online', atualizar)
    window.addEventListener('offline', atualizar)
    return () => {
      pararAuth()
      window.removeEventListener(EVENTO_FILA_ALTERADA, atualizar)
      window.removeEventListener('storage', atualizar)
      window.removeEventListener('online', atualizar)
      window.removeEventListener('offline', atualizar)
    }
  }, [])

  if (!uid) return null
  const fila = pendentesDoUsuario(uid)
  const pendentes = fila.length
  const tentativas = fila[0]?.tentativas ?? 0
  const recusados = recusadosDoUsuario(uid)
  const offline = !navigator.onLine
  if (pendentes === 0 && recusados.length === 0 && !offline) return null

  return (
    <div className={styles.aviso}>
      {pendentes === 0 && offline && (
        <AlertBanner variant="info" title="Sem conexão">
          Mostrando os dados salvos neste aparelho. O que você cadastrar será enviado quando a internet voltar.
        </AlertBanner>
      )}
      {pendentes > 0 && (
        <AlertBanner
          variant="warning"
          title={navigator.onLine ? 'Enviando dados salvos' : 'Sem conexão'}
          action={navigator.onLine ? { label: 'Enviar agora', onClick: () => void sincronizarEnviosPendentes() } : undefined}
        >
          {plural(pendentes, 'gravação salva', 'gravações salvas')} neste aparelho.
          {tentativas > 0
            ? ` O servidor não aceitou o envio (tentativa ${tentativas} de ${MAXIMO_TENTATIVAS}); tentando de novo.`
            : ' Serão enviadas automaticamente quando a internet voltar.'}
        </AlertBanner>
      )}
      {recusados.length > 0 && (
        <AlertBanner
          variant="error"
          title={`${plural(recusados.length, 'envio recusado', 'envios recusados')} pelo servidor`}
          onClose={() => limparRecusados(uid)}
          action={{
            label: 'Tentar de novo',
            onClick: () => {
              reenviarRecusados(uid)
              void sincronizarEnviosPendentes()
            }
          }}
        >
          {recusados[recusados.length - 1].motivo}
        </AlertBanner>
      )}
    </div>
  )
}
