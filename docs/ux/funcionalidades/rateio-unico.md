# Rateio único (C-18) nas telas de compra e financeiras (onda F2)

Atualizado em 03/12/2026 · Status: feito (peça do kit e regra, portáveis) + protótipo (não portar: telas atrás da
flag, mocks e serviços)

Relacionados: [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F2),
[kit-fiscal.md](kit-fiscal.md) (C-01, C-18 e o diálogo de gravação),
[categorias-financeiras.md](categorias-financeiras.md), [centro-de-custo.md](centro-de-custo.md),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (rateio da Ordem e da
Cotação)

> Fontes (fora deste repositório): Doc. 2 v1.6, C-18 (§6.3), ESP-30, ESP-31 (aceite 1), ESP-33 (aceite 5), F-13;
> decisões D-19, D-21, D-25. O texto delas não é repetido aqui.

## Regras vigentes

- **Uma peça só (C-18, `CostApportionment`, kit):** linhas com categoria financeira, centro de custo, valor e
  percentual; a pessoa digita um dos dois e o outro é calculado (ESP-30, regra 1). Total e diferença sempre à vista
  (`RemainingBalance`). "Custeio / Investimento" e a conta contábil vêm da categoria, em leitura (D-19, D-21);
  categoria sem conta mostra "Sem conta contábil" e o rateio segue (regra 4). Os centros ligados à categoria vêm
  primeiro na lista, marcados "(ligado à categoria)" (regra 4). Quem só consulta vê a mesma peça em leitura (regra 7).
- **Regra única de fechamento (`utils/apportionmentRules.ts`, portável):** ao menos uma linha; cada linha com
  categoria, centro e parte maior que zero; sem repetir categoria e centro; a soma fecha **100% e o total do
  documento** (tolerância só do arredondamento). O erro aponta a linha e a diferença ("Linha 2: escolha o centro de
  custo.", "O rateio soma 90% (diferença de 10%)."); nada é ajustado em silêncio (regras 2 e 10). Rateio ainda intocado
  (nenhuma categoria nem centro) mostra só o saldo, sem a recusa.
- **Origem por linha (C-01):** "Da Operação", "Do produto", "Do Serviço", "Do fornecedor", "Rateio padrão da
  categoria", "Do documento" (veio gravado na etapa anterior) e "Ajustado" (mudou nesta etapa; quem e quando na dica)
  — premissa PF2-1.
- **Rateio que nasce (premissa PF2-3; ESP-30, regra 5):** a categoria é a primeira que existir na ordem Operação →
  produto (ou Serviço) → fornecedor; o centro vem do produto ou do fornecedor, se for da fazenda do documento
  (PF2-4); sem ele, do **rateio padrão da categoria na fazenda** (várias linhas, com os percentuais dele); sem ele, do
  centro padrão da fazenda. A Operação nunca traz centro (D-25).
- **Contas a Pagar, Contas a Receber, Adiantamento e Mov. Caixa / Bancário:** com `FISCAL_PROTOTYPE`, a aba ou o bloco
  de rateio de cada tela vira a C-18 (ponte `pages/Financeiro/prototype/FinancialApportionment.tsx`), gravando **no
  mesmo campo do formulário** de hoje (o envio não muda). A conta contábil não se escolhe mais: o envio vai sem a
  conta e a API deriva da categoria (premissa PF2-5). Despesa usa categorias de despesa; Contas a Receber e entrada
  do Mov. Caixa, de receita (PF2-15). Título com baixa (Contas a Pagar) ou bloqueado (Contas a Receber) mostra a peça
  em leitura (regra 8).
- **Total que muda:** quando o valor do documento muda e os percentuais fecham 100%, os valores acompanham o total
  (o percentual é o que a pessoa decidiu) — premissa PF2-12. Fora disso, nada muda sozinho.
- **Contas a Pagar:** com a flag, o campo "Classificação" sai do cabeçalho (D-21; ESP-31, aceite 2): a classificação
  é a da categoria de cada linha. O formulário mantém o valor de sempre no envio (premissa PF2-11).
- **Ordem e Cotação:** o rateio da leva 2 (só item sem armazém e serviço, 100% por linha, ordenador de despesas na vez
  ajusta) passa a usar a C-18 com a flag: leitura com a conta real da categoria e a origem; editor com valor e
  percentual. Sem a flag fiscal, o painel de antes.
- **Nota de entrada, "Gerar financeiro" e título a pagar (ondas F7a e F7b, 03/12/2026):** a mesma peça, sem mudança
  nela, herdando o rateio da Ordem ("Do documento"): editável na nota e no "Gerar financeiro"; em leitura, com a conta
  da categoria, no título a pagar (ESP-30, aceites 1 e 2). Detalhe em
  [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) e
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).

## O que mudou

**Kit (portável):** `src/components/ui/CostApportionment.tsx` (C-18: edição, leitura, erro na linha, desabilitado,
carregando; `useApportionmentCheck`); `src/utils/apportionmentRules.ts` (`checkApportionment`, `apportionmentProblem`,
`withPercent`, `withValue`, `spreadByPercent`, `centersForCategory`, `bornApportionment`, `nextLine`, `sameLines`).
Textos em `fiscalKit.apportionment` (3 idiomas e tipo). C-01 (`ValueOrigin`) ganhou as origens do rateio.

