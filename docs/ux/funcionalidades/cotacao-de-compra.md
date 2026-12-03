# Cotação de compra (tela própria)

Atualizado em 02/12/2026 (leva 2 da Ordem: rateio na aprovação; onda F1 da fila fiscal: busca do item) · Status: protótipo (não portar) + proposta para a API

Relacionados: [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano; esta é a Onda 4),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Solicitação e Ordem),
[cotacao-publica-fornecedor.md](cotacao-publica-fornecedor.md) (link público e envio ao fornecedor, Onda 3),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Operação)

> A Cotação é o passo do meio entre a Solicitação de compra e a Ordem de compra: o pedido de preço a vários
> fornecedores. Até 01/12 ela era só a aba Cotações da Solicitação; desde a Onda 4 é entidade e tela própria. Tudo aqui
> só liga com `PURCHASE_ORDER_PROTOTYPE` e os dados de demonstração.

## Regras vigentes

- **02/12/2026 — Onda F1 da fila fiscal (só com `FISCAL_PROTOTYPE`):** na Nova cotação, o item é buscado no catálogo e
  só traz os produtos cujo tipo o Tipo da Operação da cotação aceita (ESP-08, aceite 11), com a mensagem de bloqueio
  (C-16) e o atalho para a ficha do tipo; produto recusado não grava, e o simulador recusa com a mesma frase. Detalhe em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Onda F1 da fila
  fiscal").
- **02/12/2026 — A Cotação é uma ETAPA do objeto único de compra** (decisão do dono): Solicitação, Cotação e Ordem são
  etapas de um mesmo registro, com **um código só** (a 0022 é Solicitação, depois Cotação, depois Ordem). A tela de
  Cotações lista só os pedidos na etapa Cotação. Detalhe, mapa etapa × situação e premissas em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Objeto único de compra").
  ~~Código próprio COT-xxxx~~.
- **01/12 — Três telas separadas:** Solicitação, Cotação e Ordem de compra. Dá para começar em qualquer uma. (02/12: as
  três são filtros por etapa do mesmo objeto.)
- **01/12 — A Cotação nasce de dois jeitos:** do "**Aceitar e cotar**" da Solicitação (fluxo 1) ou **direta**, sem
  Solicitação (fluxo 2, "Nova cotação"). 02/12: no 1º, o mesmo pedido muda de etapa; no 2º, o pedido nasce na etapa
  Cotação, com o próximo número da sequência comum.
- ~~**01/12 — "Aceitar e cotar" encerra a Solicitação:** ela fica "**Convertida em cotação**", com link para a
  Cotação.~~ **Substituída em 02/12/2026:** o pedido não termina, muda de etapa (some da lista de Solicitações e aparece
  em Cotações); a situação "Convertida em cotação" sumiu.
- **01/12 — A Cotação gera as Ordens:** "**Finalizar e gerar ordens**" escolhe o fornecedor de cada item a partir do
  mapa de cotações (sugestão: o menor preço), com o **preço cotado**. ~~Nasce uma Ordem por fornecedor e a Cotação fica
  Finalizada~~ — **02/12/2026:** o pedido muda para a etapa Ordem com o fornecedor de **maior valor** (mesmo código) e
  cada outro fornecedor vira um **pedido-filho** já na etapa Ordem ("0022-2", "0022-3"…, premissa PO-1). A etapa
  Cotação fica "Finalizada" para leitura.
- **01/12 — Cada tela mostra o passo vizinho:** a Ordem mostra a Cotação de origem; a Cotação mostra a Solicitação de
  origem e as Ordens que gerou; ~~a Solicitação mostra a Cotação em que virou~~ — 02/12: a Solicitação de um pedido que
  já andou mostra o aviso "Este pedido agora está em <etapa>" com o link; a Cotação de um pedido que já é Ordem também.
