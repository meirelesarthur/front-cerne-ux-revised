# Suprimentos — alinhamento da reunião de 01/12 e plano em ondas

Atualizado em 29/12/2026 · Status: proposta + protótipo (Ondas 0 a 6 e as decisões do dono de 02/12 feitas no front;
não portar)

Relacionados: [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (regras de
26/11 que esta reunião muda), [cotacao-de-compra.md](cotacao-de-compra.md) (a Cotação como tela própria, Onda 4),
[cotacao-publica-fornecedor.md](cotacao-publica-fornecedor.md) (link público),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Onda 0, feita),
[parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (Onda 6, feita)

> Plano para deixar o protótipo de Suprimentos igual ao que foi combinado na reunião de alinhamento de Suprimentos e
> Fiscal (transcrição de 01/12/2026). As regras abaixo são o que a reunião decidiu. Até cada onda ser feita, o
> protótipo ainda mostra o comportamento anterior. Onde a reunião deixou dúvida, a dúvida está em "Pendências de
> decisão", com uma recomendação.

## Regras vigentes

### Solicitação igual ao front oficial (29/12/2026)

O front oficial é a referência destas telas. Vale hoje:

- **Operação por item.** Cada item pode ter a sua Operação; vazia, vale a de Dados Gerais ("Mesma da solicitação"). Ela
  define os produtos da lista e o que é obrigatório. **Operação de produto exige o produto ao salvar**; em "produto ou
  serviço" e em serviço ele é opcional. Para **cotar**, todo item de produto ou "produto ou serviço" precisa do produto.
- **Trocar a Operação mantém o produto**, a não ser que a nova não o aceite.
- **Item:** operação, produto, quantidade, descrição e observação. ~~Valor, nome, CPF, telefone, diárias e descrição do
  serviço~~: Substituída em 29/12/2026 (front oficial). **Anexo é sempre opcional**; com arquivo, a descrição é
  obrigatória.
- **Safra** no formulário, opcional; só a que está ativa na data do pedido.
- **Pedido anterior à Operação** (sem Operação gravada) abre só para leitura.
- **Trâmites em "Mais ações".** Finalizar e excluir pedem confirmação. **Finalizar** só com a compra andada: Cotação em
  andamento com proposta aprovada, ou Ordem com a compra efetuada ou recebida. **Excluir** só em "Solicitação".
- **Sair sem salvar** pede confirmação, também na cópia de uma solicitação.
- **Na lista:** "Aceitar e cotar" e "Duplicar" na linha; busca pelo código. ~~Colunas Tipo e Etapa~~: Substituída em
  29/12/2026 (front oficial).
- **Duplicar** copia a Operação (geral e por item) e o encarregado; não copia código, situação, prioridade, safra, anexos,
  cotações nem histórico.
- **Reabrir saiu**, com a justificativa.
- **Visões da tela única:** Todas (pedidos do contratante, em qualquer etapa), Criadas por mim, Sob minha
  responsabilidade, Para eu aprovar, Em cotação, Rejeitadas e Canceladas. "Em compra" e "Recebimento" são da Ordem.
- **"Para eu aprovar"** tem lista própria, uma linha por **proposta** em decisão (o mesmo pedido pode aparecer mais de uma
  vez), com a coluna Proposta (fornecedor e valor). Aparece para qualquer pessoa e só traz o que está na vez dela.
- **Endereços antigos redirecionam:** Autorização → "Para eu aprovar" (o detalhe abre o pedido na etapa dele); Compras →
  lista de Ordens; Recebimentos → Ordens abertas (confirmar → aba Notas fiscais; financeiro → aba Pagamento).
- **Nomes:** "Receber" → "Assumir compra"; "Pedido Não Aprovado" → "Não aprovado"; "Pedido Finalizado" → "Finalizado";
  "Pedido Cancelado" → "Cancelado"; "Duplicar ordem de compra" → "Duplicar solicitação"; coluna "Status" → "Situação".
- **Devolução interna ao estoque:** cada item pode dizer a **Requisição de origem** (opcional). A lista traz só requisições
  do mesmo produto com saldo a devolver; a quantidade não pode passar desse saldo. Sem produto na linha, o campo não
  aparece.

### Decisões do dono (02/12/2026)

- **02/12 — Solicitação, Cotação e Ordem de compra são etapas de UM MESMO OBJETO** (no banco, um registro só: hoje
  `request_purchases`). As três telas continuam, mas **funcionam como filtros por etapa**: ao mudar de etapa, o objeto
  "anda" de uma tela para a outra com **um código só** (0022 é Solicitação, depois Cotação, depois Ordem; ~~COT-xxxx e
  OC-xxxx~~). Três pontos de partida (Nova solicitação, Nova cotação, Nova ordem avulsa). "Aceitar e cotar" muda a
  etapa para Cotação (~~"Convertida em cotação"~~); "Finalizar e gerar ordens" muda para Ordem. Com mais de um
  fornecedor (premissa), o objeto fica com o de **maior valor** e os outros viram **filhos** "0022-2", "0022-3"… com
  vínculo com o pai. Abrir pelo endereço uma etapa que já passou mostra "Este pedido agora está em <etapa>" com o link;
  "Criadas por mim" lista o solicitante em qualquer etapa, ~~com a coluna "Etapa" (premissa)~~ (Substituída em
  29/12/2026 (front oficial): a coluna saiu). A Origem mostra o passo
  anterior (a Ordem, a Cotação; a Cotação, a Solicitação; o filho, o pai). Mapa etapa × situação da API e o que falta
  nela em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Objeto único de
  compra").
- **02/12 — O "tipo" na Solicitação e na Cotação é a OPERAÇÃO** (pauta produto/serviço, alçada e restrições futuras).
  Na Solicitação, ~~"Produto ou serviço"~~ virou o seletor **Operação** (ativas de entrada; por baixo, o tipo legado
  derivado do Tipo de operação: produto → P, serviço → S, ambos → P; `?tipo=` legado continua). Listas e filtros
  mostram e filtram por Operação. A Cotação herda a Operação (pode trocar enquanto Aberta). Substitui a pendência 2.
- **02/12 — Ordem de compra avulsa acima da aprovação automática passa pela alçada**, com a mesma regra da Cotação
  (parametrizações da Onda 6 e fusão de Aprovadores): tipo de operação da Ordem, faixa pelo **total financeiro da Ordem**
  (sem bonificação), aprovadores da faixa que controlam a fazenda da Ordem, ordem pela hierarquia e 2ª aprovação pelo
  encarregado de quem aprovou. Nasce **"Aguardando aprovação"** e só fica ativa (aguardando a compra) quando aprovada;
  recusa com motivo. **Sem ciência** na avulsa (a ciência é depois da cotação, e a avulsa não tem cotação). Dentro da
  aprovação automática, nasce direto. A criação mostra o caminho (direto ou aprovação) antes de salvar. Detalhe e
  premissas (PA-1 a PA-5) em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).
- **02/12 — Reembolso, Adiantamento e Despesa fixa saem de vez da Solicitação** (não só da criação): filtros, leitura,
  listas, dados de demonstração e textos. Os "tipos e categorias" de compra dão lugar a **Operação e Tipo de
  operação**; ~~na Solicitação fica só "Produto ou serviço" (pendência 2 decidida)~~ — no mesmo dia, a Operação virou
  o "tipo" da Solicitação (acima).
- **02/12 — O perfil do fluxo é por contratante:** um perfil por cliente, que vale para todas as fazendas dele (ver
  "O processo de compra" e [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md)).
- **02/12 — "Natureza de Operação" passa a se chamar "Operações"** (mesmo conceito: a Operação é a antiga natureza de
  operação). Com o protótipo, o item Natureza de Operação sai do menu e a rota redireciona para as Operações, que ficam
  em `/cadastros-base/operacoes` (a "Operações" agrícola sai do menu, pela frente de Tipos de serviço);
  `/cadastros-base/operacoes-fiscais` só redireciona. Os campos fiscais da natureza (CFOP, tributação etc.) migram para
  Operação/Tipo de operação na frente fiscal. Detalhe em [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)
  (pendência 6 decidida).

