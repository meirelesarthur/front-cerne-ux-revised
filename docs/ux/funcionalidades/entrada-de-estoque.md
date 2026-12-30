# Entrada de estoque

Atualizado em 29/12/2026 · Status: feito (porte do front oficial; o mock não portar)

Relacionados: [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md),
[menu-por-processo.md](menu-por-processo.md)

## Regras vigentes

- **29/12/2026 — uma lista só para tudo que entra no estoque**, como no front oficial (pedido do dono de levar as
  novidades do oficial). Três tipos: **Com nota**, **Sem nota** e **Devolução interna ao estoque**.
- "Nova entrada" pergunta "Que entrada você vai lançar?" e leva à tela que já existia de cada tipo. As telas de lançar e
  de abrir não mudaram de endereço.
- Cada pessoa só vê os tipos que pode consultar e só lança os que pode criar.
- Os endereços das três listas antigas levam à lista única, já filtrada pelo tipo, sem perder os filtros do link.
- Devolver uma compra ao fornecedor não é entrada de estoque: a pergunta avisa onde fazer isso.

## O que mudou

- **Lista** `src/pages/Administrativo/EntradaEstoque/index.tsx` (`/administrativo/entrada-estoque`): tipo, busca, período
  e paginação. Kit: `PageHeader`, `ListToolbar`, `SegmentedControl`, `SimpleTable`, `Badge`, `BlockNotice`.
- **Escolha do tipo** `EntradaEstoqueNova.tsx` (`/administrativo/entrada-estoque/novo`).
- **Regras dos tipos** `stockEntryTypes.ts`; **serviço e tipos** `src/services/v2/StockEntries/` e
  `src/@types/v2/StockEntries/`; textos `inputEntries.stockEntry` nos 3 idiomas.
- **Rotas** em `src/router/index.tsx` (`RedirectStockEntryList` para as listas antigas).
- **Menu:** `adm-est-entrada` em Comercial › Estoque; os três itens antigos saem.
- **Simulador (não portar):** `src/mocks/dev-api/handlers/stockEntriesDemo.ts` junta as três listas fictícias.

## Como validar

1. Comercial › Estoque › Entrada de estoque: a lista abre em "Todos".
2. Trocar o tipo e conferir que o endereço muda (`?tipo=`). Abrir uma linha de cada tipo.
3. "Nova entrada": os três cartões levam à tela certa.
4. Abrir `/administrativo/entrada-insumos`: cai na lista única em "Sem nota".
5. Testes: `npx vitest run src/pages/Administrativo/EntradaEstoque`.

## A fazer

—

## Registro de edições

| Data | Commit | O que mudou |
| --- | --- | --- |
| 29/12/2026 | (a commitar) | Lista única e escolha do tipo, portadas do front oficial. |
