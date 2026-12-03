# Centro de Custo

Atualizado em 02/12/2026 · Status: feito (tela de produção) + protótipo (não portar: onda F2 fiscal, atrás da flag)
Relacionados: [onboarding-tour.md](onboarding-tour.md) (fluxo "Adicione um centro de custo"),
[categorias-financeiras.md](categorias-financeiras.md) (vínculo com categorias e premissas PF2), [rateio-unico.md](rateio-unico.md)
(C-18), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F2)

## Regras vigentes

**Tela de produção (sem `FISCAL_PROTOTYPE`)**

- Os campos de dados ficam na seção "Dados do centro de custo", na ordem do DS: Condição | Descrição | Ativo | Apontamento → Tipo → Antecessor.
- O **Rateio** (o DS não tem) vem depois do Antecessor e só aparece quando Tipo = Rateado, na caixa de borda já usada no módulo.
- Ativo e Apontamento são Select Sim/Não (decisão anterior D2; o DS usa o mesmo padrão).
- Criar centro de **topo** exige a permissão `costcenters_create` e o papel `Gestor_Plataf` (regra da tela). Criar **descendente** e **editar** usam o `can_edit` do registro.

**Protótipo fiscal, onda F2 (com `FISCAL_PROTOTYPE`; T-29, ESP-33; 02/12/2026)**

- **Lista:** árvore plana por código com código, descrição, tipo, fazendas, situação, a etiqueta "Padrão Cerne" nos
  níveis do catálogo e "Centro padrão da fazenda" (o que entra no rateio sem outro padrão). Filtro por fazenda.
- **Campos com efeito (regra 1; Q-21):** tipo (Produtivo ou Rateado), fazendas e "Recebe apontamento", cada um com a
  ajuda dizendo o que faz. ~~"Condição"~~ sai da tela.
- **Rateado (regra 2):** aba "Distribuição": destinos analíticos, ativos e diferentes da origem, somando 100%, com o
  saldo à vista e a recusa apontando o destino (a mesma regra e a mesma frase no simulador).
- **Catálogo (regra 3):** os níveis Agricultura, Pecuária e Administração e apoio são "Padrão Cerne", sem "Editar"; o
  contratante cria descendentes ("Nova descendente"). ~~Rota de criar centro de topo sem botão~~: `/novo` volta para a
  lista.
- **Modelo por atividade (regra 4; aceite 2):** "Usar modelo por atividade" (no cabeçalho e no estado vazio guiado, C-08,
  da fazenda sem centro) cria os centros de agricultura, pecuária e administração já ligados à fazenda, sem digitar
  nada (premissa PF2-7). Centro analítico liga a ao menos uma fazenda (PF2-8).
- **Categorias vinculadas (regra 5; ESP-31, aceite 4):** só em leitura, com link para a categoria (a edição é lá).
- **Desativar e excluir (regra 9):** centro em uso só desativa, e o diálogo diz em quantos lugares é usado; sem uso,
  pode ser excluído; o nível do catálogo, não.
- **Leitura e histórico:** `/:id/detalhe` abre em leitura e `/:id` abre editando para quem pode (o Contador só
  consulta); salvar passa pelo diálogo com impacto (C-03), vigência (C-15) e motivo opcional (PF2-6); aba "Histórico"
  (C-04) e "Onde é usado" (categorias, rateios padrão, centros rateados, produtos e lançamentos).
- **Baixa de Estoque (D-22; regra 6; aceite 4):** o campo de centro de custo, que a API nunca grava, sai da tela
  (`/administrativo/baixa-estoque/nova`). O centro obrigatório na saída é da Requisição (ESP-34, onda F7).
- **Rateio (regra 8; aceite 5):** o centro padrão do produto entra no rateio da compra (ver [rateio-unico.md](rateio-unico.md)).

## O que mudou

**Onde fica:** telas `/cadastros-base/centros-custo` (lista), `/novo` (topo), `/novo/:parentUuid` (descendente), `/:uuid` (editar) · código `src/pages/CadastrosBase/CentroCusto/` · referência DS `centros-custo/CentroCustoCadastro.tsx`.

**Formulário alinhado ao DS (onda 5)**
- Campos de dados (Condição, Descrição, Ativo, Apontamento, Tipo, Antecessor) agrupados em `FormSection` ("Dados do centro de custo"), na ordem do DS.
- Rateio passa a vir depois do Antecessor, só com Tipo = Rateado.
- Mantidos: Ativo/Apontamento como Select Sim/Não (D2); caixa de Código/Classe e árvore de Categorias Financeiras (já existiam).
- i18n: `form.sectionData` (PtBr/EnUs/EsEs).