### O processo de compra

- **01/12 — São três coisas separadas, cada uma com a sua tela:** Solicitação de compra, Cotação e Ordem de compra. Dá
  para começar em qualquer uma das três. **02/12 (dono):** ~~três coisas separadas~~ — três **etapas do mesmo objeto**,
  com as três telas como filtros por etapa (ver "Decisões do dono").
- **01/12 — Fluxo 1 (completo):** uma área ou fazenda abre a **Solicitação**. O comprador aceita e já informa os
  fornecedores. Nesse momento ~~a Solicitação termina ("virou cotação") e nasce a **Cotação**~~ (02/12: o pedido passa
  para a etapa **Cotação**, com o mesmo código). Os fornecedores respondem
  pelo link público. O comprador analisa, escolhe o fornecedor e finaliza a Cotação. Daí nasce a **Ordem de compra**.
  Quando a nota fiscal chega, os itens da nota são ligados aos itens da Ordem, e o ciclo termina.
- **01/12 — Fluxo 2:** abrir a **Cotação direto**, sem Solicitação.
- **01/12 — Fluxo 3:** abrir a **Ordem de compra avulsa**, para fornecedor fixo, compra recorrente ou emergência.
- **01/12 — A Ordem de compra nasce de uma Cotação ou é avulsa; nunca vem direto da Solicitação.** Quem solicita está
  pedindo cotação. Quem já sabe onde vai comprar abre a Ordem avulsa.
  ~~Uma Solicitação gera N Ordens, uma por fornecedor (DEC-003, emenda 1-C, 26/11).~~ Substituída em 01/12: a Cotação
  gera as Ordens, uma por fornecedor escolhido.
- **01/12 — Rastreio da origem:** a Ordem mostra só a Cotação de onde veio, e a Cotação mostra a Solicitação. Cada um
  mostra só o passo anterior, para não confundir.
- **01/12 — Perfil do fluxo continua parametrizável:** Simples, Padrão (Solicitação, Cotação, Aprovação, Ordem) e
  Completo (com dupla ciência depois da cotação). Ao trocar o perfil, a tela avisa que o que está pendente segue no
  fluxo novo. ~~Por fazenda (01/12)~~ — **02/12: por contratante** (decisão do dono; um perfil para todas as fazendas
  do cliente).

### Campos

- **01/12 — Tipo e Categoria saem e viram um campo só, a Operação**, na Cotação e na Ordem de compra.
  ~~Categoria e marcação aparecem na Solicitação e na Ordem (DEC-003, emenda 1-B, 26/11).~~ Substituída em 01/12.
- ~~**01/12 — Na Solicitação não há Operação:** ela só diz se é **produto ou serviço**.~~ **Substituída em 02/12
  (dono):** o "tipo" da Solicitação é a **Operação** (o tipo legado sai do Tipo de operação dela).
- **01/12 — Marcação sai de tudo:** urgência, regularização e "emergencial". A marcação emergencial era um atalho para
  pular etapas; quem tem pressa abre a Ordem avulsa.
- **01/12 — Urgência sai da Ordem de compra.**

### Cotação e envio ao fornecedor

- **01/12 — O link público ganha senha:** os 4 primeiros dígitos do CNPJ ou CPF do fornecedor.
- **01/12 — No lugar de "copiar link" entra "enviar por e-mail".** O envio é por contato do fornecedor, por WhatsApp
  ou por e-mail. No e-mail dá para marcar vários contatos do mesmo fornecedor e mandar de uma vez (o link é o mesmo).
  ~~Botão "Copiar link público da cotação" (01/12, commit `694ba87`).~~ Substituído na mesma data pela reunião.
- **01/12 — Histórico de envio (desejável):** quem enviou, quando, por qual canal e para qual número ou e-mail.

### Ordem de compra

- **01/12 — Parcelamento em tabela**, como na cotação, também na Ordem avulsa.
- **01/12 — Aba "Origem" no fim, depois de Notas fiscais**, com a Cotação de origem (link).
- **01/12 — Compra e bonificação no mesmo item:** a Ordem pode ter, por exemplo, 10 unidades de um produto em
  "compra" e 2 do mesmo produto em "bonificação". Cada linha tem a sua Operação e o seu saldo.
- **01/12 — A Ordem só fecha quando todos os saldos chegam a zero.** Ela é conferida item a item com a nota buscada na
  SEFAZ (10 compradas e 8 recebidas deixam saldo de 2). Ordens pendentes são vistas por relatório; não há alerta
  configurável.

### Parametrizações

- **01/12 — Parâmetros SLA saem** (menu, rota e regra). O prazo médio de entrega por fornecedor (lead time) fica
  para um painel futuro.
- **01/12 — Três parametrizações separadas, para não misturar:**
  1. **Fluxo de compra:** perfil (Simples, Padrão, Completo) e aprovação automática (valor + prazo + contagem; decisão
     de 26/11, mantida).
  2. **Faixas de cotação:** quantas cotações cada faixa de valor exige (exemplo: até R$ 500, 1; de R$ 500 a R$ 2.000,
     3). Sem o mínimo de cotações, a compra não avança.
  3. **Alçadas de aprovação:** por tipo de operação (consumo, imobilizado, compra), as faixas de valor, quem aprova
     cada faixa e quantos aprovadores são necessários (2 = dupla ciência). Junta com o cadastro de autorizadores.
- **01/12 — Categorias e marcações saem da tela de Fluxo.**
- **01/12 — O texto "Quem aprova" deixa de ser fixo:** mostra as alçadas cadastradas, nível por nível.

### Operações

- **01/12 — Operação e Tipo de operação:** ver [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md).
  A Ordem de compra depende da Operação, então a Operação vem antes do resto.
  ~~A Operação é um cadastro novo só de compra, que classifica o custo (DEC-003, item 5).~~ Revista em 01/12: é a
  mesma Operação dos documentos fiscais (a antiga natureza de operação).

### Fora de escopo agora

- Sugestão de compra por estoque mínimo e máximo (produtos de revenda): futuro.
- Painel de prazo médio de entrega por fornecedor: futuro.

## O que mudou

- **Solicitação igual ao front oficial (29/12/2026, protótipo):** regras no começo deste documento. Arquivos:
  - **Formulário:** `src/pages/Administrativo/Solicitacao/CreateOrUpdateSolicitacao.tsx`, `RequestItemRow.tsx`,
    `RequestItemProductField.tsx`, `RequestAttachmentRow.tsx`, `RequestPurchaseViewSections.tsx`; regras em
    `itemOperation.ts` (novo), `itemRowGuards.ts`, `requestPurchasePayload.ts`, `requestPurchaseViewRules.ts` e
    `src/validations/schemas/RequestPurchases/request-purchase-schema.ts`.
  - **Peças comuns:** `src/components/Suprimentos/RequestOperationSelect.tsx`, `PurchaseHarvestField.tsx` e
    `productByOperation.ts` (novos) e `src/components/ConfirmLeaveDialog.tsx` (novo).
  - **Lista e visões:** `Solicitacao/index.tsx`, `Solicitacao/prototype/AcceptAndQuoteFromList.tsx` (novo),
    `OrdensCompra/index.tsx`, `purchaseOrderViews.ts`, `usePurchaseOrderViewCounts.ts`.
  - **Para eu aprovar:** `OrdensCompra/ParaAprovar/PendingMyApprovalList.tsx` e `pendingColumns.tsx` (novos; `PageHeader`,
    `SimpleTable`, `StatusTag`).
  - **Redirecionamentos:** `OrdensCompra/LegacyRedirects.tsx` (novo) e `src/router/index.tsx`. As telas antigas ficaram no
    código, sem rota.
  - **Devolução interna:** `Devolucao/OriginRequisitionField.tsx` e `devolutionPayload.ts` (novos),
    `DevolucaoItemsEditor.tsx`, `CreateDevolucao.tsx`, `UpdateDevolucao.tsx`.
  - **Dados de demonstração:** `purchaseOrdersDemo.ts` (operação por item, safra, recusas, finalizar, excluir, escopo,
    pendentes), `productFiscalDemo.ts` (produtos pela Operação) e `devolutionsDemo.ts` (novo).
  - **Textos (3 idiomas + tipos):** `languagePurchaseRequestFlow.ts` (novo), `languageRequestPurchases.ts`,
    `languageRequestReceipts.ts` e `languageDevolutions.ts`.
