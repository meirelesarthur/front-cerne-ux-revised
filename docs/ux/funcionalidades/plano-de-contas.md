# Plano de Contas

Atualizado em 03/12/2026 · Status: feito (formulário de produção) + protótipo (não portar: telas da onda F3; as regras
puras e as peças do kit são portáveis)
Relacionados: [catalogo-plano-de-contas.md](catalogo-plano-de-contas.md) (o catálogo da plataforma, T-31),
[categorias-financeiras.md](categorias-financeiras.md) (a conta da categoria, D-19),
[rateio-unico.md](rateio-unico.md) (a conta em leitura no rateio), [kit-fiscal.md](kit-fiscal.md),
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F3)

> Fontes (fora deste repositório): Doc. 2 v1.6 (T-30, T-31, ESP-32 e ESP-04), Doc. 3 (esboço 0.2 do plano de contas
> para fazendas, 341 linhas); decisões D-14, D-19, D-20, D-21, Q-23 a Q-26. O texto delas não é repetido aqui.

## Regras vigentes

**Tela de produção (sem a flag `FISCAL_PROTOTYPE`)**

- Formulário em página única, sem etapas (como o DS).
- Campos na seção **"Dados da conta"** (condição, descrição, ativo, tipo, conta-pai); a árvore de categorias mantém o título próprio.
- Linha de cima: Condição · Descrição (ocupa 2 colunas) · Ativo.
- "Ativo" usa o `ToggleRow` do kit.
- **Classe** e **Código** são gerados pelo servidor (DA-PA-01/02) e só exibidos — diferença deliberada para o DS, que deixa os dois editáveis.
- "Conta-pai" é assíncrono e bloqueado; subcontas nascem por "Criar descendente" — diferença deliberada para o DS, que usa "Antecessor" como select.
- Mantidos: cartão de código/classe gerados (somente leitura), banner do modo "subconta", conta-pai imutável, contador /150, seleção de categorias em três estados (`CategoryTreeSelector`), importação.

**Protótipo da onda F3 (com a flag; T-30, ESP-32)**

- **Lista (T-30):** `/cadastros-base/plano-de-contas`, em Cadastros Base › Fiscais (o menu segue congelado, D-14; a
  ESP-32, regra 17, pede a estrutura gerencial). Lista plana por código com recuo por nível, 50 por página (PF3-9):
  código, conta com a etiqueta **"Padrão Cerne"** (veio do catálogo e não foi mexida) ou **"Personalizada"** (mexida ou
  criada pela empresa), classe, natureza, categorias ligadas e situação. Busca e o filtro Todas / Padrão Cerne /
  Personalizadas. A dica da etiqueta, no detalhe, diz de onde a conta veio.
- **Cópia do catálogo (regras 2 e 3; aceite 1):** a empresa nova já abre o plano com o catálogo inteiro, tudo "Padrão
  Cerne"; cada conta guarda de qual conta do catálogo veio. Plano próprio (Q-24) continua sem ligação com o catálogo.
- **Código e classe pelo sistema (regra 19; aceite 10):** cinco níveis (larguras 1, 1, 1, 2 e 3), sem repetição; só o
  quinto nível é analítico e recebe vínculo e lançamento. Conta nova nasce debaixo de um grupo ("Nova conta debaixo"),
  com o próximo código livre do grupo; o código de uma conta do catálogo excluída pela empresa fica reservado (PF3-3).
- **Detalhe:** abre em leitura, com "Editar" só para quem pode (regra 17; aceite 9: quem só consulta não encontra
  "Salvar"). Abas Dados, Categorias ligadas, Onde é usada e Histórico. Quando o nome ou a natureza diferem do catálogo,
  o campo mostra também "No catálogo: …". Campos editáveis: nome e natureza (devedora, credora ou ambas); o campo "tipo"
  (CAPEX ou OPEX) não aparece (PF3-2).
- **Editar conta do catálogo (regra 5; critério de UX da T-30):** o diálogo de gravação (`ChangeSaveDialog`) avisa,
  antes de salvar, que a conta passa a ser Personalizada e deixa de receber as atualizações do catálogo; mostra o
  impacto (categorias ligadas e lançamentos), a vigência e o motivo (opcional, como na F2).
