import { useState, type FormEvent, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from '../../services/firebase'
import { buscarPerfil } from '../../services/perfilService'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { TextField } from '../../components/ui/Field'
import { TextLink } from '../../components/ui/TextLink'
import styles from './Login.module.css'

/** 2 - Tela de Login */
export function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErro('')

    try {
      setCarregando(true)
      // Autentica o usuário com o Firebase
      const cred = await signInWithEmailAndPassword(auth, email, senha)
      sessionStorage.removeItem('abeia_modo_demo')
      const usuario = cred.user

      let nomeUsuario = usuario.displayName || ''
      try {
        const perfil = await buscarPerfil()
        if (perfil?.nome) {
          nomeUsuario = perfil.nome
        }
      } catch {
        // O login continua disponível quando a API de perfil está fora do ar.
      }

      if (!nomeUsuario && usuario.email) {
        nomeUsuario = usuario.email.split('@')[0]
      }

      const iniciais = nomeUsuario
        ? nomeUsuario
            .split(/\s+/)
            .map((p) => p[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()
        : 'U'

      localStorage.setItem('abeia_nome', nomeUsuario)
      localStorage.setItem('abeia_iniciais', iniciais)

      // Redireciona para a tela inicial após logar com sucesso
      navigate('/inicio')
    } catch (err: unknown) {
      console.error(err)
      const codigo = (err as { code?: string } | null)?.code
      if (codigo === 'auth/network-request-failed') {
        // A senha só pode ser conferida pelo Firebase; sem internet não há como entrar.
        setErro('Sem conexão com a internet. Conecte-se para entrar na sua conta.')
      } else if (codigo === 'auth/too-many-requests') {
        setErro('Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.')
      } else {
        setErro('E-mail ou senha inválidos. Verifique seus dados.')
      }
    } finally {
      setCarregando(false)
    }
  }

  async function handleDemonstracao() {
    setErro('')
    setCarregando(true)
    try {
      await signOut(auth)
      sessionStorage.setItem('abeia_modo_demo', '1')
      localStorage.setItem('abeia_nome', 'Ildo Ramos')
      localStorage.setItem('abeia_iniciais', 'IR')
      navigate('/inicio')
    } catch {
      setErro('Não foi possível abrir a demonstração. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <AuthLayout
      title="Bem-vindo de volta"
      subtitle="Entre para acompanhar suas colmeias."
      onSubmit={handleLogin}
      actions={
        <>
          {erro && (
            <div style={{ marginBottom: 14 }}>
              <AlertBanner variant="error">{erro}</AlertBanner>
            </div>
          )}
          <Button type="submit" disabled={carregando}>
            {carregando ? 'Entrando...' : 'Entrar'}
          </Button>
          <div className={styles.recovery}>
            <TextLink to="/recuperar-senha">Esqueci minha senha</TextLink>
          </div>
          <div className={styles.recovery}>
            <TextLink to="/login/acessibilidade">Acessibilidade</TextLink>
          </div>
          <div className={styles.separator}>ou</div>
          <Button variant="secondary" to="/cadastro">
            Criar conta
          </Button>
          <div style={{ marginTop: '10px', width: '100%' }}>
            <Button
              type="button"
              variant="muted"
              disabled={carregando}
              onClick={() => void handleDemonstracao()}
            >
              Acessar modo de demonstração
            </Button>
          </div>
        </>
      }
    >
      <TextField
        label="E-mail"
        type="email"
        placeholder="Digite seu e-mail..."
        autoComplete="email"
        value={email}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
      />
      <TextField
        label="Senha"
        type="password"
        placeholder="••••••••"
        autoComplete="current-password"
        value={senha}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setSenha(e.target.value)}
      />
    </AuthLayout>
  )
}
