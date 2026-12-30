# Pedido, venda e Parâmetros comerciais: Operação e tributos (IBS/CBS)

Atualizado em 29/12/2026 · Status: feito (telas e regras portadas do front oficial; portáveis) + dados de demonstração
(não portar: `src/mocks/dev-api/handlers/{ordersDemo,salesDemo,salesFiscalDemo,tenantParametersDemo}.ts`)

Relacionados: [orcamento-de-venda.md](orcamento-de-venda.md) (de onde o pedido nasce; mesmas regras de Operação e foto
fiscal), [tabelas-da-reforma.md](tabelas-da-reforma.md) (chave "Soma no total da NF?" do ano),
[nfe-emissao.md](nfe-emissao.md) (nota da venda), [rateio-unico.md](rateio-unico.md),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)

> Fonte: front oficial (`src/pages/Operacional/{Pedidos,Vendas,CommercialParameters}/**`), lido em 29/12/2026.

## Regras vigentes

**Parâmetros comerciais** (`/operacional/parametros-comerciais`, permissão `tenant-parameters_edit`)

- Uma escolha só: a **Operação padrão do orçamento** (de saída e ativa). Vem preenchida no orçamento e no pedido novos;
  em branco, eles nascem sem Operação. Gravar não mexe nos outros parâmetros da empresa.

**Pedido**

- **Operação** no cabeçalho, e em cada item dentro de "Detalhar impostos". Item sem Operação própria usa a do cabeçalho.
- O pedido é **de produtos ou de serviços**, nunca dos dois: a tela avisa na aba de itens e a API recusa (422). O
  detalhe mostra o grupo.
- **Tributos são só informativos**: não entram no total nem nas parcelas. Nunca calculados: "Não calculado", e não
  R$ 0,00.
- **Foto fiscal e motivo**: a foto nasce com o pedido. Ao editar, a mudança que refaz o cálculo exige o motivo; pedido
  antigo, sem foto, é editado sem motivo.
- **Editar e excluir só "Em Aberto"**. ~~Também em processamento~~ — Substituída em 29/12/2026 (front oficial).

**Venda**

- **Total a receber (com IBS/CBS/IS)** no detalhe. No ano que soma, é o total da venda mais os tributos; no que não
  soma, é igual ao total, e os tributos aparecem só como informação. Item sem cálculo: aviso de total parcial.
- **Adiantamento**: o valor do título nasce com o total a receber, e a tela mostra a conta quando há tributos somados.
- **Dedutível** (antes "Documento Fiscal") é obrigatório e nasce Sim; em empresa que não usa o fiscal, é Não e só
  leitura.
- **Rateio do adiantamento**: valor e percentual acompanham um ao outro na digitação; a soma tem de fechar com o título,
  senão não salva. A Conta Contábil vem da categoria, só leitura.

**Nomes**: "UM" passou a "Un. Medida" em Pedidos e Vendas.

## O que mudou

- `src/pages/Operacional/CommercialParameters/index.tsx` (novo) e a rota em `src/router/index.tsx`.
- `src/components/Sales/**` (novo): seletor de Operação, seção "Detalhar impostos", foto fiscal e motivo, comuns com o
  orçamento.
- Pedido: `CreateOrUpdateOrder.tsx`, `OrderItemsEditor.tsx`, `OrderPaymentsEditor.tsx`, `OrderDetalhe.tsx`,
  `GerarVendaFromOrder.tsx`; regras puras em `order-form-mapper.ts`, `sale-from-order-mapper.ts` e
  `src/utils/orderInstallments.ts`.
- Modal de produto do pedido (`dialogs/InlineProductModal.tsx`): salvar o produto não envia mais o pedido, e clicar em
  um aviso (toast) não fecha o modal (`src/components/ui/ignoreToastInteraction.ts`).
- Venda: `SaleDetalhe.tsx`, `SaleAdvanceIncome.tsx`, `SaleAdvanceIncomeAllocation.tsx` e
  `saleAdvanceAllocationMath.ts`.
- Textos nos 3 idiomas (`languageOrders`, `languageSales`, `languageBaseRegistrations`).
- Dados de demonstração (não portar): 5 pedidos e 4 vendas inventados, com as mesmas recusas e frases da tela.

## Como validar

1. `yarn dev` com os dados fictícios; Operacional › Vendas › Parâmetros comerciais: escolha a Operação e salve. Abra um
   orçamento ou um pedido novo: ela já vem preenchida.
2. Pedido novo com um produto e um serviço: aviso na aba de itens e o pedido não salva.
3. Pedido 000002 (Em Aberto): mude a quantidade; o "Motivo da alteração dos tributos" aparece e é obrigatório.
4. Pedido 000001 (Em Processamento): editar e excluir ficam indisponíveis.
5. Pedido 000001 › gerar venda: Operação, itens e responsável vêm do pedido.
6. Venda 000001 › Adiantamento: "Dedutível" vem Sim; digite metade do valor no rateio e o percentual mostra 50,00%; com
   a soma diferente do título, não salva.
7. Em Tabelas da reforma, ponha 2027 com "Soma no total da NF?" = Sim: uma venda de 2027 passa a mostrar o "Total a
   receber" maior que o total.
8. Testes: `npx vitest run src/pages/Operacional/Pedidos src/pages/Operacional/Vendas
   src/pages/Operacional/CommercialParameters src/mocks/dev-api/handlers/ordersSalesDemo.test.ts`.

## A fazer

- [ ] Backend: a API manda a cor da situação do pedido e da venda como `#FEC02C;`, e os dois fronts usam a cor como nome
      da paleta (`<cor>.500`); com a API real, a etiqueta pode ficar sem cor.

**Pendências de decisão**

- Conta Contábil só leitura (vinda da categoria) foi aplicada no rateio do adiantamento da venda; os outros rateios deste
  front ainda deixam escolher. Levar a mesma regra para todos?

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 29/12/2026 | (a commitar) | Documento novo: Parâmetros comerciais, Operação e tributos no pedido, total a receber e adiantamento da venda, alinhados com o front oficial |
| 30/12/2026 | (a commitar) | Título das listas de Pedidos e Vendas pelo `PageHeader` do kit, com o total. |
