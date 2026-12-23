# Orçamento de venda: Operação e tributos (IBS/CBS)

Atualizado em 22/12/2026 · Status: feito (telas e regras portadas do front oficial; portáveis) + dados de demonstração
(não portar: `src/mocks/dev-api/handlers/budgetsDemo.ts` e a linha `installDevMocks` do serviço público)

Relacionados: [kit-fiscal.md](kit-fiscal.md) (`PendencyList`), [nfe-emissao.md](nfe-emissao.md) (mesmas frases das
pendências do motor), [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Operações que o seletor
lista), [cte-formulario.md](cte-formulario.md) (mesmo lookup de Operações), [menu-por-processo.md](menu-por-processo.md)
(`ope-ven-orc`)

> Fonte: ajustes fiscais de 18 a 21/12/2026 (documento das telas, telas 18, 19 e 20) e o front oficial
> (`src/pages/Operacional/Budget/**`, `src/pages/Public/Budget/**`). O texto deles não é repetido aqui.

## Regras vigentes

- **Operação no cabeçalho** (decisão "A" do dono, 19/12/2026): campo "Operação" logo depois de "Cliente", só com
  Operações de **saída** e **ativas** (`GET /fiscal-operations/options?direction=saida&is_active=true`), no formato
  "{número} - {nome}". A explicação do campo fica na dica (ícone de ajuda), com o texto do oficial.
- **Operação padrão adiada** (decisão de 21/12/2026): o orçamento novo abre **sem Operação sugerida**. O formulário
  continua lendo `GET /budgets/defaults` (contrato do oficial), que hoje devolve `operation: null`.
- **Cabeçalho em duas linhas** (refino de 22/12/2026): Código, Responsável e Data em cima; Cliente e Operação embaixo,
  com metade da largura cada, para o nome do cliente e da Operação não serem cortados.
- **Operação do item**: sem Operação própria, o campo mostra "Do cabeçalho: {Operação}"; a pessoa pode trocar. Regra
  do oficial: **produto de serviço só aceita Operação de serviço** (e vice-versa) — o seletor do item só lista as
  compatíveis e, ao trocar o produto, a Operação própria que não servir volta a ser a do cabeçalho; a recusa 422
  (`items.N.operation_uuid`) aparece na célula.
- **Tributos por item**: total estimado do IBS/CBS do item (da última gravação) e "Ver tributos", que abre o detalhe
  com Situação, CST, Classificação (e, quando vierem, Diferimento e Tributação regular), uma linha por imposto (CBS,
  IBS UF, IBS município e Imposto Seletivo "Não calculado") com Base, Alíquota e Valor, e as Pendências. Item novo:
  "Calculado ao salvar". Item mudado depois da gravação: aviso de que os valores serão recalculados.
- **Pendências** só avisam (não impedem salvar), com as frases do motor da NF-e (`taxEngineWarningText`).
- **Rodapé**: Subtotal, Desconto, Frete, Total, Total dos tributos e Total com tributos, com a nota do oficial: o
  Total do orçamento **não** inclui os tributos; "Total com tributos" é só informativo. Refino de 22/12/2026: Frete
  (o único campo editável) à esquerda e, à direita, o resumo `TotalsSummary` — Subtotal, Desconto e Frete em linhas,
  **Total em destaque** embaixo de um divisor e os dois totais de tributos num bloco cinza só informativo, com a nota
  visível (como no oficial) e sem repetir a mesma frase em dica.
- **Visualização**: Operação no cabeçalho, Operação e Tributos por item (com a mesma linha expansível) e o mesmo
  resumo de totais. Situação no `StatusTag` da listagem; quantidade em pt-BR ("2.400", sem zeros à direita).
- **Link público do cliente**: coluna "Tributos (estimativa)" por item **só quando o orçamento traz tributos** (como no
  oficial) e, no resumo, "Total dos tributos (estimativa)", "Total com tributos" e a nota. Sem CST, classe nem
  Operação. Refino de 22/12/2026 (cliente final leigo): Cliente, Código e Data em `ViewField`; itens na `SimpleTable`
  com números à direita e formatados e a coluna de tributos esmaecida; o mesmo `TotalsSummary` (Total em destaque,
  tributos à parte como estimativa).
- **Listagem** (refino de 22/12/2026): título pelo `PageHeader` com o total de orçamentos; coluna Cliente com o nome em
  cima e o CPF/CNPJ embaixo, esmaecido (o nome deixa de ser cortado pelo documento).
