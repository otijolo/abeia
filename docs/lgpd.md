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
| Dados de uso | Estatística | Google Analytics | Configurações do navegador |

## Medidas adotadas

- HTTPS nos endereços publicados e senha tratada somente pelo Firebase.
- Token conferido a cada requisição e acesso ao banco com o token do próprio usuário.
- Regras do banco limitam cada conta ao ramo `usuarios/{uid}`.
- Os registros da POA não incluem argumentos, tokens nem dados pessoais.
- A política informa os dados, os provedores e os direitos do titular.

## Pendências

- Pedir consentimento antes de iniciar o Google Analytics.
- Apagar a cópia local ao sair da conta, avisando se houver envios pendentes.
- Excluir a conta e todos os registros pelo próprio app.
- Exportar todos os dados da conta de uma vez.
- Definir um contato oficial para pedidos dos titulares.
