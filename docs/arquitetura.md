# Arquitetura do Abeia

Cliente-servidor com backend monolítico em camadas: PWA em React, API REST em Java
e serviços do Firebase.

## Visão geral

```mermaid
flowchart LR
  U[Apicultor] --> P[PWA React<br>Firebase Hosting]
  P -- login --> A[Firebase Authentication]
  P -- HTTPS + token --> B[API Java / Spring Boot<br>Render, Docker]
  B -- confere o token --> A
  B -- REST com o token do usuário --> D[(Realtime Database<br>usuarios/UID)]
  P <--> L[(localStorage<br>cópia + fila)]
  P --> S[Service worker<br>arquivos do app]
```

## Camadas do backend

```mermaid
flowchart TB
  R[Requisição] --> F[FirebaseAuthFilter<br>autenticação]
  F --> C[Controller<br>rotas, validação e DTOs]
  C --> AOP{{MonitoramentoAspect<br>tempo, erros e auditoria}}
  AOP --> S[Service<br>regras de negócio]
  S --> RP[Repository]
  RP --> FD[FirebaseDatabase]
  FD --> DB[(Realtime Database)]
  C -. erros .-> E[ErroControllerAdvice]
```

## Modelo de dados

Os ramos ficam lado a lado em `usuarios/{uid}` e se ligam por ID.

```mermaid
erDiagram
  USUARIO ||--o{ APIARIO : possui
  APIARIO ||--o{ COLMEIA : apiarioId
  COLMEIA ||--o{ INSPECAO : colmeiaId
  COLMEIA ||--o{ PRODUCAO : colmeiaId
  COLMEIA |o--o{ ALERTA : "colmeiaId (opcional)"
```

Excluir uma colmeia exclui as inspeções, as colheitas e os alertas dela.

## Modo offline

```mermaid
sequenceDiagram
  participant T as Tela
  participant A as api.ts
  participant L as localStorage
  participant J as API Java
  T->>A: salvar (sem internet)
  A->>L: entra na fila com ID provisório
  A-->>T: resposta provisória
  Note over A,L: as leituras usam a cópia + a fila
  Note over A,J: a internet volta
  A->>J: envia a fila em ordem
  J-->>A: ID real
  A->>L: troca o ID nos envios seguintes
```

| Arquivo | Papel |
| --- | --- |
| `src/services/api.ts` | Decide entre API, fila e cópia |
| `src/services/filaOffline.ts` | Gravações pendentes e recusadas |
| `src/services/cacheOffline.ts` | Cópia dos dados por conta |
| `src/services/sincronizacao.ts` | Quando enviar a fila e atualizar a cópia |

Falha temporária do servidor é tentada até 5 vezes; depois o envio vai para os
recusados. Tempo esgotado não entra na fila, para não duplicar o registro.

## Padrões de projeto

| Padrão | Onde |
| --- | --- |
| Repository | `backend/.../repository` |
| DTO | `backend/.../dto` (records de pedido e resposta) |
| Injeção de dependência | Construtores dos Controllers, Services e Repositories |
| Proxy (POA) | `MonitoramentoAspect`, aplicado pelo Spring aos Services |
| Filtro (Chain of Responsibility) | `FirebaseAuthFilter` |
| Outbox (fila de saída) | `filaOffline.ts` |

## Decisões

- **API entre o React e o banco:** centraliza as regras de negócio no Java.
- **Realtime Database:** consultas simples, por ID e por usuário, cabem na árvore JSON.
- **Monolito:** o domínio é pequeno; separar em serviços traria custo sem ganho agora.
- **localStorage:** simples e suficiente para textos; o limite é de cerca de 5 MB.
- **DTOs (`backend/.../dto`):** os pedidos e as respostas da API são separados dos modelos do banco. O cliente
  não define o `id`, a contagem de colmeias nem o resumo da última inspeção.

## Limitações conhecidas

- No plano gratuito, a API pode levar mais de um minuto para responder após um tempo parada.
- O status da colmeia e o alerta automático de uma inspeção offline só mudam após o envio.
- Excluir um apiário não exclui as colmeias dele.
- As imagens do mapa precisam de internet.