- Este documento (plano). A Onda 0 (Operações e Tipos de operação) tem doc próprio.
- **Onda 1 (01/12, protótipo):** com `PURCHASE_ORDER_PROTOTYPE`, Parâmetros SLA saem do menu e da rota e o "Relatório
  SLA" sai das listas; a Marcação sai da Solicitação, da Ordem avulsa, do detalhe da Ordem e do mock; a tela Fluxo
  perde as seções Categorias e Marcações. Detalhe em "A fazer › Onda 1".
- **Onda 2 (01/12, protótipo):** a Ordem de compra (avulsa, detalhe e lista) usa a **Operação** no lugar da
  Categoria; a Solicitação pede **"Produto ou serviço"** no lugar dos 11 tipos (grava P ou S por baixo) e perde
  Categoria e Prioridade (formulário, lista e filtro). Detalhe em "A fazer › Onda 2".
- **Onda 3 (01/12, protótipo):** botão "Enviar" por fornecedor na aba Cotações (WhatsApp ou e-mail por contato, com
  histórico de envios); senha no link público (4 primeiros dígitos do CNPJ/CPF, 5 tentativas); aviso da senha nas
  mensagens; fornecedores de demonstração com CNPJ/CPF e vendedores. "Copiar link" saiu. Detalhe em
  [cotacao-publica-fornecedor.md](cotacao-publica-fornecedor.md).
- **Onda 4 (01–02/12, protótipo):** a **Cotação** virou entidade e tela própria (menu Compras › Cotações: lista,
  "Nova cotação" direta e detalhe com envio, mapa e "Finalizar e gerar ordens"); a Solicitação ganhou "Aceitar e
  cotar" e termina "Convertida em cotação"; "Gerar ordens de compra" saiu da Solicitação; a Ordem mostra a Cotação de
  origem; a tela única perdeu "Em compra" e "Recebimento"; etapas por perfil nas três telas. Sobras da Onda 2:
  Prioridade fora das demais listas e da Autorização, filtro de Tipo com Produto/Serviço, sem a linha rosada do
  Emergencial. Detalhe em "A fazer › Onda 4" e em [cotacao-de-compra.md](cotacao-de-compra.md).
- **Onda 5 (02/12, protótipo):** na Ordem de compra, a aba **"Origem"** no fim (a Cotação com data e comprador, ou
  "Avulsa"); **Operação por linha** e compra + **bonificação** do mesmo produto (a bonificação fica fora do total
  financeiro e das parcelas); **parcelas em tabela editável** na avulsa com a conferência "soma × total"; **recebimento
  por linha** e "**Parcialmente recebida**" enquanto houver saldo; coluna "Saldo" na lista; OC-0030 de demonstração.
  Sobras da Onda 4: **Cancelar cotação**; "Adicionar fornecedor" gravando na demonstração; coluna Tipo das listas
  antigas e da Autorização com Produto/Serviço. Detalhe em "A fazer › Onda 5",
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) e
  [cotacao-de-compra.md](cotacao-de-compra.md).
- **Onda 6 (02/12, protótipo):** grupo **Parametrizações** em Suprimentos com **Fluxo de compra** (só perfil, com o
  aviso "o que está pendente segue no fluxo novo", e aprovação automática; o "Quem aprova" é lido das alçadas, nível por
  nível), **Faixas de cotação** (faixas livres e o mínimo de cotações respondidas) e **Alçadas de aprovação** (por tipo
  de operação: faixas, aprovadores e quantos são necessários), as duas gravando na demonstração. Na **Cotação**:
  "Finalizar e gerar ordens" só com o mínimo da faixa; acima da aprovação automática, **"Aguardando aprovação"** com os
  aprovadores da alçada ("Aprovar como"/"Recusar", histórico com quem e quando). Etiqueta "Bonificação" no `Badge`
  `info` do kit. Detalhe em "A fazer › Onda 6" e em [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md).