**API local de dev — escrita simulada (não portar)**
- `scripts/dev-db/resources/writes.mjs`: `POST/PUT/DELETE /cost-centers` em memória (lista, detalhe e opções refletem a camada).
- Código gerado (raiz = próximo inteiro; filho = `pai.N`), classe derivada do antecessor, rateio com código/descrição resolvidos.
- Erro 422 para descrição (≤ 40), condição, tipo, rateio vazio e antecessor não sintético; exclusão bloqueada se houver filhos.

**Onda F2 fiscal (protótipo, não portar; 02/12/2026)**
- Telas em `src/pages/CadastrosBase/CentroCusto/prototype/`: `CentrosCustoList.tsx` (lista, filtro por fazenda, estado
  vazio guiado), `CentroCustoDetail.tsx` (abas Dados, Distribuição, Categorias vinculadas, Onde é usado, Histórico;
  leitura, edição e novo descendente), `ActivityModelDialog.tsx` (modelo por atividade com a prévia dos nomes). Kit:
  `GuidedEmptyState`, `ChangeSaveDialog`, `ChangeHistory`, `DetailGrid` com `hint`, `RepeaterList`, `RemainingBalance`,
  `ToggleRow`, `Badge`, `StatusTag`.
- Rotas: com a flag, `router/index.tsx` troca as cinco rotas de centros pelas do protótipo (`/novo` volta para a lista);
  sem a flag, as de produção.
- `src/pages/Administrativo/BaixaEstoque/CreateBaixaEstoque.tsx`: o campo de centro sai com a flag.
- Regras puras (portáveis): `src/utils/costCenterRules.ts` (`checkDistribution`, `distributionTargets`,
  `canEditCenter`, `removalMode`, `centerProblems`, `activityModel`).
- Simulador: `managementStructureDemo.ts` — os centros de `purchaseParametersDemo.ts` (mesmos uuids) debaixo dos níveis
  do catálogo, "Geral — Santa Rita" rateado (Soja 60%, Milho 40%), "Cria — Boa Vista" recebendo apontamento, um
  inativo e a Fazenda Água Limpa sem centro (PF2-16). Com a flag, as opções de centros do rateio vêm daqui.

## Como validar

**Tela de produção (flag desligada)**
1. O usuário de dev não tem `costcenters_create` + `Gestor_Plataf`, então a criação de topo fica somente leitura. Use **descendente** (`/cadastros-base/centros-custo/novo/<uuid-de-um-centro-sintético>`) e **edição** (`/cadastros-base/centros-custo/<uuid>`).
2. Validado na tela: criar descendente (código 2.1) e editar.
3. Validado pela API de dev: rateio, erros 422 e exclusão com filhos.

**Protótipo (flag ligada)**
1. Cadastros Base › Estrutura › Centros de Custo: "Padrão Cerne" nos três níveis; "Geral — Santa Rita" é Rateado e
   "Centro padrão da fazenda".
2. Fazenda "Fazenda Água Limpa": estado vazio guiado → "Usar modelo por atividade" → "Criar centros": três centros
   criados e ligados à fazenda.
3. "Geral — Santa Rita" → aba "Distribuição" (60/40); "Editar" com 70% mostra "A distribuição soma 70% (diferença de
   30%).". "Categorias vinculadas" de "Soja — Santa Rita" só em leitura.
4. Contador (`contador@cerne-demo.test`): sem "Editar"; o botão do estado vazio fica desabilitado.
5. Nova baixa de estoque: sem o campo de centro de custo.

Testes automáticos: `npx vitest run src/utils/costCenterRules.test.ts src/mocks/dev-api/handlers/managementStructureDemo.test.ts`
(o `centro-custo-sem-botao-novo-topo.test.tsx` da tela de produção segue valendo).

Conferido no navegador em 02/12/2026 (flag ligada): lista, filtro por fazenda, estado vazio e modelo por atividade,
detalhe do rateado (distribuição e categorias), Contador em leitura. Baixa de Estoque e flag desligada: conferidas pelo
código.

## A fazer

- [ ] **Front:** o passo "Centros de custo" do painel Primeiros passos (`TourHelper`) abrir o modelo por atividade
  (ESP-33, aceite 2 completo; o painel não foi tocado nesta onda).
- [ ] **Backend:** retirar "Condição" do banco se o não uso se confirmar (Q-21); modelo por atividade no contratante
  novo; vínculo com categorias só pela categoria; centro padrão de produto e fornecedor alimentando o rateio.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 28/10/2026 | ffe55ee | Onda 5 · Formulário com `FormSection` na ordem do DS; escrita simulada de centros de custo na API de dev. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
| 02/12/2026 | (commit da onda F2 fiscal) | Protótipo da onda F2 atrás de `FISCAL_PROTOTYPE`: lista e detalhe sem "Condição", Rateado com distribuição, "Padrão Cerne", modelo por atividade, categorias em leitura, histórico e impacto; Baixa de Estoque sem o campo de centro (D-22) |
