# Menu por processo

Atualizado em 08/12/2026 · Status: proposta (aplicada na branch `feat/menu-por-processo`, aguardando análise do dev e decisões do dono)

Relacionados: [central-de-agrupador.md](central-de-agrupador.md) (clique no nome do grupo)

## Regras vigentes

- **08/12/2026 — o menu é organizado por processo, não por tipo de tela** (pedido do dono). O cadastro que só serve a um
  processo fica junto do processo (ex.: cochos em Pecuária › Confinamento).
- **08/12/2026 — no máximo 3 níveis:** módulo, grupo, tela. Nenhum item do menu tem filhos. Antes, 45 telas estavam no
  4º nível.
- **Trilho (12):** Home, Favoritos, Dashboards, Cadastros, Comercial, Agricultura, Pecuária, Financeiro, Fiscal,
  Administrativo, Configurações, Relatórios. Saem do trilho Operacional, Gestão de Frota e Integrações (as telas foram
  para os módulos acima).
- **Dashboards e Relatórios não mudam** (fora de escopo). Home e Favoritos também seguem como estavam.
- **Endereços, permissões e favoritos não mudam.** A tela mantém o id e o endereço; só muda onde ela aparece.
- **Nomes das telas não mudam neste passo.** Mudam só os nomes de módulo e de grupo. As sugestões de nome de tela e a
  melhoria da busca global ficam para um passo seguinte.
- **Item que tinha filhos virou grupo** (Parametrizações de compra, Fábrica, Carregamento, Rastreabilidade,
  Transferências, Movimentações, Manejo, Reprodução, Confinamento). O clique no nome do grupo abre a central genérica
  com os cartões das telas.
- **Entradas repetidas saem do menu** (a tela continua no endereço): Rateio (redireciona para Categorias Financeiras),
  NFS-e recebidas (redireciona para os documentos recebidos), segunda entrada de DF-e no Estoque, Novo CT-e, Novo MDF-e
  e Contratar plano. Lista e motivo em `MENU_DROPPED_IDS`.

## O que mudou

- **Arranjo:** `src/config/v2/menuLayout.ts` (novo) diz qual tela aparece em qual módulo e grupo, por id.
  `MENU_DROPPED_IDS` lista o que saiu do menu, com o motivo.
- **Catálogo:** `src/config/v2/navigationTree.ts` passa a exportar `catalogModules` (as telas, com as flags de
  protótipo, na organização antiga) e monta `menuModules` com `buildMenu`. Quem consome `menuModules` não mudou
  (trilho, menu lateral, trilha de navegação, busca, Home, permissões).
- **Rótulos:** módulos e grupos novos em `languageSidebar.ts` nos 3 idiomas; "Cadastros Base" vira "Cadastros" e
  "Gestão Fiscal" vira "Fiscal".
- **Descrições dos cartões:** 17 telas de Frota e Configurações ganharam descrição em `languageSidebarDescriptions.ts`
  nos 3 idiomas (agora ficam em grupo e aparecem na central).
- **Tour guiado:** `src/components/GuidedTour/flows.ts` abre Configurações para Usuários e Perfil de Usuário, e Fiscal
  para Emissores.

| Módulo | Grupos |
| --- | --- |
| Cadastros | Estrutura, Produtos, Pessoas, Gerais |
| Comercial | Compras, Regras de compra, Vendas, Estoque, Fábrica de ração |
| Agricultura | Campo, Expedição, Carregamento, Rastreabilidade, Cadastros |
| Pecuária | Rebanho, Movimentações, Transferências, Manejo, Reprodução, Confinamento, Cadastros |
| Financeiro | Movimento, Conciliação, Planejamento, Cadastros |
| Fiscal | Documentos, Obrigações, Configuração |
| Administrativo | Pessoal, Frota, Patrimônio, Documentos |
| Configurações | Empresa e acesso, Integrações, Exportação Domínio, Auditoria, Plataforma |

## Como validar

1. Abrir o sistema e conferir o trilho na ordem acima.
2. Abrir Pecuária › Manejo: 7 telas direto no grupo, sem submenu. Clicar no nome do grupo abre `/central/pec-manejo`.
3. Abrir `/frota/abastecimentos`: a trilha mostra Administrativo e o grupo Frota fica aberto.
4. Favoritar uma tela e conferir que o favorito continua abrindo.
5. Testes: `npx vitest run src/config/v2/menuLayout.test.ts src/config/v2/groupHub.test.ts`. O primeiro cobra que
   toda tela do catálogo tem lugar no arranjo ou motivo para sair, que nada se repete, que não há 4º nível nem
   endereço repetido e que nenhum item que virou grupo levava permissão que os filhos não têm.

## A fazer

- [ ] Front: sugestões de nome de tela (nomes curtos, sem barra e sem abreviação).
- [ ] Front: busca global sem depender de acento, plural e ordem das palavras, com apelidos.
- [ ] Front: decidir se o catálogo passa a ser escrito já na ordem do arranjo (hoje são duas camadas).
- [ ] Front oficial: avaliar o impacto antes de portar.
- [ ] Front: `findModuleByBaseSegment` resolve o módulo pelo começo do endereço; com telas de `/cadastros-base/*`
      em vários módulos, ele devolve o primeiro que casar. Só afeta endereço que não existe no menu.

Pendências de decisão:

- Indexadores e Parâmetros Animais: nenhum outro cadastro usa. Seguem no menu (Financeiro › Cadastros e
  Pecuária › Cadastros) até o dono decidir se saem.
- Central de trabalho e compras: segue como a tela "Central" de Comercial › Compras até o dono decidir o destino.
- Frota como grupo de Administrativo (3 níveis) ou como módulo próprio (2 níveis, 13 no trilho).
- Nome do módulo Comercial; Vendas dentro de Comercial; Apontamentos em Agricultura › Campo.

## Registro de edições

| Data | Commit | O que mudou |
| --- | --- | --- |
| 08/12/2026 | (este commit) | Arranjo por processo aplicado: 8 módulos, 37 grupos, sem 4º nível. |
