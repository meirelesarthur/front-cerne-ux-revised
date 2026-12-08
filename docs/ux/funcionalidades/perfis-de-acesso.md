# Perfis de acesso por função (Perfil de Usuário)

Atualizado em 07/12/2026 · Status: protótipo (não portar)

Relacionados: [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F10),
[historico-de-alteracoes.md](historico-de-alteracoes.md), [kit-fiscal.md](kit-fiscal.md) (`ChangeSaveDialog` sem
vigência), [emissores.md](emissores.md) e [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (modo
leitura)

> Protótipo da onda F10 da fila fiscal (T-19, ESP-05). Com `FISCAL_PROTOTYPE`, os caminhos de sempre do Perfil de
> Usuário (`/cadastros-base/perfil`, `/novo` e `/:id`, Cadastros Base › Pessoas) abrem as telas novas; sem a flag, a
> tela de produção continua igual. Dados em memória (recarregar a página volta ao início). Fonte: Doc. 2 versão 1.6.

## Regras vigentes

- **03/12/2026 — Perfil nasce de um modelo (regra 1):** os 9 modelos da T-19 (Administrador, Responsável fiscal,
  Faturista, Comprador, Almoxarife, Financeiro, Apontador, Gerente e Contador em consulta) são "Padrão Cerne": o
  cliente não altera, cria uma cópia. "Novo perfil" pede o modelo mais parecido.
- **03/12/2026 — Tarefas por área, com nível (regra 2):** Fiscal, Compras, Estoque, Financeiro, Campo, Cadastros e
  Administração; cada tarefa tem o nível ver, operar, configurar ou aprovar e um conjunto fixo de permissões técnicas.
  Marcar a tarefa marca o conjunto; marcar uma tarefa da área marca o "ver" dela; desmarcar o "ver" desmarca a área.
  "Ver" só tem ações de leitura (regra 4, critério geral 5).
- **03/12/2026 — Resumo em linguagem simples (regra 3):** ao lado das tarefas, "Pode" e "Não pode", gerado do que está
  marcado; na lista, o resumo em até duas linhas (o texto inteiro na dica do campo e no detalhe).
- **03/12/2026 — Modo avançado:** mostra a árvore de permissões técnicas (`PermissionTreeSelector`) para ajuste fino;
  a tarefa com só parte do conjunto aparece "Em parte".
- **03/12/2026 — Comparar perfis:** dois perfis lado a lado, tarefa a tarefa (Sim, Em parte, Não), com "Só as
  diferenças".
- **03/12/2026 — Quem concede não dá o que não tem; o último administrador ativo não sai (regra 6, aceite 4):** a
  tela e o simulador recusam com a mesma frase ("É o último administrador ativo. Dê o perfil de administrador a outra
  pessoa antes."). Administrador = o perfil que cuida de usuários e perfis; administrador inativo não conta.
- **03/12/2026 — Toda gravação de perfil vai para o histórico (regra 8):** área "Perfil de acesso" do histórico geral,
  com o estado de cada tarefa; restaurar uma versão pelo histórico grava uma versão nova.
- **03/12/2026 — Quem só consulta:** abre a lista e o detalhe em leitura, sem "Novo perfil", "Criar cópia",
  "Salvar" nem "Trocar perfil" (a coluna de ações some).
- **04/12/2026 — Faturista cancela e corrige a NF-e (decisão do dono, presunção 14):** a tarefa Fiscal de operar se
  chama "Emitir, corrigir e cancelar notas" e traz `nfe_edit`, que agora libera cancelar e carta de correção na NF-e
  autorizada (antes pediam `issue_edit`, só do Responsável fiscal; ver [nfe-emissao.md](nfe-emissao.md), PF6-1). O
  modelo Faturista já tinha `nfe_edit`: não ganhou permissão nova; a inutilização segue com `issue_edit`.
- **07/12/2026 — "Alterar tributação na nota" é permissão própria (decisão do dono):** tarefa nova da área Fiscal,
  nível operar, com a permissão `nfe_tax_edit`. Dos modelos Padrão Cerne, só o **Responsável fiscal** tem (o
  Administrador tem todas as tarefas). O Faturista emite, corrige e cancela a nota, mas não ajusta a tributação de um
  item. ~~Alterar a tributação na nota pedia `natop_edit`, a permissão de alterar Operações (PF6-2).~~ Substituída em
  07/12/2026: quem ajusta um item não precisa poder alterar a Operação (o uso na tela da NF-e está em
  [nfe-emissao.md](nfe-emissao.md)).
- **07/12/2026 — Cancelar a devolução pede `nfe_edit` (decisão do dono):** a mesma do cancelamento da NF-e; vem na
  tarefa "Emitir, corrigir e cancelar notas" (ver
  [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md)).
- **07/12/2026 — Ficha do perfil com cabeçalho e abas (decisão do dono):** o padrão da ficha do Produto. No
  cabeçalho, o nome, a origem ("Padrão Cerne" ou "Perfil da empresa" e o modelo), quantas pessoas usam, quantas
  tarefas estão marcadas e as ações (Comparar perfis, Criar cópia, Cancelar ou Voltar, Salvar ou Criar perfil). Abas
  Tarefas · Pessoas · Histórico: Pessoas só aparece quando alguém usa o perfil e Histórico só nos perfis da empresa
  (o modelo Padrão Cerne não é alterado, não tem o que mostrar). A recusa ao salvar aparece na aba Tarefas, que mostra
  o contador de erros. ~~As abas usavam `QueueTabs` (peça de fila) e as ações ficavam no rodapé.~~ Substituída em
  07/12/2026.

### Premissas (revisáveis; quem decide entre parênteses)

- **PF10-6 (produto, UT-05):** a correspondência tarefa → permissões é de demonstração, por recurso e ação do catálogo
  (`permissionsCatalog.json`); a de verdade é da UT-05.
- **PF10-7 (produto):** trocar o perfil de uma pessoa aqui não muda o login de demonstração dela (que segue
  `dev-demo-profiles.ts`), e a troca de perfil de pessoa ainda não entra no histórico geral.
- **PF10-8 (produto):** perfil não tem vigência futura: vale na hora (o diálogo de salvar não pergunta "Vale a partir
  de").
- **PF10-10 (produto):** a permissão do histórico (`recent-activities_view`, PF10-1) vem com a tarefa "Consultar
  notas, Operações, regras fiscais e o histórico" (Fiscal, ver) e não com "ver" da Administração; assim nenhum modelo
  nasce com tarefa "Em parte".
- **PF10-11 (produto e backend, 07/12/2026):** a permissão `nfe_tax_edit` entrou em `permissionsCatalog.json` (lista
  de nomes que o front conhece) para a tarefa existir; a API ainda não tem essa permissão. Sem `FISCAL_PROTOTYPE`
  nenhuma tela a consulta.
- **PF10-12 (produto, 07/12/2026):** o cabeçalho da ficha não mostra "Última alteração": o simulador não devolve a
  data e o autor da última gravação do perfil (estão só na aba Histórico).

## O que mudou

### Telas (protótipo, não portar)

- **Lista** (`ProfilesListPage.tsx`): `PageHeader` com a contagem; `ListToolbar` (busca, "Comparar perfis" e "Novo
  perfil"); `SimpleTable` com nome, origem (Padrão Cerne, o modelo da cópia ou personalizado), pessoas e o resumo.
  "Novo perfil" abre a escolha do modelo (`CustomDialog` + `ChoiceCardGroup`).
- **Detalhe, 07/12/2026** (`ProfileDetailPage.tsx`): `FormContainer fullBleed` com rolagem própria, `Tabs.Root` com
  `RecordHeader` (nome, `StatusTag` da origem, modelo, pessoas, tarefas marcadas e as ações) e `RecordTabList` (abas
  com contador de erros) do kit, no lugar do `QueueTabs` e do rodapé. A recusa ao salvar vira `BlockNotice` na aba
  Tarefas. O aviso "Modelo Padrão Cerne: para ajustar, crie uma cópia" saiu: a etiqueta "Padrão Cerne" e a ação
  "Criar cópia" ficam no cabeçalho.
- **Detalhe** (`ProfileDetailPage.tsx`; `/cadastros-base/perfil/novo?modelo=…` ou `?copia=…` e `/:id`): abas Tarefas,
  Pessoas e Histórico. Tarefas por área com o nível ao lado; "Resumo do perfil" (`SummaryPanel`); "Modo avançado"
  (`ToggleRow` + `PermissionTreeSelector`). Modelo Padrão Cerne em leitura, com "Criar cópia". Salvar abre o
  `ChangeSaveDialog` sem vigência (`effectiveDate={false}`), com quantas pessoas a mudança atinge (C-03) e o motivo
  (opcional). Pessoas: quem usa o perfil, situação e "Trocar perfil" (só com `users_edit`). Histórico: a peça C-04
  (`RecordHistory`).
- **Comparar** (`ProfileCompareDialog.tsx`): `SidePanel` com os dois perfis e "Só as diferenças" (`ToggleRow`); as
  quatro colunas cabem na gaveta sem rolar (rodada final fiscal, 03/12/2026).
- Arquivos: `src/pages/CadastrosBase/Perfil/prototype/` (`ProfilesListPage.tsx`, `ProfileDetailPage.tsx`,
  `ProfileCompareDialog.tsx`, `profilesService.ts`, `profilesView.ts`; todos novos); `src/router/index.tsx` (os
  caminhos de sempre trocam de tela só com a flag).

### Regras puras

- `src/utils/profileTasks.ts` (novo, com teste): `PROFILE_TASKS`, `taskPermissions`, `setTask`, `taskState`,
  `templatePermissions` (os 9 modelos), `profileSummary`, `compareProfiles`, `grantMissing`, `isAdminProfile`,
  `leavesNoAdmin`.
- 07/12/2026: tarefa `fiscal.tax_adjust` (recurso `nfe_tax`, ação `edit` → `nfe_tax_edit`) em `PROFILE_TASKS` e no
  modelo `responsavel_fiscal`; `src/config/v2/permissionsCatalog.json` ganhou `nfe_tax_edit` (PF10-11).

### Dados e logins de demonstração (não portar)

- `src/mocks/dev-api/handlers/rolesDemo.ts` (novo): os 9 modelos, dois perfis da empresa ("Faturista da Boa Vista" e
  "Comprador sênior") com histórico de várias pessoas e datas, pessoas fictícias (e-mails `.test`), um só
  administrador ativo (o usuário de dev) e um inativo. Caminhos `GET|POST /prototype/profiles`,
  `GET /prototype/profiles/catalog`, `GET|PUT /prototype/profiles/{uuid}`, `PUT /prototype/profiles/users/{userUuid}`.
- Logins: login novo `ana.ribeiro@cerne-demo.test` (Ana Paula Ribeiro, Gerente, com as permissões do modelo Gerente,
  `templatePermissions`; aprovadora nas alçadas de demonstração). Os logins das ondas anteriores seguem como estavam;
  o teste confere que o Faturista e o Contador do login têm o que os modelos têm. A Responsável fiscal entra com o
  uuid de quem grava nos dados de demonstração (`demo-user-fiscal`), para a segunda checagem reconhecer a própria
  mudança. `demoTenant.ts` ganhou `currentDemoActor` (uuid e permissões de quem está logado).
- 07/12/2026: `dev-demo-profiles.ts` tira `nfe_tax_edit` do login do Faturista (ele recebe tudo que começa com
  `nfe_`); Responsável fiscal, gestora da plataforma e implantação seguem com o catálogo inteiro; Gerente e Contador
  não têm (modelo e só leitura).

### Textos

- `languageGovernance.ts` (PT, EN, ES) + tipo `module-governance`, bloco `governance.profiles`.
- 04/12/2026 (presunção 14): a tarefa `fiscal.issue` passa a "Emitir, corrigir e cancelar notas" ("Issue, fix and
  cancel invoices"; "Emitir, corregir y cancelar facturas"); comentário em `src/utils/profileTasks.ts`; o teste
  `profileTasks.test.ts` confere que o Faturista tem `nfe_edit` e não tem `issue_edit`.
- 07/12/2026: tarefa `fiscal.tax_adjust` = "Alterar tributação na nota" ("Change taxation on the invoice"; "Cambiar
  la tributación en la factura") nos 3 idiomas e no tipo `GovernanceTaskKey`. Os rótulos do contador de erros das
  abas são os do kit (`fiscalKit.record`).

## Como validar

1. Usuário de dev, Cadastros Base › Pessoas › **Perfil de Usuário**: os 9 modelos Padrão Cerne e os 2 perfis da
   empresa, com o resumo em até duas linhas.
2. Abrir **Faturista**: em leitura, "Pode" inclui "Emitir, corrigir e cancelar notas" e "Não pode" inclui "Alterar
   Operações, regras fiscais, mensagens e emissores" (aceite 1); "Criar cópia" abre o novo perfil com as tarefas do
   modelo. Com `faturista@cerne-demo.test`, a NF-e autorizada tem "Cancelar nota" e "Carta de correção".
3. No novo perfil, marcar "Emitir, corrigir e cancelar notas" e ligar o "Modo avançado": as permissões de NF-e aparecem
   marcadas (aceite 5); desmarcar uma delas deixa a tarefa "Em parte".
4. "Comparar perfis": Faturista × Responsável fiscal, "Só as diferenças" mostra "Alterar Operações…" Não × Sim.
5. **Último administrador (aceite 4):** em Gerente › Pessoas, trocar Ana e João para Comprador; em Administrador ›
   Pessoas, trocar o "Rodrigo Albuquerque" para outro perfil: "É o último administrador ativo. Dê o perfil de
   administrador a outra pessoa antes." e não troca.
6. **Quem concede não dá o que não tem (aceite 4):** entrar como `ana.ribeiro@cerne-demo.test` (Gerente), criar um
   perfil a partir do Responsável fiscal e salvar: recusado, com as tarefas que ela não tem.
7. **Contador (aceite 3):** entrar como `contador@cerne-demo.test`: lista e detalhe em leitura, sem "Novo perfil",
   "Criar cópia" nem a coluna de ações em Pessoas.
8. Testes: `npx vitest run src/utils/profileTasks.test.ts src/mocks/dev-api/handlers/rolesDemo.test.ts src/services/v2/Auth/dev-demo-profiles.test.ts`.
9. Conferido no navegador em 03/12/2026: passos 1, 2, 5 e 7. Na rodada final fiscal (03/12/2026): os passos 3 (modo
   avançado e "Em parte"), 4 (comparar) e 6 (recusa para a Gerente, com as tarefas que ela não tem). Em 04/12/2026
   (presunção 14), `profileTasks.test.ts`, `rolesDemo.test.ts` e `dev-demo-profiles.test.ts` passam; o novo rótulo do
   passo 2 não foi conferido no navegador.
10. (07/12/2026) Abrir **Responsável fiscal**: o cabeçalho (que rola com a página) vem com "Padrão Cerne", o modelo, as
    pessoas e as tarefas marcadas; "Pode" inclui "Alterar tributação na nota". Abrir **Faturista**: a tarefa aparece
    em "Não pode"; abas Tarefas e Pessoas (sem Histórico, por ser modelo). Abrir **Faturista da Boa Vista**: abas
    Tarefas, Pessoas e Histórico, todas com conteúdo. "Comparar perfis" Faturista × Responsável fiscal passa a mostrar
    também "Alterar tributação na nota" Não × Sim.
11. (07/12/2026) Num perfil da empresa, apagar o nome e Salvar: a aba Tarefas mostra "1" e o aviso com o motivo.
12. (07/12/2026) Testes: os três do passo 8 (tarefa própria, só Responsável fiscal e Administrador; Faturista do login
    sem `nfe_tax_edit`; catálogo do simulador com a permissão). `tsc` e testes rodados pela sessão que integra as
    mudanças do dia; os passos 10 e 11 não foram conferidos no navegador.

## A fazer

- [x] **Front (protótipo, onda F10, 03/12/2026):** modelos, tarefas por área com nível, resumo, comparar, modo
      avançado, último administrador e conceder só o que tem, modo leitura.
- [x] **Front (protótipo, 07/12/2026):** ficha com cabeçalho e abas; tarefa e permissão "Alterar tributação na
      nota".
- [ ] **Front (navegador):** conferir os passos 10 e 11.
- [ ] **Backend:** permissão `nfe_tax_edit` ("Alterar tributação na nota"), só no perfil-modelo Responsável fiscal
      (PF10-11); data e autor da última alteração do perfil, para o cabeçalho (PF10-12).
- [ ] **Produto (UT-05):** a correspondência tarefa → permissões de verdade (PF10-6).
- [ ] **Backend:** perfis-modelo "Padrão Cerne" (o cliente copia), tarefas por área, histórico do perfil e da troca de
      perfil da pessoa; manter as travas de conceder e do último administrador.
- [ ] **Front:** a troca de perfil de pessoa no histórico geral (PF10-7).
- [ ] **Plataforma:** o catálogo técnico de permissões fica na Administração da plataforma (fora desta onda).
- [ ] **Front:** no perfil com o modo avançado aberto (página longa), o "Resumo do perfil" (`SummaryPanel`) estica até
      o fim da página e o conteúdo sobe com a rolagem, deixando uma coluna verde vazia; avaliar no kit um resumo que
      fique fixo no topo (achado na rodada final fiscal, 03/12/2026; não corrigido por mexer em todos os configuradores).
- [ ] **Front:** o modo avançado mostra o nome técnico de cada permissão (ex.: `cte_edit`), como a árvore de
      permissões de produção; depende da correspondência tarefa → permissões (UT-05).

### Pendências de decisão

1. **Produto:** PF10-6 a PF10-8 e PF10-10 (acima).
2. **Produto:** "Ação esperada sem permissão aparece desabilitada com explicação" (regra 7): o protótipo esconde as
   ações de gravação de quem só consulta; confirmar onde mostrar desabilitado com "Peça ao responsável fiscal".
3. **Produto (Q-29, análise de 07/12/2026, item 20):** fechar o mapa tarefa → permissão antes do porte (é
   pré-requisito dele); inclui PF10-6, PF10-11 e as permissões próprias que faltam (devolver e trocar parceiro, PF8-1
   e PF8-2). Não implementado.
4. **Produto (D-08 e D-01, análise de 07/12/2026, item 20):** a recomendação é manter a D-08 opcional (alternativa a)
   e cortar a D-01 nesta fase (alternativa c); sem decisão do dono, nada mudou no protótipo.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F10 fiscal) | Doc criado: perfis de acesso por função (T-19, ESP-05) com os 9 modelos, tarefas por área com nível, resumo, comparar, modo avançado, último administrador e conceder só o que tem; logins com as permissões do modelo e a Gerente nova; premissas PF10-6 a PF10-8 e PF10-10 |
| 03/12/2026 | (commit da rodada final fiscal) | "Comparar perfis" com larguras mínimas que cabem na gaveta de 640 px (`ProfileCompareDialog.tsx`; antes a coluna do segundo perfil ficava cortada atrás da rolagem); passos 3, 4 e 6 conferidos no navegador; dois itens novos em "A fazer" |
| 04/12/2026 | (commit das presunções) | Presunção 14: a tarefa "Emitir, corrigir e cancelar notas" (antes "Emitir e corrigir notas") com `nfe_edit` libera cancelar e carta de correção para o Faturista; inutilização segue com `issue_edit`; passo 2 |
| 07/12/2026 | (a commitar) | Decisões do dono de 07/12/2026: tarefa e permissão própria "Alterar tributação na nota" (`fiscal.tax_adjust`, `nfe_tax_edit`; só Responsável fiscal entre os modelos; substitui o `natop_edit` da PF6-2); cancelar a devolução com `nfe_edit`; ficha do perfil com `RecordHeader` + `RecordTabList` no lugar do `QueueTabs` e do rodapé, só com abas que têm conteúdo; premissas PF10-11 e PF10-12; pendências Q-29, D-08 e D-01; passos 10 a 12 |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da ficha do perfil no rodapé fixo (`ActionFooter`), não no cabeçalho: Cancelar · Comparar · Copiar · Salvar/Criar; "Voltar" pelo X. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
