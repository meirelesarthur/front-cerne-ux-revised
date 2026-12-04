# Avisos do sino (notificações com registro e destino)

Atualizado em 04/12/2026 · Status: protótipo (não portar)

Relacionados: [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F10),
[nfe-emissao.md](nfe-emissao.md) (nota rejeitada), [cotacao-de-compra.md](cotacao-de-compra.md) e
[parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (aprovação pendente), [emissores.md](emissores.md)
(certificado), [historico-de-alteracoes.md](historico-de-alteracoes.md) (segunda checagem),
[entrega-futura.md](entrega-futura.md) (remessa), [documentos-recebidos.md](documentos-recebidos.md) (captura)

> Protótipo da onda F10 da fila fiscal (ESP-27; fluxos F-07 e F-11). Só com `FISCAL_PROTOTYPE`: o sino de sempre
> (`NotificationPanel`) passa a receber os avisos calculados dos dados de demonstração das ondas F4 a F8. Sem a flag,
> o sino continua como estava. Fonte: Doc. 2 versão 1.6.

## Regras vigentes

- **03/12/2026 — Seis avisos novos, cada um com registro e destino (regras 1 e 4):**

  | Aviso | Para quem (regra 2) | Abre |
  |---|---|---|
  | NF-e rejeitada (número, cliente, valor; o motivo em linguagem simples e o que fazer) | quem enviou a nota e quem configura o fiscal | a nota, no campo a corrigir (`?campo=rejeicao`) |
  | Aprovação pendente (pedido, parceiro, valor) | só quem está na vez de aprovar na alçada | a Cotação ou a Ordem avulsa |
  | Certificado vencendo ou vencido | quem cuida do emissor | o certificado do emissor |
  | Alteração aguardando a segunda checagem | quem pode aprovar, menos quem alterou | o histórico de alterações, na alteração |
  | Remessa sem entrega futura | quem lança a nota de entrada | a nota de entrada da remessa |
  | Falha na captura de notas | quem manifesta e quem cuida do emissor | os documentos recebidos |

- **03/12/2026 — O resolvido some sozinho (regra 3):** os avisos são calculados do estado de agora: nota reemitida e
  autorizada, aprovação dada, certificado renovado, remessa vinculada e captura que voltou não geram mais aviso. No
  protótipo, a captura não tem busca nova: a falha fica até recarregar a página.
- **03/12/2026 — Embaixo da mensagem, o que fazer:** o sino mostra a linha `detail` quando o aviso traz (campo
  opcional; os avisos de compras que já existem não mudam).
- **03/12/2026 — Lido some do sino de quem marcou;** "Marcar todas como lidas" esvazia o sino da pessoa.
- **04/12/2026 — Os dois avisos ficam (decisão do dono, presunção 15):** "Remessa sem entrega futura" e "Falha na
  captura de notas" continuam no sino, como na tabela acima. Decidida em 04/12/2026; sem mudança de tela nem de dados.

### Premissas (revisáveis; quem decide entre parênteses)

- **PF10-9 (produto):** o aviso de certificado começa 30 dias antes do vencimento, a mesma antecedência do aviso do
  cadastro do emissor (PF4-8, fonte única `CERTIFICATE_WARNING_DAYS`).
- **PF10-11 (produto):** "quem configura o fiscal" = `natop_edit`; "quem cuida do emissor" = `issue_edit`; "quem
  manifesta" = `dfe_manifest`; "quem lança a nota de entrada" = `invoicedocument_create` ou `dfe_launch`; a segunda
  checagem vai a quem pode alterar o registro (`AREA_EDIT_PERMISSION`). O Contador, que só consulta, recebe a nota
  rejeitada só quando foi ele quem enviou.

## O que mudou

- **Sino** (`src/components/NotificationPanel/index.tsx`): a linha do "o que fazer" (`detail`) embaixo da mensagem,
  só quando vem; tipo `NotificationItem.detail` opcional (`src/@types/v2/Notifications/index.d.ts`).
- **NF-e** (`src/pages/Fiscal/NfeEmitidas/prototype/NfePage.tsx`): `?campo=rejeicao` rola até o item do produto sem o
  dado ou até o destinatário, uma vez.
- **Regra pura** `src/utils/notificationRouting.ts` (nova, com teste): `isRecipient`, `isGenericNotice`, `noticesFor`,
  `noticeRoutes`, `certificateNoticeKind`, `noticeText`.
- **Dados de demonstração** (não portar): `src/mocks/dev-api/handlers/notificationsDemo.ts` (novo; `GET
  /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all`), que lê `nfeDemo.ts`
  (`demoRejectedNfes`), `purchaseOrdersDemo.ts` (quem está na vez), `issuersDemo.ts`, `changeLogDemo.ts`,
  `futureDeliveryDemo.ts` (`demoPendingShipments`) e `receivedDocumentsDemo.ts` (`demoCaptureFailures`: a última
  busca do emissor Boa Vista Grãos falhou há 40 minutos; a lista de documentos recebidos mostra a falha e a próxima
  tentativa).
- **Textos:** `languageGovernance.ts` (PT, EN, ES) + tipo `module-governance`, bloco `governance.notices`. Os avisos
  do simulador saem em PT-BR, como os outros dados de demonstração.
- **04/12/2026 (presunção 15):** nenhuma mudança; só o registro da decisão de manter os dois avisos.

## Como validar

1. Entrar como `responsavel.fiscal@cerne-demo.test`: o sino traz a NF-e rejeitada (número, cliente, valor e o
   motivo), o certificado, a remessa sem entrega futura e a falha da captura. Clicar na NF-e abre a nota no campo a
   corrigir (aceite 1).
2. Entrar como `ana.ribeiro@cerne-demo.test` (aprovadora): o aviso de aprovação pendente só aparece para quem está na
   vez; aprovar a compra tira o aviso (aceites 2 e 3).
3. Com a segunda checagem ligada, salvar uma Operação: quem pode aprovar recebe o aviso; quem alterou, não.
4. Entrar como `contador@cerne-demo.test`: sem certificado, captura nem remessa.
5. Nenhum aviso novo sem registro (aceite 4; `isGenericNotice`).
6. Testes: `npx vitest run src/utils/notificationRouting.test.ts src/mocks/dev-api/handlers/notificationsDemo.test.ts src/components/NotificationPanel/NotificationPanel.test.tsx`.
7. Conferido no navegador em 03/12/2026: o sino com os avisos e o texto da NF-e (corrigido: ~~"NF-e NF-e 1248"~~).
   Na rodada final fiscal (03/12/2026): os passos 2 a 5 (a aprovação pendente da Cotação 0024 só para a Ana, que
   aprova e o aviso some; a segunda checagem avisa o usuário de dev e não a autora, e some depois da recusa; o
   Contador sem avisos; todos os avisos com o registro).
8. 04/12/2026: `notificationsDemo.test.ts` passa depois das mudanças das presunções (sem "Ignorar" na DFe e a safra
   escolhida na entrega futura não mudam os avisos).

## A fazer

- [x] **Front (protótipo, onda F10, 03/12/2026):** os seis avisos, para quem pode agir, com o destino e o "o que
      fazer"; o resolvido some sozinho.
- [ ] **Backend:** gerar os avisos (nota rejeitada, aprovação pendente, certificado, segunda checagem, remessa sem
      entrega futura, falha de captura) com o registro, o destino e o texto no idioma da pessoa; tirar do pendente o
      que foi resolvido. Conferir o que a UT-000861 já entregou (regra 6).
- [ ] **Produto:** canais novos (e-mail, push) e preferências de aviso ficam fora desta onda.

### Pendências de decisão

1. **Produto:** PF10-9 e PF10-11 (acima).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F10 fiscal) | Doc criado: seis avisos do sino com registro e destino, para quem pode agir, o resolvido some sozinho; linha "o que fazer" no sino; premissas PF10-9 e PF10-11 |
| 03/12/2026 | (commit da rodada final fiscal) | Passos 2 a 5 conferidos no navegador; sem mudança de tela |
| 04/12/2026 | (commit das presunções) | Presunção 15: o dono manteve "Remessa sem entrega futura" e "Falha na captura de notas"; registrado como decidido, sem mudança de código |