- **Decisões do dono de 02/12 (protótipo):** **Ordem avulsa com alçada** ("Caminho da ordem" na criação, "Aguardando
  aprovação"/"Recusada", painel comum `ApprovalRoundPanel` com a Cotação, visão "Em aprovação"); **Reembolso,
  Adiantamento e Despesa fixa fora de vez** da Solicitação (`?tipo=`, leitura, mock 0019/0020); **perfil por
  contratante** (textos do Fluxo de compra); **Natureza de Operação → Operações** (`cad-fis-nat` fora do menu,
  redirecionamentos, Operações em `/cadastros-base/operacoes`); limpezas (menos etiquetas, "Ciência do encarregado" na
  0016, chave `cheapest` removida). Detalhe em "A fazer › Decisões do dono de 02/12".
- **Objeto único de compra (02/12, protótipo):** uma coleção só no mock (`stage`, `born`, histórico das etapas,
  `parent`, Operação); as rotas de Solicitação, Cotação e Ordem viraram visões dela; códigos únicos (0022, 0022-2;
  ~~COT-xxxx, OC-xxxx~~); aviso "Este pedido agora está em <etapa>"; "Criadas por mim" com a coluna Etapa; Operação no
  lugar de "Produto ou serviço" na Solicitação e como coluna e filtro das listas; Nova solicitação gravando na
  demonstração. Detalhe em "A fazer › Objeto único de compra".

## Como validar

- **Solicitação igual ao front oficial (29/12/2026; conferido só por testes, falta conferir no navegador):**
  1. Nova solicitação: Operação de produto sem o produto → não salva; trocar a Operação de um item para serviço → o
     produto deixa de ser obrigatório. Escolher a Safra, salvar e reabrir: continua lá. Mudar algo e sair → "Sair sem
     salvar?".
  2. Lista: "Mais ações" da linha com "Aceitar e cotar" e "Duplicar"; buscar "0015".
  3. `/administrativo/ordens-de-compra?visao=aprovar`: uma linha por proposta; clicar abre o pedido na etapa dele.
  4. `/administrativo/autorizacao`, `/administrativo/compras` e `/administrativo/recebimentos` redirecionam.
  5. Nova devolução interna: escolher o produto → aparece "Requisição de origem"; quantidade acima do saldo → recusa.
  6. Testes: `npx vitest run src/pages/Administrativo/Solicitacao src/pages/Administrativo/OrdensCompra src/pages/Administrativo/Devolucao src/components/Suprimentos src/validations/schemas/RequestPurchases src/mocks/dev-api/handlers/requestPurchaseDemo.test.ts src/mocks/dev-api/handlers/devolutionsDemo.test.ts`.
- Cada onda abaixo traz a sua conferência. No fim, a apresentação percorre os três fluxos com os dados de
  demonstração: Solicitação → Cotação → Ordem; Cotação direta → Ordem; Ordem avulsa. Desde 02/12 é o **mesmo pedido**
  andando de tela em tela (roteiro em "A fazer › Objeto único de compra"). Os códigos COT-xxxx e OC-xxxx citados nas
  conferências das Ondas 4 a 6 eram os de antes do objeto único (hoje: o código do pedido).

## A fazer

Ondas em ordem de dependência. Cada onda é um commit (ou poucos) que deixa o protótipo apresentável. As ondas 1 e 3 não
dependem uma da outra e podem andar juntas.

### Solicitação igual ao front oficial (29/12/2026)

- [ ] **Front:** conferir no navegador o roteiro de 29/12/2026 (acima).
- [ ] **Front (Ordem):** o detalhe da Ordem ler `?tab=` e `?acao=financeiro`, e a lista ler `?visao=abertas` (destinos dos
      endereços antigos).
- [ ] **Front (menu):** liberar o item "Ordens de compra" para quem só tem `request-buy_view` (a rota já aceita).

### Onda 0 — Operações e Tipos de operação (feita em 01/12)

- [x] **Front:** cadastros simples em Cadastros › Fiscais, com dados de demonstração.

### Onda 1 — Remover o que a reunião matou (pequena, risco baixo; feita em 01/12)

- [x] **Front:** tirar Parâmetros SLA do menu (`adm-sup-sla`) e esconder a rota; tirar a ação "Relatório SLA" das
      listas. Feito **só com `PURCHASE_ORDER_PROTOTYPE` ligado** (premissa: o código de produção não é apagado; sem o
      protótipo, menu, rota e ação continuam como antes). Menu em `config/v2/navigationTree.ts`, rota em
      `router/index.tsx` (sem ela, `/administrativo/sla` cai no catch-all de `/administrativo/*`) e a ação em
      `components/Suprimentos/slaReport.ts` (`canSlaReport` devolve `false` com o protótipo; vale para as 6 listas
      de uma vez: Solicitações, Meus processos, Cotações, Compras, Recebimentos e Rejeitados).
- [x] **Front:** tirar a Marcação (urgência, regularização) da Solicitação, da Ordem avulsa, do detalhe da Ordem e do
      mock. `markOfType`, `PURCHASE_ORDER_MARKS` e as chaves i18n `marks`, `markNone`, `categoryMark` e
      `settings.markEffects`/`marks*` saíram (3 idiomas + tipo).
- [x] **Front:** tirar as seções Categorias e Marcações da tela Fluxo da ordem de compra (e as chaves i18n delas).
- [x] **Front:** botão "Copiar link" da Cotação (commit `694ba87`) **fica** até a Onda 3 (premissa revisável, como a
      recomendação); a troca por envio por e-mail é da Onda 3.
- [x] **Front:** atualizar `ordem-de-compra-unica-e-tipos-de-servico.md` e `cotacao-publica-fornecedor.md`, riscando
      as regras substituídas.
- Conferência: com o protótipo ligado, o menu Suprimentos não tem SLA, nenhuma lista tem "Relatório SLA" e nenhuma
  tela mostra "Marcação"; a tela Fluxo vai de Perfil direto para Cotação por faixa de valor.

### Onda 2 — Operação no lugar de Tipo e Categoria (depende da Onda 0; feita em 01/12)

- [x] **Front:** na Ordem avulsa e no detalhe da Ordem, trocar Categoria pelo seletor de Operação (as que estiverem
      ativas e forem de entrada). Seletor obrigatório na Ordem avulsa (erro "Escolha a operação."), campo "Operação"
      no detalhe e coluna "Operação" na lista das Ordens (a busca também acha pela operação). Opções em
      `GET /prototype/fiscal-operations/options?direction=entrada` (novo no mock: só operação ativa de tipo ativo;
      serviço `listOperationOptions` em `CadastrosBase/OperacoesFiscais/operationService.ts`).
- [x] **Front:** na Solicitação, trocar o seletor de 11 tipos por "Produto ou serviço" (premissa: recomendação da
      pendência 2). Só com o protótipo ligado. Por baixo grava o tipo legado (**Produto → P, Serviço → S**), para não
      quebrar a API nem o fluxo; `?tipo=` continua aceitando qualquer tipo legado (P, U e F aparecem como Produto;
      S, D, C, E e M como Serviço; R, A e B aparecem com o próprio nome, só leitura). A coluna Tipo da lista mostra
      Produto ou Serviço. O campo Categoria saiu. Regra `Solicitacao/prototype/requestItemKind.ts` (com teste);
      `purchaseOrderCategories.ts` e o teste dele foram removidos, com as chaves i18n `categories`.
- [x] **Front:** tirar a Urgência da Ordem de compra. Conferido: além da marcação (removida na Onda 1), a Ordem não
      tinha urgência nem prioridade (nem no tipo, nem nas telas, nem no mock).
- [x] **Front:** Prioridade (Alta, Média, Baixa) sai do formulário, da lista e do filtro da Solicitação com o
      protótipo ligado (premissa: recomendação da pendência 3, a confirmar com o dono). O valor continua no envio
      (nasce Média ou o que já estava gravado), sem mudar o contrato da API.
- [x] **Front:** no mock, as Ordens passam a ter `operation_uuid` e devolvem `operation` (`{ uuid, name }`) na lista e
      no detalhe. Operações coerentes: OC-0012-1 adubação → "Compra de fertilizantes"; 0013 e 0022 → "Compra de
      sementes"; 0014 e OC-0031 diesel → "Compra de combustíveis e lubrificantes"; 0015 e OC-0029 → "Compra de peças
      de reposição"; 0016 → "Aplicação por terceiros"; 0017 → "Frete de insumos"; 0018 → "Compra de defensivos";
      0019 → "Compra de energia elétrica"; 0021 → "Manutenção de máquinas por terceiros" (4 operações novas no
      cadastro de demonstração). **Cotações ficam para a Onda 4**: ainda não são entidade própria no protótipo.
- Conferência: Nova ordem avulsa pede Operação e não pede Categoria nem Marcação; o seletor não mostra "Venda de soja"
  (saída e inativa); a Solicitação nova pede "Produto ou serviço" e não mostra Prioridade nem Categoria.

### Onda 3 — Envio ao fornecedor e link público com senha (independente; front feito em 01/12)

- [x] **Front:** botão por fornecedor "Enviar" com a escolha do canal, WhatsApp ou e-mail, listando os contatos (o
      fornecedor e os vendedores). No e-mail, caixas para marcar vários contatos e mandar de uma vez. Feito **só com
      `PURCHASE_ORDER_PROTOTYPE`** (`prototype/QuotationSendDialog.tsx`, regra em `quotationSendContacts.ts` com
      teste); sem o protótipo, o WhatsApp de antes continua. Contato sem e-mail não é marcado; sem telefone, sem
      WhatsApp. Histórico de envios no próprio modal (quem, quando, canal, destino); o WhatsApp registra ao abrir.
- [x] **Front:** "Copiar link público" removido (botão e chaves `copyLink*`). O **e-mail em lote do cabeçalho fica**:
      cobre outro caso (várias cotações de uma vez); registrado em `cotacao-publica-fornecedor.md`.
- [x] **Front:** página pública pede a senha (4 primeiros dígitos do CNPJ/CPF) antes de mostrar a cotação; a mensagem do
      WhatsApp e do e-mail explica a regra da senha. Conferência no simulador (`POST .../unlock`), 5 erros = tela de
      429, desbloqueio guardado só na sessão da aba. Regra em `utils/requestQuotationPassword.ts` (com teste).
- [x] **Front (mock):** fornecedores de demonstração com CNPJ/CPF fictícios e 1 a 3 vendedores (`.test`). Senhas de
      demonstração em `cotacao-publica-fornecedor.md` ("Como validar"); AgroVale (`demo-22-4`): **7143**.
- [ ] **Backend:** validar a senha no servidor. Ver o risco em "Pendências de decisão".
- [ ] **Backend:** registrar o histórico de envio (quem, quando, canal, destino) e devolvê-lo na Cotação.
- [ ] **Backend:** e-mail por fornecedor (vários contatos, o mesmo link) e o texto do e-mail com a regra da senha.
- Conferência: abrir `/orcamento/demo-22-4` pede a senha; com a senha certa (7143), a cotação abre.

### Onda 4 — Cotação como etapa e tela própria (a maior; depende da Onda 2; front feito em 01–02/12)

Tudo **só com `PURCHASE_ORDER_PROTOTYPE`** e nos dados de demonstração. Detalhe da tela em
[cotacao-de-compra.md](cotacao-de-compra.md).

- [x] **Front:** menu Suprimentos com Solicitações de compra, **Cotações** (`adm-sup-cota`,
      `/administrativo/ordens-de-compra/cotacoes`), Ordens de compra e Fluxo da ordem de compra (a Onda 6 reorganiza as
      parametrizações). Permissão: `request-quotation_view` ou `request-buy_view` (`QUOTATION_ENTITY_PERMISSIONS`, as que
      já existem; nenhuma nova).
- [x] **Front:** lista de Cotações (situação, código, descrição e fazenda, origem — Solicitação com link ou "Direta" —,
      operação, convidados, respondidas, menor valor com o fornecedor, prazo de resposta), visões Em andamento /
      Finalizadas / Todas, origem e busca; clique na linha abre o detalhe. "Nova cotação" **sem Solicitação**:
      descrição, fazenda, Operação (obrigatória), prazo, itens (descrição e quantidade) e fornecedores convidados.
- [x] **Front:** na Solicitação, "**Aceitar e cotar**" (rodapé, situação 1, 2 ou 11, quem tem `request-quotation_create`):
      Operação, prazo e fornecedores (vêm marcados os que já estavam na aba Cotações). Nasce a Cotação e a Solicitação
      termina "**Convertida em cotação**" (situação 9 por baixo, rótulo próprio), com o link para a Cotação na faixa do
      topo, na aba Cotações e na aba Vínculos; o histórico registra a conversão.
- [x] **Front:** "Gerar ordens de compra" **saiu da Solicitação** (botão, diálogo `GenerateOrdersDialog`, aba de Ordens
      geradas, colunas "Em ordem / Sem ordem" e a rota simulada `generate-orders`). Na Cotação, "**Finalizar e gerar
      ordens**": a partir do mapa, cada item vem com o fornecedor de menor preço (pode trocar entre quem cotou o item, ou
      deixar sem ordem) e nasce uma Ordem por fornecedor com o **preço cotado**; a Cotação fica Finalizada e lista as
      Ordens e os itens em ordem. Regra `Cotacoes/prototype/quotationAward.ts` (com teste), que reaproveita o
      agrupamento de `generateOrders.ts`.