- **01/12 — A Operação é obrigatória na Cotação** (a mesma Operação dos documentos fiscais, Onda 2) e vai para as
  Ordens. **02/12/2026:** a Operação é o "tipo" da Solicitação e da Cotação — a Cotação **herda** a da Solicitação e
  pode **trocar enquanto Aberta** (premissa: também Em análise, que por baixo é "aberta").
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
- **02/12/2026 (dono, leva 2 da Ordem) — Rateio do custo na aprovação:** com a Cotação "Aguardando aprovação", aparece o
  **rateio** dos itens escolhidos — só o item **sem armazém** e o **serviço** (o item de armazém vira custo na saída do
  estoque), nascido da categoria padrão da Operação (ou do produto) e do **centro de custo padrão da fazenda**, com a
  classificação e a conta em leitura. Quem está **na vez** e é **ordenador de despesas** ajusta antes de aprovar
  ("Ajustar rateio"); os demais veem em leitura. O ajuste **segue para a Ordem** (e para os filhos). Regras e premissas
  (PR-1 a PR-10) em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md)
  ("Custo, rateio e saldo da Ordem").
- **Premissa (02/12, Onda 5) — Cancelar cotação:** só enquanto não Finalizada (Aberta ou Em análise), com
  justificativa obrigatória; a Cotação fica Cancelada, não gera Ordens e não volta (sem "reabrir" no protótipo). ~~A
  Solicitação de origem continua "Convertida em cotação".~~ 02/12/2026: o pedido cancelado fica na etapa Cotação
  (situação 10; visão "Canceladas").
- **01/12 — Envio e mapa ficam na Cotação:** "Enviar" por fornecedor (WhatsApp ou e-mail, Onda 3), o link público com
  senha e o mapa de cotações.
- **Premissa (pendência 1) — Perfil Simples:** a Cotação existe e é automática — um fornecedor, sem link e sem mínimo,
  com o valor da Solicitação — e já gera a Ordem no "Aceitar e cotar" (02/12: o pedido passa pela Cotação e vai direto
  para a Ordem, que a tela abre).
- **Premissa — Completo:** dupla ciência **depois** da cotação: Pedido → Cotação → Ciência → Aprovação → Ordem. (02/12:
  confirmada — a Ciência é do encarregado do solicitante e é a etapa de verdade entre Cotação e Aprovação.)

## O que mudou

### Onda F1 da fila fiscal (protótipo, não portar, 02/12/2026)

- `Cotacoes/prototype/QuotationNewForm.tsx`: com `FISCAL_PROTOTYPE`, o campo do item é o `OperationProductField`
  (`OrdensCompra/prototype/`), sobre o `SelectCombobox`, com `BlockNotice` (C-16, kit); salvar com produto recusado não
  envia. Simulador: o POST `/prototype/quotations` recusa o produto que o tipo da Operação não aceita.

### Menu e rotas (protótipo)

- Menu Suprimentos: Solicitações de compra, **Cotações** (`adm-sup-cota`), Ordens de compra e, desde a Onda 6, o grupo
  Parametrizações (Fluxo de compra, Faixas de cotação, Alçadas de aprovação). ~~Fluxo da ordem de compra~~.
- Rotas: `/administrativo/ordens-de-compra/cotacoes` (lista), `/cotacoes/nova` (direta) e `/cotacoes/:uuid` (detalhe).
- Permissão: `request-quotation_view` **ou** `request-buy_view` (`QUOTATION_ENTITY_PERMISSIONS` em
  `OrdensCompra/purchaseOrderViews.ts`); nenhuma permissão nova. "Aceitar e cotar" pede `request-quotation_create`.

### Lista de Cotações

- `PageHeader` com contador e "Nova cotação"; visões **Em andamento** (Aberta, Em análise, Aguardando ciência ou
  aprovação), ~~**Finalizadas**~~ **Canceladas** (02/12/2026: a finalizada já é Ordem e sai da lista) e **Todas**
  (`ViewSelect` com contagem); origem (qualquer, da Solicitação, diretas); busca (`ListToolbar`) por código,
  descrição, Solicitação, fazenda, Operação ou comprador. 02/12: só os pedidos na etapa Cotação.
