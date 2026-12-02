# Cotação de compra (tela própria)

Atualizado em 02/12/2026 · Status: protótipo (não portar) + proposta para a API

Relacionados: [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano; esta é a Onda 4),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Solicitação e Ordem),
[cotacao-publica-fornecedor.md](cotacao-publica-fornecedor.md) (link público e envio ao fornecedor, Onda 3),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Operação)

> A Cotação é o passo do meio entre a Solicitação de compra e a Ordem de compra: o pedido de preço a vários
> fornecedores. Até 01/12 ela era só a aba Cotações da Solicitação; desde a Onda 4 é entidade e tela própria. Tudo aqui
> só liga com `PURCHASE_ORDER_PROTOTYPE` e os dados de demonstração.

## Regras vigentes

- **01/12 — Três telas separadas:** Solicitação, Cotação e Ordem de compra. Dá para começar em qualquer uma.
- **01/12 — A Cotação nasce de dois jeitos:** do "**Aceitar e cotar**" da Solicitação (fluxo 1) ou **direta**, sem
  Solicitação (fluxo 2, "Nova cotação").
- **01/12 — "Aceitar e cotar" encerra a Solicitação:** ela fica "**Convertida em cotação**", com link para a Cotação.
- **01/12 — A Cotação gera as Ordens:** "**Finalizar e gerar ordens**" escolhe o fornecedor de cada item a partir do
  mapa de cotações (sugestão: o menor preço) e nasce **uma Ordem por fornecedor**, com o **preço cotado**. A Cotação
  fica Finalizada.
- **01/12 — Cada tela mostra o passo vizinho:** a Ordem mostra a Cotação de origem; a Cotação mostra a Solicitação de
  origem e as Ordens que gerou; a Solicitação mostra a Cotação em que virou.
- **01/12 — A Operação é obrigatória na Cotação** (a mesma Operação dos documentos fiscais, Onda 2) e vai para as
  Ordens.
- **01/12 — Situação:** Aberta (aguardando as respostas), Em análise (ao menos um fornecedor respondeu), **Aguardando
  ciência** (02/12, perfil Completo: o encarregado do solicitante dá ciência antes da alçada), **Aguardando
  aprovação** (Onda 6: finalizada acima da aprovação automática, espera a alçada), Finalizada (gerou as Ordens) e
  Cancelada.
- **01/12 (Onda 6, 02/12) — Sem o mínimo de cotações, a compra não avança:** a Cotação não gera as Ordens enquanto o nº
  de cotações **respondidas** não atinge o mínimo da **faixa de cotação** ~~do valor da Cotação~~ **do total escolhido ao
  finalizar** (regra vigente de 02/12; o diálogo "Finalizar e gerar ordens" bloqueia e diz quantas faltam). Perfil
  Simples: sem mínimo (cotação automática).