- [x] **Front:** a aba Cotações da Solicitação convertida vira um **resumo com link** (`ConvertedQuotationCard`); o mapa e o
      envio ficam na Cotação (a mesma aba de cotações, `RequestQuotationTab`, embutida no detalhe da Cotação).
- [x] **Front:** tela única de Solicitações **sem "Em compra" e "Recebimento"** com o protótipo
      (`PROTOTYPE_HIDDEN_VIEWS`, `visiblePurchaseOrderViews(can, prototype)`); os contadores seguem as visões visíveis.
- [x] **Front:** etapas por perfil na Solicitação, na Cotação e na Ordem (`ProcessStepsBar`; regra `purchaseOrderSteps.ts`
      com `quotationSteps` e `orderSteps`, com teste). Simples: Pedido → Cotação → Ordem; Padrão: Pedido → Cotação →
      Aprovação → Ordem; Completo: Pedido → Cotação → **Ciência** → Aprovação → Ordem (dupla ciência depois da cotação).
      A Ordem avulsa não mostra a faixa.
- [x] **Front:** a Ordem de compra tem a **Cotação de origem** (`quotation` no `purchaseOrderEntity.ts`, no lugar de
      `request`): link "Cotação COT-xxxx" no detalhe, coluna "Cotação" na lista, origem "Da cotação" ou "Avulsas". A
      aba "Origem" é da Onda 5.
- [x] **Sobras da Onda 2 (protótipo ligado):** Prioridade fora de Meus processos, Cotações antigas, Compras, Rejeitados
      e do bloco de informações da Autorização (a lista de Autorização não tinha a coluna); filtro de Tipo com só
      **Produto/Serviço** nas listas (Solicitação, Meus processos, Cotações, Compras, Rejeitados, Autorização e
      Recebimentos; o mock acha os tipos antigos de cada grupo); a linha do Emergencial (U) **sem o rosado**
      (`emergencyRowHighlight` devolve nada com o protótipo, fonte única).
- [x] **Front (mock):** Cotações de demonstração: **COT-0001** (0012, finalizada, gerou a OC-0012-1), **COT-0002**
      (0013, em análise, 2 respostas com preço por item), **COT-0003** (0014, em análise, 1 de 3) e **COT-0004** (direta,
      lubrificantes da Boa Vista, 2 de 3). As Solicitações 0012, 0013 e 0014 ficaram "Convertida em cotação"; a **0022**
      continua "Cotação em andamento" para o roteiro do "Aceitar e cotar".
- [ ] **Backend:** entidade Cotação (código, situação, origem, Operação, fornecedores convidados e respostas, prazo),
      "aceitar e cotar" na Solicitação, "finalizar e gerar ordens" com o preço cotado e a origem `quotation_uuid` na
      Ordem.
- Conferência (feita no navegador em 02/12): Solicitação 0022 → Aceitar e cotar (5 fornecedores já marcados, Operação)
  → Cotação COT-0005 com 4 de 5 respostas → Finalizar e gerar ordens → **3 Ordens** com a sugestão de menor preço por
  item (Sementes Brasil, AgroNutri e Campo Forte; total R$ 82.270,50, o "melhor de cada item" do mapa). A Ordem mostra
  "Gerada a partir da cotação COT-0005" e o preço cotado (inoculante a R$ 16,90, não os R$ 18,00 da Solicitação); a
  Cotação mostra a Solicitação 0022. Para dar **2 Ordens**, como dizia a conferência original, troque no diálogo o
  milho para a AgroNutri (ou o NPK para a AgroNutri). Recarregar a página volta tudo ao inicial.

**Premissas da Onda 4 (revisáveis, a confirmar com o dono)**

- **P4-1 — Registro de apoio da Cotação.** No protótipo, os itens e as respostas dos fornecedores ficam num registro de
  apoio com uuid de Solicitação, para reaproveitar sem mudança a aba de cotações, o mapa, o envio (Onda 3) e o link
  público: na Cotação que veio de uma Solicitação é a própria Solicitação; na direta é um registro oculto (não aparece
  em nenhuma lista). Na API a Cotação terá as suas próprias tabelas.
- **P4-2 — "Convertida em cotação" é a situação 9 por baixo**, com rótulo próprio, para não criar uma situação nova
  na API agora (cor verde de encerrada). A API deve ganhar a situação de verdade.
- **P4-3 — "Em análise"** não é gravada: a Cotação Aberta passa a Em análise quando o primeiro fornecedor responde.
- **P4-4 — Dupla ciência no Completo = Ciência do gestor + Aprovação, nesta ordem, depois da Cotação.** A reunião
  disse "dupla ciência depois da cotação"; a leitura aqui é a de dois aprovadores (a Onda 6 liga isso às alçadas).
  ~~Ciência logo depois do pedido (27/11)~~.
- **P4-5 — Perfil Simples (pendência 1):** a Cotação existe e é automática — um fornecedor, sem link, sem mínimo, com o
  valor da Solicitação — e já finaliza gerando a Ordem no "Aceitar e cotar" (conferido com a 0015).
- **P4-6 — Aprovações e alçadas continuam na Solicitação** nos dados antigos (0012, 0016, 0018, 0021) até a Onda 6;
  ~~a Cotação ainda não pede aprovação antes de finalizar~~ — Onda 6 (02/12): a Cotação pede a aprovação da alçada
  acima da aprovação automática; as aprovações antigas ficam como dado histórico.
- **P4-7 — Na Cotação, "Enviar para autorização" some** da aba de cotações (age sobre a Solicitação); o próximo passo é
  "Finalizar e gerar ordens".
- **P4-8 — A Ordem leva a Operação da Cotação** (uma por Cotação). Operação por item é da Onda 5.

### Onda 5 — Ordem de compra (depende da Onda 4; front feito em 02/12)