- Colunas: situação (`StatusTag`), código (o do pedido), descrição e fazenda, origem (~~código da Solicitação com
  link~~ 02/12: "Da solicitação" ou "Direta", em texto — o código é o mesmo), Operação, convidados, respondidas ("2 de
  3"), menor valor com o fornecedor e prazo de resposta. Clique na linha abre o detalhe (o `SimpleTable` do kit ganhou o
  `onRowClick` opcional; sem ele nada muda).

### Nova cotação (direta)

- Descrição, fazenda, Operação (obrigatória; só as ativas de entrada), prazo de resposta, itens (descrição e
  quantidade inteira; o preço é o fornecedor quem dá) e os fornecedores convidados (caixas). Erros: fazenda, Operação,
  ao menos um fornecedor e um item completo, nessa ordem. Ao criar, abre o detalhe.

### Detalhe da Cotação

- Faixa de **etapas do perfil** (`ProcessStepsBar`) com comprador e respondidas.
- **Dados da cotação:** descrição, fazenda, Operação (02/12: seletor enquanto Aberta ou Em análise; trocar grava e
  avisa "Operação da cotação trocada."), data, prazo de resposta e perfil do fluxo.
- **Origem:** ~~"Veio da solicitação 0022" (link)~~ 02/12: "Veio da etapa Solicitação do mesmo pedido 0022 (link) —
  Pedido de <data>, por <solicitante>" ou "Cotação direta: começou sem solicitação."
- **02/12/2026 — Pedido que já é Ordem:** aviso "Este pedido agora está em Ordem de compra" com "Abrir em Ordem de
  compra"; a Cotação fica para leitura (situação Finalizada), e a aba das Ordens mostra o pedido e os filhos.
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
- Embaixo: "N ordem(ns) de compra — total R$ X" e quantos itens ficam sem ordem. "Gerar N ordem(ns)" ~~grava as Ordens
  (numeração das avulsas: OC-0032, OC-0033…)~~ — 02/12/2026: o pedido vira a Ordem do fornecedor de maior valor (mesmo
  código) e os outros fornecedores viram filhos ("0022-2"…); a Cotação fica Finalizada e abre a aba das Ordens.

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
- **02/12/2026 (leva 2 da Ordem) — rateio na aprovação:** embaixo do painel da rodada, a seção **"Rateio do custo"**
  (leitura) com os itens escolhidos que viram custo na compra; na linha de quem está na vez e é ordenador de despesas,
  **"Ajustar rateio"** abre o editor (`OrdensCompra/prototype/CostApportionmentPanel.tsx`, o mesmo da Ordem), e o painel
  diz quem pode ajustar. O ajuste fica nos itens do pedido e vai para as linhas da Ordem ao finalizar. Rota simulada
  `POST /prototype/quotations/{uuid}/apportionment` (`{ approver_uuid, lines }`; só o ordenador na vez, 100% por linha);
  o detalhe traz `cost_lines`. Arquivo: `QuotationApprovalPanel.tsx` (`QuotationApprovalRound`).

### Na Solicitação

- Rodapé: "**Aceitar e cotar**" (situação Solicitação, Cotação em andamento ou Analisar processo; 02/12: só na etapa
  Solicitação) no lugar de ~~"Gerar ordens de compra"~~. Diálogo: Operação (02/12: vem a da Solicitação), prazo e
  fornecedores (vêm marcados os que já estavam na aba Cotações). No perfil Simples: Operação e **um** fornecedor.
- ~~Convertida: situação "Convertida em cotação"; a faixa do topo mostra as etapas da Cotação e o código dela (link); a
  aba **Cotações** vira um resumo com "Abrir a cotação COT-xxxx"; a aba **Vínculos** mostra a Cotação.~~ **02/12/2026
  (objeto único):** depois do "Aceitar e cotar", a tela abre a Cotação do mesmo pedido; a Solicitação dele, aberta pelo
  endereço, mostra no topo e na aba Cotações o aviso "Este pedido agora está em Cotação" (ou Ordem de compra) com o link,
  e a faixa de etapas e o campo "Etapa" seguem a etapa atual. Os itens perderam ~~"Em ordem / Sem ordem"~~.

### Na Ordem de compra

