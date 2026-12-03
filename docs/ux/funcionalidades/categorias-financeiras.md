# Categorias Financeiras como eixo da classificação (onda F2)

Atualizado em 03/12/2026 · Status: protótipo (não portar) + feito (regras puras, portáveis)

Relacionados: [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F2),
[rateio-unico.md](rateio-unico.md) (C-18), [centro-de-custo.md](centro-de-custo.md),
[plano-de-contas.md](plano-de-contas.md) (a conta da categoria; telas do plano na F3), [kit-fiscal.md](kit-fiscal.md)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-28, ESP-31, ESP-04 (aceites 2 a 4), F-13; decisões D-19, D-21,
> D-27, Q-20, Q-21; Doc. 3 (esboço 0.2 do plano de contas, de onde vêm as contas de demonstração). O texto delas não é
> repetido aqui.

## Regras vigentes

- **Tela (T-28):** com `FISCAL_PROTOTYPE`, `/cadastros-base/categorias` (Cadastros Base › Financeiros) é a árvore
  plana por código, 25 por página (premissa PF2-9), com código, descrição, etiqueta "Padrão Cerne" ou "Personalizada",
  linha da DRE (ou "Fora do resultado"), linha do Custo de Produção, "Custeio / Investimento" e situação. Linha herdada
  da categoria-mãe aparece em tom suave, com "Herdada de …" na dica.
- **DRE (Q-20; ESP-31, regras 3 e 4):** toda categoria de lançamento tem linha da DRE ou a marca "Fora do resultado"; a
  filha herda a do pai e o detalhe mostra a linha em leitura com "Herdada de …". A categoria de lançamento sem as duas
  é **destacada** ("Sem linha da DRE") e tem filtro próprio na lista. As duas linhas aparecem pelo nome: "Linha da DRE"
  e "Linha do Custo de Produção".
- **Classificação (D-21):** "Custeio / Investimento" na categoria, com OPEX e CAPEX só na ajuda; quem usa a categoria
  herda (rateio, Operação, Serviço).
- **Conta contábil padrão (D-19):** no máximo uma por categoria analítica; é a que aparece em leitura nos rateios
  (C-18). Sem conta: "Sem conta contábil". Desde a F3, a escolha é entre as contas analíticas ativas do plano de
  contas da empresa (o plano inteiro), e o plano mostra em leitura as categorias ligadas a cada conta
  ([plano-de-contas.md](plano-de-contas.md)).
- **Centros vinculados (ESP-31, regra 5):** editados só aqui (no centro de custo aparecem em leitura); só a analítica
  recebe vínculo.
- **Rateio padrão por fazenda (regra 7):** aba "Rateio padrão" da categoria, por fazenda: centro, hectares (opcional) e
  percentual; "Calcular pelos hectares" reparte pela área (PF2-14); a soma fecha 100%, na tela e no simulador, com a
  mesma frase. É o que o rateio usa quando o documento não traz centro (ver [rateio-unico.md](rateio-unico.md)).
- **"Rateios / Categorias" (`cad-est-rat`, Estrutura):** o item fica no menu e abre esta lista; a linha clicada abre
  direto a aba "Rateio padrão" (premissa PF2-10). Ninguém procura o rateio padrão em outro menu.
- **Catálogo (regra 6; premissa PF2-2):** categoria "Padrão Cerne" não muda a definição (descrição, tipo,
  classificação, linhas); os centros vinculados, a conta e o rateio padrão são da empresa e mudam em qualquer
  analítica. A sintética do catálogo não tem "Editar".
- **Tipo (Q-21):** fica, com a ajuda dizendo em que telas a categoria aparece (Despesa, Receita ou as duas). ~~"Gera
  obrigação ou direito"~~ sai da tela (Q-21).
- **Criar:** só descendente de uma sintética ("Nova descendente"), nascendo com o tipo, a classificação e os centros
  do pai (regra 10); descrição única na empresa (sem acento e sem caixa).
- **Desativar e excluir (T-28):** categoria em uso só desativa (o diálogo diz em quantos lugares é usada); a
  Personalizada sem uso pode ser excluída; a do catálogo, não.
- **Leitura e histórico:** o detalhe abre em leitura com "Editar" só para quem pode (o Contador só consulta). Salvar
  passa pelo diálogo com o impacto (C-03: Operações, Serviços e produtos com a categoria padrão; títulos já lançados
  continuam como estão), a vigência (C-15) e o motivo, opcional fora do fiscal (ESP-04, regra 2; premissa PF2-6). A
  aba "Histórico" (C-04) mostra antes, depois, autor, data, vigência e motivo.
- **Onde é usada (regra 9):** Operações, Serviços e produtos com a categoria padrão e a contagem de títulos.

