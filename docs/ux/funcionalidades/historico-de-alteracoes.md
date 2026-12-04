# Histórico de alterações (visão geral, restaurar e segunda checagem)

Atualizado em 04/12/2026 · Status: protótipo (não portar)

Relacionados: [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F10),
[kit-fiscal.md](kit-fiscal.md) (C-03, C-04, C-15 e `ChangeSaveDialog`),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (a Operação na segunda checagem),
[parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (faixas e alçadas com vigência e histórico),
[perfis-de-acesso.md](perfis-de-acesso.md), [avisos.md](avisos.md)

> Protótipo da onda F10 da fila fiscal (T-21, ESP-04). Só com `FISCAL_PROTOTYPE`; os dados vivem em memória
> (recarregar a página volta ao início). Fontes: Doc. 2 versão 1.6 (ESP-04, T-21, D-08), fora deste repositório.

## Regras vigentes

- **03/12/2026 — Visão geral filtrável (T-21):** uma tela só com todas as alterações de configuração do contratante,
  a mais nova primeiro: data e hora, área, registro, o que mudou, quem alterou, vigência e motivo. Filtros por área,
  registro (busca), pessoa e período; "Exportar" baixa em CSV o que está filtrado.
- **03/12/2026 — Comparar e restaurar (regra 6, aceite 5):** o painel da alteração mostra antes e depois e compara com
  outra versão do mesmo registro. Restaurar uma versão **grava uma versão nova** com o conteúdo antigo (o histórico
  nunca é apagado nem editado). Só quem pode alterar o registro restaura; restaurar também pede o motivo e a vigência
  (`ChangeSaveDialog`). Restauram por aqui: Operação, faixas de cotação, alçadas e perfis; as outras áreas abrem o
  registro.
- **03/12/2026 — "Exigir segunda checagem" (regra 7; D-08, alternativa a):** opcional e **desligada por padrão**.
  Ligada, a alteração de parâmetro fiscal fica na fila **"Aguardando aprovação"**, no topo desta tela, e só vale quando
  outra pessoa que pode alterar o registro aprova. **Quem alterou não aprova a própria mudança** (a tela e o
  simulador recusam com a mesma frase, `reviewProblem`). Recusar descarta a alteração. Lugar provisório até a D-14.
- **03/12/2026 — Quem grava:** o login de demonstração por perfil; o usuário de dev grava como a Responsável fiscal
  (Helena Prado), como nas ondas anteriores, mas aprova como ele mesmo.

### Premissas (revisáveis; quem decide entre parênteses)

- **PF10-1 (produto):** ver o histórico pede `recent-activities_view` (quem consulta as atividades recentes consulta o
  histórico); o item "Histórico de alterações" (`adm-sis-his`) usa essa permissão. Nenhuma permissão nova.
- **PF10-2 (produto):** no protótipo, só o "Salvar", "Ativar" e "Desativar" da Operação e o restaurar pelo histórico
  passam pela fila da segunda checagem. "Restaurar o padrão" e "Desativar cópias parecidas" gravam direto. Emissor,
  mensagem, exceção e classificação do produto gravam direto (a regra 7 vale para eles na API). Desde 04/12/2026, o
  Tipo de operação (área "Tipo de operação", nova) também grava direto (premissa PT-4 em
  [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)) e, na visão geral, abre a ficha do tipo.
- **PF10-3 (produto):** ligar ou desligar a segunda checagem pede `config_edit`; sem ela, o interruptor aparece
  desligado para mexer, com a explicação na dica.

## O que mudou

### Tela (protótipo, não portar)

- **Histórico de alterações** (`/administrativo/historico-de-alteracoes`; item novo em Administrativo › Sistema,
  `adm-sis-his`, só com a flag, em grupo existente; menu congelado, D-14): `PageHeader` com a contagem; seção
  "Segunda checagem" (`ToggleRow` com hint); `ListToolbar` (busca pelo registro e "Exportar"); filtros de área,
  pessoa e período; `SimpleTable` com as alterações; painel da alteração (`SidePanel`) com o antes e depois, "Comparar
  com" e "Restaurar esta versão". A fila "Aguardando aprovação" aparece acima da tabela quando há alteração
  esperando, com "Aprovar" e "Recusar" e o motivo de quem não pode aprovar. A fila usa larguras mínimas menores que a
  tabela de baixo, para "Aprovar" e "Recusar" aparecerem sem rolar numa tela de 1366 px com o submenu aberto (rodada
  final fiscal, 03/12/2026).
- `?alteracao=<uuid>` abre a alteração (o aviso do sino da segunda checagem leva para cá).
- Arquivos: `src/pages/Administrativo/HistoricoAlteracoes/prototype/ChangeHistoryPage.tsx` (novo),
  `changeFieldLabels.ts` (novo, os nomes dos campos por área); `src/pages/Fiscal/prototype/changeLogService.ts`
  (chamadas novas); `src/router/index.tsx`, `src/config/v2/navigationTree.ts`, `navigationPermissions.ts`,
  `languageSidebar*.ts` (3 idiomas).

### Operação com a segunda checagem

- `OperacaoDetail.tsx`: com a opção ligada, o "Salvar" avisa que a alteração vai esperar a aprovação (aviso do
  `ChangeSaveDialog`) e o retorno diz que ficou "Aguardando aprovação"; a Operação só muda quando outra pessoa aprova.

### Regras puras

- `src/utils/changeLogRules.ts` (com teste): `secondCheckApplies` (só parâmetro fiscal e só com a opção ligada),
  `reviewProblem` (autor não aprova; quem não pode alterar o registro também não; a tela e o simulador recusam com a
  mesma frase), `canEditArea`, `recordVersions` (a versão 0 é como estava antes da primeira alteração),
  `compareVersions`, `restorePlan` (restaurar cria versão nova; sem diferença, "Nenhum campo mudou."), `toCsv`,
  `versionInForce`, `scheduledVersions` e `addVersion` (vigência das faixas e alçadas, PF10-4).

### Dados de demonstração (não portar)

- `src/mocks/dev-api/handlers/changeLogDemo.ts`: opções do histórico, fila da segunda checagem, retratos por gravação,
  restaurar pela área (`registerDemoRestorer`), quem grava (`demoChangeAuthor`). Caminhos novos:
  `GET|PUT /prototype/change-log/settings`, `GET /prototype/change-log/pending`,
  `POST /prototype/change-log/pending/{uuid}/approve|reject`, `POST /prototype/change-log/restore`.
- `operationFiscalDemo.ts`: a Operação grava pelo mesmo caminho (fila, retrato inteiro, restaurar a versão).
- Semente: alterações de várias pessoas e datas (Operações, mensagem, exceção, plano de contas, alçadas de 28/11,
  perfis) e uma mudança da "Venda de soja" que só vale no futuro.

### Textos

- `languageGovernance.ts` (PT, EN, ES; novo) + tipo `src/@types/language/module-governance/index.ts` (novo), bloco
  `governance.history`.

## Como validar

1. Logar com o usuário de dev, abrir Administrativo › Sistema › **Histórico de alterações**: a tabela traz alterações
   de várias pessoas e datas. Filtrar por **pessoa** "Marina" e por **período** de 28/11/2026: aparece a alteração das
   alçadas (aceite 6). "Exportar" baixa o CSV do que está filtrado.
2. Abrir a alteração da "Compra de defensivos": antes e depois; "Comparar com" a versão 0; "Restaurar esta versão"
   pede motivo e vigência e grava uma **terceira entrada** no histórico da Operação (aceite 5).
3. Ligar **"Exigir segunda checagem"**, abrir uma Operação e salvar uma mudança (o usuário de dev grava como Helena
   Prado): o aviso diz que vai esperar a aprovação; a Operação não muda. Voltar ao histórico: a fila "Aguardando
   aprovação" está no topo. Sair pelo menu da conta (sem recarregar) e entrar como `responsavel.fiscal@cerne-demo.test`
   (Helena): "Aprovar" é recusado ("quem alterou não aprova"). Voltar ao usuário de dev e aprovar: a Operação muda.
4. Logar como `contador@cerne-demo.test`: a tela abre em leitura, o interruptor fica desligado para mexer e não há
   "Restaurar".
5. Testes: `npx vitest run src/utils/changeLogRules.test.ts src/mocks/dev-api/handlers/changeLogDemo.test.ts`.
6. Conferido no navegador em 03/12/2026: passos 1, 2 e 4 e, do passo 3, a fila no topo e a aprovação pelo usuário de
   dev. Na rodada final fiscal (03/12/2026): a recusa da autora ("Quem alterou não aprova a própria mudança. Peça a
   outro responsável.") e o "Recusar" pelo usuário de dev (a alteração sai da fila e a Operação não muda).

## A fazer

- [x] **Front (protótipo, onda F10, 03/12/2026):** visão geral filtrável, comparar, restaurar (versão nova), exportar,
      segunda checagem opcional com a fila no topo e o autor sem aprovar.
- [ ] **Backend:** expor a auditoria que a API já grava (valor anterior e novo, por registro e na visão geral), com
      motivo e vigência (API-08); exportação com antes e depois.
- [ ] **Backend:** segunda checagem por contratante (opção, fila, aprovar e recusar), conferindo autor e permissão.
- [ ] **Backend e front:** edição concorrente (regra 8: quem salva sobre versão mais nova é avisado) — fora desta onda.
- [ ] **Front:** cancelar uma alteração agendada pelo histórico. Hoje restaurar a versão anterior a uma mudança ainda
      agendada é recusado com "Nenhum campo mudou." (o que vale hoje já é aquela versão).
- [ ] **Front:** marcar no histórico a alteração agendada que foi substituída por outra gravação com data até ela
      (PF10-4); hoje as duas aparecem como agendadas.
- [ ] **Front:** a troca do perfil de uma pessoa ainda não entra no histórico geral (PF10-7, em
      [perfis-de-acesso.md](perfis-de-acesso.md)).

### Pendências de decisão

1. **Produto (D-08):** manter a segunda checagem opcional e desligada por padrão (alternativa a, a usada aqui).
2. **Produto (D-14):** o lugar definitivo do Histórico e da opção da segunda checagem no menu (hoje Administrativo ›
   Sistema e o topo desta tela).
3. **Produto:** PF10-1 a PF10-3 (acima).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F10 fiscal) | Doc criado: histórico geral (T-21) com filtros, comparar, restaurar e exportar; segunda checagem opcional (D-08 a) com a fila "Aguardando aprovação"; premissas PF10-1 a PF10-3 |
| 03/12/2026 | (commit da rodada final fiscal) | Fila "Aguardando aprovação" com larguras mínimas menores (`ChangeHistoryPage.tsx`): "Aprovar" e "Recusar" sem rolar a tabela em 1366 px; recusa da autora e "Recusar" conferidos no navegador |
| 04/12/2026 | (commit dos modelos dos tipos) | Área nova "Tipo de operação" (`operation_type`): editar e "Usar o modelo" dos Tipos de operação entram no histórico; grava direto, sem a segunda checagem (PT-4); na visão geral, abre a ficha do tipo |