Tudo **só com `PURCHASE_ORDER_PROTOTYPE`** e nos dados de demonstração. Detalhe em
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Ordem de compra — Onda 5").

- [x] **Front:** aba "Origem" no fim, depois de Notas fiscais, com a Cotação de origem (link, código, data e comprador)
      ou "Avulsa". O bloco Origem saiu do topo do detalhe.
- [x] **Front:** parcelamento em tabela na Ordem avulsa: `SimpleTable` com vencimento e valor editáveis na linha (como
      as condições de pagamento da cotação pública), parcelas iguais geradas do nº, 1º vencimento e intervalo,
      "Recalcular parcelas" e a conferência "soma × total" (`PaymentCheckBanner`, a mesma da aba Pagamento; regra
      `paymentCheck`). Regras `standaloneInstallments`, `editInstallment`, `standaloneInstallmentsCheck` e a validação
      (`installmentIncomplete`, `installmentsMismatch`) em `standaloneOrder.ts`, com teste.
- [x] **Front:** itens com Operação por linha (padrão = a da Ordem) e a possibilidade de repetir o produto em compra e em
      bonificação ("Adicionar bonificação" na avulsa); saldo por linha. A linha cujo tipo de operação não gera
      financeiro leva a etiqueta "Bonificação", valor só informativo, e fica fora do total financeiro e das parcelas.
      Regra `OrdensCompra/prototype/purchaseOrderLines.ts` (com teste), usada pela tela e pelo mock.
- [x] **Front:** recebimento por linha (compra e bonificação separadas): a Ordem fica "Parcialmente recebida" enquanto
      houver saldo em qualquer linha; zerando tudo, "Compra Recebida".
- [x] **Front (simples):** coluna "Saldo" na lista das Ordens ("Com saldo (n)" ou "Sem saldo"); o filtro é a visão
      "Abertas".
- [x] **Front (mock):** **OC-0030** (avulsa, AgroNutri): 10 galões de adjuvante em compra e 2 em bonificação; parcelas
      2 × R$ 445,00. O seletor de Operações devolve `generates_financial` do tipo.
- [ ] **Backend/fiscal:** conciliar os itens da nota da SEFAZ com os itens da Ordem; relatório de Ordens com saldo.
- [ ] **Backend:** `operation_uuid` por item, total financeiro sem as linhas que não geram financeiro, saldo por linha,
      situação "Parcialmente recebida" e parcelas livres validadas pela soma.
- **Sobras da Onda 4 (feitas na Onda 5):**
  - [x] **Cancelar Cotação** no detalhe (com confirmação e justificativa), só enquanto não Finalizada; fica Cancelada.
  - [x] **"Adicionar fornecedor"** na aba de cotações grava nos dados de demonstração com o protótipo
        (`AddQuotationProviderDialog`; antes chamava a API real).
  - [x] **Coluna Tipo** de Meus processos, Cotações antigas, Compras, Rejeitados e Recebimentos e campo Tipo da
        Autorização com Produto/Serviço (`RequestTypeBadge`, regra `requestTypeLabel` em `requestItemKind.ts`, com teste).
- Conferência (feita no navegador em 02/12): **OC-0030** com 10 em compra e 2 em bonificação; recebendo 8 e 1, os
  saldos ficam em 2 e 1 e a Ordem segue "Parcialmente recebida" (aberta). Aba Origem da OC-0012-1: COT-0001,
  03/11/2026, Carlos Menezes. Nova avulsa com compra + bonificação e parcelas R$ 500,00 + R$ 390,00 → OC-0032.
  COT-0003: "Adicionar fornecedor" (Campo Forte, "1 de 4") e "Cancelar cotação" → Cancelada com o motivo.

**Premissas da Onda 5 (revisáveis, a confirmar com o dono)**

- **P5-1 — Bonificação é pelo tipo da operação:** a linha é bonificação quando o Tipo de operação dela não gera
  financeiro (`generates_financial = false`; no cadastro de demonstração, "Bonificação recebida"). Não há campo
  "bonificação" próprio no item.
- **P5-2 — Valor da bonificação é informativo:** a linha guarda o valor unitário (opcional na avulsa; vazio = R$ 0,00)
  e mostra o total em cinza; não entra no total financeiro, nas parcelas nem na conferência das notas.
- **P5-3 — "Total" da Ordem = total financeiro** em todo lugar (dados, lista, Pagamento, Notas fiscais e Cotação →
  Ordens geradas).
- **P5-4 — "Parcialmente recebida" é a situação 7 por baixo**, com rótulo próprio (como a "Convertida em cotação",
  P4-2), quando algo foi recebido e ainda há saldo; sem nada recebido, segue "Aguardando a Compra"/"Compra Efetuada".
  A API deve ganhar a situação de verdade.
- **P5-5 — Parcelas não podem divergir do total:** a avulsa não grava com a soma diferente de total financeiro +
  despesas nem com parcela sem vencimento ou valor. Mudar nº, 1º vencimento, intervalo ou despesas gera de novo
  (descarta o ajuste à mão).
- **P5-6 — Operação por linha só na avulsa:** as Ordens geradas pela Cotação herdam a Operação da Cotação em todas as
  linhas (P4-8); escolher por linha nelas fica para quando a Cotação tiver itens com Operação.
- **P5-7 — Cotação cancelada não volta** e não gera Ordens; a Solicitação de origem continua "Convertida em cotação".
- **P5-8 — Coluna Tipo:** também em Recebimentos (que já tinha o filtro Produto/Serviço), além das listas pedidas.

### Onda 6 — Parametrizações (independente das Ondas 4 e 5; front feito em 02/12)

Tudo **só com `PURCHASE_ORDER_PROTOTYPE`** e nos dados de demonstração. Detalhe em
[parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) e [cotacao-de-compra.md](cotacao-de-compra.md).

- [x] **Front:** grupo "Parametrizações" em Suprimentos (`adm-sup-par`, o pai não navega) com Fluxo de compra
      (`adm-sup-flx`), Faixas de cotação (`adm-sup-fxc`) e Alçadas de aprovação (`adm-sup-alc`); mesmas permissões do
      antigo "Fluxo da ordem de compra", nenhuma nova.