- Origem ~~"Gerada a partir da cotação COT-xxxx"~~ (02/12: "Veio da etapa Cotação do mesmo pedido", ou "Pedido-filho de
  0022" no filho) (link) ou "Ordem avulsa"; coluna ~~**Cotação**~~ **Origem** na lista (02/12) e origem "Da cotação"
  (inclui os filhos) / "Avulsas". Etapas do perfil no topo (a avulsa não tem a faixa). **Onda 5 (02/12):** a origem saiu do topo
  e virou a aba **"Origem"**, a última (depois de Notas fiscais), com o código (link), a data e o comprador da
  Cotação. Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).

### Coluna Tipo das listas antigas (Onda 5, sobra da Onda 4)

- Com o protótipo ligado, a coluna **Tipo** de Meus processos, Cotações (a lista antiga), Compras, Rejeitados e
  Recebimentos e o campo Tipo do bloco de informações da Autorização mostram ~~**Produto** ou **Serviço** (mesma regra da
  Solicitação, `requestItemKind.ts` → `requestTypeLabel`, com teste)~~ — **02/12/2026 (decisão do dono):** a coluna
  vira **Operação** e mostra o nome dela, em texto; o filtro de Tipo vira filtro de Operação. ~~Reembolso, Adiantamento
  e Despesa fixa seguem com o próprio nome~~ — decisão do dono de 02/12/2026: saem de vez da Solicitação (sem leitura
  própria; a etiqueta não aparece e nenhuma Solicitação de demonstração usa esses tipos). Fonte única:
  `components/Suprimentos/RequestTypeBadge.tsx` (também usado pela lista de Solicitações). Sem o protótipo, o rótulo da
  API, como antes.

### Arquivos

| Peça | Onde |
|---|---|
| Regras puras (situação, filtros, contagem, Cotação direta; Onda 6: "Aguardando aprovação" e o mínimo no `canFinishQuotation`) | `src/pages/Administrativo/Cotacoes/prototype/quotationEntityRules.ts` (com teste) |
| Faixa de cotação, alçada e aprovação (Onda 6; 02/12: ciência, vez de aprovar, total escolhido) | `Cotacoes/prototype/QuotationApprovalPanel.tsx` (`QuotationParametersBlock`, `QuotationScienceStage`, `QuotationApprovalRound`); painel comum da rodada e aviso (02/12, também da Ordem avulsa) `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx` (`ApprovalRoundPanel`, `ParameterNotice`, `ExcludedApprovers`); regras `OrdensCompra/parametrizacoes/purchaseParameters.ts` e `approvers.ts` (com teste) |
| Escolha do vencedor por item e Ordens com o preço cotado | `Cotacoes/prototype/quotationAward.ts` (com teste; reaproveita `buildGenerateOrdersPayload`) |
| Tipos, caminhos e chamadas | `Cotacoes/prototype/quotationEntity.ts` |
| Telas | `Cotacoes/prototype/QuotationEntityList.tsx`, `QuotationNewForm.tsx`, `QuotationEntityDetail.tsx` (+ "Cancelar cotação", Onda 5), `FinishQuotationDialog.tsx` |
| Adicionar fornecedor no protótipo (Onda 5) | `Solicitacao/prototype/AddQuotationProviderDialog.tsx`, `prototypeActions.ts` (`addPrototypeQuotationProvider`), `RequestQuotationTab.tsx` |
| Coluna Tipo (Onda 5; 02/12: Operação) | `components/Suprimentos/RequestTypeBadge.tsx` (`requestTypeColumnLabel`, `operationOfRow`); filtro `Solicitacao/prototype/useOperationFilterOptions.ts` |
| Solicitação | `Solicitacao/prototype/AcceptAndQuoteDialog.tsx`, ~~`ConvertedQuotationCard.tsx`~~ `StageNotice.tsx` (02/12), `PrototypeOrderActions.tsx`, `PurchaseOrderProcessBar.tsx` (`ProcessStepsBar`, `ProcessParty`, `CodeLink`) |
| Etapas por perfil | `Solicitacao/prototype/purchaseOrderSteps.ts` (`quotationSteps`, `orderSteps`, com teste) |
| Etapas do objeto único (02/12) | `OrdensCompra/prototype/purchaseStage.ts` (`nextStage`, `splitOrdersBySupplier`, `childCode`, `stagePath`, mapa etapa × situação; com teste) |
| Ordem | `OrdensCompra/prototype/purchaseOrderEntity.ts` (`quotation`, `parent`, `purchaseOrderOriginOf`), `PurchaseOrderEntityList.tsx`, `PurchaseOrderEntityDetail.tsx` |
| Dados de demonstração | `src/mocks/dev-api/handlers/purchaseOrdersDemo.ts` (~~`QUOTATIONS`~~ 02/12: a coleção única `PURCHASES`; rotas `/prototype/quotations*` e `accept-and-quote`) |
| Kit | `PageHeader`, `ViewSelect`, `ListToolbar`, `SimpleTable` (+ `onRowClick`), `StatusTag`, `FormContainer`, `InputReadOnly`, `CustomDialog`, `RepeaterList`, `StepTrack` |