- **Abas** "Itens" e "Pagamentos" embaixo do cabeçalho (ajuste de 18/12/2026), no visual das abas da Ordem de compra.
- **Itens em tabela** no mesmo padrão da tabela de itens de Compras deste front (`SimpleTable`, cabeçalho "título +
  contador"), com os campos Produto, Unidade, Quantidade, Valor Unitário, Desconto (%), Desconto, Total, Operação e
  Tributos do documento (o % antes do R$; máximo 100%; desconto acima do total da linha é recusado com aviso).
- **Operação e Tributos na linha complementar do item** (refino de 22/12/2026, decisão de UX para o dono validar): as
  nove colunas não cabem lado a lado em 1280–1440px com campos legíveis. A linha do item fica com Produto, Unidade,
  Quantidade, Valor Unitário, Desconto (%), Desconto e Total (números à direita); logo embaixo, sem divisor, vem
  "Operação ⓘ [campo]" e "Tributos R$ … Ver tributos ▾" (mesmos rótulos do oficial). "Ver tributos" só aparece quando
  há tributos gravados; item novo mostra "Calculado ao salvar". Produto fica preso à esquerda e, desde o refino R3
  (22/12/2026), a lixeira fica presa à direita se a tabela ainda precisar rolar (1280px com o menu secundário aberto:
  os campos de número precisam das larguras atuais para "150.000,0000" e "R$ 1.050,00" não cortarem).
- **Lista em 1280px** (refino R3, 22/12/2026): `Table` compacto, Cliente com o nome em até duas linhas e Responsável e
  Vl. total mais estreitos — as 7 colunas cabem com o menu secundário aberto (antes Vl. total ficava fora da tela).
- Os pagamentos seguem como estavam neste front: o parcelamento novo do oficial (UT-000834) não faz parte destes
  ajustes.

## O que mudou

- **Formulário** (`src/pages/Operacional/Budget/CreateOrUpdateBudget.tsx`): portado do oficial; Operação no
  cabeçalho (`BudgetOperationSelect.tsx`), abas, rodapé com tributos, avisos de "nada a salvar" e de campos inválidos.
- **Tabela de itens** (`BudgetItemsEditor.tsx`): reescrita com o kit — `SimpleTable` (com a linha `detail` nova),
  `RequestTabHeader`/`RequestTabEmpty` (as mesmas peças das abas da Ordem de compra), `Button` com `iconName`
  (`chevron-down`/`chevron-up`) e `Icon` (`add`, `edit`, `delete`). Cada célula é um componente com o seu controle.
- **Detalhe dos tributos** (`BudgetItemTaxesDetail.tsx`): `ViewField` (situação, CST, classificação), `SimpleTable`
  (impostos) e `PendencyList` (pendências).
- **Visualização** (`BudgetDetalhe.tsx`): Operação no cabeçalho, itens na `SimpleTable` com Operação e Tributos
  (linha `detail`), totais com os tributos e a nota.
- **Link público** (`src/pages/Public/Budget/BudgetPublicForm.tsx`): coluna e totais de tributos; o cliente HTTP
  público (`budget-public-service.ts`) usa o simulador nos dados fictícios (`installDevMocks`, como a cotação pública).
- **Regras puras** (`budget-operation.ts`, `budget-item-discount.ts`) e tipos (`src/@types/v2/Budgets/index.d.ts`)
  copiados do oficial; `getBudgetDefaults` em `budget-service.ts`.
- **Lookup de Operações** (`src/services/v2/Operations/operation-options-service.ts`, tipos em
  `src/@types/v2/Operations/operation-options.d.ts`): `GET /fiscal-operations/options`, o mesmo contrato do oficial,
  separado do serviço das Operações agrícolas.
- **Kit**: `SimpleTable` ganhou a linha `kind: 'detail'` (aditivo; ocupa todas as colunas, fundo neutro).
- **Produto** (`src/@types/v2/Products/index.d.ts`): `fiscal_product_type` (aditivo, como no oficial), lido para
  saber se o produto é de serviço.
- **i18n**: `languageBudgets` (3 idiomas + `module-budgets`).
- **Dados de demonstração** (não portar): `budgetsDemo.ts` com 8 orçamentos (fazendas, uma cerealista e uma
  cooperativa; soja, milho, ureia, NPK, calcário, semente, plantadeira usada e pulverização aérea), itens com Operação
  própria (milho e o serviço), IBS/CBS do ano-teste de 2026 (insumo com redução de 60%, CST 200) e pendências de
  exemplo (cooperativa sem classificação do destinatário; milho com crédito presumido não calculado); o orçamento
  000008 está sem Operação ("Sem Operação"). O lookup lê as Operações do protótipo (mesmos nomes da tela de Operações;
  número = o do uuid). O `GET /products/{uuid}` de demonstração devolve `fiscal_product_type`.
- **Refino de 22/12/2026** (UI/UX com os dados fictícios):
  - Kit: `SimpleTable` ganhou `density="compact"` e a linha complementar `sub` (aditivos); peça nova `TotalsSummary`
    (`src/components/ui/TotalsSummary.tsx`), usada no formulário, na visualização e no link público.
  - `BudgetItemSubLine.tsx` (novo): a linha complementar do item (Operação e Tributos), usada no formulário e na
    visualização; `budget-format.ts` (+ teste): quantidade de leitura em pt-BR.
  - `CreateOrUpdateBudget.tsx` (cabeçalho em duas linhas, rodapé com `TotalsSummary`), `BudgetItemsEditor.tsx`
    (colunas, números à direita, linha complementar), `BudgetDetalhe.tsx`, `index.tsx` (lista), `BudgetPublicForm.tsx`.
  - Dados: o lookup deixou de inventar "901"/"902" — as duas Operações agora são do cadastro de Operações
    (`demo-op-901` "Venda de mercadoria para revenda" e `demo-op-902` "Prestação de serviço de pulverização", Tipo
    "Prestação de serviço" com a característica Serviço). A unidade do produto nos dados fictícios traz a sigla
    (`measurement.name`: "KG", "HA"), como a API, e a coluna Unidade do item novo mostra a sigla.
- **Refino R3 (22/12/2026):** `index.tsx` (`density="compact"` do `Table`, Cliente 176px em até 2 linhas, Responsável
  84px em até 2 linhas, Vl. total 108px), `BudgetItemsEditor.tsx` (coluna da lixeira com `stickyEnd`). Peças em
  [kit-fiscal.md](kit-fiscal.md).

## Como validar

1. `yarn dev` com os dados fictícios; Operacional › Vendas › Orçamentos (`/operacional/orcamentos`).
2. Novo orçamento: o campo Operação está vazio; a lista traz só Operações de saída ativas ("15 - Venda de milho",
   "17 - Venda de soja — Tocantins"…; a "Venda de soja" inativa não aparece).
3. No item, escolha "Pulverização aérea (por hectare)": a Operação do item só oferece a de serviço. Salve e reabra: a
   coluna Tributos mostra o valor e "Ver tributos" abre o detalhe.
4. Abra o orçamento 000002 (Cooperativa): pendência "Falta a classificação de destinatário…" no detalhe.
5. Visualização e link público (`/orcamento-aprovacao/demo-orcamento-001`): coluna e totais de tributos.
6. Em 1440x900 (menu secundário aberto): a tabela de itens cabe sem rolagem lateral; Operação e Tributos ficam embaixo
   de cada item; o Total aparece em destaque no resumo à direita do Frete.
7. Testes: `npx vitest run src/pages/Operacional/Budget src/mocks/dev-api/handlers/budgetsDemo.test.ts`.

## A fazer

- [x] ~~Front (protótipo de Operações): criar as Operações de saída "Venda de mercadoria para revenda" e uma de
      prestação de serviço~~ — feito em 22/12/2026 (refino R1, cadastro de Operações); o lookup do orçamento lê de lá.
- [ ] Backend: `GET /budgets/defaults` com a Operação do parâmetro da empresa, quando a decisão adiada voltar.
- [x] ~~Front (casca): em 1280px com o menu secundário aberto sobram ~730px para o conteúdo; a lista de orçamentos e a
      tabela de itens ainda rolam um pouco na horizontal~~ — refino R3 (22/12/2026): a lista cabe; a tabela de itens
      ainda rola ~140px, com Produto e lixeira presos (os campos de número não encolhem sem cortar o valor).
- [ ] Produto (casca): recolher sozinha a barra principal quando o menu secundário está aberto em telas até 1366px
      daria ~180px a todas as listas; muda o comportamento de todas as telas, por isso não foi feito.

**Pendências de decisão**

- Link público: tributos por item ou só os totais (a decisão de 19/12 dizia só totais; o oficial mostra por item, e
  é o que está aqui).
- Operação e Tributos do item na linha complementar (embaixo dos números) em vez de duas colunas a mais (refino de
  22/12/2026).
- Título da listagem segue "Orçamento" (singular, como o oficial); o menu e a trilha dizem "Orçamentos".

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 22/12/2026 | 651f0e7 | Operação no cabeçalho e no item, tributos por item, rodapé, abas, tabela de itens no padrão de Compras, visualização e link público (ajustes fiscais de 18–21/12) |
| 22/12/2026 | 8619942 | Refino de UI/UX: cabeçalho em duas linhas, Operação/Tributos na linha complementar do item, `TotalsSummary` no formulário, na visualização e no link público, lista com `PageHeader` e Cliente em duas linhas; lookup com as Operações 901/902 do cadastro |
| 22/12/2026 | 8338c39 | Lista cabe em 1280px com o menu secundário aberto (`Table` compacto, Cliente e Responsável em até 2 linhas); lixeira do item presa à direita. Validar: 1280x800, Comercial › Vendas › Orçamentos (Vl. total e "⋮" à vista); editar 000004 (Produto e lixeira à vista ao rolar a tabela de itens) |
| 22/12/2026 | (este commit) | Produto do item mostra o nome inteiro em até 3 linhas (`SelectAsyncPaginate` ganhou `wrapValue`, opt-in) e sem o "x" de limpar na coluna estreita (o item sai pela lixeira); Responsável na edição passa a ser o do orçamento, igual à lista e à visualização, e no orçamento novo é quem está criando |
| 22/12/2026 | (revisão visual das capturas, a commitar) | Visualizar (`BudgetDetalhe.tsx`): o título passa a "Orçamento <código>" e as ações (WhatsApp, E-mail, PDF, link, Editar) saem do cabeçalho e vão para o rodapé do `FormContainer`. |