- **Voltar ao padrão (regra 9; aceite 5):** na conta Personalizada que veio do catálogo, quando o catálogo ainda tem a
  conta e o código dela está livre (PF3-16). A confirmação é simples (não está na lista da C-05 reforçada) e mostra a
  diferença (campo, antes, depois). A conta volta aos dados do catálogo e a receber as atualizações.
- **Desativar e excluir (regra 4):** conta em uso (categoria ligada ou lançamento, PF3-15) só desativa; grupo com contas
  debaixo não sai; excluir só a conta sem uso. Excluir conta do catálogo avisa que ela não volta nas próximas
  atualizações (regra 6); desativar ou ativar conta do catálogo avisa que ela passa a ser Personalizada (PF3-4).
- **Categorias ligadas (D-19; PF3-6):** a categoria escolhe a conta; aqui a lista aparece em leitura, com o link para a
  categoria. O vínculo se muda na categoria ([categorias-financeiras.md](categorias-financeiras.md)).
- **Onde é usada:** categorias ligadas, lançamentos e contas debaixo.
- **Importar (regra 18; aceite 8):** planilha CSV com Código, Conta, Natureza e Situação (PF3-1); "Baixar modelo" traz o
  plano atual. A planilha é o plano inteiro: o que não está nela sai — é excluído quando não tem uso e desativado quando
  tem (os grupos acima da conta em uso ficam, PF3-15). Antes de gravar, a prévia mostra quanto será criado, alterado,
  excluído, desativado e o que fica sem mudança, com a lista de cada grupo e as marcas "Não volta com o catálogo" (conta
  do catálogo excluída) e "Deixa de receber o catálogo" (conta do catálogo alterada ou desativada). Planilha com problema
  mostra cada problema com a linha e não grava nada. Importação que exclui contas pede **confirmação reforçada** (resumo
  com a lista e "Li o resumo e quero continuar."; PF3-7); sem exclusão, confirmação simples.
- **Conta nova do catálogo que não coube (regra 7; aceite 4):** quando o código está ocupado ou o grupo não existe mais,
  a publicação não sobrescreve nada e a lista mostra um aviso (`BlockNotice`) com **"Criar à mão"** (abre a conta nova
  no grupo, com o nome e a natureza do catálogo e o próximo código livre; vira conta da empresa, PF3-10) e
  **"Dispensar"**.
- **Histórico (C-04, área `chart_of_accounts`; regra 10):** gravações da empresa, importação e as atualizações que vieram
  do catálogo, com o autor "Catálogo do Cerne" e o número da publicação (PF3-11).
- **Quem só consulta** (`plan-accounts_view`, ex.: Contador): lista e detalhe em leitura, sem Importar, sem Editar, sem
  as ações de alterar e sem as ações do aviso. A rota do detalhe pede só `plan-accounts_view` (antes, edição).

### Premissas revisáveis da onda F3

