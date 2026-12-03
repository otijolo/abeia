import { useState } from 'react'
import { Screen, Stack } from '../../components/layout/Screen'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { SelectField } from '../../components/ui/Field'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { lerPreferencias, padrao, salvarPreferencias, type Preferencias } from '../../services/acessibilidade'
import styles from './Acessibilidade.module.css'

export function ControlesAcessibilidade() {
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
        onChange={(event) => atualizar({ ...preferencias, texto: event.target.value as Preferencias['texto'] })}
        options={[{ value: "padrao", label: "Padrão" }, { value: "grande", label: "Grande" }, { value: "muito-grande", label: "Muito grande" }]}
      />
      <Checkbox label="Leitura confortável" checked={preferencias.leitura}
        onChange={(event) => atualizar({ ...preferencias, leitura: event.target.checked })} />
      <Checkbox label="Contraste reforçado" checked={preferencias.contraste}
        onChange={(event) => atualizar({ ...preferencias, contraste: event.target.checked })} />
      <Checkbox label="Reduzir animações no Abeia" checked={preferencias.reduzirMovimento}
        onChange={(event) => atualizar({ ...preferencias, reduzirMovimento: event.target.checked })} />
      <Button type="button" variant="secondary" onClick={() => atualizar(padrao)}>Restaurar padrões</Button>
    </Stack>
  )
}

export function Acessibilidade({ antesDoLogin = false }: { antesDoLogin?: boolean }) {
  return (
    <Screen title={antesDoLogin ? "Acessibilidade" : "Configurações"} avatar={false}
      backTo={antesDoLogin ? '/login' : undefined}
      padding="form" contentWidth="centered">
      <Stack gap={24}>
        {!antesDoLogin && <h2>Acessibilidade</h2>}
        <p>As mudanças aparecem na hora e ficam salvas neste navegador.</p>
        <ControlesAcessibilidade />
        <section className={styles.preview} aria-labelledby="titulo-previa">
          <Stack gap={12}>
            <h2 id="titulo-previa">Prévia de leitura</h2>
            <strong>Colmeia J14</strong>
            <div><StatusBadge status="atencao" /></div>
            <p>Dois sintomas foram registrados na última inspeção.</p>
          </Stack>
        </section>
      </Stack>
    </Screen>
  )
}