### Dados de demonstração

02/12/2026 (objeto único; o código é o do pedido — ~~COT-0001…COT-0004, OC-0012-1~~):

- **0013** — veio da Solicitação (semente de soja), Em análise, 2 de 2 respostas com preço por item.
- **0014** — veio da Solicitação (diesel), Em análise, 1 de 3.
- **0023** — direta (lubrificantes e graxa da Boa Vista), Em análise, 2 de 3 (um item sem estoque no Posto).
- **0024** (02/12/2026, leva 2) — direta, serviço tomado na Boa Vista (revisão do trator e da plantadeira, R$
  17.400,00), **Aguardando aprovação** da Ana (alçada Serviço tomado; ordenadora de despesas): roteiro do rateio
  ajustado na aprovação; aprovada, vira a Ordem 0024 (TratorMaq).
- **0012** — já passou pela Cotação (Finalizada, aprovada por João e Marina) e é a Ordem 0012 (AgroNutri), com o filho
  0012-2 (Campo Forte); a Cotação dela abre para leitura com o aviso da etapa atual.
- A **0022** continua na Solicitação (com as respostas que o comprador já pediu) para o roteiro; a **0015** (perfil
  Simples) mostra a Cotação automática.
- ~~Por baixo, itens e respostas ficam num registro de apoio com uuid de Solicitação (a própria Solicitação, ou um
  registro oculto na Cotação direta)~~ — 02/12: itens e respostas são do próprio pedido; a aba de cotações, o mapa, o
  envio e o link público trabalham pelo uuid dele. Recarregar a página volta tudo ao inicial.

## Como validar

0. (02/12, onda F1, com `FISCAL_PROTOTYPE`) Nova cotação com a Operação "Aplicação por terceiros": a busca do item
   traz só os 4 serviços (Diária de colheita manual, Frete de insumos, Pulverização aérea, Revisão de máquinas). Sem
   Operação, o item fica desabilitado com "Escolha a Operação para buscar o produto". Conferido no navegador em
   02/12/2026.
1. Menu Suprimentos: Solicitações de compra, **Cotações**, Ordens de compra e Parametrizações (Onda 6).
2. **Cotações** (02/12: só a etapa Cotação, códigos do pedido): em "Em andamento" aparecem ~~0023, 0014 e 0013~~
   0024, 0023, 0014 e 0013 (leva 2, 02/12);
   "Canceladas" vazia (~~"Finalizadas" mostra a COT-0001~~ — a finalizada já é Ordem); origem "Diretas" só a 0023; a
   busca "lubrificantes" acha a 0023.
3. **Fluxo 1:** Solicitação **0022** → "Aceitar e cotar" (5 fornecedores já marcados; a Operação "Compra de sementes"
   vem da Solicitação) → abre a **Cotação 0022** (o mesmo pedido) "Em análise", 4 de 5, com a origem "Veio da etapa
   Solicitação do mesmo pedido" → a 0022 sai da lista de Solicitações e aparece em Cotações → "Finalizar e gerar
   ordens": a sugestão dá 3 ordens (total R$ 82.270,50); trocar o milho para a AgroNutri dá 2 → enviar (Completo:
   ciência e aprovação, passo 14) → a Cotação fica Finalizada com o aviso "Este pedido agora está em Ordem de compra" e
   a aba das Ordens com **0022** (AgroNutri) e **0022-2** (Campo Forte) e os itens em ordem. ~~3 Ordens OC-xxxx~~.