- [x] **Front:** Fluxo de compra só com o perfil (os 3 cartões e o aviso ao trocar: "o que está pendente segue no fluxo
      novo") e a aprovação automática; "Salvar" grava na demonstração. Saíram a "Cotação por faixa" e a tabela fixa de
      alçada.
- [x] **Front:** Faixas de cotação em tela própria: faixas livres (adiciona e remove; sem buraco nem sobreposição por
      construção) e o mínimo de cotações respondidas em cada uma, com validação. Regra pura
      `OrdensCompra/parametrizacoes/purchaseParameters.ts` (com teste).
- [x] **Front:** Alçadas de aprovação: por tipo de operação (os de entrada que geram financeiro), faixas, aprovadores por
      faixa (seleção múltipla) e quantidade necessária (2 = dupla ciência). Junção com "Autorizadores" (`cad-pes-aut`,
      que já guarda pessoa, fazendas, nível, alçada máxima e nº de cotações) documentada; tela de produção intocada.
- [x] **Front:** a tela de Fluxo mostra as alçadas cadastradas, nível por nível, no lugar do texto fixo.
- [x] **Front (Cotação):** "Finalizar e gerar ordens" só com o mínimo de cotações respondidas da faixa do valor (aviso
      do que falta; Simples sem mínimo); acima da aprovação automática, "Aguardando aprovação" com os aprovadores da
      alçada (tipo da Operação + faixa), "Aprovar como <pessoa>"/"Recusar" e histórico (quem e quando); as Ordens nascem
      com o número necessário de aprovações; dentro da aprovação automática, gera direto. Bloco "Faixa de cotação e
      alçada" no detalhe.
- [x] **Front (ajuste da Onda 5):** etiqueta "Bonificação" no `Badge` do kit, variante `info` (antes o token da
      situação 7, verde).
- [ ] **Backend:** parâmetros por fazenda, faixas, alçadas, a rodada de aprovação da Cotação e a junção com
      Autorizadores (ver o doc das parametrizações).
- Conferência (feita no navegador em 02/12): faixas (adicionar, remover, erro de ordem, salvar) e alçadas (nova alçada
  de imobilizado, erro sem aprovador, salvar) gravando; o Fluxo mostra as 4 alçadas e o aviso ao trocar o perfil.
  **COT-0002** (R$ 108.800, 2 respondidas) exige 3 e fica bloqueada; **COT-0004** (R$ 11.112) gera 2 Ordens direto
  (aprovação automática até R$ 15.000); **0022 → COT-0005** (R$ 82.270,50, 4 respondidas, insumos) vai para
  "Aguardando aprovação" com Marina e João; as duas aprovações geram 3 Ordens; uma recusa devolve a "Em análise".
  (A conferência original falava em R$ 60.000; com os dados de demonstração, a Cotação da 0022 cumpre o mesmo papel.)

### Decisões do dono de 02/12 (feitas no front em 02/12)

Tudo **só com `PURCHASE_ORDER_PROTOTYPE`** e nos dados de demonstração.

- [x] **Front:** Ordem avulsa acima da aprovação automática pela alçada (mesma regra da Cotação, `finishDecision` e
      `approvalTurn`): bloco "Caminho da ordem" na criação (direto, aprovação automática, alçada ou bloqueada, pelo total
      financeiro sem bonificação), botão "Criar e enviar para aprovação", situação "Aguardando aprovação" e painel da
      alçada no detalhe, recusa com motivo ("Recusada"), visão "Em aprovação" na lista. Regras
      `OrdensCompra/prototype/standaloneOrder.ts` (`nextStandaloneOrderStatus`, `standaloneApprovalValue`, com teste).
- [x] **Front:** painel da rodada extraído para `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx` (Cotação e Ordem
      avulsa; textos comuns em `prototype.approvalRound`, 3 idiomas + tipo), no lugar de copiar.
- [x] **Front:** Reembolso, Adiantamento e Despesa fixa fora de vez: `?tipo=R|A|B` ignorado, sem campo/coluna de
      leitura própria, mock 0019 e 0020 viraram Serviço. Conferido que não resta seletor dos 11 tipos nem "categoria" de
      compra no protótipo além de "Produto ou serviço" (a "categoria" que sobra é a financeira do rateio).
- [x] **Front:** perfil por contratante nos textos do Fluxo de compra (3 idiomas).
- [x] **Front:** "Natureza de Operação" → "Operações": `cad-fis-nat` fora do menu com o protótipo,
      `/cadastros-base/natureza-operacao*` redireciona, Operações em `/cadastros-base/operacoes` (declaradas antes da rota
      agrícola de mesmo caminho), `/cadastros-base/operacoes-fiscais*` redireciona.
- [x] **Front (limpezas):** menos etiquetas (decisão e "Aguardando" em texto na rodada; "Com saldo", "Cancelado",
      "Fornecedor/Vendedor" e canal do envio em texto); "Ciência do encarregado" no histórico da 0016; chave
      `quotationMap.cheapest` removida.
- [ ] **Merge (Atlas):** a rota agrícola de `/cadastros-base/operacoes` e o item `cad-agr-ope` saem na branch da frente
      de serviços; aqui a rota fiscal já está no mesmo caminho (antes da agrícola).
- [ ] **Backend:** rodada de aprovação da Ordem avulsa; recusar R, A e B na criação da Solicitação; parâmetros do fluxo
      por contratante; campos fiscais da natureza na Operação/Tipo de operação (frente fiscal).
- Conferência (feita no navegador em 02/12): avulsa de R$ 5.000 "dentro da aprovação automática"; R$ 20.000 em
  fertilizantes → "Aguardando aprovação" com o João liberado e a Marina "Aguardando João Batista Lima" → aprovada →
  "Aguardando a Compra"; R$ 60.000 → Carlos aprova, "Agora: 2ª aprovação, de Ana Paula Ribeiro (encarregado de Carlos
  Menezes)" com o aviso da fazenda → recusa da Ana com motivo → "Recusada"; frete acima de R$ 15.000 bloqueado (sem
  alçada); menu Fiscais sem Natureza de Operação e os redirecionamentos; `?tipo=R` sem tipo; 0019/0020 como Serviço.

### Objeto único de compra — decisões do dono de 02/12 (feitas no front em 02/12)

Tudo **só com `PURCHASE_ORDER_PROTOTYPE`** e nos dados de demonstração. Detalhe (mapa etapa × situação da API, o que
falta na API, premissas PO-1 a PO-8, dados) em
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Objeto único de compra").

- [x] **Front (regra):** `OrdensCompra/prototype/purchaseStage.ts` (com teste) — transição de etapa (`nextStage`),
      filtro por etapa (`inStage`), passo anterior (`previousStageEntry`), divisão por fornecedor
      (`splitOrdersBySupplier`), código dos filhos (`childCode`, `nextChildSeq`), tela da etapa (`stagePath`) e o mapa
      etapa × situação (`STAGE_API_STATUSES`, `stagesOfApiStatus`); Operação → tipo legado
      (`legacyTypeOfOperationKind`, `operationMatchesType` em `requestItemKind.ts`, com teste).
- [x] **Front (mock):** uma coleção só de objetos de compra (`PURCHASES`) com `stage`, `born`, histórico das etapas,
      `parent` e Operação; rotas de Solicitação, Cotação e Ordem como visões dela (caminhos mantidos); Nova solicitação,
      editar e próximo código gravando na demonstração; numeração única. ~~`ORDERS`, `QUOTATIONS`,
      `STANDALONE_ORDERS`, registro de apoio~~.
- [x] **Front (Solicitação):** campo **Operação** no lugar de "Produto ou serviço"; aviso da etapa atual (`StageNotice`)
      no topo e na aba Cotações; faixa de etapas pela etapa atual; "Aceitar e cotar" com a Operação herdada e abrindo a
      etapa nova; "Criadas por mim" com a coluna **Etapa**; clique na linha abre a etapa atual.
- [x] **Front (Cotação e Ordem):** listas por etapa e códigos do pedido; Cotação com Operação trocável enquanto aberta,
      origem = etapa Solicitação, visões Em andamento/Canceladas/Todas; Ordem com a coluna "Origem" (da cotação,
      divisão de <pai>, avulsa) e a aba Origem mostrando a Cotação, o pai (no filho) ou "Avulsa".
- [x] **Front (listas e filtros):** coluna **Operação** (texto) nas listas da tela única e na Autorização; filtro de
      Operação (`operation_uuid`, os serviços repassam — proposta para a API).
- [ ] **Backend:** etapa explícita, filhos por fornecedor, listas por etapa, Operação no registro e no filtro (ver o
      doc da Ordem).
- Conferência (feita no navegador em 02/12, navegando pelo menu — recarregar volta ao inicial): Nova solicitação com
  Operação → **0032** em "Criadas por mim" (Etapa: Solicitação) → "Aceitar e cotar" (Operação herdada, 2 fornecedores)
  → **Cotação 0032** (origem "Veio da etapa Solicitação do mesmo pedido"), fora de "Todas" das Solicitações e dentro de
  Cotações; **0022** → Aceitar e cotar → Finalizar com o milho na AgroNutri → ciência e duas aprovações → Ordem **0022**
  (AgroNutri) + filho **0022-2** (Campo Forte); aba Origem da 0022 (Cotação, data e comprador) e da 0023-2 (pai);
  **0023** gera direto 0023 + 0023-2; Nova cotação direta → 0032 e troca da Operação; Nova ordem avulsa → 0033; 0015
  (Simples) abre direto a Ordem 0015; endereço da Solicitação 0012 (já Ordem) com o aviso; filtro de Operação "Compra
  de sementes" → só a 0022.

