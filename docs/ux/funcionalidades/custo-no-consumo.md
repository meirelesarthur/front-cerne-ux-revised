# Custo no consumo: Requisição / Saída com centro de custo

Atualizado em 03/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`) + regra pura
`requisitionCostCenter` (portável)

Relacionados: [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) (destino por item, "quando
entra no custo" e o título a pagar com a parte de estoque à parte), [rateio-unico.md](rateio-unico.md) (C-18),
[centro-de-custo.md](centro-de-custo.md), [kit-fiscal.md](kit-fiscal.md) (C-16),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (item de armazém: "O custo
nasce na saída do estoque"), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F7)

> Fontes (fora deste repositório): Doc. 2 v1.6, ESP-34 (regras 4 a 6 e 10; aceite 3); fluxo F-13; decisão do dono de
> 02/12/2026 sobre o custo no consumo (DEC-006). O texto delas não é repetido aqui.

## Regras vigentes

**Protótipo, onda F7b (03/12/2026; ESP-34).** Sem a flag, a Requisição / Saída de produção, como está (o formulário já
pedia o centro de custo em cada item, sem o aviso e sem a mesma regra no simulador).

- **O item de estoque entra no custo quando sai**, no centro de custo informado na saída; a categoria do custo é a
  categoria financeira do produto (regra 5). Com o produto escolhido, embaixo do centro de custo do item aparece
  **"Entra no custo nesta saída"**, com a explicação na dica (PF7-31).
- **Toda saída pede o centro de custo em cada item** (regra 6; aceite 3). Ao salvar sem centro, o aviso de bloqueio do
  kit (C-16) aparece no topo: "Falta o centro de custo do item 1." (ou "… de N itens."), o próximo passo e **"Ir para
  o campo"**, que rola até o centro do primeiro item sem centro e põe o cursor nele. O aviso acompanha o preenchimento e
  some quando o último centro é informado (PF7-31).
- **A mesma regra no simulador:** a saída sem centro é recusada com a mesma frase (critério geral 11), pela regra pura
  `requisitionCostCenter`.
- **Centros oferecidos:** os da estrutura gerencial da fazenda ativa (os mesmos da C-18), pelo nome.
- **A compra não muda o título:** o título a pagar cobre o valor inteiro da nota; a parte dos itens de estoque fica fora
  do rateio e aparece à parte no título (regra 4; PF7-25, em
  [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md)).
- **Quem faz o quê:** criar a saída pede `requisitions_create`; o Contador e a Faturista não criam ("Acesso negado").
- **DRE, DRE Anual e Custo de Produção** (regras 7 a 9; aceites 1, 2, 4 e 5) ficam fora: relatórios não são tocados
  neste repositório.

### Premissas revisáveis (onda F7b)

| Código | Quem decide | Premissa | Onde mexe se mudar |
|---|---|---|---|
| PF7-31 | **Dono** | A saída sem centro é recusada antes de gravar, com a C-16 e "Ir para o campo"; a indicação "Entra no custo nesta saída" fica embaixo do centro do item, e a categoria do custo (a do produto) vai só na dica | `CreateRequisition.tsx` (`save`), `RequisitionItemsEditor.tsx`, `requisitionCostCenter.ts` |

## O que mudou

**Onde fica:** Administrativo › Estoque › Requisição / Saída — `/administrativo/requisicao/novo`. Nenhum item novo no
menu.

| Tela | O que a pessoa vê |
|---|---|
| Nova Requisição / Saída | Itens com armazém, produto e centro de custo; com o produto escolhido, "Entra no custo nesta saída" (dica) embaixo do centro; ao salvar sem centro, C-16 no topo com "Ir para o campo" |

- **Telas (não portar):** `src/pages/Administrativo/Requisition/CreateRequisition.tsx` (a regra roda antes de gravar; C-16
  no topo; o aviso acompanha os itens depois da primeira tentativa) e `RequisitionItemsEditor.tsx` (com a flag, armazéns,
  estoques e centros vêm do protótipo; o campo de centro tem `id` para o "Ir para o campo"; a indicação com
  `HintIcon`). Serviço do protótipo: `Requisition/prototype/requisitionPrototypeService.ts` (armazéns, estoques e os
  centros da fazenda ativa).
- **Kit:** `BlockNotice` (C-16) e `HintIcon`; nenhuma peça nova.
- **Regra pura (portável, com teste):** `src/utils/requisitionCostCenter.ts` (itens sem centro e a frase, com singular e
  plural) e `requisitionCostCenter.test.ts`.
- **Simulador (não portar):** `src/mocks/dev-api/handlers/requisitionsDemo.ts` (lista, detalhe, criação em lote com a
  recusa, exclusão; armazéns e estoques da Fazenda Santa Rita coerentes com as notas da F7a: o NPK 20-05-20 e a ureia
  no Depósito de insumos, óleos e graxa no Almoxarifado da oficina) e `requisitionsDemo.test.ts`.
- **Textos:** módulo `requisitions`, `requisition.form.costOnExit` (indicação, dica, as duas frases do bloqueio, o
  próximo passo e "Ir para o campo"), nos 3 idiomas e no tipo.

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `responsavel.fiscal@cerne-demo.test` (qualquer senha).

1. Administrativo › Estoque › Requisição / Saída › Novo; "Salvar" sem preencher: o aviso "Falta o centro de custo do
   item 1." no topo, com o próximo passo; "Ir para o campo" põe o cursor no centro de custo do item 1.
2. Armazém "DEP — Depósito de insumos", produto "FER-045 — Ureia 45%": embaixo do centro, "Entra no custo nesta saída"
   com a dica. Escolher "Soja — Santa Rita": o aviso some.
3. Com `contador@cerne-demo.test` ou `faturista@cerne-demo.test`: `/administrativo/requisicao/novo` mostra "Acesso
   negado".
4. Com `VITE_FISCAL_PROTOTYPE=false`: a tela de produção, sem o aviso e sem a indicação.

Testes: `npx vitest run src/utils/requisitionCostCenter.test.ts src/mocks/dev-api/handlers/requisitionsDemo.test.ts`
e `npx tsc --noEmit -p .`, verificados em 03/12/2026.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 px): passos 1 a 3. Na rodada final fiscal (03/12/2026): a
saída completa gravada no navegador (código 0005, com o responsável de quem gravou) e o passo 4 (flag desligada: a
validação do formulário de produção, sem o aviso no topo).

## A fazer

- [ ] **Backend:** recusar na API a saída sem centro, com a mesma frase (regra 10; aceite 3 na API); levar o custo da
  saída ao centro informado, na categoria financeira do produto (regra 5).
- [ ] **Backend e financeiro (fora deste repositório de UX):** DRE, DRE Anual e Custo de Produção com a regra única,
  cada item entrando uma vez (regras 7 a 9; aceites 1, 2, 4 e 5).
- [ ] **Front (frente do apontamento, DEC-003):** o mesmo centro obrigatório na saída pelo apontamento.
- [ ] **Front:** as outras saídas que levam custo (abastecimento, manutenção, transferência, sanitário), depois que o
  financeiro disser quais contam como consumo.

**Pendências de decisão:** PF7-31 (dono); quais saídas contam como consumo (financeiro, "Depende de" da ESP-34).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F7b fiscal) | Doc novo: Requisição / Saída com o centro de custo verificado antes de gravar (C-16 com "Ir para o campo"), a indicação "Entra no custo nesta saída" com dica, centros da fazenda ativa, a mesma recusa no simulador (`requisitionCostCenter`), Contador e Faturista sem criar; premissa PF7-31 |
| 03/12/2026 | (commit da rodada final fiscal) | Simulador (não portar): a saída gravada leva como responsável quem está usando, o mesmo nome que o formulário mostra (antes gravava sempre o usuário de dev; `requisitionsDemo.ts` com `currentDemoActor`); gravação completa e flag desligada conferidas no navegador |