4. Abrir uma das Ordens: a aba Origem ("Veio da etapa Cotação do mesmo pedido"; no filho, "Pedido-filho de 0022") e o
   **preço cotado** (ex.: inoculante a R$ 16,90, não os R$ 18,00 da Solicitação).
5. Abrir a Solicitação 0022 sem recarregar: o aviso "Este pedido agora está em Ordem de compra" no topo e na aba
   Cotações, com "Abrir em Ordem de compra"; não há "Aceitar e cotar" nem "Gerar ordens de compra". ~~"Convertida em
   cotação", aba Cotações com o resumo e o link, Vínculos com a Cotação~~.
6. **Fluxo 2:** Cotações → "Nova cotação": criar vazio acusa a fazenda; preencher fazenda, Operação, um item e dois
   fornecedores → abre a Cotação "Aberta" com o **próximo número da sequência comum** (ex.: 0032), origem "Cotação
   direta", 0 de 2; a Operação troca no detalhe ("Operação da cotação trocada.").
7. **Perfil Simples:** Solicitação **0015** → "Aceitar e cotar" pede Operação e um fornecedor → abre direto a **Ordem
   0015** ao preço da Solicitação (a Cotação automática fica Finalizada, para leitura).
8. Tela única de Solicitações: o seletor de visões não tem "Em compra" nem "Recebimento".
9. **Adicionar fornecedor (Onda 5):** Cotação **0014** (~~COT-0003~~) → "Adicionar Fornecedor": a lista não traz
   Posto, Cerrado nem AgroNutri (já estão); escolher Campo Forte → a aba passa a "(4)", "1 de 4" e Campo Forte
   "Aguardando" (conferido no navegador em 02/12, antes do objeto único).
10. **Cancelar cotação (Onda 5):** Cotação **0014** → "Cancelar cotação" → justificativa → a situação vira
    "Cancelada", o motivo aparece nos dados, somem "Cancelar cotação", "Finalizar e gerar ordens" e "Adicionar
    Fornecedor". Pela regra de filtro, a 0014 sai de "Em andamento" e fica em "Canceladas" e "Todas". A Cotação 0012
    (Finalizada, já é Ordem) não tem o botão.
11. **Coluna Tipo (Onda 5; 02/12: Operação):** tela única → Rejeitadas: a 0018 aparece com a Operação "Compra de
    defensivos" (~~"Produto"~~).
12. **Mínimo de cotações (Onda 6):** Cotação **0013** (~~COT-0002~~; R$ 108.800,00, 2 de 2): "Acima de R$ 50.000,00: exige 3", aviso "Pela
    estimativa, faltam 1" ~~e "Finalizar e gerar ordens" desabilitado~~; 02/12: "Finalizar e gerar ordens" abre e o
    diálogo diz "Faltam 1 cotação(ões) respondida(s) para a faixa do total escolhido…", com o envio desabilitado.
13. **Gera direto (Onda 6):** Cotação **0023** (~~COT-0004~~; R$ 11.112,00, faixa "De R$ 10.000 a R$ 50.000: exige 2",
    2 respondidas) → "Finalizar" diz "Dentro da aprovação automática" (até R$ 15.000 no mês) → "Gerar 2 ordem(ns)" →
    Finalizada; o pedido vira a Ordem **0023** (Posto, o maior valor) e nasce o filho **0023-2** (TratorMaq) — conferido
    no navegador em 02/12/2026.
