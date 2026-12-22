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
- **Operação do item**: sem Operação própria, a célula mostra "Do cabeçalho: {Operação}"; a pessoa pode trocar. Regra
  do oficial: **produto de serviço só aceita Operação de serviço** (e vice-versa) — o seletor do item só lista as
  compatíveis e, ao trocar o produto, a Operação própria que não servir volta a ser a do cabeçalho; a recusa 422
  (`items.N.operation_uuid`) aparece na célula.
- **Tributos por item**: total estimado do IBS/CBS do item (da última gravação) e "Ver tributos", que abre o detalhe
  com Situação, CST, Classificação (e, quando vierem, Diferimento e Tributação regular), uma linha por imposto (CBS,
  IBS UF, IBS município e Imposto Seletivo "Não calculado") com Base, Alíquota e Valor, e as Pendências. Item novo:
  "Calculado ao salvar". Item mudado depois da gravação: aviso de que os valores serão recalculados.
- **Pendências** só avisam (não impedem salvar), com as frases do motor da NF-e (`taxEngineWarningText`).
- **Rodapé**: Subtotal, Desconto, Frete, Total, Total dos tributos e Total com tributos, com a nota do oficial: o
  Total do orçamento **não** inclui os tributos; "Total com tributos" é só informativo.
- **Visualização**: Operação no cabeçalho, colunas Operação e Tributos (com a mesma linha expansível) e o mesmo rodapé.
- **Link público do cliente**: coluna "Tributos (estimativa)" por item **só quando o orçamento traz tributos** (como no
  oficial) e, abaixo do resumo, "Total dos tributos (estimativa)", "Total com tributos" e a nota. Sem CST, classe nem
  Operação.
- **Abas** "Itens" e "Pagamentos" embaixo do cabeçalho (ajuste de 18/12/2026), no visual das abas da Ordem de compra.
- **Itens em tabela** no mesmo padrão da tabela de itens de Compras deste front (`SimpleTable`, cabeçalho "título +
  contador"), colunas Produto, Unidade, Quantidade, Valor Unitário, Desconto (%), Desconto, Total, Operação e Tributos
  (o % antes do R$; máximo 100%; desconto acima do total da linha é recusado com aviso).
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

## Como validar

1. `yarn dev` com os dados fictícios; Operacional › Vendas › Orçamentos (`/operacional/orcamentos`).
2. Novo orçamento: o campo Operação está vazio; a lista traz só Operações de saída ativas ("15 - Venda de milho",
   "17 - Venda de soja — Tocantins"…; a "Venda de soja" inativa não aparece).
3. No item, escolha "Pulverização aérea (por hectare)": a Operação do item só oferece a de serviço. Salve e reabra: a
   coluna Tributos mostra o valor e "Ver tributos" abre o detalhe.
4. Abra o orçamento 000002 (Cooperativa): pendência "Falta a classificação de destinatário…" no detalhe.
5. Visualização e link público (`/orcamento-aprovacao/demo-orcamento-001`): coluna e totais de tributos.
6. Testes: `npx vitest run src/pages/Operacional/Budget src/mocks/dev-api/handlers/budgetsDemo.test.ts`.

## A fazer

- [ ] Front (protótipo de Operações): criar as Operações de saída "Venda de mercadoria para revenda" e uma de
      prestação de serviço (Tipo de serviço), que hoje existem só no lookup do orçamento (`demo-op-901` e `902`).
- [ ] Backend: `GET /budgets/defaults` com a Operação do parâmetro da empresa, quando a decisão adiada voltar.

**Pendências de decisão**

- Link público: tributos por item ou só os totais (a decisão de 19/12 dizia só totais; o oficial mostra por item, e
  é o que está aqui).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 22/12/2026 | (a preencher no commit) | Operação no cabeçalho e no item, tributos por item, rodapé, abas, tabela de itens no padrão de Compras, visualização e link público (ajustes fiscais de 18–21/12) |