As marcadas com **(dono)** pedem decisão do dono do produto.

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| PF3-1 | A planilha de importação é CSV com `;` (como a exportação da F1, PF1-1), colunas Código, Conta, Natureza e Situação; "Baixar modelo" traz o plano atual da empresa | `accountImportPreview.ts`, `AccountImportDialog.tsx` |
| PF3-2 | **(dono)** O "tipo" (CAPEX ou OPEX) fica fora da conta: a classificação "Custeio / Investimento" é da categoria (D-21). A ESP-32, regra 10, e a T-31 ainda citam "tipo" entre os campos da conta | `chartOfAccountsSync.ts`, `PlanoContaDetail.tsx`, `CatalogDialogs.tsx` |
| PF3-3 | O código é do sistema também no catálogo; o código de uma conta do catálogo que a empresa excluiu fica reservado (não é dado a outra conta) | `nextChildCode`, `chartOfAccountsDemo.ts` |
| PF3-4 | **(dono)** Desativar ou ativar uma conta do catálogo também a torna Personalizada (a situação é um dos campos que o catálogo atualiza, regra 10) | `editedAccount`, `PlanoContasList.tsx` |
| PF3-5 | Retirar do catálogo vale só para conta analítica; grupo não é retirado | `CatalogoPlanoContas.tsx`, `chartOfAccountsDemo.ts` |
| PF3-6 | A ligação categoria × conta no catálogo (T-31) e a cópia dela para a empresa nova (regra 2) ficam fora desta onda; o vínculo continua sendo editado na categoria e aparece em leitura na conta | `managementStructureDemo.ts`, `PlanoContaDetail.tsx` |
| PF3-7 | **(dono)** A importação que exclui contas entrou na lista fechada da confirmação reforçada (C-05, ESP-01, regra 4), para atender a ESP-32, regra 18 | `fiscalKit.ts` (`REINFORCED_ACTIONS`) |
| PF3-8 | O catálogo é só do papel `Gestor_Plataf` (o mesmo de Logs do sistema) e fica em Configurações, onde estão os itens da plataforma, até a D-14 | `navigationTree.ts`, `navigationPermissions.ts`, `router/index.tsx` |
| PF3-9 | Lista plana por código com recuo por nível, 50 por página, no lugar da árvore recolhível (como as listas da F2) | `PlanoContasList.tsx`, `CatalogoPlanoContas.tsx` |
| PF3-10 | "Criar à mão" cria uma conta da empresa (sem ligação com o catálogo), com o nome e a natureza da conta do catálogo e o próximo código livre do grupo; "Dispensar" só tira o aviso | `PlanoContaDetail.tsx`, `chartOfAccountsDemo.ts` |
| PF3-11 | A atualização vinda do catálogo entra no histórico da conta com o autor "Catálogo do Cerne" e o número da publicação | `chartOfAccountsDemo.ts` (`applyCatalogChanges`) |
| PF3-12 | "Publicar" usa confirmação simples, com o alcance e uma nota opcional; a publicação é recusada se o rascunho mudou depois da prévia | `CatalogDialogs.tsx`, `draftFingerprint` |
| PF3-13 | No rascunho, a edição que volta ao que está publicado sai do rascunho; retirar uma conta nova do rascunho é o mesmo que desfazer | `chartOfAccountsDemo.ts` |
| PF3-14 | Infra de dev (não portar): `localStorage.setItem('dev-demo-tenant', 'nova-esperanca')` faz o plano responder pela empresa nova (aceite 1 na tela) | `chartOfAccountsDemo.ts` |
| PF3-15 | "Em uso" = tem categoria ligada ou lançamento; a importação desativa a conta em uso e mantém os grupos acima dela | `accountRemovalMode`, `importPreview` |
| PF3-16 | "Voltar ao padrão" só aparece quando o catálogo ainda tem a conta e o código dela está livre no plano; senão a recusa diz o motivo | `revertToCatalog`, `PlanoContaDetail.tsx` |

## O que mudou

**Onde fica:** rotas `/cadastros-base/plano-de-contas` (lista em árvore) · `/novo` · `/:uuid` · "Criar descendente" · código `src/pages/CadastrosBase/PlanAccount/` · referência DS `cerne/src/pages/cadastros/plano-contas/PlanoContaCadastro.tsx` (página única, sem etapas).

**Formulário (DS) — UX-plano-contas-001, 28/10/2026**

Comparação: o DS é uma página única com Código/Descrição, Condição/Classe/Ativo/Tipo, Antecessor e a árvore de categorias; **não há wizard**. O front já tinha esse conteúdo (e mais: prévia do código gerado no servidor, banner de conta-pai, `CategoryTreeSelector` em três estados), então o ajuste foi de forma:

| Antes | Agora |
|---|---|
| Interruptor "Ativo" solto, com rótulo em linha | `ToggleRow` do kit (igual aos demais formulários) |
| Condição · Descrição · Ativo em 3 colunas iguais, descrição apertada (206px) | **Descrição em 2 colunas** (436px) — Condição · Descrição ×2 · Ativo |
| Campos soltos | `FormSection` **"Dados da conta"** (condição, descrição, ativo, tipo, conta-pai); a árvore de categorias mantém o título próprio |

