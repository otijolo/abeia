import { Screen, Stack } from '../components/layout/Screen'
import { TextLink } from '../components/ui/TextLink'

import styles from './Legal.module.css'

/** Termos de Uso, acessíveis com ou sem login. */
export function Termos() {
  return (
    <Screen title="Termos de Uso" avatar={false} padding="form" contentWidth="centered">
      <Stack gap={16} className={styles.document}>
        <p>O Abeia é um projeto acadêmico e gratuito da Unifor para ajudar na gestão de apiários. Ao criar uma
          conta, você concorda com estes termos.</p>

        <section>
          <h2>Sua conta</h2>
          <ul>
            <li>Informe dados verdadeiros e use um e-mail seu.</li>
            <li>Guarde sua senha e não a compartilhe. Saia da conta em aparelhos de outras pessoas.</li>
          </ul>
        </section>

        <section>
          <h2>Uso do aplicativo</h2>
          <ul>
            <li>Os registros que você cadastra são seus, e você responde pelo que informa.</li>
            <li>Não tente acessar dados de outras contas nem prejudicar o funcionamento do serviço.</li>
          </ul>
        </section>

        <section>
          <h2>Limites</h2>
          <ul>
            <li>Os alertas e relatórios são um apoio e não substituem a avaliação de um técnico ou veterinário.</li>
            <li>Por ser um projeto acadêmico, o serviço pode ficar fora do ar, mudar ou ser encerrado.</li>
            <li>Sem internet, os registros ficam no aparelho até serem enviados. Se os dados do navegador forem
              apagados antes disso, eles se perdem.</li>
          </ul>
        </section>

        <section>
          <h2>Privacidade</h2>
          <p>O tratamento dos seus dados está explicado na Política de Privacidade.</p>
          <TextLink to="/privacidade">Política de Privacidade</TextLink>
        </section>

        <p className={styles.updated}>Última atualização: dezembro de 2026.</p>
      </Stack>
    </Screen>
  )
}
