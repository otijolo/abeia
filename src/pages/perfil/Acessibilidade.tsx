import { useEffect, useState } from 'react'
import { Screen, Stack } from '../../components/layout/Screen'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { SelectField } from '../../components/ui/Field'
import { TextLink } from '../../components/ui/TextLink'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { lerPreferencias, padrao, paletasDaltonismo, salvarPreferencias, type Preferencias } from '../../services/acessibilidade'
import { eventoConfiguracoes, lerConfiguracoes, salvarConfiguracoes } from '../../services/configuracoes'
import { suportaLembretes, testarNotificacao } from '../../services/lembretesAlertas'
import styles from './Acessibilidade.module.css'

function ControlesAcessibilidade() {
  const [preferencias, setPreferencias] = useState(lerPreferencias)
  function atualizar(novas: Preferencias) {
    setPreferencias(novas)
    salvarPreferencias(novas)
  }

  return (
    <Stack gap={18}>
      <SelectField
        label="Tamanho do texto"
        placeholder=""
        value={preferencias.texto}
        onChange={(valor) => atualizar({ ...preferencias, texto: valor as Preferencias['texto'] })}
        options={[{ value: "padrao", label: "Padrão" }, { value: "grande", label: "Grande" }, { value: "muito-grande", label: "Muito grande" }]}
      />
      <Checkbox label="Leitura confortável" checked={preferencias.leitura}
        onChange={(event) => atualizar({ ...preferencias, leitura: event.target.checked })} />
      <Checkbox label="Contraste reforçado" checked={preferencias.contraste}
        onChange={(event) => atualizar({ ...preferencias, contraste: event.target.checked })} />
      <SelectField label="Cores para daltonismo" value={preferencias.daltonismo} placeholder=""
        options={[...paletasDaltonismo]}
        helperText="Compare os status na prévia abaixo e escolha a paleta mais fácil de distinguir."
        onChange={(valor) => {
          const paleta = paletasDaltonismo.find((opcao) => opcao.value === valor)
          if (paleta) atualizar({ ...preferencias, daltonismo: paleta.value })
        }} />
      <Checkbox label="Reduzir animações no Abeia" checked={preferencias.reduzirMovimento}
        onChange={(event) => atualizar({ ...preferencias, reduzirMovimento: event.target.checked })} />
      <Button type="button" variant="secondary" onClick={() => atualizar(padrao)}>Restaurar padrões</Button>
    </Stack>
  )
}

function ConfiguracoesDoAplicativo() {
  const [configuracoes, setConfiguracoes] = useState(lerConfiguracoes)
  const [pedindoPermissao, setPedindoPermissao] = useState(false)
  const [testando, setTestando] = useState(false)
  const [retorno, setRetorno] = useState('')
  const suporta = suportaLembretes()

  useEffect(() => {
    const sincronizar = () => setConfiguracoes(lerConfiguracoes())
    window.addEventListener(eventoConfiguracoes, sincronizar)
    return () => window.removeEventListener(eventoConfiguracoes, sincronizar)
  }, [])

  async function alterarNotificacoes(ativar: boolean) {
    setRetorno('')
    if (!ativar) {
      salvarConfiguracoes({ ...lerConfiguracoes(), notificacoes: false })
      return
    }

    setPedindoPermissao(true)
    try {
      const permissao = await Notification.requestPermission()
      salvarConfiguracoes({ ...lerConfiguracoes(), notificacoes: permissao === 'granted' })
      if (permissao !== 'granted') {
        setRetorno('Para ativar os lembretes, permita notificações nas configurações do navegador.')
      }
    } catch {
      setRetorno('O navegador não conseguiu solicitar permissão para notificações.')
    } finally {
      setPedindoPermissao(false)
    }
  }

  async function enviarTeste() {
    setRetorno('')
    setTestando(true)
    try {
      const permissao = Notification.permission === 'granted'
        ? 'granted' : await Notification.requestPermission()
      if (permissao === 'granted') {
        await testarNotificacao()
        setRetorno('Teste enviado. Confira a área de notificações do aparelho.')
      } else {
        setRetorno('Permita notificações nas configurações do aparelho ou navegador e tente de novo.')
      }
    } catch (erro) {
      setRetorno(erro instanceof Error ? erro.message : 'Não foi possível mostrar a notificação de teste.')
    } finally {
      setTestando(false)
    }
  }

  return (
    <section aria-labelledby="titulo-preferencias">
      <Stack gap={14}>
        <h2 id="titulo-preferencias">Preferências do aplicativo</h2>
        <Checkbox label="Tema escuro" checked={configuracoes.temaEscuro}
          onChange={(event) => salvarConfiguracoes({ ...lerConfiguracoes(), temaEscuro: event.target.checked })} />
        <Checkbox label="Sons de clique" checked={configuracoes.sons}
          onChange={(event) => salvarConfiguracoes({ ...lerConfiguracoes(), sons: event.target.checked })} />
        <Checkbox label="Notificações de alertas pendentes"
          checked={suporta && configuracoes.notificacoes && Notification.permission === 'granted'}
          disabled={!suporta || pedindoPermissao || testando} aria-describedby="descricao-lembretes"
          onChange={(event) => { void alterarNotificacoes(event.target.checked) }} />
        <p id="descricao-lembretes" className={styles.hint}>
          {suporta
            ? 'Os lembretes automáticos são verificados com o Abeia aberto. Use o teste para ver uma notificação na hora.'
            : 'As notificações não estão disponíveis neste navegador.'}
        </p>
        {suporta && (
          <Button variant="secondary" disabled={pedindoPermissao || testando}
            onClick={() => { void enviarTeste() }}>
            {testando ? 'Enviando teste...' : 'Testar notificação'}
          </Button>
        )}
        {retorno && <p role="status" className={styles.hint}>{retorno}</p>}
      </Stack>
    </section>
  )
}

export function Acessibilidade({ antesDoLogin = false }: { antesDoLogin?: boolean }) {
  return (
    <Screen title={antesDoLogin ? "Acessibilidade" : "Configurações"} avatar={false}
      backTo={antesDoLogin ? '/login' : undefined}
      padding="form" contentWidth="centered">
      <Stack gap={24}>
        {!antesDoLogin && <ConfiguracoesDoAplicativo />}
        {!antesDoLogin && <h2>Acessibilidade</h2>}
        <p>As mudanças aparecem na hora e ficam salvas para os próximos acessos neste aparelho.</p>
        <ControlesAcessibilidade />
        <section className={styles.preview} aria-labelledby="titulo-previa">
          <Stack gap={12}>
            <h2 id="titulo-previa">Prévia de leitura</h2>
            <strong>Colmeia J14</strong>
            <div className={styles.statusPreview}>
              <StatusBadge status="normal" />
              <StatusBadge status="atencao" />
              <StatusBadge status="critico" />
            </div>
            <p>Dois sintomas foram registrados na última inspeção.</p>
          </Stack>
        </section>
        {!antesDoLogin && (
          <nav className={styles.legalLinks} aria-label="Documentos do Abeia">
            <TextLink to="/termos">Termos de Uso</TextLink>
            <TextLink to="/privacidade">Política de Privacidade</TextLink>
          </nav>
        )}
      </Stack>
    </Screen>
  )
}