**Ordem e Cotação:** `OrdensCompra/prototype/CostApportionmentPanel.tsx` — `CostApportionmentSection` e
`CostApportionmentDialog` compõem a C-18 com a flag (`toKitLines`/`fromKitLines` traduzem a linha da Ordem); o painel
antigo fica como `Legacy…` para a flag desligada. O simulador da Ordem (`purchaseOrdersDemo.ts`) faz o rateio nascer
pela regra comum (`bornApportionment`) e recusa o ajuste com a mesma frase da peça; produtos de demonstração ganharam
centro padrão (Diesel S10 e Rolamento 32212 → "Máquinas e oficina — Santa Rita").

**Telas financeiras (protótipo):** `pages/Financeiro/prototype/FinancialApportionment.tsx` (ponte comum);
`ContasAPagar/prototype/ExpenseKitApportionment.tsx`, `Incomes/prototype/IncomeKitApportionment.tsx`,
`Administrativo/Adiantamento/prototype/AdvanceKitApportionment.tsx`,
`MovCaixaBancario/prototype/MovementKitApportionment.tsx` (formulário completo e "Editar rateio"). As telas de
produção (`CreateOrUpdateExpense.tsx`, `CreateOrUpdateIncome.tsx`, `FinancialBlock.tsx`, `CreateOrUpdateMovimento.tsx`,
`EditRateioMovimento.tsx`) só escolhem a peça pela flag; sem ela, como antes.

**Simulador (não portar):** opções da C-18 em `managementStructureDemo.ts`
(`GET /prototype/management/categories/options?kind=` e `GET /prototype/cost-centers/options?farm_uuid=`).

## Como validar

1. `yarn dev` com `VITE_DEV_MOCKS=true` (ou o build de demonstração). **Ordem 0031**
   (`/administrativo/ordens-de-compra/ordens/0000d3e0-0000-4000-8000-000000000031`): o diesel nasce com
   "Combustíveis e lubrificantes" (da Operação), centro "Máquinas e oficina — Santa Rita" (do produto), conta
   "4.1.3.02.001 · Combustíveis e lubrificantes" e "Custeio" em leitura (ESP-33, aceite 5).
2. **Origem "Do produto" (ESP-30, aceite 4):** nova ordem avulsa na Santa Rita com a Operação "Compra de energia
   elétrica" (sem categoria padrão) e o item "Diesel S10": o rateio nasce com a categoria e o centro do produto e a
   origem "Do produto" (conferido pela regra; ver testes).
3. **Contas a Pagar** (`/financeiro/pagar/novo`): sem o campo "Classificação"; digite o valor e abra "Rateio": a linha
   acompanha o total; escolha "Insumos agrícolas": "Custeio", conta "4.1.1.01.004 · Outros insumos agrícolas", e os
   centros ligados (Soja e Milho) no topo da lista com "(ligado à categoria)"; uma soma de 90% mostra "O rateio soma
   90% (diferença de 10%)." O mesmo em Contas a Receber (categorias de receita), Adiantamento e Mov. Caixa.
4. Flag desligada (`VITE_FISCAL_PROTOTYPE=false`): as abas de rateio de antes e o painel antigo da Ordem.
5. Testes: `npx vitest run src/utils/apportionmentRules.test.ts src/components/ui/costApportionmentPieces.test.tsx
   src/mocks/dev-api/handlers/managementStructureDemo.test.ts src/pages/Administrativo/OrdensCompra`.

## A fazer

- [x] **Front (F7):** C-18 na nota de entrada e no "Gerar financeiro", herdada da Ordem (ESP-30, aceites 1 e 2: o
  60/40 da Ordem chega igual à nota e ao título) — nota na F7a, "Gerar financeiro" e título na F7b (03/12/2026).
- [ ] **Front (F6):** C-18 na NF-e.
- [ ] **Front:** a mesma frase da C-18 nas recusas dos formulários financeiros (hoje o esquema de cada formulário tem a
  sua mensagem de soma; a peça mostra a frase comum) — ESP-30, aceite 3, parcial.
- [ ] **Front:** Contas a Pagar com Modalidade "Direta" por Área — a coluna "Área" por linha não está na C-18 (o valor
  gravado é mantido); decidir se a área entra na peça ou sai da tela.
- [ ] **Front:** no título sem compra, nascer o rateio pelo rateio padrão da categoria na fazenda (F-13, alternativo).
- [ ] **Backend:** a mesma regra de fechamento na API em todos os fluxos (ESP-30, regra 2 e aceite 3); conta derivada
  da categoria quando o envio não traz (PF2-5); origem e autor do ajuste gravados por linha (regra 6).

**Pendências de decisão:** premissas PF2-1, PF2-3, PF2-4, PF2-5, PF2-11, PF2-12, PF2-15 (revisáveis; tabela em
[categorias-financeiras.md](categorias-financeiras.md)).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (commit da onda F2 fiscal) | Doc novo: peça única de rateio (C-18) no kit com a regra comum; Ordem e Cotação sobre a C-18; Contas a Pagar, Contas a Receber, Adiantamento e Mov. Caixa com a C-18 atrás da flag; "Classificação" fora do Contas a Pagar |
| 03/12/2026 | (commit da onda F7b fiscal) | A C-18, sem mudança na peça, também no "Gerar financeiro" da Ordem e no título a pagar em leitura (com a conta da categoria); item "Front (F7)" do "A fazer" marcado |
| 03/12/2026 | (commit da rodada final fiscal) | C-18 sem estourar em tela estreita: as caixas ficam numa linha que quebra, com larguras mínimas, no lugar da grade fixa (`src/components/ui/CostApportionment.tsx`); Adiantamento, Contas a Receber e Mov. Caixa conferidos no navegador |