- **02/12 — O valor que vale é o total escolhido ao finalizar:** o total das escolhas (o fornecedor de cada item, o que
  vira Ordem) define a faixa de cotação, a alçada e a aprovação automática, recalculados a cada troca no diálogo.
  ~~O melhor preço de cada item~~ fica só como **estimativa** no bloco do detalhe ("estimativa; vale o total escolhido
  ao finalizar").
- **01/12 (Onda 6, 02/12) — Aprovação por alçada:** ao finalizar, dentro da **aprovação automática** (valor + prazo +
  contagem, Fluxo de compra) as Ordens nascem direto; acima dela a Cotação fica **"Aguardando aprovação"** com os
  aprovadores da **alçada** do tipo da Operação e da faixa do valor — **só os que controlam a fazenda da Cotação**
  (02/12) — e as Ordens só nascem quando o **número necessário** aprovar (~~2 = dupla ciência~~). Uma recusa devolve a
  Cotação para "Em análise". Sem alçada para o tipo, ou sem aprovador da faixa que possa começar na fazenda, não
  finaliza. Regras em [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md).
- **02/12 — Ciência do encarregado (perfil Completo), etapa própria:** acima da aprovação automática, a Cotação vai
  primeiro para "Aguardando ciência" com os encarregados do solicitante (na Cotação direta, quem a criou); "Dar
  ciência" segue para a aprovação, "Devolver" (com motivo) volta para Em análise; sem encarregado, pula. **A ciência não
  conta como aprovação.** Detalhe em [aprovadores-e-alcadas-fusao.md](aprovadores-e-alcadas-fusao.md).
- **02/12 — Vez de aprovar:** a 1ª aprovação é de um aprovador liberado da faixa (quem é encarregado de outro aprovador
  da faixa espera por ele); com 2 ou mais, a 2ª é do encarregado de quem aprovou primeiro (mesmo fora da faixa; se ele
  não controla a fazenda, aviso sem bloquear), e assim por diante.
- **Premissa (02/12, Onda 5) — Cancelar cotação:** só enquanto não Finalizada (Aberta ou Em análise), com
  justificativa obrigatória; a Cotação fica Cancelada, não gera Ordens e não volta (sem "reabrir" no protótipo). A
  Solicitação de origem continua "Convertida em cotação".
- **01/12 — Envio e mapa ficam na Cotação:** "Enviar" por fornecedor (WhatsApp ou e-mail, Onda 3), o link público com
  senha e o mapa de cotações.
- **Premissa (pendência 1) — Perfil Simples:** a Cotação existe e é automática — um fornecedor, sem link e sem mínimo,
  com o valor da Solicitação — e já gera a Ordem no "Aceitar e cotar".
- **Premissa — Completo:** dupla ciência **depois** da cotação: Pedido → Cotação → Ciência → Aprovação → Ordem. (02/12:
  confirmada — a Ciência é do encarregado do solicitante e é a etapa de verdade entre Cotação e Aprovação.)

## O que mudou

### Menu e rotas (protótipo)

- Menu Suprimentos: Solicitações de compra, **Cotações** (`adm-sup-cota`), Ordens de compra e, desde a Onda 6, o grupo
  Parametrizações (Fluxo de compra, Faixas de cotação, Alçadas de aprovação). ~~Fluxo da ordem de compra~~.
- Rotas: `/administrativo/ordens-de-compra/cotacoes` (lista), `/cotacoes/nova` (direta) e `/cotacoes/:uuid` (detalhe).
- Permissão: `request-quotation_view` **ou** `request-buy_view` (`QUOTATION_ENTITY_PERMISSIONS` em
  `OrdensCompra/purchaseOrderViews.ts`); nenhuma permissão nova. "Aceitar e cotar" pede `request-quotation_create`.

### Lista de Cotações

- `PageHeader` com contador e "Nova cotação"; visões **Em andamento** (Aberta e Em análise), **Finalizadas** e
  **Todas** (`ViewSelect` com contagem); origem (qualquer, da Solicitação, diretas); busca (`ListToolbar`) por código,
  descrição, Solicitação, fazenda, Operação ou comprador.
- Colunas: situação (`StatusTag`), código, descrição e fazenda, origem (código da Solicitação com link, ou "Direta"),
  Operação, convidados, respondidas ("2 de 3"), menor valor com o fornecedor e prazo de resposta. Clique na linha abre o
  detalhe (o `SimpleTable` do kit ganhou o `onRowClick` opcional; sem ele nada muda).

### Nova cotação (direta)

- Descrição, fazenda, Operação (obrigatória; só as ativas de entrada), prazo de resposta, itens (descrição e
  quantidade inteira; o preço é o fornecedor quem dá) e os fornecedores convidados (caixas). Erros: fazenda, Operação,
  ao menos um fornecedor e um item completo, nessa ordem. Ao criar, abre o detalhe.

### Detalhe da Cotação

- Faixa de **etapas do perfil** (`ProcessStepsBar`) com comprador e respondidas.
- **Dados da cotação:** descrição, fazenda, Operação, data, prazo de resposta e perfil do fluxo.
- **Origem:** "Veio da solicitação 0022" (link) ou "Cotação direta: começou sem solicitação."
- Abas: **Fornecedores e respostas** (a mesma aba de cotações da Solicitação, com o "Enviar" da Onda 3, o mapa de
  cotações e o comparativo; sem "Enviar para autorização"), **Itens** e **Ordens de compra geradas** (código com link,
  fornecedor, itens, total e situação; e "Itens em ordem": cotado, em ordem, sem ordem).
- Rodapé: **Finalizar e gerar ordens** (Aberta ou Em análise com ao menos uma resposta) e, desde a Onda 5 (02/12),
  **Cancelar cotação** (Aberta ou Em análise): diálogo com justificativa obrigatória (`PrototypeJustifyDialog`); a
  Cotação fica Cancelada, os botões somem, o "Adicionar fornecedor" some da aba e o motivo aparece em "Dados da
  cotação". Regra `canCancelQuotation` (com teste); rota simulada `POST /prototype/quotations/{uuid}/cancel`.
- **Adicionar fornecedor (Onda 5, 02/12):** com o protótipo ligado, o botão da aba abre
  `Solicitacao/prototype/AddQuotationProviderDialog.tsx` — só os fornecedores de demonstração que ainda não estão na
  cotação — e **grava nos dados de demonstração** (`POST /request-purchases/{uuid}/prototype/add-provider`; o
  fornecedor entra "Aguardando" e os contadores de convidados atualizam). ~~Chamava a API real e não gravava na
  demonstração.~~ Sem o protótipo, continua o diálogo da API (`RequestQuotationFormDialog`). Vale também na aba
  Cotações da Solicitação.

### Finalizar e gerar ordens

- Diálogo com cada item, a quantidade e um seletor do fornecedor: só quem respondeu e cotou o item, do menor para o
  maior preço ("Sementes Brasil Central — R$ 880,00/un."), mais "Sem ordem". Vem com o menor preço de cada item.
- Embaixo: "N ordem(ns) de compra — total R$ X" e quantos itens ficam sem ordem. "Gerar N ordem(ns)" grava as Ordens
  (numeração das avulsas: OC-0032, OC-0033…), finaliza a Cotação e abre a aba das Ordens.

### Faixa de cotação, alçada e aprovação (Onda 6, 02/12)

- **Bloco "Faixa de cotação e alçada"** no detalhe (Aberta ou Em análise), com os botões "Faixas de cotação" e "Alçadas
  de aprovação": **valor da Cotação (estimativa)** (o melhor preço de cada item; 02/12: "vale o total escolhido ao
  finalizar"), a **faixa de cotação** ("Acima de R$ 50.000,00: exige 3 — 2 respondida(s)"), a **ciência** (02/12) e
  **quem aprova** (aprovação automática com o limite e o já usado no prazo; a alçada "Compra de insumos · Acima de R$
  50.000,00: 2 aprovação(ões) — aprovadores da faixa nesta fazenda: João Batista Lima, Carlos Menezes" e "Não aprovam
  nesta fazenda: Beatriz Lemos"; ~~"2 de 2 — Marina Duarte, João Batista Lima"~~; ou "sem alçada"). Faltando cotações,
  um aviso diz quantas faltam **pela estimativa**. ~~E o "Finalizar e gerar ordens" fica desabilitado~~ (02/12: o
  "Finalizar" abre com ao menos uma resposta e o diálogo bloqueia pelo total escolhido).
- **Finalizar e gerar ordens:** embaixo do total, a **faixa de cotação do total escolhido** (02/12) e o caminho pelo
  total escolhido — "gera direto" (Simples ou dentro da aprovação automática), "vai primeiro para Aguardando ciência
  (…) e depois para Aguardando aprovação" (Completo com encarregado, 02/12) ou "fica Aguardando aprovação (N
  aprovação(ões) da alçada)" (~~N de M aprovadores~~), com o botão **"Enviar para aprovação"**; faltando cotações, sem
  alçada ou sem aprovador na fazenda, o botão fica desabilitado. Recalcula a cada troca de fornecedor. Mesma regra no
  servidor simulado (`finishPlan`).
- **Aguardando ciência (02/12):** faixa de etapas na Ciência; bloco **"Ciência do encarregado"** com os encarregados do
  solicitante, **"Dar ciência como <pessoa>"** e **"Devolver"** (motivo; volta para Em análise).
- **Aguardando aprovação:** faixa de etapas na Aprovação (~~no Completo, na Ciência até a 1ª aprovação~~; 02/12: a Ciência
  já foi feita ou, sem encarregado, some da faixa); bloco **"Aprovação da alçada"** com a alçada, o valor e a tabela dos
  aprovadores (decisão e quando) e, **para quem está na vez** (02/12; ~~para quem ainda não decidiu~~), **"Aprovar como
  <pessoa>"** e **"Recusar"** (com motivo); quem espera mostra "Aguardando <nome>"; na dupla aprovação, "Agora: 2ª
  aprovação, de <encarregado> (encarregado de <quem aprovou>)". Com o número necessário, as Ordens nascem e a Cotação
  fica Finalizada; a recusa devolve a "Em análise". **"Histórico de ciência e aprovações"** (~~"Histórico de
  aprovações"~~): quem deu ciência, devolveu, aprovou ou recusou, quando e o parecer (todas as rodadas). "Cancelar
  cotação" continua disponível enquanto aguarda.
- **02/12/2026 — painel comum com a Ordem avulsa:** a rodada e o histórico passaram para
  `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx` (a Ordem avulsa acima da aprovação automática usa o mesmo
  painel, decisão do dono de 02/12); a Cotação passa só o resumo, a recusa e o que acontece ao decidir. Os textos comuns
  foram para `prototype.approvalRound` (3 idiomas + tipo). O aviso em destaque (faltam cotações, sem alçada,
  encarregado fora da fazenda e o caminho do "Finalizar") é o `ParameterNotice` do mesmo arquivo.
- **02/12/2026 — menos etiquetas (pedido do dono):** na tabela da rodada e no histórico, a decisão é **texto**
  ("Aprovou", "Recusou", "Deu ciência", "Devolveu") e quem ainda não decidiu aparece **"Aguardando" em texto simples**
  (~~etiqueta laranja "Aguardando"~~ e ~~etiquetas coloridas das decisões~~). No diálogo "Enviar", "Fornecedor" /
  "Vendedor" (abaixo do nome) e o canal do histórico também viraram texto. A situação da Cotação e das Ordens geradas
  continua etiqueta.
- Rotas simuladas: `POST /prototype/quotations/{uuid}/approve` e `/reject` (`{ approver_uuid, note }`; 02/12: fora da
  vez, 422); 02/12: `/acknowledge` e `/return` (`{ supervisor_uuid, note }`); o detalhe traz `parameters` (+ `science`
  e `approval.excluded`), `approval`, `science`, `science_skipped` e `approval_log`.

### Na Solicitação

- Rodapé: "**Aceitar e cotar**" (situação Solicitação, Cotação em andamento ou Analisar processo, ainda não convertida)
  no lugar de ~~"Gerar ordens de compra"~~. Diálogo: Operação, prazo e fornecedores (vêm marcados os que já estavam na
  aba Cotações). No perfil Simples: Operação e **um** fornecedor.
- Convertida: situação "Convertida em cotação"; a faixa do topo mostra as etapas da Cotação e o código dela (link); a
  aba **Cotações** vira um resumo com "Abrir a cotação COT-xxxx"; a aba **Vínculos** mostra a Cotação (as Ordens ficam
  na Cotação). Os itens perderam ~~"Em ordem / Sem ordem"~~.

### Na Ordem de compra

- Origem "Gerada a partir da cotação COT-xxxx" (link) ou "Ordem avulsa"; coluna **Cotação** na lista e origem "Da
  cotação" / "Avulsas". Etapas do perfil no topo (a avulsa não tem a faixa). **Onda 5 (02/12):** a origem saiu do topo
  e virou a aba **"Origem"**, a última (depois de Notas fiscais), com o código (link), a data e o comprador da
  Cotação. Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).

### Coluna Tipo das listas antigas (Onda 5, sobra da Onda 4)

- Com o protótipo ligado, a coluna **Tipo** de Meus processos, Cotações (a lista antiga), Compras, Rejeitados e
  Recebimentos e o campo Tipo do bloco de informações da Autorização mostram **Produto** ou **Serviço** (mesma regra da
  Solicitação, `requestItemKind.ts` → `requestTypeLabel`, com teste); ~~Reembolso, Adiantamento e Despesa fixa seguem
  com o próprio nome~~ — decisão do dono de 02/12/2026: saem de vez da Solicitação (sem leitura própria; a etiqueta não
  aparece e nenhuma Solicitação de demonstração usa esses tipos). Fonte única: `components/Suprimentos/RequestTypeBadge.tsx`
  (também usado pela lista de Solicitações). Sem o protótipo, o rótulo da API, como antes.

### Arquivos

| Peça | Onde |
|---|---|
| Regras puras (situação, filtros, contagem, Cotação direta; Onda 6: "Aguardando aprovação" e o mínimo no `canFinishQuotation`) | `src/pages/Administrativo/Cotacoes/prototype/quotationEntityRules.ts` (com teste) |
| Faixa de cotação, alçada e aprovação (Onda 6; 02/12: ciência, vez de aprovar, total escolhido) | `Cotacoes/prototype/QuotationApprovalPanel.tsx` (`QuotationParametersBlock`, `QuotationScienceStage`, `QuotationApprovalRound`); painel comum da rodada e aviso (02/12, também da Ordem avulsa) `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx` (`ApprovalRoundPanel`, `ParameterNotice`, `ExcludedApprovers`); regras `OrdensCompra/parametrizacoes/purchaseParameters.ts` e `approvers.ts` (com teste) |
| Escolha do vencedor por item e Ordens com o preço cotado | `Cotacoes/prototype/quotationAward.ts` (com teste; reaproveita `buildGenerateOrdersPayload`) |
| Tipos, caminhos e chamadas | `Cotacoes/prototype/quotationEntity.ts` |
| Telas | `Cotacoes/prototype/QuotationEntityList.tsx`, `QuotationNewForm.tsx`, `QuotationEntityDetail.tsx` (+ "Cancelar cotação", Onda 5), `FinishQuotationDialog.tsx` |
| Adicionar fornecedor no protótipo (Onda 5) | `Solicitacao/prototype/AddQuotationProviderDialog.tsx`, `prototypeActions.ts` (`addPrototypeQuotationProvider`), `RequestQuotationTab.tsx` |
| Coluna Tipo (Onda 5) | `components/Suprimentos/RequestTypeBadge.tsx`; regra `Solicitacao/prototype/requestItemKind.ts` (`requestTypeLabel`, com teste) |
| Solicitação | `Solicitacao/prototype/AcceptAndQuoteDialog.tsx`, `ConvertedQuotationCard.tsx`, `PrototypeOrderActions.tsx`, `PurchaseOrderProcessBar.tsx` (`ProcessStepsBar`, `ProcessParty`, `CodeLink`) |
| Etapas por perfil | `Solicitacao/prototype/purchaseOrderSteps.ts` (`quotationSteps`, `orderSteps`, com teste) |
| Ordem | `OrdensCompra/prototype/purchaseOrderEntity.ts` (`quotation`), `PurchaseOrderEntityList.tsx`, `PurchaseOrderEntityDetail.tsx` |
| Dados de demonstração | `src/mocks/dev-api/handlers/purchaseOrdersDemo.ts` (`QUOTATIONS`, rotas `/prototype/quotations*` e `accept-and-quote`) |
| Kit | `PageHeader`, `ViewSelect`, `ListToolbar`, `SimpleTable` (+ `onRowClick`), `StatusTag`, `FormContainer`, `InputReadOnly`, `CustomDialog`, `RepeaterList`, `StepTrack` |

### Dados de demonstração

- **COT-0001** — da 0012 (adubação), Finalizada, gerou a OC-0012-1 (AgroNutri).
- **COT-0002** — da 0013 (semente de soja), Em análise, 2 de 2 respostas com preço por item.
- **COT-0003** — da 0014 (diesel), Em análise, 1 de 3.
- **COT-0004** — direta (lubrificantes e graxa da Boa Vista), Em análise, 2 de 3 (um item sem estoque no Posto).
- As Solicitações 0012, 0013 e 0014 estão "Convertida em cotação"; a **0022** continua "Cotação em andamento" (com as
  respostas de demonstração) para o roteiro; a **0015** (perfil Simples) mostra a Cotação automática.
- Por baixo, itens e respostas ficam num **registro de apoio** com uuid de Solicitação (a própria Solicitação, ou um
  registro oculto na Cotação direta), para reaproveitar a aba de cotações, o mapa, o envio e o link público sem mudar
  esses componentes. Recarregar a página volta tudo ao inicial.

## Como validar

1. Menu Suprimentos: Solicitações de compra, **Cotações**, Ordens de compra e Parametrizações (Onda 6).
2. **Cotações:** em "Em andamento" aparecem COT-0004, COT-0003 e COT-0002; "Finalizadas" mostra a COT-0001; origem
   "Diretas" só a COT-0004; a busca "lubrificantes" acha a COT-0004.
3. **Fluxo 1:** Solicitação **0022** → "Aceitar e cotar" (5 fornecedores já marcados, escolher a Operação) → abre a nova
   Cotação "Em análise", 4 de 5, com origem 0022 → "Finalizar e gerar ordens": a sugestão dá 3 Ordens (Sementes
   Brasil, AgroNutri e Campo Forte; total R$ 82.270,50); trocar o milho para a AgroNutri dá 2 Ordens → "Gerar" → a
   Cotação fica Finalizada e lista as Ordens e os itens em ordem.
4. Abrir uma das Ordens: "Gerada a partir da cotação COT-xxxx" e o **preço cotado** (ex.: inoculante a R$ 16,90, não os
   R$ 18,00 da Solicitação).
5. Voltar à Solicitação 0022 sem recarregar: "Convertida em cotação", aba Cotações com o resumo e o link, Vínculos com a
   Cotação; não há mais "Gerar ordens de compra".
6. **Fluxo 2:** Cotações → "Nova cotação": criar vazio acusa a fazenda; preencher fazenda, Operação, um item e dois
   fornecedores → abre a Cotação "Aberta", origem "Cotação direta", 0 de 2.
7. **Perfil Simples:** Solicitação **0015** → "Aceitar e cotar" pede Operação e um fornecedor → a Cotação já vem
   Finalizada (etapas Pedido → Cotação → Ordem) com uma Ordem ao preço da Solicitação.
8. Tela única de Solicitações: o seletor de visões não tem "Em compra" nem "Recebimento".
9. **Adicionar fornecedor (Onda 5):** COT-0003 → "Adicionar Fornecedor": a lista não traz Posto, Cerrado nem
   AgroNutri (já estão); escolher Campo Forte → a aba passa a "(4)", "1 de 4" e Campo Forte "Aguardando" (conferido no
   navegador em 02/12).
10. **Cancelar cotação (Onda 5):** COT-0003 → "Cancelar cotação" → justificativa → a situação vira "Cancelada", o
    motivo aparece nos dados, somem "Cancelar cotação", "Finalizar e gerar ordens" e "Adicionar Fornecedor" (detalhe
    conferido no navegador em 02/12). Pela regra de filtro, a COT-0003 sai de "Em andamento" e fica em "Todas". A
    COT-0001 (Finalizada) não tem o botão.
11. **Coluna Tipo (Onda 5):** tela única → Rejeitadas: a 0018 (Emergencial) aparece como "Produto".
12. **Mínimo de cotações (Onda 6):** COT-0002 (R$ 108.800,00, 2 de 2): "Acima de R$ 50.000,00: exige 3", aviso "Pela
    estimativa, faltam 1" ~~e "Finalizar e gerar ordens" desabilitado~~; 02/12: "Finalizar e gerar ordens" abre e o
    diálogo diz "Faltam 1 cotação(ões) respondida(s) para a faixa do total escolhido…", com o envio desabilitado.
13. **Gera direto (Onda 6):** COT-0004 (R$ 11.112,00, faixa "De R$ 10.000 a R$ 50.000: exige 2", 2 respondidas) →
    "Finalizar" diz "Dentro da aprovação automática" (até R$ 15.000 no mês) → "Gerar 2 ordem(ns)" → Finalizada.
14. **Aprovação por alçada (Onda 6; 02/12 com a fusão):** 0022 (perfil Completo desde 02/12) → "Aceitar e cotar" com
    "Compra de sementes" → COT-0005 (R$ 82.270,50, exige 3, 4 respondidas; ciência do João; aprovadores João e Carlos;
    Beatriz fora da fazenda) → "Finalizar": trocar o adubo para "Sem ordem" recalcula (R$ 46.030,50, outra faixa, 1
    aprovação); voltar → "Enviar para aprovação" → **"Aguardando ciência"** (etapa Ciência) → "Dar ciência como João
    Batista Lima" → "Aguardando aprovação" 0 de 2 → "Aprovar como João Batista Lima" → "Agora: 2ª aprovação, de Marina
    Duarte (encarregado de João Batista Lima)" → "Aprovar como Marina Duarte" → 3 Ordens e Finalizada; o histórico mostra
    a ciência e as duas aprovações. Variante: aprovando primeiro como Carlos, a 2ª é da Ana, com o aviso de que ela não
    controla a Fazenda Santa Rita. "Devolver" na ciência e "Recusar" na aprovação (com motivo) devolvem a "Em análise",
    com o motivo no histórico. ~~"Aprovar como Marina Duarte" (1 de 2) → "Aprovar como João Batista Lima"~~ (Padrão, 2 de
    2). Conferido no navegador em 02/12 (roteiro, recálculo, devolver e a variante do Carlos).
15. Testes: `npx vitest run src/pages/Administrativo/Cotacoes src/pages/Administrativo/Solicitacao/prototype src/pages/Administrativo/OrdensCompra`.

## A fazer

- [ ] **Backend:** entidade Cotação (código, situação, origem, fazenda, comprador, Operação, prazo, itens, fornecedores
      convidados e respostas por item), "aceitar e cotar" (cria a Cotação e põe a Solicitação na situação nova
      "Convertida em cotação"), "finalizar e gerar ordens" (uma Ordem por fornecedor com o preço cotado) e
      `quotation_uuid` na Ordem.
- [ ] **Backend:** histórico de envio e senha do link públicos validados no servidor (ver Onda 3).
- [x] **Front:** cancelar a Cotação (Onda 5, 02/12): ação no detalhe, com justificativa, só enquanto não Finalizada.
- [ ] **Backend:** cancelar a Cotação (situação, justificativa, quem e quando) e devolver o motivo no detalhe.
- [x] **Front (Onda 6, 02/12):** a Cotação pede o mínimo de cotações da faixa de valor e, acima da aprovação
      automática, a aprovação por alçada (dupla ciência no Completo) antes de gerar as Ordens.
- [ ] **Backend:** situação "Aguardando aprovação" na Cotação, rodada de aprovação (alçada, aprovadores, quantos), decisões
      com quem e quando, e o aprovador sendo o usuário logado (no protótipo, "Aprovar como").
- [x] **Front (protótipo, 02/12):** "Aguardando ciência" (encarregado do solicitante, Completo), aprovadores só da fazenda
      da Cotação, vez de aprovar pela hierarquia e dupla aprovação pelo encarregado, valor pelo total escolhido.
- [ ] **Backend:** situação "Aguardando ciência", ciência e devolução com quem e quando, vez de aprovar pela cadeia de
      encarregados, valor da faixa e da alçada pelo total das Ordens escolhidas.
- [x] **Front (Onda 5, 02/12):** aba "Origem" na Ordem, Operação por item (ver o doc da Ordem).
- [x] **Front (Onda 5, 02/12):** "Adicionar fornecedor" grava nos dados de demonstração com o protótipo ligado.
- [ ] **Front:** editar o prazo de resposta e remover fornecedor depois de criada a Cotação.

### Pendências de decisão

- Se "Convertida em cotação" é uma situação nova da Solicitação na API (no protótipo é a 9 com rótulo próprio).
- ~~A leitura de "dupla ciência depois da cotação" (Ciência do gestor + Aprovação) e se ela pede dois aprovadores
  distintos.~~ Decidida em 02/12: ciência do encarregado do solicitante (não aprova) + aprovação da alçada; a dupla
  aprovação é o aprovador da faixa + o encarregado dele.
- Se, no Simples, a Cotação automática deve gerar a Ordem na hora (como no protótipo) ou esperar o comprador confirmar.
- Se a Solicitação convertida pode ser reaberta (no protótipo, não: o processo segue na Cotação).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (commit da Onda 4) | Doc criado com a Onda 4: Cotação como entidade e tela própria (lista, nova direta, detalhe, finalizar e gerar ordens), "Aceitar e cotar" na Solicitação, origem da Ordem, etapas por perfil e dados de demonstração |
| 02/12/2026 | (commit da Onda 6) | Onda 6: mínimo de cotações respondidas pela faixa de valor; "Aguardando aprovação" com os aprovadores da alçada (tipo da Operação + faixa), "Aprovar como"/"Recusar" e histórico; bloco "Faixa de cotação e alçada"; o "Finalizar" diz o caminho (direto ou aprovação) |
| 02/12/2026 | (commit da Onda 5) | Onda 5 (sobras da Onda 4): "Cancelar cotação" com justificativa; "Adicionar fornecedor" gravando nos dados de demonstração; coluna Tipo das listas antigas e da Autorização com Produto/Serviço (`RequestTypeBadge`); a Ordem mostra a Cotação na aba "Origem" |
| 02/12/2026 | (commit da fusão) | Fusão com Autorizadores: "Aguardando ciência" (encarregado do solicitante, Completo; não aprova), Ciência como etapa de verdade, aprovadores só da fazenda da Cotação, vez de aprovar (hierarquia e dupla aprovação pelo encarregado), valor pelo total escolhido ao finalizar (estimativa no detalhe), "Finalizar" decidido no diálogo; 0022 no perfil Completo |
| 02/12/2026 | (commit das decisões de 02/12) | Rodada de aprovação extraída para o painel comum `ApprovalRoundPanel` (também da Ordem avulsa), textos comuns em `prototype.approvalRound`; decisão e "Aguardando" em texto, não etiqueta; "Fornecedor"/"Vendedor" e canal do envio em texto; R, A e B sem leitura própria na coluna Tipo; chave `quotationMap.cheapest` (sem uso) removida |