**Premissas da Onda 6 (revisáveis, a confirmar com o dono):** P6-1 a P6-10 em
[parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) — menu e permissão; "pendente" = Cotações abertas ou em
análise, ao salvar, perfil único (não por fazenda); faixas com limite de cima inclusive e a última aberta; dupla ciência
no Completo; valor da Cotação = ~~melhor de cada item~~ (substituída em 08/12/2026: a sugestão de menor custo por
propostas inteiras, ver `cotacao-de-compra.md`; a alçada usa o total escolhido); aprovação automática de R$ 15.000
na demonstração; recusa devolve a "Em análise"; sem alçada não finaliza; "Aprovar como" só no protótipo; aprovadores
fixos do mock.

**Pendências de decisão**

1. **Perfil Simples × "a Ordem nunca nasce da Solicitação".** A reunião manteve o perfil Simples ("pedido e ordem") e
   disse que a Ordem nunca nasce direto da Solicitação. Recomendação: no Simples, a Cotação existe mas é automática
   (um fornecedor, sem link e sem mínimo); assim a Ordem sempre tem uma Cotação de origem. **Aplicada como premissa na
   Onda 4 (P4-5), a confirmar.**
2. ~~**Solicitação: "Produto ou serviço" ou Operação.** A reunião começou dizendo que tudo vira Operação e depois disse
   que a Solicitação não precisa de Operação. Recomendação: a Solicitação só diz produto ou serviço; a Operação entra
   na Cotação. Aplicada como premissa na Onda 2 (01/12), a confirmar.~~ **Decidida em 02/12/2026 (dono): Operação** —
   o "tipo" da Solicitação e da Cotação é a Operação (feito no protótipo). ~~Em aberto: o que fazer com Reembolso,
   Adiantamento e Despesa fixa (hoje só por `?tipo=` ou em pedidos antigos).~~ Decidida em 02/12/2026: saem de vez da
   Solicitação; a Operação e o Tipo de operação substituem tipos e categorias de compra. ~~E com a linha rosada do
   Emergencial~~ — Onda 4 (02/12): a linha deixa de ser destacada com o protótipo, e o filtro de Tipo das listas passa a
   oferecer ~~só Produto/Serviço~~ (02/12, objeto único: as Operações).
8. **Objeto único (02/12):** confirmar as premissas PO-1 a PO-8 (filho por fornecedor pelo maior valor, "Criadas por
   mim" em qualquer etapa, aviso no lugar do redirecionamento, "ambos" → P, Operação travada na Solicitação salva e
   trocável na Cotação aberta ou em análise, Solicitação nova na Santa Rita, cancelada fica na Cotação, o que o filho
   herda) — em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).
3. **Prioridade da Solicitação** (Alta, Média, Baixa). A reunião tirou a urgência da Ordem e disse "acho que em
   nenhuma". Recomendação: tirar também da Solicitação e da lista, e confirmar com o dono. **Aplicada como premissa
   na Onda 2 (01/12)** no formulário, na lista e no filtro da Solicitação; **na Onda 4 (02/12)** também nas outras
   visões da tela única (Meus processos, Cotações, Compras, Rejeitados) e no bloco de informações da Autorização.
4. **Senha do link só no front é fraca.** O link já é público e os 4 dígitos do CNPJ são fáceis de descobrir.
   Recomendação: aceitar para o protótipo e para a primeira versão, com a validação no servidor e limite de tentativas
   (a página já trata o 429). Avaliar uma senha gerada por envio numa fase seguinte.
5. **Coluna "Duração" na lista de Solicitações.** Ela vem da API e não depende da tela de SLA. Recomendação: manter.
6. ~~**Duas "Operações" no menu** (Agrícolas e Fiscais) e o destino da "Natureza de Operação": ver
   [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md).~~ Decidida em 02/12/2026: "Natureza de
   Operação" passa a se chamar "Operações" (a fiscal, em `/cadastros-base/operacoes`); a agrícola sai do menu.
7. **Registro no Atlas:** as regras desta reunião mudam a DEC-003 (itens 5, 1-B e 1-C). Elas devem entrar como
   emendas pelo curador, depois de o dono confirmar as pendências acima.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 01/12/2026 | `36d29f1` | Plano em ondas a partir da reunião de alinhamento de Suprimentos e Fiscal |
| 01/12/2026 | `56bef00` | Onda 1 feita (SLA escondido com o protótipo, marcação fora de tudo, tela Fluxo sem Categorias e Marcações; botão de copiar link mantido) |
| 01/12/2026 | (este commit) | Onda 2 feita (Operação na Ordem avulsa, no detalhe e na lista; "Produto ou serviço" na Solicitação; Categoria e Prioridade fora da Solicitação; `operation_uuid` no mock das Ordens) |
| 01/12/2026 | `52b73aa` | Onda 3 feita no front (Enviar por fornecedor com WhatsApp, e-mail e histórico; senha no link público; aviso da senha nas mensagens; CNPJ/CPF e vendedores no mock; "Copiar link" removido) |
| 02/12/2026 | (commit da Onda 6) | Onda 6 feita no front (grupo Parametrizações; Fluxo de compra só com perfil e aprovação automática, "Quem aprova" lido das alçadas; Faixas de cotação e Alçadas de aprovação em telas próprias gravando na demonstração; mínimo de cotações e "Aguardando aprovação" com a alçada na Cotação; etiqueta "Bonificação" no `Badge`); premissas P6-1 a P6-10 |
| 02/12/2026 | (commit da Onda 5) | Onda 5 feita no front (aba Origem no fim; Operação por linha e compra + bonificação com total financeiro; parcelas em tabela editável na avulsa; recebimento por linha e "Parcialmente recebida"; coluna Saldo; OC-0030) e sobras da Onda 4 (Cancelar cotação, "Adicionar fornecedor" na demonstração, coluna Tipo Produto/Serviço nas listas antigas e na Autorização); premissas P5-1 a P5-8 |
| 02/12/2026 | (commit de Tipos de serviço e Serviços) | Fora das ondas, frente paralela: decisões do dono de 02/12 para Tipos de serviço e Serviços (Operação agrícola fora do menu e da rota `/cadastros-base/operacoes`, que fica livre para as Operações fiscais; 1:N; Uso fora; Valor/Hectare e Tipo de custo no Serviço; parâmetros no Tipo), alinhamento com o oficial e Apontamento com `service_type_uuid`/`service_uuid`. Detalhe em [tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md) |
| 02/12/2026 | (commit da Onda 4) | Onda 4 feita no front (Cotação como entidade e tela própria; "Aceitar e cotar" e "Convertida em cotação"; "Finalizar e gerar ordens" com o preço cotado; Ordem com a Cotação de origem; sem "Em compra" e "Recebimento" na tela única; etapas por perfil nas três telas; sobras da Onda 2) e premissas P4-1 a P4-8 |
| 02/12/2026 | (commit das decisões de 02/12) | Decisões do dono de 02/12 registradas e feitas no front: Ordem avulsa com alçada (painel comum com a Cotação), Reembolso/Adiantamento/Despesa fixa fora de vez, perfil por contratante, Natureza de Operação → Operações (menu, rota e redirecionamentos); limpezas; pendências 2 e 6 decididas |
| 02/12/2026 | (commit do objeto único) | Decisões do dono de 02/12: Solicitação, Cotação e Ordem como etapas de um mesmo objeto (um código só, filtros por etapa, filhos por fornecedor, aviso da etapa atual, "Criadas por mim" com Etapa) e a Operação como o "tipo" da Solicitação e da Cotação (coluna e filtro nas listas); regras antigas riscadas; pendência 2 decidida (Operação); pendência 8 (premissas PO-1 a PO-8) |
| 29/12/2026 | (a commitar) | Solicitação igual ao front oficial: Operação por item, produto obrigatório por Operação, safra, trâmites em "Mais ações", saída sem salvar, "Aceitar e cotar" e "Duplicar" na lista, "Para eu aprovar" por proposta, endereços antigos redirecionados, nomes; requisição de origem na devolução interna ao estoque |
