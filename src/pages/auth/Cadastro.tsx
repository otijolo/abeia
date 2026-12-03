import { useState, type FormEvent, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth'
import { auth } from '../../services/firebase'
import { criarPerfil } from '../../services/perfilService'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { AlertBanner } from '../../components/ui/AlertBanner'
import { TextField } from '../../components/ui/Field'
import { TextLink } from '../../components/ui/TextLink'
import styles from './Cadastro.module.css'

export function Cadastro() {
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmaSenha, setConfirmaSenha] = useState('')
  const [aceite, setAceite] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  const handleCadastro = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErro('')

    if (!nome.trim()) {
      setErro('Por favor, informe seu nome.')
      return
    }

    if (senha !== confirmaSenha) {
      setErro('As senhas não coincidem.')
      return
    }

    if (!aceite) {
      setErro('Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.')
      return
    }

    try {
      setCarregando(true)

      // 1. Cria o usuário no Firebase Authentication
      const credencial = await createUserWithEmailAndPassword(
        auth,
        email,
        senha
      )

      sessionStorage.removeItem('abeia_modo_demo')
      const usuario = credencial.user

      // Se o envio falhar, a conta continua criada; dá para reenviar pelo aviso do início.
      void sendEmailVerification(usuario).catch((err) => console.warn('E-mail de verificação não enviado:', err))

      // 2. Atualiza o perfil no Firebase Auth com o nome
      await updateProfile(usuario, { displayName: nome.trim() })

      // 3. Calcula iniciais
      const iniciais = nome
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()

      // 4. Salva no localStorage para acesso rápido na UI
      localStorage.setItem('abeia_nome', nome.trim())
      localStorage.setItem('abeia_iniciais', iniciais)

      // Cadastra os dados do perfil na mesma API usada pela tela de perfil.
      try {
        await criarPerfil({
          nome: nome.trim(),
          email: usuario.email || email,
          iniciais,
          telefone: ''
        })
      } catch (err) {
        console.warn('Backend Java não sincronizado no cadastro:', err)
      }

      // 7. Redireciona para o início já autenticado
      navigate('/inicio')
    } catch (err: unknown) {
      console.error(err)

      if ((err as { code?: string } | null)?.code === 'auth/network-request-failed') {
        setErro('Sem conexão com a internet. Conecte-se para criar sua conta.')
      } else if (err instanceof Error) {
        setErro(`Erro ao cadastrar: ${err.message}`)
      } else {
        setErro('Ocorreu um erro ao cadastrar.')
      }
    } finally {
      setCarregando(false)
    }
  }

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Organize seus apiários em um só lugar."
      onSubmit={handleCadastro}
      actions={
        <>
          {erro && (
            <div style={{ marginBottom: 14 }}>
              <AlertBanner variant="error">{erro}</AlertBanner>
            </div>
          )}

          <Button type="submit" disabled={carregando}>
            {carregando ? 'Cadastrando...' : 'Confirmar'}
          </Button>

          <div style={{ marginTop: 20 }}>
            <TextLink to="/login">Já possui uma conta?</TextLink>
          </div>
        </>
      }
    >
      <TextField
        label="Nome completo"
        type="text"
        placeholder="Ex.: João da Silva"
        autoComplete="name"
        value={nome}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setNome(e.target.value)}
        required
      />

      <TextField
        label="E-mail"
        type="email"
        placeholder="Digite seu e-mail..."
        autoComplete="email"
        value={email}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setEmail(e.target.value)
        }
        required
      />

      <TextField
        label="Senha"
        type="password"
        placeholder="••••••••"
        autoComplete="new-password"
        value={senha}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setSenha(e.target.value)
        }
        required
      />

      <TextField
        label="Confirmação de senha"
        type="password"
        placeholder="••••••••"
        autoComplete="new-password"
        value={confirmaSenha}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setConfirmaSenha(e.target.value)
        }
        required
      />

      {/* Os textos abrem em outra aba para não perder o que já foi digitado. */}
      <div className={styles.aceite}>
        <div className={styles.legalLinks}>
          <Link to="/termos" target="_blank" rel="noopener">Termos de Uso</Link>
          <Link to="/privacidade" target="_blank" rel="noopener">Política de Privacidade</Link>
        </div>
        <Checkbox role="checkbox" label="Li e aceito os Termos de Uso e a Política de Privacidade."
          checked={aceite} onChange={(e) => setAceite(e.target.checked)} required />
      </div>
    </AuthLayout>
  )
}