14. **Aprovação por alçada (Onda 6; 02/12 com a fusão):** 0022 (perfil Completo desde 02/12) → "Aceitar e cotar" com
    "Compra de sementes" → a Cotação 0022 (~~COT-0005~~; R$ 82.270,50, exige 3, 4 respondidas; ciência do João; aprovadores João e Carlos;
    Beatriz fora da fazenda) → "Finalizar": trocar o adubo para "Sem ordem" recalcula (R$ 46.030,50, outra faixa, 1
    aprovação); voltar → "Enviar para aprovação" → **"Aguardando ciência"** (etapa Ciência) → "Dar ciência como João
    Batista Lima" → "Aguardando aprovação" 0 de 2 → "Aprovar como João Batista Lima" → "Agora: 2ª aprovação, de Marina
    Duarte (encarregado de João Batista Lima)" → "Aprovar como Marina Duarte" → Finalizada; o pedido vira a Ordem 0022
    com os filhos 0022-2 e 0022-3 (~~3 Ordens~~); o histórico mostra a ciência e as duas aprovações. (02/12/2026,
    conferido no navegador com o milho na AgroNutri: Ordem 0022 + filho 0022-2.) Variante: aprovando primeiro como Carlos, a 2ª é da Ana, com o aviso de que ela não
    controla a Fazenda Santa Rita. "Devolver" na ciência e "Recusar" na aprovação (com motivo) devolvem a "Em análise",
    com o motivo no histórico. ~~"Aprovar como Marina Duarte" (1 de 2) → "Aprovar como João Batista Lima"~~ (Padrão, 2 de
    2). Conferido no navegador em 02/12 (roteiro, recálculo, devolver e a variante do Carlos).
15. Testes: `npx vitest run src/pages/Administrativo/Cotacoes src/pages/Administrativo/Solicitacao/prototype src/pages/Administrativo/OrdensCompra`.
16. **Rateio na aprovação (02/12/2026, leva 2):** Cotação **0024** → "Rateio do custo" com os dois serviços (Manutenção de
    máquinas · Custeio · Geral — Boa Vista · origem Operação) e "Rateio do custo: Ana Paula Ribeiro (ordenador de
    despesas, na vez) pode ajustar…" → "Ajustar rateio" → o motor para "Máquinas e oficina — Boa Vista" → "Salvar
    rateio" (só essa linha fica "Ajustado por Ana Paula Ribeiro…") → "Aprovar como Ana Paula Ribeiro" → Finalizada →
    "Abrir em Ordem de compra" → a Ordem 0024 com o rateio ajustado. Na 0022 (insumos, só itens de armazém), o painel não
    oferece o ajuste e a seção diz que nenhum item vira custo na compra. Conferido no navegador em 02/12/2026 (0024).

## A fazer

- [ ] **Backend:** ~~entidade Cotação~~ — 02/12/2026 (objeto único): a etapa Cotação do mesmo registro (situação,
      origem, fazenda, comprador, Operação herdada e trocável, prazo, itens, fornecedores convidados e respostas por
      item), "aceitar e cotar" (muda a etapa; ~~cria a Cotação e põe a Solicitação em "Convertida em cotação"~~),
      "finalizar e gerar ordens" (muda a etapa com o fornecedor de maior valor e cria os filhos por fornecedor, com o
      preço cotado). ~~`quotation_uuid` na Ordem~~ (o objeto é o mesmo). Ver "O que falta na API" no doc da Ordem.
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
- [x] **Front (protótipo, 02/12/2026, leva 2):** rateio dos itens escolhidos na aprovação, ajustado pelo ordenador de
      despesas na vez e herdado pela Ordem.
- [ ] **Backend:** rateio por item na etapa Cotação (com quem ajustou e quando), herdado pelas linhas da Ordem e pelos
      filhos ao finalizar; só o ordenador de despesas na vez ajusta (ESP-30, regras 6 e 7).

### Pendências de decisão

- ~~Se "Convertida em cotação" é uma situação nova da Solicitação na API (no protótipo é a 9 com rótulo próprio).~~
  Sem objeto desde 02/12/2026 (objeto único): o pedido muda de etapa; a API precisa da etapa explícita.
