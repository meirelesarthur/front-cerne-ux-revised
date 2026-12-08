# Painel de colunas (Personalizar grid)

Atualizado em 08/12/2026 · Status: feito

Relacionados: [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md)

## Regras vigentes

- **08/12/2026 (dono): o painel de colunas abre na lateral, igual aos Filtros.** O botão com o ícone de colunas e
  engrenagem, ao lado da busca, abre um painel lateral à direita (o mesmo `SidePanel` do kit, com o visual do painel
  de Filtros), no lugar do painel flutuante que se arrastava pela tela.
- O conteúdo não muda: configurações salvas, "Colunas visíveis" e "Colunas ocultas" lado a lado, e o rodapé fixo
  "Restaurar padrão · Cancelar · Aplicar".
- Fechar pelo X ou pelo Esc descarta o que não foi aplicado, como o "Cancelar".
- Vale para todas as listas que usam o painel (um componente só).

## O que mudou

- `src/components/GridSettings/GridSettingsFloatingPanel.tsx`: o casco passa a ser o botão (mesma moldura do
  "Filtros") e o `SidePanel` (tamanho `lg`, 640px). O nome do componente ficou o mesmo para não mexer nas telas.
- `src/components/ui/SidePanel.tsx` (kit): prop opcional `bodyFlush`, corpo sem margem e sem rolagem própria, para
  conteúdo que já traz rolagem e rodapé fixo (o `GridSettingsPanelBody`). Sem a prop, nada muda.

## Como validar

1. Abrir uma lista com o botão de colunas (ex.: `/administrativo/compras`).
2. Clicar no botão: o painel abre à direita, alinhado ao painel de Filtros, com o rodapé fixo.
3. Mover uma coluna para "Ocultas" e fechar pelo X: nada muda na lista. Repetir e clicar em "Aplicar": a coluna some.
4. Testes: `npx vitest run src/components/GridSettings src/components/ui/SidePanel` (32 passam).

## A fazer

—

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 08/12/2026 | (este commit) | Painel de colunas na lateral, igual aos Filtros; `SidePanel` com `bodyFlush` |