- Texto novo `planAccounts.planAccount.form.sectionAccount` (PT/EN/ES).
- **API de dev (não portar):** adicionada a prévia de código (`GET /plan-accounts/code-preview`) — sem ela a tela mostrava um erro falso ("Os dados informados são inválidos") no campo Conta-pai.

**Onda F3 — protótipo (não portar), 03/12/2026**

- **Telas (`src/pages/CadastrosBase/PlanAccount/prototype/`):** `PlanoContasList.tsx` (lista, filtro de origem, aviso
  com "Criar à mão" e "Dispensar", botão Importar, ações Ver, Nova conta debaixo, Voltar ao padrão, Desativar/Ativar e
  Excluir), `PlanoContaDetail.tsx` (detalhe em leitura e edição, conta nova debaixo do grupo, abas),
  `AccountImportDialog.tsx` (modelo, envio, prévia e confirmação), `accountView.tsx` (`OriginBadge` e
  `RevertAccountDialog`). Peças do kit: `PageHeader`, `ListToolbar`, `SegmentedControl`, `Badge`, `StatusTag`,
  `HintIcon`, `GlossaryLink`, `FormContainer`, `FormSection`, `DetailGrid`, `SimpleTable`, `FileUpload`,
  `CustomDialog`, `BlockNotice` (ganhou a
  segunda ação), `ChangeSaveDialog` (ganhou o aviso), `ProportionalConfirmDialog`, `Table`/`Actions`.
- **Comuns do protótipo (`src/pages/Fiscal/prototype/`):** `chartOfAccountsService.ts` (chamadas e tipos do plano e do
  catálogo); `RecordRemoval.tsx` (`RemovalDialog` ganhou a frase a mais `note`); `RecordHistory` com a área
  `chart_of_accounts`.
- **Rotas (`router/index.tsx`):** com a flag, a lista e o detalhe do protótipo; `/novo` sem grupo volta à lista;
  `/novo/:parentUuid` cria debaixo do grupo; o detalhe pede `plan-accounts_view`. Sem a flag, as de produção, iguais.
