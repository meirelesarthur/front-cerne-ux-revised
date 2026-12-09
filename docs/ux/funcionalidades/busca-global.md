# Busca global do cabeçalho

Atualizado em 08/12/2026 · Status: proposta (aplicada na branch `feat/menu-por-processo`, aguardando análise do dev)

Relacionados: [menu-por-processo.md](menu-por-processo.md) (arranjo e nomes das telas)

## Regras vigentes

- **08/12/2026 — a pessoa acha a tela do jeito que escreve** (pedido do dono): sem acento, no singular ou no plural,
  com as palavras em qualquer ordem e pelo começo da palavra. Palavras de ligação ("de", "e", "entre") não contam.
  Maiúscula e minúscula já não faziam diferença.
- **Apelidos:** cada tela pode ter outras palavras que levam a ela (ex.: "boleto" leva a Contas a Pagar, "chuva" a
  Pluviometria). Ficam em `languageSidebarAliases.ts`, por idioma. O apelido não aparece no resultado.
- **Nome antigo vira apelido:** toda tela renomeada em 08/12/2026 guarda o nome anterior como apelido.
- **Ordem dos resultados:** telas e grupos do menu antes de dashboards e relatórios. Dentro de cada faixa, consulta
  igual ao nome inteiro vem primeiro, depois apelido inteiro, depois quem casa por palavra do nome, do apelido, do
  grupo e do módulo, nessa ordem de peso. Empate segue a ordem do menu.
- **Grupo também é resultado** e abre a central do grupo. Um endereço aparece uma vez só. Continuam 8 resultados.
- Só são buscadas as telas que a pessoa tem permissão de ver (o índice sai do menu já filtrado).

## O que mudou

- `src/components/HeaderSearch/menuSearch.ts` (novo, sem React): `normalizeSearchText`, `stemSearchWord`,
  `buildMenuSearchIndex`, `rankMenuSearch` e `matchesSearchQuery` (realce).
- `src/components/HeaderSearch/HeaderSearchResults.tsx`: `filterHeaderSearchResults` usa `rankMenuSearch`; o realce
  marca a palavra inteira do nome que casou, mesmo quando a pessoa digitou sem acento.
- `src/hooks/useHeaderSearchIndex.ts`: monta o índice com `buildMenuSearchIndex` (telas, grupos e apelidos).
- `src/constants/languages/language{PtBr,EnUs,EsEs}/languageSidebarAliases.ts` (novos) e o campo `aliases` em
  `src/@types/language/sidebar.d.ts`.

## Como validar

1. No campo de busca do cabeçalho, digitar `solicitacao`, `ordem compras`, `nota fiscal`, `boleto`, `gado`, `chuva`,
   `almoxarifado`, `trator`. Cada uma traz a tela certa em primeiro lugar.
2. Digitar `estoque`: o grupo Estoque vem primeiro, depois as telas dele; relatórios de estoque ficam por último.
3. Digitar o nome antigo de uma tela renomeada (ex.: `perfil de usuario`): acha Perfis.
4. Testes: `npx vitest run src/components/HeaderSearch` (consultas de aceite sobre o menu real em português).

## A fazer

- [ ] Produto: revisar e ampliar a lista de apelidos com palavras que os clientes usam.
- [ ] Front: revisar os apelidos em inglês e espanhol (tradução inicial).
- [ ] Front: o radical de plural segue regras do português; avaliar se inglês e espanhol pedem regra própria.
- [ ] Front oficial: os dois arquivos da busca são iguais aos deste front; avaliar o porte.

Pendências de decisão: —

## Registro de edições

| Data | Commit | O que mudou |
| --- | --- | --- |
| 08/12/2026 | (este commit) | Busca sem acento, plural e ordem; apelidos; ordenação; grupo como resultado. |
