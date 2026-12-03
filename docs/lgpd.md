# LGPD no Abeia

Registro técnico do tratamento de dados. O texto para o usuário está em `/privacidade`.
Não substitui uma avaliação jurídica.

| Dado | Finalidade | Onde fica | Como excluir |
| --- | --- | --- | --- |
| Nome, e-mail de contato e telefone | Perfil | Realtime Database | Perfil > Excluir dados |
| E-mail de acesso e senha | Login | Firebase Authentication | Pedido à equipe |
| Apiários, colmeias, colheitas e alertas | Gestão do apiário | Realtime Database | Telas do app |
| Inspeções | Histórico da colmeia | Realtime Database | Ao excluir a colmeia |
| Localização do apiário | Mapa | Realtime Database | Editar ou excluir o apiário |
| Cópia, fila e preferências | Uso offline | localStorage do aparelho | Limpar os dados do site |
| Dados de uso | Estatística | Google Analytics, só após o aceite | Privacidade > Rever escolha |

## Medidas adotadas

- HTTPS nos endereços publicados e senha tratada somente pelo Firebase.
- Token conferido a cada requisição e acesso ao banco com o token do próprio usuário.
- Regras do banco limitam cada conta ao ramo `usuarios/{uid}`.
- Os registros da POA não incluem argumentos, tokens nem dados pessoais.
- O cadastro exige aceitar os Termos de Uso (`/termos`) e a Política de Privacidade.
- O Google Analytics só é carregado após o aceite; a escolha fica no aparelho.
- A política informa os dados, os provedores e os direitos do titular.

## Pendências

- Registrar no perfil a data e a versão dos termos aceitos (exige mudança na API).
- Apagar a cópia local ao sair da conta, avisando se houver envios pendentes.
- Excluir a conta e todos os registros pelo próprio app.
- Exportar todos os dados da conta de uma vez.
- Definir um contato oficial para pedidos dos titulares.