- ~~A leitura de "dupla ciência depois da cotação" (Ciência do gestor + Aprovação) e se ela pede dois aprovadores
  distintos.~~ Decidida em 02/12: ciência do encarregado do solicitante (não aprova) + aprovação da alçada; a dupla
  aprovação é o aprovador da faixa + o encarregado dele.
- Se, no Simples, a Cotação automática deve gerar a Ordem na hora (como no protótipo) ou esperar o comprador confirmar.
- Se a Solicitação convertida pode ser reaberta (no protótipo, não: o processo segue na Cotação). 02/12: "Reabrir" só
  existe na etapa Solicitação; voltar de etapa (Cotação → Solicitação) não existe no protótipo.
- 02/12/2026 (objeto único): confirmar a premissa PO-1 (o pai fica com o fornecedor de maior valor; filhos do maior para
  o menor) e PO-5 (Operação trocável também "Em análise"). Ver o doc da Ordem.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (commit da Onda 4) | Doc criado com a Onda 4: Cotação como entidade e tela própria (lista, nova direta, detalhe, finalizar e gerar ordens), "Aceitar e cotar" na Solicitação, origem da Ordem, etapas por perfil e dados de demonstração |
| 02/12/2026 | (commit da Onda 6) | Onda 6: mínimo de cotações respondidas pela faixa de valor; "Aguardando aprovação" com os aprovadores da alçada (tipo da Operação + faixa), "Aprovar como"/"Recusar" e histórico; bloco "Faixa de cotação e alçada"; o "Finalizar" diz o caminho (direto ou aprovação) |
| 02/12/2026 | (commit da Onda 5) | Onda 5 (sobras da Onda 4): "Cancelar cotação" com justificativa; "Adicionar fornecedor" gravando nos dados de demonstração; coluna Tipo das listas antigas e da Autorização com Produto/Serviço (`RequestTypeBadge`); a Ordem mostra a Cotação na aba "Origem" |
| 02/12/2026 | (commit da fusão) | Fusão com Autorizadores: "Aguardando ciência" (encarregado do solicitante, Completo; não aprova), Ciência como etapa de verdade, aprovadores só da fazenda da Cotação, vez de aprovar (hierarquia e dupla aprovação pelo encarregado), valor pelo total escolhido ao finalizar (estimativa no detalhe), "Finalizar" decidido no diálogo; 0022 no perfil Completo |
| 02/12/2026 | (commit das decisões de 02/12) | Rodada de aprovação extraída para o painel comum `ApprovalRoundPanel` (também da Ordem avulsa), textos comuns em `prototype.approvalRound`; decisão e "Aguardando" em texto, não etiqueta; "Fornecedor"/"Vendedor" e canal do envio em texto; R, A e B sem leitura própria na coluna Tipo; chave `quotationMap.cheapest` (sem uso) removida |
| 02/12/2026 | (commit do objeto único) | Decisão do dono: a Cotação é a etapa Cotação do objeto único (um código só; ~~COT-xxxx~~, ~~"Convertida em cotação"~~, ~~registro de apoio~~); lista só da etapa, visões Em andamento/Canceladas/Todas; Operação herdada da Solicitação e trocável enquanto aberta; origem = etapa Solicitação do mesmo pedido; finalizar leva o pedido à Ordem (maior valor) com filhos por fornecedor; aviso "agora está em <etapa>"; roteiros e dados de demonstração com os códigos novos |
| 02/12/2026 | (commit da leva 2 da Ordem) | Decisões do dono: rateio do custo dos itens escolhidos (só sem armazém e serviço) na Cotação que aguarda a alçada, ajustado pelo ordenador de despesas na vez ("Ajustar rateio" no painel comum) e herdado pela Ordem; Cotação 0024 de demonstração (serviço tomado, aguardando a Ana); roteiro 16 |
| 02/12/2026 | (commit da varredura de textos) | Textos explicativos retirados da tela (alta fidelidade); explicações viraram hint |
| 02/12/2026 | (commit da onda F1 fiscal) | Onda F1 da fila fiscal (`FISCAL_PROTOTYPE`): busca do item da Nova cotação pelo tipo de produto aceito pela Operação, com mensagem de bloqueio e recusa igual no simulador |
