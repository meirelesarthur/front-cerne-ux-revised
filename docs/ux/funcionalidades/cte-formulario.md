# CT-e: campo Operação e IBS/CBS

Atualizado em 29/12/2026 · Status: feito (portado do front oficial; portável) + lookup de demonstração (não portar:
`src/mocks/dev-api/handlers/budgetsDemo.ts`, rota `/fiscal-operations/options`)

Relacionados: [orcamento-de-venda.md](orcamento-de-venda.md) (mesmo lookup de Operações),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)

> Fonte: ajustes fiscais de 18 a 21/12/2026 (tela 17) e o front oficial (`src/pages/Fiscal/Cte/CreateOrUpdateCte.tsx`).

## Regras vigentes

- **Aviso da origem do IBS/CBS (29/12/2026, front oficial)**, na edição e no Resumo da emissão, pelo que está gravado
  (`ibs_cbs_origin`):
  - calculado pela empresa: "Calculado pelas regras da Operação e pelos parâmetros IBS/CBS da empresa.";
  - empresa em "Não": alerta de que o CT-e sai sem IBS/CBS, com "Abrir Parâmetros IBS/CBS"
    (`/cadastros-base/ibs-cbs-padrao`) para quem pode abrir; quem não pode vê a quem pedir;
  - digitado: "Digitado neste CT-e. Vale no lugar do cálculo da empresa.";
  - CT-e antigo, sem origem: nenhum aviso. A recusa do servidor ao salvar aparece no mesmo lugar.
- No CT-e novo não há aviso; a explicação do cálculo fica na dica da seção.
- Sem Operação, a recusa diz **"Selecione a operação."** ~~"Selecione a natureza da operação."~~ Substituída em
  29/12/2026 (front oficial).
- O campo se chama **"Operação"** (antes "Natureza da operação"), como no oficial (decisão "A", 20/12/2026).
- Lista **só Operações de frete** ativas (`GET /fiscal-operations/options?document=cte&is_active=true`; Tipo com a
  característica "Frete"), no formato **"{número} - {nome}"**. O uuid gravado em `natureza_id` continua o mesmo.
- Escolher a Operação **não** preenche mais os campos de IBS/CBS (o oficial tirou a cópia pela natureza); os campos
  mostram o que a pessoa digita ou o que está gravado.
- Nota da seção "Reforma Tributária (IBS/CBS)" com o **texto novo do oficial** ("Calculado ao salvar, pelas regras da
  Operação e pelos parâmetros IBS/CBS da empresa…"), em dica (ícone de ajuda) ao lado do título — refino de
  22/12/2026. O texto antigo ("Preenchidos pela natureza da operação…") descrevia a cópia que saiu e foi trocado.

## O que mudou

- 29/12/2026 (front oficial): `src/pages/Fiscal/Cte/CteIbsCbsNotice.tsx` (novo, sobre o `BlockNotice` do kit), usado em
  `CreateOrUpdateCte.tsx` e `CteEmissao/ResumoTab.tsx`; `ibs_cbs_origin` no tipo do CT-e; textos `ctes.cte.ibsCbsNotice`
  e `validation.naturezaRequired` nos 3 idiomas. Testes `CteIbsCbsNotice.test.tsx` (novo),
  `CreateOrUpdateCte.rtcNature.test.tsx` e `CteEmissao/ResumoTab.rtc.test.tsx`.
- `src/pages/Fiscal/Cte/CreateOrUpdateCte.tsx`: seletor com `listOperationOptionsPaginated`
  (`src/services/v2/Operations/operation-options-service.ts`), filtro `CTE_OPERATION_FILTER`, rótulo
  `mapCteOperationOption`; saiu `applyNatureRtc`/`getNatureOperation`.
- i18n `languageCtes` (3 idiomas): `natureza` = "Operação" / "Operation" / "Operación".
- Teste `CreateOrUpdateCte.rtcNature.test.tsx` atualizado para a regra nova.
- Demonstração: o lookup devolve as Operações do protótipo cujo Tipo é de frete: "8 - Frete de insumos" (entrada) e,
  desde o refino R3 (22/12/2026), "903 - Frete de grãos para terceiros" (saída, Tipo "Prestação de serviço de
  transporte", CFOP 5356/6356; detalhe em [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)).
- Refino de 22/12/2026: `rtcSectionHint` nos 3 idiomas com o texto do oficial; a nota virou `HintIcon` ao lado do
  título da seção.

## Como validar

1. Fiscal › CT-e › Lista de CTe › novo CT-e: o campo "Operação" lista "8 - Frete de insumos" (entrada) e
   "903 - Frete de grãos para terceiros" (saída, o CT-e que a fazenda emite) e nada além de frete — as duas Operações
   ativas com Tipo de frete na tela de Operações.
2. O ícone de ajuda ao lado de "Reforma Tributária (IBS/CBS)" mostra "Calculado ao salvar…".
3. Abrir um CT-e gravado: o aviso "IBS/CBS do CT-e" no alto da seção da Reforma e no Resumo da emissão (na demonstração,
   só depois de regenerar os schemas do mock; ver "A fazer").
4. Testes: `npx vitest run src/pages/Fiscal/Cte`.

## A fazer

- [x] Front (29/12/2026): aviso de origem do IBS/CBS do CT-e (`CteIbsCbsNotice` do oficial, 01-F).
- [ ] Front: rodar `node scripts/dev-mocks/extract-schemas.mjs`, para o mock sintético devolver `ibs_cbs_origin` e o
  aviso aparecer na demonstração.

**Pendências de decisão**

- Dados de demonstração: a única Operação de frete é "8 - Frete de insumos", de **entrada** (Tipo "Frete sobre
  compra"). O CT-e é emitido pela fazenda que presta o transporte (saída). O oficial não filtra direção no CT-e, então
  a lista está coerente com a regra; falta decidir se o protótipo de Operações deve ter uma Operação de frete de saída
  (ex.: prestação de serviço de transporte) para a demonstração.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 22/12/2026 | 651f0e7 | Campo "Operação" só com Operações de frete, "{número} - {nome}", sem cópia do IBS/CBS pela natureza |
| 22/12/2026 | (a preencher no commit) | Refino: nota da seção IBS/CBS com o texto novo do oficial, em dica |
| 22/12/2026 | (refino R3, a commitar) | Dados de demonstração: Operação de frete de saída "903 - Frete de grãos para terceiros" no cadastro; o CT-e a lista junto da "8 - Frete de insumos" |
| 22/12/2026 | (revisão visual das capturas, a commitar) | Formulário (`CreateOrUpdateCte.tsx`): três títulos de seção novos na grade ("Operação e ICMS", "Partes", "Carga"), no mesmo estilo do título da Reforma; chaves `form.operationSectionTitle`, `partiesSectionTitle` e `cargoSectionTitle` nos 3 idiomas e no tipo. |
| 29/12/2026 | (a commitar) | Como no front oficial: aviso da origem do IBS/CBS na edição e no Resumo da emissão, com o link para os Parâmetros IBS/CBS; "Selecione a operação." |
