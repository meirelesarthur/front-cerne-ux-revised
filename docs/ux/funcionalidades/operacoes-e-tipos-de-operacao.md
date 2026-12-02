# Operações e Tipos de operação (cadastros fiscais)

Atualizado em 02/12/2026 · Status: protótipo (não portar)

Relacionados: [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano em ondas da reunião de
Suprimentos), [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Ordem de compra)

> Tela de apresentação, só com dados de demonstração. Tudo fica na memória do navegador: recarregar a página volta ao
> início. Nada vai para a API e nada disso deve ser portado enquanto o backend não existir.

## Regras vigentes

- **01/12 — Operação é o nome; a regra mora no Tipo de operação** (reunião de Suprimentos). A Operação é o que a
  pessoa lê na ordem de compra e nas notas (é a antiga natureza de operação, com outro nome). O Tipo de operação guarda
  a configuração: direção, produto ou serviço, finalidade e o que gera.
- **01/12 — Uma Operação serve a todos os documentos:** ordem de compra, nota de entrada, nota de saída, nota de
  serviço, frete e RPA.
- **01/12 — Cada Operação tem um único Tipo de operação, obrigatório.** O nome da Operação é livre.
- **01/12 — O que o Tipo de operação gera:** financeiro (conta a pagar ou a receber), estoque (entrada ou saída do
  item), fiscal (escrituração) e contábil (lançamento). Num tipo novo, a finalidade sugere os efeitos: bonificação não
  gera financeiro; consumo, imobilizado e frete não movimentam estoque. A pessoa pode mudar depois.
- **01/12 — Tipo em uso não se exclui:** a lista avisa que é preciso trocar o tipo das operações antes.
- **02/12 — "Natureza de Operação" passa a se chamar "Operações"** (decisão do dono): é o mesmo conceito — a Operação é a
  antiga natureza de operação. Com o protótipo ligado, o item **Natureza de Operação (`cad-fis-nat`) sai do menu** e
  `/cadastros-base/natureza-operacao` (lista, `/novo` e `/:id`) **redireciona para as Operações**. O código de produção
  da natureza fica (vale sem o protótipo).
- **02/12 — Caminho:** as Operações ficam em **`/cadastros-base/operacoes`** (a "Operações" agrícola saiu do menu; quem
  cuida disso é a frente de Tipos de serviço e Serviços). `/cadastros-base/operacoes-fiscais` virou só
  redirecionamento (mantém o resto do caminho: `/novo` e `/:uuid`).
- **02/12 — Os campos fiscais da natureza (CFOP, tributação, finalidade da nota e afins) migram para a Operação e o
  Tipo de operação na frente fiscal.** O protótipo ainda não tem esses campos (ver "A fazer").
- **02/12 — A Operação é o "tipo" da Solicitação e da Cotação** (decisão do dono): ela pauta as mecânicas por trás —
  produto ou serviço vem do Tipo de operação dela, a alçada usa o tipo de operação e, no futuro, as restrições de
  produto. Na Solicitação, o campo ~~"Produto ou serviço"~~ virou **Operação** (as ativas de entrada); por baixo, para a
  API de hoje, grava o tipo legado derivado do "produto ou serviço" do Tipo: **produto → P, serviço → S, ambos → P**.
  A Cotação herda a Operação da Solicitação (pode trocar enquanto aberta); a Ordem já tinha (cabeçalho e linha).
  Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).
- ~~**Provisório:** as telas ficam em Cadastros › Fiscais, ao lado de Natureza de Operação, e usam as permissões dela
  (`natop_*`). O caminho de Operações é `/cadastros-base/operacoes-fiscais`, porque `/cadastros-base/operacoes` é a
  operação agrícola.~~ Substituída em 02/12/2026 pelas três regras acima. As telas continuam em Cadastros › Fiscais e
  com as permissões da natureza (`natop_*`).

## O que mudou

**Menu Cadastros › Fiscais:** dois itens novos depois de "Natureza de Operação": "Operações" (`cad-fis-ope`) e "Tipos
de operação" (`cad-fis-tpo`). Os dois só aparecem com o protótipo ligado (`PURCHASE_ORDER_PROTOTYPE`).
Arquivos: `src/config/v2/navigationTree.ts`, `src/config/v2/navigationPermissions.ts`, `languageSidebar.ts` e
`languageSidebarDescriptions.ts` nos 3 idiomas. **02/12/2026:** com o protótipo, "Natureza de Operação" (`cad-fis-nat`)
sai do menu e "Operações" fica no lugar dela; a descrição da central diz "A antiga natureza de operação: …" (3 idiomas).

