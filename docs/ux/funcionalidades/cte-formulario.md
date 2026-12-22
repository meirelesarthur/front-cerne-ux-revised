# CT-e: campo Operação

Atualizado em 22/12/2026 · Status: feito (portado do front oficial; portável) + lookup de demonstração (não portar:
`src/mocks/dev-api/handlers/budgetsDemo.ts`, rota `/fiscal-operations/options`)

Relacionados: [orcamento-de-venda.md](orcamento-de-venda.md) (mesmo lookup de Operações),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)

> Fonte: ajustes fiscais de 18 a 21/12/2026 (tela 17) e o front oficial (`src/pages/Fiscal/Cte/CreateOrUpdateCte.tsx`).

## Regras vigentes

- O campo se chama **"Operação"** (antes "Natureza da operação"), como no oficial (decisão "A", 20/12/2026).
- Lista **só Operações de frete** ativas (`GET /fiscal-operations/options?document=cte&is_active=true`; Tipo com a
  característica "Frete"), no formato **"{número} - {nome}"**. O uuid gravado em `natureza_id` continua o mesmo.
- Escolher a Operação **não** preenche mais os campos de IBS/CBS (o oficial tirou a cópia pela natureza); os campos
  mostram o que a pessoa digita ou o que está gravado.

## O que mudou

- `src/pages/Fiscal/Cte/CreateOrUpdateCte.tsx`: seletor com `listOperationOptionsPaginated`
  (`src/services/v2/Operations/operation-options-service.ts`), filtro `CTE_OPERATION_FILTER`, rótulo
  `mapCteOperationOption`; saiu `applyNatureRtc`/`getNatureOperation`.
- i18n `languageCtes` (3 idiomas): `natureza` = "Operação" / "Operation" / "Operación".
- Teste `CreateOrUpdateCte.rtcNature.test.tsx` atualizado para a regra nova.
- Demonstração: o lookup devolve as Operações do protótipo cujo Tipo é de frete (ex.: "8 - Frete de insumos").

## Como validar

1. Fiscal › CT-e › Lista de CTe › novo CT-e: o campo "Operação" lista "8 - Frete de insumos" e nada além de frete.
2. Testes: `npx vitest run src/pages/Fiscal/Cte`.

## A fazer

- [ ] Front: aviso de origem do IBS/CBS do CT-e (`CteIbsCbsNotice` do oficial, 01-F), fora destes ajustes.

**Pendências de decisão** — —

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 22/12/2026 | (a preencher no commit) | Campo "Operação" só com Operações de frete, "{número} - {nome}", sem cópia do IBS/CBS pela natureza |