### Premissas revisáveis da onda F2

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| PF2-1 | O C-01 ganhou as origens do rateio: "Do Serviço", "Do fornecedor", "Rateio padrão da categoria" e "Ajustado" (a ESP-30, regra 5, pede a origem por linha com o fornecedor e a categoria, que não estão na lista da ESP-01, regra 5) | `fiscalKit.ts`, `languageFiscalKit.ts` |
| PF2-2 | Categoria "Padrão Cerne": a definição não muda; centros vinculados, conta e rateio padrão são do contratante e mudam em qualquer analítica | `managementStructureDemo.ts`, `CategoriaDetail.tsx` |
| PF2-3 | Rateio que nasce: categoria pela ordem Operação → produto/Serviço → fornecedor; centro do produto/fornecedor; sem ele, o rateio padrão da categoria na fazenda; sem ele, o centro padrão da fazenda; a linha leva a origem da categoria (ou "Rateio padrão da categoria") | `bornApportionment` |
| PF2-4 | O centro padrão do produto só vale quando é ligado à fazenda do documento | `purchaseOrdersDemo.ts` |
| PF2-5 | Nas telas financeiras, a conta não é escolhida: o envio vai sem conta e a API deriva da categoria (D-19) | pontes `*KitApportionment.tsx` |
| PF2-6 | Categorias e centros gravam com vigência (C-15) e motivo opcional (não são parâmetro fiscal, ESP-04, regra 2) | `ChangeSaveDialog`, `changeLogRules` |
| PF2-7 | Modelo por atividade: um centro por atividade ("Agricultura — <fazenda>", "Pecuária — …", "Administração — …") debaixo do nível do catálogo; a pecuária recebe apontamento; o primeiro vira o centro padrão da fazenda que não tinha | `activityModel`, `managementStructureDemo.ts` |
| PF2-8 | Centro analítico do contratante liga a ao menos uma fazenda | `centerProblems` |
| PF2-9 | Lista de categorias e de centros em árvore plana por código, 25 por página (o formato da lista de produção) | `CategoriasList.tsx`, `CentrosCustoList.tsx` |
| PF2-10 | "Rateios / Categorias" abre a lista de categorias e a linha abre a aba "Rateio padrão" (não há uma categoria escolhida de antemão) | `router/index.tsx`, `CategoriasList.tsx` |
| PF2-11 | Contas a Pagar sem o campo "Classificação" (a da categoria de cada linha vale); o envio mantém o valor de sempre | `CreateOrUpdateExpense.tsx` |
| PF2-12 | Valor do documento que muda: com os percentuais fechando 100%, os valores do rateio acompanham | `FinancialApportionment.tsx` |
| PF2-13 | Linhas gravadas aparecem como "Do documento" até a pessoa mexer; a que muda vira "Ajustado" | `FinancialApportionment.tsx` |
| PF2-14 | Hectares do rateio padrão são opcionais; "Calcular pelos hectares" preenche os percentuais (a última linha leva a sobra) | `percentsFromHectares` |
| PF2-15 | Contas a Receber e entrada do Mov. Caixa usam categorias de receita; o resto, de despesa | pontes `*KitApportionment.tsx` |
| PF2-16 | Fazenda de demonstração "Água Limpa", sem centro, só na estrutura gerencial (para o modelo por atividade) | `managementStructureDemo.ts` |

## O que mudou

**Telas (protótipo, `src/pages/CadastrosBase/Categorias/prototype/`):** `CategoriasList.tsx` (lista com filtro "Sem
linha da DRE", ações Ver, Nova descendente, Desativar/Ativar, Excluir), `CategoriaDetail.tsx` (abas Dados, Centros
vinculados, Rateio padrão, Onde é usada, Histórico; leitura, edição e nova descendente), `DefaultSplitTab.tsx`
(rateio padrão em leitura e edição). Peças do kit: `PageHeader`, `ListToolbar`, `SegmentedControl`, `Badge`,
`StatusTag`, `HintIcon`, `GlossaryLink`, `DetailGrid` (ganhou `hint`), `SimpleTable`, `RepeaterList`,
`RemainingBalance`, `ToggleRow`, `ChangeSaveDialog` (novo), `ChangeHistory`, `ProportionalConfirmDialog`.

**Comuns do protótipo (`src/pages/Fiscal/prototype/`):** `managementStructureService.ts` (chamadas e tipos),
`RecordHistory.tsx` (aba Histórico), `RecordRemoval.tsx` (desativar, ativar, excluir).

**Rotas (`router/index.tsx`):** com a flag, `/cadastros-base/categorias`, `/novo` e `/:uuid` abrem as telas do
protótipo; `/cadastros-base/rateios-categorias/*` redireciona para `/cadastros-base/categorias?aba=rateio`. Sem a flag,
as de produção.