**Rotas (02/12/2026, protótipo):** Operações em `/cadastros-base/operacoes`, `/novo` e `/:uuid` (`natop_view`),
declaradas **antes** da rota agrícola de mesmo caminho (`/cadastros-base/operacoes`, `cad-agr-ope`): com o mesmo peso, o
React Router fica com a primeira. `/cadastros-base/operacoes-fiscais/*` redireciona para `/cadastros-base/operacoes/*`
(`RedirectLegacyFiscalOperations`, mesmo resto do caminho); `/cadastros-base/natureza-operacao`, `/novo`, `/:id` e `/*`
redirecionam para `/cadastros-base/operacoes` (os ids da natureza não são de Operação). Arquivos:
`src/router/index.tsx`, `OperacoesFiscais/operationService.ts` (`OPERATIONS_ROUTE`, `LEGACY_OPERATIONS_ROUTE`,
`NATURE_OPERATION_ROUTE`). **Ponto de merge:** nesta branch a rota agrícola e o item `cad-agr-ope` ainda existem (a
outra frente os tira); depois do merge sobra só a rota fiscal. Até lá, o item agrícola do menu também abre as
Operações fiscais.

**Tipos de operação** (`/cadastros-base/tipos-de-operacao`):

- Lista com Nome (e descrição), Direção, Produto ou serviço, Finalidade, Gera (etiquetas) e Status. A busca procura no
  nome e na descrição.
- Formulário com Nome, Descrição e Status; seção "Regra do tipo" (Direção, Produto ou serviço, Finalidade) e seção "O
  que gera" (4 interruptores `ToggleRow`, cada um com explicação no ícone de ajuda).
- Arquivos: `src/pages/CadastrosBase/OperacoesFiscais/TiposOperacaoList.tsx`, `CreateOrUpdateTipoOperacao.tsx`.

**Operações** (`/cadastros-base/operacoes`; ~~`/cadastros-base/operacoes-fiscais`~~ até 02/12):

- Lista com Nome (e descrição), Tipo de operação, Direção, Produto ou serviço e Status. Direção e produto/serviço vêm do
  tipo, só para leitura.
- Formulário com Nome, Tipo de operação (obrigatório), Descrição e Status. Abaixo, o quadro "O que esta operação faz"
  mostra a regra do tipo escolhido.
- Arquivos: `OperacoesList.tsx`, `CreateOrUpdateOperacao.tsx`.

**Peças comuns** (mesma pasta): `operationRules.ts` (listas fixas, sugestão de efeitos pela finalidade; teste em
`operationRules.test.ts`), `operationService.ts` (chamadas e rotas), `EffectBadges.tsx` (etiquetas com o `Badge` do
kit), `HeaderTable.tsx` (botão Novo e clique na linha).

**Kit usado:** `PageHeader`, `ListToolbar`, `Table`, `StatusTag`, `Badge`, `FormContainer`, `FormSection`,
`ToggleRow`, `Select`, `Input`.

**Textos:** módulo `fiscalOperations` nos 3 idiomas (`languageFiscalOperations.ts`) e tipo em
`src/@types/language/module-fiscal-operations/index.ts`.

**Dados de demonstração (não portar):** `src/mocks/dev-api/handlers/fiscalOperationsDemo.ts`, caminhos
`/prototype/operation-types` e `/prototype/fiscal-operations`. São 7 tipos (Compra para consumo, Compra de insumos,
Compra de imobilizado, Bonificação recebida, Serviço tomado, Frete sobre compra, Venda de produção) e 14 operações
(4 entraram na Onda 2, para as Ordens de compra de demonstração: combustíveis e lubrificantes, peças de reposição,
aplicação por terceiros e energia elétrica; 02/12, mão de obra de terceiros, para a 0020). ~~13 operações~~.

**Seletor de Operação da Ordem de compra (Onda 2, 01/12):** `GET /prototype/fiscal-operations/options?direction=entrada`
devolve só as operações ativas, de tipo ativo, com a direção pedida (`{ uuid, name, operation_type }`). Serviço
`listOperationOptions` em `operationService.ts`. O mock também exporta `DEMO_OPERATION` e `demoOperationRef`, que
`purchaseOrdersDemo.ts` usa para pôr a operação nas Ordens. **02/12 (Onda 5):** a opção traz também
`generates_financial` (do Tipo): a Ordem de compra usa para saber se a linha é **bonificação** (fora do total financeiro
e das parcelas). O mock ganhou `DEMO_OPERATION.bonificacao` ("Bonificação de fornecedor") e
`demoOperationGeneratesFinancial`. **02/12 (objeto único de compra):** a opção traz também `item_kind` (o "produto ou
serviço" do Tipo), de onde a Solicitação tira o tipo legado (`legacyTypeOfOperationKind` em
`Solicitacao/prototype/requestItemKind.ts`, com teste; o atalho `?tipo=` restringe as opções com `operationMatchesType`);
o mock exporta `demoOperationItemKind` e ganhou a 14ª operação, "Mão de obra de terceiros (diárias)" (Serviço tomado),
para a 0020 (colheita por equipe temporária), que virou Ordem de compra. As mesmas opções alimentam o **filtro de
Operação** das listas de Suprimentos (`useOperationFilterOptions`).

## Como validar

1. Com os dados de demonstração, abrir Cadastros › Fiscais › Tipos de operação: 7 tipos. "Bonificação recebida" gera
   Estoque, Fiscal e Contábil, mas não Financeiro.
