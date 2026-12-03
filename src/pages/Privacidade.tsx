import { useState } from 'react'
import { AvisoAnalytics } from '../components/layout/AvisoAnalytics'
import { Screen, Stack } from '../components/layout/Screen'
import { Button } from '../components/ui/Button'
import { salvarConsentimento } from '../services/consentimento'

import styles from './Legal.module.css'

/** Política de Privacidade (LGPD), acessível com ou sem login. */
export function Privacidade() {
  const [revisoes, setRevisoes] = useState(0)

  return (
    <Screen title="Política de Privacidade" avatar={false} padding="form" contentWidth="centered">
      <Stack gap={16} className={styles.document}>
        <p>O Abeia é um projeto acadêmico da Unifor para gestão de apiários. Esta página explica como seus
          dados são tratados, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p>

        <section>
          <h2>Dados que usamos</h2>
          <ul>
            <li><strong>Conta:</strong> nome, e-mail, telefone (opcional) e senha. A senha é tratada pelo Firebase
              Authentication; a equipe não tem acesso a ela.</li>
            <li><strong>Apiários:</strong> apiários, colmeias, inspeções, colheitas e alertas que você cadastra,
              incluindo a localização, se você informar.</li>
            <li><strong>Uso do site:</strong> se você aceitar, o Google Analytics registra visitas e informações do
              aparelho. Sem o aceite, ele não é carregado.</li>
          </ul>
        </section>

        <section>
          <h2>Para que usamos</h2>
          <p>Para identificar sua conta, mostrar e sincronizar seus registros, gerar alertas e relatórios e
            entender o uso do site. Não vendemos seus dados.</p>
        </section>

        <section>
          <h2>Onde ficam</h2>
          <ul>
            <li><strong>Firebase (Google):</strong> login e banco de dados. As regras do banco limitam cada conta
              aos próprios registros.</li>
            <li><strong>Render:</strong> hospeda a API que valida e processa as operações.</li>
            <li><strong>OpenStreetMap:</strong> fornece as imagens do mapa e recebe o endereço IP do aparelho
              quando o mapa é aberto.</li>
            <li><strong>Seu aparelho:</strong> para funcionar sem internet, o Abeia guarda uma cópia dos dados e
              os envios pendentes no armazenamento do navegador, sem criptografia própria.</li>
          </ul>
          <p>Os provedores podem processar dados fora do Brasil.</p>
        </section>

        <section>
          <h2>Aparelhos compartilhados</h2>
          <p>A cópia local continua no navegador depois de sair da conta. Em um aparelho compartilhado, espere os
            envios terminarem, saia da conta e limpe os dados do site nas configurações do navegador.</p>
        </section>

        <section className={styles.analytics}>
          <h2>Google Analytics</h2>
          <p>Você pode mudar sua escolha a qualquer momento. O aviso aparece de novo e o Analytics fica desligado
            até você responder.</p>
          <div>
            <Button variant="secondary" onClick={() => {
              salvarConsentimento(null)
              setRevisoes((valor) => valor + 1)
            }}>Rever escolha</Button>
          </div>
          {revisoes > 0 && <AvisoAnalytics key={revisoes} mostrarLink={false} />}
        </section>

        <section>
          <h2>Seus direitos</h2>
          <p>Você pode consultar e corrigir seus dados nas telas do app, exportar relatórios em CSV ou PDF e excluir
            apiários, colmeias, colheitas, alertas e os dados do perfil. Para excluir a conta de acesso, inspeções
            isoladas ou exercer outros direitos previstos na LGPD, fale com a equipe do projeto na Unifor.</p>
        </section>

        <p className={styles.updated}>Última atualização: dezembro de 2026.</p>
      </Stack>
    </Screen>
  )
}