**Regras puras (portáveis):** `src/utils/financialCategoryRules.ts` (`dreOf`, `costLineOf`, `needsDreAttention`,
`canReceiveLinks`, `canEditDefinition`, `removalMode`, `inheritFromParent`, `percentsFromHectares`,
`checkDefaultShares`, `categoryProblems` e as mensagens).

**Simulador (não portar):** `src/mocks/dev-api/handlers/managementStructureDemo.ts` — árvore a partir das categorias
de `fiscalOperationsDemo.ts` (mesmos uuids) mais as receitas, uma Personalizada ("Análises de solo") e uma sem linha da
DRE ("Despesas diversas"); contas do plano de contas da empresa, lidas de `chartOfAccountsDemo.ts` desde a F3 (antes,
um recorte do esboço 0.2), que recebe daqui as categorias ligadas a cada conta (`registerDemoAccountLinks`); rateio
padrão de "Insumos agrícolas" (Santa Rita por hectares; Boa
Vista) e de "Fretes"; histórico inicial; grava no registro de alterações. `fiscalOperationsDemo.ts` ganhou
`registerDemoFinancialCategory` e `demoOperationsUsingCategory`; `serviceTypesDemo.ts`, `demoServicesUsingCategory`;
`changeLogDemo.ts`, `seedDemoChanges`. As opções de categoria da Operação e do Serviço passam a vir daqui com a flag.

**Textos:** módulo novo `managementStructure` (`languageManagementStructure.ts` nos 3 idiomas, tipo
`module-management-structure`, registrado nos 3 índices e em `@types/language/index.d.ts`).

## Como validar

1. `yarn dev` com `VITE_DEV_MOCKS=true`. Cadastros Base › Financeiros › Categorias Financeiras: "Sem linha da DRE" filtra
   "Despesas diversas"; "Insumos agrícolas" abre em leitura com a linha da DRE "Herdada de Custos de produção" e a conta
   "4.1.1.01.004".
2. Estrutura › Rateios / Categorias: abre a lista; clique em "Insumos agrícolas" → aba "Rateio padrão" (Santa Rita
   1.200 ha / 600 ha). "Editar": troque os hectares do Milho para 800 e "Calcular pelos hectares" (60/40); uma soma de
   90% mostra a recusa; "Salvar" abre o impacto (3 Operações, 10 produtos, 14 títulos), a vigência e o motivo; a aba
   "Histórico" mostra a gravação.
3. "Combustíveis e lubrificantes" (Padrão Cerne): "Editar" deixa a definição em leitura e muda só conta, centros e rateio.
4. Entre com `contador@cerne-demo.test`: sem "Editar" e sem ações de alterar.
5. Flag desligada: a lista e o formulário de produção; `/cadastros-base/rateios-categorias` volta a abrir a tela antiga.
6. Testes: `npx vitest run src/utils/financialCategoryRules.test.ts src/mocks/dev-api/handlers/managementStructureDemo.test.ts`.

Conferido no navegador em 02/12/2026 (flag ligada): lista e filtro, detalhe em leitura, "Rateios / Categorias"
abrindo a aba, edição do rateio padrão com recusa e cálculo por hectares, diálogo de gravação, histórico, Contador em
leitura. A flag desligada foi conferida só pelo código.

## A fazer

- [ ] **Backend:** linha da DRE ou "fora do resultado" em toda categoria de lançamento do catálogo (revisar as 42 sem
  linha, com o financeiro); conta padrão por categoria (D-19); rateio padrão por fazenda na categoria; vínculo com
  centros só na categoria; retirar "Gera obrigação ou direito" do banco se o não uso se confirmar (Q-21).
- [x] **Front (F3):** conta da categoria escolhida no plano de contas do contratante (03/12/2026; antes, recorte do
  esboço 0.2).
- [ ] **Produto:** confirmar as premissas PF2-1 a PF2-16.

**Pendências de decisão:** premissas acima (revisáveis); D-14 (lugar da estrutura gerencial no menu, que segue
congelado).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (commit da onda F2 fiscal) | Doc novo: Categorias Financeiras do protótipo (árvore, DRE ou "fora do resultado", Custeio / Investimento, conta, centros, rateio padrão por fazenda, catálogo, histórico e impacto), "Rateios / Categorias" abrindo a aba, premissas PF2-1 a PF2-16 |
| 03/12/2026 | (commit da onda F3 fiscal) | A conta da categoria passa a vir do plano de contas inteiro da empresa (onda F3), com as categorias ligadas em leitura no plano; caixa da F3 marcada em "A fazer" |