- **Regras puras (portáveis):** `src/utils/chartOfAccountsSync.ts` (código e classe, cópia do catálogo, edição que
  personaliza, voltar ao padrão, uso, alcance por conta e por empresa, aplicação da publicação, impressão digital do
  rascunho) e `src/utils/accountImportPreview.ts` (leitura da planilha, prévia, confirmação reforçada, mensagens).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/chartOfAccountsDemo.ts` (plano de cada empresa e catálogo,
  em memória), `chartOfAccountsCatalogData.ts` (as 341 linhas do esboço 0.2) e `chartOfAccountsImportSample.csv`
  (planilha de exemplo: duas contas novas, uma alterada, duas excluídas e uma desativada por estar em uso). Empresas de
  demonstração: Agropecuária Santa Rita (duas personalizadas, uma excluída, uma conta própria no código
  4.1.3.03.005 e o aviso do "Seguro rural"), Fazenda Nova Esperança (nova, cópia intacta), Agro Três Irmãos, Fazenda
  Serra Azul e Fazenda Rio Claro (alcance) e Sítio Bela Vista (plano próprio). As categorias continuam em
  `managementStructureDemo.ts`, que lê as contas daqui (fonte única). Registrado em `src/mocks/dev-api/index.ts` atrás
  da flag.
- **Textos:** módulo novo `chartOfAccounts` (`languageChartOfAccounts.ts` nos 3 idiomas, tipo
  `module-chart-of-accounts`, registrado nos 3 índices e em `@types/language/index.d.ts`).

## Como validar

**Tela de produção**

1. Abrir `/cadastros-base/plano-de-contas/novo`: a seção "Dados da conta" aparece, a descrição tem o dobro da largura, o código gerado aparece e não há erro falso no campo Conta-pai.
2. Abrir a edição de uma conta existente (`/cadastros-base/plano-de-contas/<uuid>`): carrega com a mesma estrutura.
3. Tipos: `npx tsc --noEmit -p .` sem erros (verificado em 28/10/2026).

**Protótipo da onda F3** (`yarn dev` com `VITE_DEV_MOCKS=true`; recarregar a página volta os dados ao início)

1. Cadastros Base › Fiscais › Plano de Contas: o aviso do "Seguro rural" no topo; "Personalizadas" mostra 3 contas.
2. Abrir 4.1.3.02.001: "No catálogo: Combustíveis e lubrificantes"; aba Categorias ligadas com "Combustíveis e
   lubrificantes"; "Voltar ao padrão" mostra a diferença e, confirmado, a conta vira "Padrão Cerne" e o histórico
   ganha a entrada. "Editar", trocar o nome e "Salvar": o diálogo avisa que a conta passa a ser Personalizada e mostra
   o impacto (categorias ligadas e lançamentos).
3. "Importar" com o modelo de exemplo (`src/mocks/dev-api/handlers/chartOfAccountsImportSample.csv`): prévia com 2 a
   criar, 1 a alterar, 2 a excluir, 1 a desativar e 336 sem mudança; "Importar" pede a confirmação reforçada.
4. Conta em uso (4.1.3.02.001): o menu não tem "Excluir"; "Desativar" avisa em quantos lugares é usada.
5. "Criar à mão" no aviso: conta nova 4.1.3.03.006 "Seguro rural", criada pela empresa; o aviso some.
6. Entrar com `contador@cerne-demo.test`: sem Importar, sem "Editar", sem as ações do aviso, menu só com "Ver".
7. Flag desligada: a lista e o formulário de produção, com as rotas de antes.
8. Testes: `npx vitest run src/utils/chartOfAccountsSync.test.ts src/utils/accountImportPreview.test.ts
   src/mocks/dev-api/handlers/chartOfAccountsDemo.test.ts`.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 × 900): passos 1 a 6 (a planilha foi enviada pelo campo de
arquivo com um script do console). O aceite 1 na tela (empresa nova) e o aviso sumindo depois de "Criar à mão" foram
conferidos só pelo teste. A flag desligada foi conferida só pelo código. Em 1366 px com os dois menus abertos, a tabela rola na horizontal, como a de Categorias.

## A fazer

- [ ] Conferir salvar (a API de dev lê o plano de contas do dump e não grava).
- [ ] Conferir "Criar descendente".
- [x] **Front (F3):** "categorias ligadas" da conta vêm da conta padrão de cada categoria (D-19), em leitura (onda F3,
  03/12/2026).
- [ ] **Backend:** catálogo padrão sem contratante; cópia para a empresa nova com a origem de cada conta (e a ligação com
  as categorias, regra 2); atualização que respeita o que a empresa mexeu, com aviso da conta que não coube; voltar ao
  padrão; importação com prévia e exclusão confirmada; detalhe com `plan-accounts_view`; histórico com as atualizações
  do catálogo (ESP-04).
- [ ] **Front:** levar o plano para a estrutura gerencial no menu quando a D-14 for decidida (regra 17).
- [ ] **Produto:** conteúdo do catálogo validado (V1 a V13 do esboço, plano do ERP e contador).

**Pendências de decisão:** PF3-2, PF3-4 e PF3-7 (dono); demais premissas PF3 (revisáveis); D-14 (lugar do plano no
menu).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 28/10/2026 | df0d254 | UX-plano-contas-001 · Formulário com `FormSection`, `ToggleRow` e descrição em 2 colunas; prévia de código na API de dev. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
| 02/12/2026 | (commit da onda F2 fiscal) | Relacionados e "A fazer": a conta padrão passa a ficar na categoria (onda F2); a tela do plano não mudou |
| 03/12/2026 | (commit da onda F3 fiscal) | Protótipo da onda F3: lista e detalhe com "Padrão Cerne" / "Personalizada", voltar ao padrão, importação com prévia e confirmação reforçada, aviso da conta que não coube, histórico com o catálogo, modo leitura; premissas PF3-1 a PF3-16 |