2. Novo tipo: trocar a Finalidade para Bonificação desliga "Gera financeiro"; para Consumo, desliga "Movimenta estoque".
3. Excluir "Compra de insumos": aparece o aviso de tipo em uso e nada é excluído.
4. Operações › Novo: escolher "Compra de insumos" mostra Entrada · Produto · Insumo e as etiquetas. Salvar volta à
   lista com a operação nova.
5. Ordens de compra › Nova ordem avulsa: o seletor Operação lista só as operações ativas de entrada (não aparece
   "Venda de soja").
5a. (02/12, objeto único) Solicitações de compra › Novo: o campo é **Operação** (as mesmas opções); escolher "Compra de
   fertilizantes" grava o tipo P por baixo. Com `?tipo=S`, só aparecem as operações de serviço. Conferido no navegador
   em 02/12/2026 (nova solicitação 0032 com "Compra de fertilizantes"; coluna e filtro Operação na lista).
6. (02/12) Cadastros › Fiscais não tem "Natureza de Operação"; "Operações" abre `/cadastros-base/operacoes`. Abrir
   `/cadastros-base/natureza-operacao` (ou `/natureza-operacao/novo`) leva às Operações; abrir
   `/cadastros-base/operacoes-fiscais/novo` leva a `/cadastros-base/operacoes/novo`. Conferido no navegador em
   02/12/2026 (menu Fiscais: Emissores NFe, Sincronização DFe, NFSe Recebidas, Regras Fiscais, Contador, Operações,
   Tipos de operação, Informações Complementares, Plano de Contas; trilha "Cadastros Base / Operações").
7. Testes: `npx vitest run src/pages/CadastrosBase/OperacoesFiscais` e `npx tsc --noEmit -p .`.

## A fazer

- [x] ~~**Produto:** decidir se "Operações" substitui a "Natureza de Operação" no menu (um cadastro só) ou se as duas
  convivem até a frente fiscal terminar.~~ Decidido em 02/12/2026: substitui ("Natureza de Operação" passa a se chamar
  "Operações"); feito no protótipo (menu, rotas e redirecionamentos).
- [x] ~~**Produto:** o menu passa a ter duas "Operações" (Agrícolas, que é a operação de campo, e Fiscais). Decidir o nome
  definitivo de uma delas.~~ Decidido em 02/12/2026: a "Operações" agrícola sai do menu (frente de Tipos de serviço) e
  "Operações" é a fiscal, em `/cadastros-base/operacoes`.
- [ ] **Merge (Atlas):** juntar com a branch da frente de serviços — lá sai a rota agrícola de `/cadastros-base/operacoes`
  e o item `cad-agr-ope`; aqui entra a rota fiscal no mesmo caminho (declarada antes da agrícola, com o protótipo).
- [ ] **Frente fiscal:** levar os campos da natureza de operação (CFOP, tributação, finalidade da nota e afins) para a
  Operação e o Tipo de operação; definir permissões próprias no lugar de `natop_*`.
- [x] **Front:** usar a Operação na Ordem de compra, no lugar de Tipo e Categoria (Onda 2 do plano, 01/12).
- [x] **Front:** usar a Operação na Cotação, quando ela virar tela própria (Onda 4 do plano). 02/12: também na
      Solicitação, no lugar de "Produto ou serviço" (decisão do dono), e como coluna e filtro das listas.
- [ ] **Backend:** `operation_uuid` no POST/PUT de `/request-purchases` e no filtro das listas; tipo legado derivado do
      Tipo de operação (ou o `type` deixa de ser pedido).
- [ ] **Front:** restringir os tipos de operação pelo tipo de produto do item (Onda 4 do plano).
- [ ] **Frente fiscal:** detalhe por tipo de operação (CFOP por cenário, tributação por UF, operação vinculada,
  finalidade da nota), conforme o levantamento fiscal.
- [ ] **Backend:** tabelas, permissões próprias e API dos dois cadastros.

**Pendências de decisão:** ~~as duas primeiras caixas acima~~ decididas em 02/12/2026.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 01/12/2026 | `36d29f1` | Cadastros simples de Operações e Tipos de operação em Cadastros › Fiscais, com dados de demonstração |
| 01/12/2026 | (commit da Onda 2) | Onda 2: opções de Operação por direção para a Ordem de compra (`/options?direction=`), 4 operações novas de demonstração |
| 02/12/2026 | (este commit) | Onda 5: `generates_financial` na opção de Operação (linha de bonificação da Ordem de compra) |
| 02/12/2026 | (commit das decisões de 02/12) | Decisão do dono: "Natureza de Operação" passa a se chamar "Operações" — `cad-fis-nat` sai do menu com o protótipo e a rota da natureza redireciona; Operações em `/cadastros-base/operacoes` (antes da rota agrícola, ponto de merge), `/operacoes-fiscais` só redireciona; campos fiscais da natureza migram para Operação/Tipo na frente fiscal; pendências de produto decididas |
| 02/12/2026 | (commit do objeto único) | Decisão do dono: a Operação é o "tipo" da Solicitação e da Cotação (tipo legado derivado do Tipo: produto → P, serviço → S, ambos → P); `item_kind` na opção, `demoOperationItemKind`, 14ª operação de demonstração; filtro de Operação nas listas |
