# Menu por processo

Atualizado em 29/12/2026 · Status: em uso (nomes e posições iguais aos do front oficial)

Relacionados: [central-de-agrupador.md](central-de-agrupador.md) (clique no nome do grupo),
[busca-global.md](busca-global.md) (busca e apelidos)

## Regras vigentes

- **29/12/2026 — a regra do menu é o front oficial** (pedido do dono: "atualizar os nomes e posição das funcionalidades e
  menu do ux revised levando como regra o que aplicamos no front oficial"). Nome, módulo, grupo e ordem das telas são os
  do `menuLayout.ts` do oficial. Onde uma regra abaixo diz outra coisa, vale esta.
- **29/12/2026 — cadastro usado por mais de um módulo fica em Cadastros:** entram ali os grupos **Fiscais** (Operações,
  Tipos de Operação, Origem da mercadoria, Regras fiscais, Mensagens da nota) e **Financeiros** (antes em Financeiro ›
  Cadastros).
- **29/12/2026 — Estoque tem uma entrada só:** "Entrada de estoque" no lugar de Entrada por nota, Entrada de insumos e
  Devolução ([entrada-de-estoque.md](entrada-de-estoque.md)).
- **29/12/2026 — a linha-título "Parametrizações" recolhe e abre** (decisão do dono de 23/12 no oficial): começa fechada,
  fica aberta quando a tela atual está dentro dela e o navegador lembra a escolha.
- **29/12/2026 — saem do menu** (o endereço continua): Ordens de Serviço, Indexadores e Parâmetros gerais.
- **Só existe aqui:** Identidade visual (`cfg-idv`), em Configurações; o oficial ainda não tem a tela.

- **08/12/2026 — o menu é organizado por processo, não por tipo de tela** (pedido do dono). O cadastro que só serve a um
  processo fica junto do processo (ex.: cochos em Pecuária › Confinamento).
- **08/12/2026 — no máximo 3 níveis:** módulo, grupo, tela. Nenhum item do menu tem filhos. Antes, 45 telas estavam no
  4º nível.
- **Trilho (12):** Home, Favoritos, Dashboards, Cadastros, Comercial, Agricultura, Pecuária, Financeiro, Fiscal,
  Administrativo, Configurações, Relatórios. Saem do trilho Operacional, Gestão de Frota e Integrações (as telas foram
  para os módulos acima).
- **Dashboards e Relatórios não mudam** (fora de escopo). Home e Favoritos também seguem como estavam.
- **Endereços, permissões e favoritos não mudam.** A tela mantém o id e o endereço; só muda onde ela aparece.
- ~~Nomes das telas não mudam neste passo.~~ Substituída em 08/12/2026 (mesmo dia, pedido do dono): os nomes
  sugeridos foram aplicados.
- **08/12/2026 — nomes de tela curtos:** 80 telas mudam de nome no menu, as outras ficam como estavam. O nome não
  repete o que o grupo já diz (em Estoque: Saldo, Baixas, Correções), não usa barra nem abreviação com ponto. O
  nome antigo vira apelido na busca. O título dentro de cada tela não mudou.
- **Item que tinha filhos virou grupo** (Parametrizações de compra, Fábrica, Carregamento, Rastreabilidade,
  Transferências, Movimentações, Manejo, Reprodução, Confinamento). O clique no nome do grupo abre a central genérica
  com os cartões das telas.
- **Entradas repetidas saem do menu** (a tela continua no endereço): Rateio (redireciona para Categorias Financeiras),
  NFS-e recebidas (redireciona para os documentos recebidos), segunda entrada de DF-e no Estoque, Novo CT-e, Novo MDF-e
  e Contratar plano. Lista e motivo em `MENU_DROPPED_IDS`.
- ~~Regras de compra é um grupo à parte, logo abaixo de Compras.~~ Substituída em 09/12/2026 pela regra abaixo.
- **Parametrizações ficam dentro de Compras** (decisão do dono, 09/12/2026): o grupo Compras traz
  Solicitações, Cotações e Ordens de compra; depois uma linha-título "Parametrizações" e, abaixo dela, Fluxo, Faixas de
  cotação, Aprovadores e Alçadas. A linha-título ~~só separa (não abre nem fecha)~~ (substituída em 29/12/2026: recolhe e abre) e não conta como nível: o menu segue
  com no máximo 3 níveis. No arranjo, é o campo `sections` do grupo; a central do grupo mostra a mesma divisão e a
  busca mostra a trilha "Comercial › Compras › Parametrizações".
- **A Central de trabalho e compras sai do menu** (decisão do dono, 14/12/2026): Comercial › Compras deixa de ter a
  tela "Central" (`ope-central` em `MENU_DROPPED_IDS`). Apontamentos e Ordens de compra já têm entrada própria; o
  endereço `/operacional/central` continua existindo.
- **Nenhuma central repete ícone** (09/12/2026): dentro de um grupo, cada tela tem um ícone só dela. Quando o ícone
  do catálogo repetiria o de outra tela do grupo, o do menu vem de `MENU_ICON_OVERRIDES`; o catálogo não muda.
- **Nome que não cabe na linha (22/12/2026, refino R3):** a linha do item segue com 36px e uma linha só (regra do DS);
  o nome que não cabe termina em "…" e mostra o nome completo em tooltip à direita ao passar o mouse. O nome não muda
  (ex.: "Classificação do destinatário", em Fiscal › Tabelas da reforma). Nome que cabe não ganha tooltip.

## O que mudou

- **Arranjo:** `src/config/v2/menuLayout.ts` (novo) diz qual tela aparece em qual módulo e grupo, por id.
  `MENU_DROPPED_IDS` lista o que saiu do menu, com o motivo.
- **Catálogo:** `src/config/v2/navigationTree.ts` passa a exportar `catalogModules` (as telas, com as flags de
  protótipo, na organização antiga) e monta `menuModules` com `buildMenu`. Quem consome `menuModules` não mudou
  (trilho, menu lateral, trilha de navegação, busca, Home, permissões).
- **Nomes de tela:** 80 rótulos em `languageSidebar.ts` nos 3 idiomas (inglês e espanhol são tradução inicial). O
  rótulo `label` do catálogo segue com o nome antigo: o que a tela mostra é sempre o do idioma.
- **Rótulos:** módulos e grupos novos em `languageSidebar.ts` nos 3 idiomas; "Cadastros Base" vira "Cadastros" e
  "Gestão Fiscal" vira "Fiscal".
- **Descrições dos cartões:** 17 telas de Frota e Configurações ganharam descrição em `languageSidebarDescriptions.ts`
  nos 3 idiomas (agora ficam em grupo e aparecem na central).
- **Nome cortado (22/12/2026):** `src/components/Layout/SecondaryNav.tsx` — `NavLabel` mede se o rótulo cortou e só
  então liga o `Tooltip` do kit (posição à direita); vale para os itens do 2º nível e os filhos.
- **Tour guiado:** `src/components/GuidedTour/flows.ts` abre Configurações para Usuários e Perfil de Usuário, e Fiscal
  para Emissores.

| Módulo | Grupos |
| --- | --- |
| Cadastros | Estrutura, Produtos, Pessoas, Gerais, Fiscais, Financeiros |
| Comercial | Compras (com a linha-título Parametrizações), Vendas, Estoque, Fábrica de ração |
| Agricultura | Campo, Expedição, Carregamento, Rastreabilidade |
| Pecuária | Rebanho, Movimentações, Transferências, Manejo, Reprodução, Confinamento, Cadastros |
| Financeiro | Movimento, Conciliação, Planejamento |
| Fiscal | Documentos, Obrigações, Configuração, Tabelas da reforma (só com o protótipo fiscal) |
| Administrativo | Pessoal, Frota, Patrimônio, Documentos |
| Configurações | Empresa e acesso, Integrações, Exportação Domínio, Auditoria, Plataforma |

- **29/12/2026 — telas novas no menu:** Parâmetros comerciais (`ope-ven-par`), Entrada de estoque (`adm-est-entrada`),
  Parâmetros de cálculo IBS/CBS (`cad-fis-ibscbs`) e Implantação fiscal (`cfg-imp`).
- **29/12/2026 — linha-título recolhível:** `NavTitledSection` em `src/components/Layout/SecondaryNav.tsx`; a escolha
  fica no navegador (chave `gb-cerne:menu-sections`). Teste em `SecondaryNav.test.tsx`.
- **29/12/2026 — nomes trocados:** os do oficial, nos 3 idiomas; o nome antigo continua achando a tela na busca.

## Como validar

1. Abrir o sistema e conferir o trilho na ordem acima.
2. Abrir Pecuária › Manejo: 7 telas direto no grupo, sem submenu. Clicar no nome do grupo abre `/central/pec-manejo`.
3. Abrir `/frota/abastecimentos`: a trilha mostra Administrativo e o grupo Frota fica aberto.
4. Favoritar uma tela e conferir que o favorito continua abrindo.
5. Testes: `npx vitest run src/config/v2/menuLayout.test.ts src/config/v2/groupHub.test.ts`. O primeiro cobra que
   toda tela do catálogo tem lugar no arranjo ou motivo para sair, que nada se repete, que não há 4º nível nem
   endereço repetido e que nenhum item que virou grupo levava permissão que os filhos não têm.

## A fazer

- [ ] Front: telas do menu oficial que ainda não existem aqui: Primeiros passos, Central de configurações, Assinatura,
      Integrações GIA e Stripe, Solicitações de contratação, Catálogo comercial, Assinaturas e Trocas de plano. Só entram
      no menu quando a tela existir.
- [x] Front: nomes de tela curtos, sem barra e sem abreviação (08/12/2026).
- [x] Front: busca global sem depender de acento, plural e ordem das palavras, com apelidos (08/12/2026,
      [busca-global.md](busca-global.md)).
- [ ] Front: alinhar o título de cada tela ao nome novo do menu, onde fizer sentido.
- [ ] Front: revisar os nomes em inglês e espanhol.
- [ ] Front: decidir se o catálogo passa a ser escrito já na ordem do arranjo (hoje são duas camadas).
- [ ] Front oficial: avaliar o impacto antes de portar.
- [ ] Front: `findModuleByBaseSegment` resolve o módulo pelo começo do endereço; com telas de `/cadastros-base/*`
      em vários módulos, ele devolve o primeiro que casar. Só afeta endereço que não existe no menu.

Pendências de decisão:

- ~~Indexadores e Parâmetros Animais: nenhum outro cadastro usa.~~ Decidida em 23/12/2026 (front oficial): Indexadores
  sai do menu e Parâmetros Animais fica em Pecuária › Cadastros.
- ~~Central de trabalho e compras: segue como a tela "Central" de Comercial › Compras até o dono decidir o destino.~~
  Decidida em 14/12/2026: sai do menu.
- Frota como grupo de Administrativo (3 níveis) ou como módulo próprio (2 níveis, 13 no trilho).
- Nome do módulo Comercial; Vendas dentro de Comercial; Apontamentos em Agricultura › Campo.
- 14 nomes em que o sentido foi deduzido e o dono precisa confirmar: Entrada por nota (era Doc. Fiscal / Entrada, no
  Estoque), Classificação, Inventário, ABC, Animais entre lotes, Lote entre fazendas, Animal entre fazendas, Lote
  entre áreas, Lotes no módulo, Lotes na área, Material genético, Fases, Orçamento, Lançar eventos.

## Registro de edições

| Data | Commit | O que mudou |
| --- | --- | --- |
| 08/12/2026 | 81a5191 | Arranjo por processo aplicado: 8 módulos, 37 grupos, sem 4º nível. |
| 08/12/2026 | (este commit) | 80 nomes de tela curtos nos 3 idiomas; nome antigo vira apelido da busca. |
| 09/12/2026 | (este commit) | Conferência das 37 centrais de grupo na tela; descrição que faltava no cartão Cotações (3 idiomas). |
| 09/12/2026 | (este commit) | Ícone próprio para 23 telas que repetiam o ícone de outra na mesma central (`MENU_ICON_OVERRIDES` em `src/config/v2/menuLayout.ts`); o teste do arranjo cobra que nenhuma central repita ícone. |
| 09/12/2026 | (este commit) | Identidade visual (`cfg-idv`) entra em Configurações › Empresa e acesso, com descrição e apelidos de busca. |
| 09/12/2026 | (este commit) | Parametrizações de compra passam para dentro do grupo Compras, sob linha-título (`sections` em `menuLayout.ts`, `section` no item, `SecondaryNav.tsx`, `pages/GroupHub/index.tsx`, `menuSearch.ts`); o grupo Regras de compra deixa de existir (36 grupos). |
| 14/12/2026 | (este commit) | A tela "Central" (`ope-central`) sai de Comercial › Compras; vai para `MENU_DROPPED_IDS`. |
| 22/12/2026 | (commit do pacote P1 dos ajustes fiscais) | Com o protótipo fiscal: grupo novo Fiscal › Tabelas da reforma (`fis-reforma`, as oito tabelas OBFI5050 a OBFI5130; `cad-ref` em `MENU_DROPPED_IDS`) e Origem da mercadoria (`cad-fis-ori`) no fim de Fiscal › Configuração. Detalhe em [tabelas-da-reforma.md](tabelas-da-reforma.md) e [origem-da-mercadoria.md](origem-da-mercadoria.md). |
| 22/12/2026 | (refino R3, a commitar) | Nome de item que não cabe na linha de 36px mostra o nome completo em tooltip à direita (`NavLabel` em `SecondaryNav.tsx`); validar em 1280x800 passando o mouse em Fiscal › Tabelas da reforma › "Classificação do destinatário". |
| 29/12/2026 | (a commitar) | Menu igual ao front oficial: grupos Fiscais e Financeiros em Cadastros, Entrada de estoque única, linha-título recolhível, quatro telas novas e nomes do oficial. |
| 30/12/2026 | (a commitar) | Igual ao front oficial: "Exceções fiscais" (`cad-fis-exc`) vira "Regras fiscais" (`cad-fis-reg`) e "Tipos de Operação" ganha a maiúscula, nos mesmos lugares; "Documentos recebidos" aparece para quem vê DF-e, DF-e fiscal ou NFS-e; "Ordem de compra" também para quem solicita compra. |
