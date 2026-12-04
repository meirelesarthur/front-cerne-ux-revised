# Perfis de acesso por função (Perfil de Usuário)

Atualizado em 04/12/2026 · Status: protótipo (não portar)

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

## O que mudou

### Telas (protótipo, não portar)

- **Lista** (`ProfilesListPage.tsx`): `PageHeader` com a contagem; `ListToolbar` (busca, "Comparar perfis" e "Novo
  perfil"); `SimpleTable` com nome, origem (Padrão Cerne, o modelo da cópia ou personalizado), pessoas e o resumo.
  "Novo perfil" abre a escolha do modelo (`CustomDialog` + `ChoiceCardGroup`).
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

### Textos

- `languageGovernance.ts` (PT, EN, ES) + tipo `module-governance`, bloco `governance.profiles`.
- 04/12/2026 (presunção 14): a tarefa `fiscal.issue` passa a "Emitir, corrigir e cancelar notas" ("Issue, fix and
  cancel invoices"; "Emitir, corregir y cancelar facturas"); comentário em `src/utils/profileTasks.ts`; o teste
  `profileTasks.test.ts` confere que o Faturista tem `nfe_edit` e não tem `issue_edit`.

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

## A fazer

- [x] **Front (protótipo, onda F10, 03/12/2026):** modelos, tarefas por área com nível, resumo, comparar, modo
      avançado, último administrador e conceder só o que tem, modo leitura.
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

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F10 fiscal) | Doc criado: perfis de acesso por função (T-19, ESP-05) com os 9 modelos, tarefas por área com nível, resumo, comparar, modo avançado, último administrador e conceder só o que tem; logins com as permissões do modelo e a Gerente nova; premissas PF10-6 a PF10-8 e PF10-10 |
| 03/12/2026 | (commit da rodada final fiscal) | "Comparar perfis" com larguras mínimas que cabem na gaveta de 640 px (`ProfileCompareDialog.tsx`; antes a coluna do segundo perfil ficava cortada atrás da rolagem); passos 3, 4 e 6 conferidos no navegador; dois itens novos em "A fazer" |
| 04/12/2026 | (commit das presunções) | Presunção 14: a tarefa "Emitir, corrigir e cancelar notas" (antes "Emitir e corrigir notas") com `nfe_edit` libera cancelar e carta de correção para o Faturista; inutilização segue com `issue_edit`; passo 2 |
