# Operações e Tipos de operação (cadastros fiscais)

Atualizado em 02/12/2026 · Status: protótipo (não portar)

Relacionados: [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano em ondas da reunião de
Suprimentos), [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Ordem de compra),
[parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (Alçadas por tipo de operação),
[tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md) (Serviço com categoria financeira padrão, D-21),
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (ondas fiscais F1 a F10), [kit-fiscal.md](kit-fiscal.md) (peças
fiscais do kit, glossário, catálogos, registro de alterações e usuários por perfil)

> Tela de apresentação, só com dados de demonstração. Tudo fica na memória do navegador: recarregar a página volta ao
> início. Nada vai para a API e nada disso deve ser portado enquanto o backend não existir.

## Regras vigentes

**Onda F1 da fila fiscal (02/12/2026; só com `FISCAL_PROTOTYPE`)**

- **Tipos de operação → "Exportar"** (T-26; ESP-03, aceite 5): baixa a lista inteira para o contador, num arquivo CSV
  gerado no navegador (`;` e acentos que o Excel abre direto): tipo, descrição, direção, produto ou serviço, uso da
  compra, o que gera, tipos de produto aceitos, vínculos e as Operações do cliente (com "(inativa)").
- **"O que significa?"** (ESP-07, aceite 4) nas listas de Operações e de Tipos de operação: abre o glossário canônico
  (os 12 termos da seção 7.9 do Doc. 2, uma frase cada, com busca). Sem rota.
- **A ficha do Tipo mostra a etiqueta "Padrão Cerne"** (o "Vale para" da seção 7.3 do Doc. 2), com a regra no hint
  ("você consulta e usa, mas não cria, não altera nem exclui"). ~~Subtítulo "Tipo fixo da plataforma: não se cria, não
  se edita e não se exclui."~~ Substituído em 02/12/2026 (alta fidelidade: regra não vira texto na tela).
- **Quem só consulta abre a Operação em modo leitura** (critério geral 5; ESP-05, regra 4): clicar na linha abre com
  `natop_view` (antes pedia `natop_edit`); o título é o nome da Operação, os campos ficam desabilitados e não há
  "Salvar". A lista não mostra menu de ações vazio. Para conferir: usuário de demonstração Contador (`kit-fiscal.md`).
- **O tipo de produto aceito vale na compra** (ESP-03, regra 4; ESP-08, aceite 11): a busca de itens da Ordem avulsa
  e da Cotação direta só traz os produtos aceitos pelo Tipo da Operação da linha (detalhe em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md)); regra
  `acceptsProductType`. A opção de Operação (`/options`) traz `accepted_product_types`.
- **Hint de "Vínculos"** reescrito sem "só informativo": diz qual tipo desfaz, entrega ou é contrapartida de qual e que
  a devolução e a remessa só são oferecidas a partir de um documento cujo tipo permite (ESP-03, regra 5; o efeito chega
  na F8).

> 02/12/2026 (leva 2 da Ordem): a "Categoria financeira padrão" da Operação passou a alimentar o rateio da Ordem de
> compra — ver a regra logo abaixo de "Campos novos da Operação".

**Decisões do dono de 02/12/2026 (convergência Suprimentos × fiscal; `convergencia-suprimentos-fiscal.md`, seções 3,
4 e 5.1; Doc. 2: ESP-03, T-26, ESP-08. Na versão 1.6 dos documentos fiscais, a ESP-22, a UT-22 e a T-16 deixaram de
existir: o conteúdo foi para a ESP-08, regras 15 a 18 e aceites 11 a 13, e para a ESP-03)**

- **02/12 — Tipos de operação = lista fixa da plataforma, só consulta** (ESP-03, regra 1; T-26). O cliente não cria,
  não edita e não exclui tipos: saem Novo, Editar e Excluir; a lista e a ficha (`/:uuid`) são só leitura;
  `/cadastros-base/tipos-de-operacao/novo` redireciona para a lista. A lista é montada pela equipe Cerne e validada
  com o especialista. Os uuids `demo-ot-001…007` continuam os mesmos (as Alçadas os usam).
- **02/12 — A lista completa (16 tipos).** Entrada de compra: Compra para consumo, Compra de insumos, Compra para
  revenda, Compra de imobilizado, Serviço tomado, Frete sobre compra, Bonificação recebida, Compra para entrega futura.
  Outras entradas: Devolução de venda, Transferência recebida, Simples remessa recebida. Saída: Venda de produção,
  Devolução de compra, Transferência enviada, Venda para entrega futura, Simples remessa enviada.
- **02/12 — Cada tipo mostra:** direção, produto ou serviço, uso da compra (só nos de entrada de compra), efeitos,
  **tipos de produto aceitos** (vocabulário fiscal da ESP-03: insumo, produção própria, mercadoria para revenda, uso e
  consumo, imobilizado, serviço — sem "Outros") e, quando houver, **vínculos**, só como texto informativo (Devolução
  de venda desfaz Venda de produção; Devolução de compra desfaz as compras de produto; Simples remessa recebida entrega
  a Compra para entrega futura; Simples remessa enviada entrega a Venda para entrega futura; Transferência enviada é
  contrapartida da recebida). A ficha também lista as Operações do cliente ligadas ao tipo (ESP-03, aceite 5).
- **02/12 — Efeitos: só "Gera financeiro" e "Movimenta estoque".** ~~"Gera fiscal" e "Gera contábil"~~ saíram (campos
  sem efeito; Q-21 e D-04: nada gera lançamento contábil e não há escrituração). Entrega futura gera financeiro e não
  movimenta estoque; simples remessa movimenta estoque e não gera financeiro (ESP-03, regra 6).
- **02/12 — ~~"Finalidade"~~ vira "Uso da compra"** (colidia com a finalidade da NF-e): consumo, insumo, revenda,
  imobilizado, serviço, frete, bonificação; **sem "Outros"**, e só nos tipos de entrada de compra. "Tipo de compra" =
  entrada com uso da compra (`isPurchaseType`): é o que a Solicitação, a Cotação e a Ordem de compra oferecem
  (`/options?direction=entrada`) e o que as Alçadas listam (com financeiro).
- **02/12 — Operação = a natureza de operação evoluída** (mesmo conceito; na API, **a mesma tabela**, D-15 — só o Tipo
  é novo).
- **02/12 — Nova operação nasce de um modelo** (ESP-08, regras 9 e 15 a 18, versão 1.6): o formulário começa pela escolha
  do modelo (lista de modelos por tipo, ex.: "Compra de defensivos — Compra de insumos"), que define o tipo e
  preenche o nome (ajustável) e os padrões da compra. O tipo não muda depois; na edição, o **modelo de origem** aparece
  só leitura (ou "Sem modelo (cadastro anterior)").
- **02/12 — Aviso de duplicidade** (ESP-08, regra 10): se já existe operação **ativa** do mesmo tipo com nome parecido
  (sem acento, sem caixa, palavras de ligação e plural simples ignorados — `findSimilarOperation`), a tela mostra um
  aviso com link para ela. **Não bloqueia.**
- **02/12 — Campos novos da Operação:** **"Categoria financeira padrão"** (opcional; só nos tipos de compra que geram
  financeiro; a classificação Custeio/Investimento vem da categoria, D-21; ~~pré-preenche o rateio da Ordem na próxima
  leva~~ — feito na leva 2 da Ordem, abaixo) e **"Exige ordem de compra na entrada"** (interruptor; só nos tipos de
  entrada de compra; ESP-08, regras 15 a 18, versão 1.6).
- **02/12/2026 (dono, leva 2 da Ordem) — A categoria padrão é a 1ª origem do rateio da Ordem** (ESP-30, regra 5:
  Operação → produto → fornecedor → categoria na fazenda), só nas linhas que viram custo na compra (item sem armazém e
  serviço; Q-22/ESP-34). A Operação **não tem centro de custo**: o centro vem da fazenda da Ordem. Sem produto
  cadastrado na linha, o **"Movimenta estoque"** do Tipo decide se ela conta como item de armazém (premissa PR-2).
  Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Custo,
  rateio e saldo da Ordem").
- ~~**02/12 — Seção "Dados fiscais" só leitura,** com uma frase: "Chegam com a reestruturação fiscal: CFOP do cenário,
  finalidade da NF-e, regras por UF e mensagens." Sem campos falsos.~~ Substituída em 02/12/2026 (alta fidelidade,
  decisão do dono): a seção **não aparece** até os campos fiscais existirem (onda F5 da fila fiscal).
- **02/12 — A lista de Operações mostra** Nome, Tipo de operação, Direção, Uso da compra, Categoria padrão e Status
  (~~Produto ou serviço~~ saiu da lista; continua no quadro "O que esta operação faz").
- **02/12 — Sem etiquetas:** os efeitos aparecem em texto ("Financeiro, Estoque"; "Sim"/"Não" na ficha);
  ~~`EffectBadges`~~ saiu.

**Regras anteriores que continuam**

- **01/12 — Operação é o nome; a regra mora no Tipo de operação** (reunião de Suprimentos). A Operação é o que a
  pessoa lê na ordem de compra e nas notas (é a antiga natureza de operação, com outro nome). O Tipo de operação guarda
  a configuração: direção, produto ou serviço, ~~finalidade~~ uso da compra, o que gera e os tipos de produto aceitos.
- **01/12 — Uma Operação serve a todos os documentos:** ordem de compra, nota de entrada, nota de saída, nota de
  serviço, frete e RPA.
- **01/12 — Cada Operação tem um único Tipo de operação, obrigatório.** O nome da Operação é livre (desde 02/12, o tipo
  vem do modelo).
- **02/12 — "Natureza de Operação" passa a se chamar "Operações"** (decisão do dono): é o mesmo conceito — a Operação é a
  antiga natureza de operação. Com o protótipo ligado, o item **Natureza de Operação (`cad-fis-nat`) sai do menu** e
  `/cadastros-base/natureza-operacao` (lista, `/novo` e `/:id`) **redireciona para as Operações**. O código de produção
  da natureza fica (vale sem o protótipo).
- **02/12 — Caminho:** as Operações ficam em **`/cadastros-base/operacoes`** (a "Operações" agrícola saiu do menu; quem
  cuida disso é a frente de Tipos de serviço e Serviços). `/cadastros-base/operacoes-fiscais` virou só
  redirecionamento (mantém o resto do caminho: `/novo` e `/:uuid`).
- **02/12 — Os campos fiscais da natureza (CFOP, tributação, finalidade da nota e afins) migram para a Operação ~~e o
  Tipo de operação~~ na frente fiscal** (o Tipo é fixo desde a decisão da leva fiscal). O protótipo ainda não tem esses
  campos; eles entram na onda F5 da fila fiscal (ver "A fazer").
- **02/12 — A Operação é o "tipo" da Solicitação e da Cotação** (decisão do dono): ela pauta as mecânicas por trás —
  produto ou serviço vem do Tipo de operação dela, a alçada usa o tipo de operação e, no futuro, as restrições de
  produto. Na Solicitação, o campo ~~"Produto ou serviço"~~ virou **Operação** (as ativas de entrada); por baixo, para a
  API de hoje, grava o tipo legado derivado do "produto ou serviço" do Tipo: **produto → P, serviço → S, ambos → P**.
  A Cotação herda a Operação da Solicitação (pode trocar enquanto aberta); a Ordem já tinha (cabeçalho e linha).
  Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).

**Regras substituídas**

- ~~**01/12 — O que o Tipo de operação gera:** financeiro, estoque, fiscal (escrituração) e contábil (lançamento). Num
  tipo novo, a finalidade sugere os efeitos (`suggestedEffects`): bonificação não gera financeiro; consumo, imobilizado e
  frete não movimentam estoque. A pessoa pode mudar depois.~~ Substituída em 02/12/2026: só financeiro e estoque, e o
  tipo é fixo (os efeitos vêm da base da plataforma).
- ~~**01/12 — Tipo em uso não se exclui:** a lista avisa que é preciso trocar o tipo das operações antes.~~ Substituída
  em 02/12/2026: nenhum tipo se exclui (lista fixa).
- ~~**01/12 — Cadastro editável de Tipos de operação** (Nome, Descrição, Status, Direção, Produto ou serviço,
  Finalidade e 4 interruptores).~~ Substituída em 02/12/2026 (lista fixa, só consulta).
- ~~**01/12 — Operação: Nome, Tipo de operação (seletor), Descrição e Status.**~~ Substituída em 02/12/2026 (nasce de
  modelo; categoria padrão e "exige ordem"; tipo fixo).
- ~~**Provisório:** as telas ficam em Cadastros › Fiscais, ao lado de Natureza de Operação, e usam as permissões dela
  (`natop_*`). O caminho de Operações é `/cadastros-base/operacoes-fiscais`, porque `/cadastros-base/operacoes` é a
  operação agrícola.~~ Substituída em 02/12/2026 pelas regras de nome e caminho acima. As telas continuam em Cadastros
  › Fiscais e com as permissões da natureza (`natop_*`).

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

**Tipos de operação** (`/cadastros-base/tipos-de-operacao`) — **só consulta desde 02/12/2026**:

- Lista com Nome (e descrição), Direção, Produto ou serviço, Uso da compra, Gera (texto: "Financeiro, Estoque",
  "Estoque", "Nenhum"), Tipos de produto aceitos e Operações (quantas usam). Sem "Novo", sem ações de editar/excluir;
  ~~Finalidade~~, ~~Gera (etiquetas)~~ e ~~Status~~ saíram. 20 por página (os 16 tipos cabem numa página); entradas
  primeiro, depois saídas. A busca procura no nome e na descrição.
- Clicar na linha abre a **ficha só leitura** (`TipoOperacaoFicha.tsx`): descrição, ~~aviso "Tipo fixo da plataforma"~~
  etiqueta "Padrão Cerne" com hint no canto do cabeçalho (F1, `Badge` + `HintIcon` no `headerActions` do
  `FormContainer`), "O que o tipo faz" (`DetailGrid` do kit: Direção, Produto ou serviço, Uso da compra — só entrada —, Gera financeiro,
  Movimenta estoque, Tipos de produto aceitos), "Vínculos" (uma linha por tipo de vínculo: "Desfaz: …", "Desfeito por:
  …", "Entrega de: …", "Entregue por: …", "Contrapartida de: …") e "Operações deste tipo" (links para as Operações).
- `/cadastros-base/tipos-de-operacao/novo` redireciona para a lista (`router/index.tsx`).
- **Onda F1 (02/12/2026, `FISCAL_PROTOTYPE`):** no cabeçalho da lista, "O que significa?" (`GlossaryLink`, kit) e o
  botão "Exportar" (com dica): lê a lista inteira (`listOperationTypes`, 100 por página) e baixa
  `tipos-de-operacao.csv` (`downloadBlob`), montado por `operationTypesExport.ts` (`operationTypesCsv`, puro, com
  teste). O subtítulo da página passou a dizer só o que a tela mostra.
- Arquivos: `TiposOperacaoList.tsx`, `TipoOperacaoFicha.tsx` (novo); ~~`CreateOrUpdateTipoOperacao.tsx`~~ (removido);
  `operationTypesExport.ts` (F1).

**Operações** (`/cadastros-base/operacoes`; ~~`/cadastros-base/operacoes-fiscais`~~ até 02/12):

- Lista com Nome (e descrição), Tipo de operação, Direção, Uso da compra, Categoria padrão e Status (02/12;
  ~~Produto ou serviço~~ saiu da lista).
- Formulário (02/12): **Modelo** (obrigatório na criação; na edição, "Modelo" só leitura com o modelo de origem), Nome,
  Descrição e Status; aviso de duplicidade (o `ParameterNotice` das parametrizações, com link "Abrir operação");
  seção "Padrões da compra" (Categoria financeira padrão e o interruptor "Exige ordem de compra na entrada", cada um só
  quando o tipo aceita); "O que esta operação faz" (a regra do tipo, só leitura, com o nome do tipo); ~~"Dados fiscais"
  (a frase)~~ (saiu em 02/12/2026, alta fidelidade). ~~Seletor de Tipo de operação~~ saiu (o tipo vem do modelo).
- **Onda F1 (02/12/2026, `FISCAL_PROTOTYPE`):** "O que significa?" no cabeçalho da lista; a linha abre com `natop_view`
  (`HeaderTable.tsx`); sem permissão de salvar, o título do formulário é o nome da Operação (modo leitura); a coluna de
  ações não mostra menu vazio para quem só consulta.
- Arquivos: `OperacoesList.tsx`, `CreateOrUpdateOperacao.tsx`, `HeaderTable.tsx`.

**Peças comuns** (mesma pasta): `operationRules.ts` (listas fixas — direção, produto ou serviço, uso da compra, tipos
de produto —, efeitos, `isPurchaseType`, `acceptsDefaultCategory`, vínculos `typeLinksOf`/`linkLines` e o aviso de
duplicidade `normalizeOperationName`/`areSimilarOperationNames`/`findSimilarOperation`; teste em
`operationRules.test.ts`; ~~`suggestedEffects`~~ saiu), `operationService.ts` (chamadas e rotas; sem criar, editar ou
excluir tipo; `listOperationTemplates`), `financialCategories.ts` (novo: categorias financeiras de demonstração com a
classificação Custeio/Investimento, D-21; usado pela Operação e pelo Serviço), `OperationTypeFacts.tsx` (novo: a regra
do tipo em texto, fonte única da ficha e do quadro da Operação; `OperationLink`), `HeaderTable.tsx` (botão Novo e
clique na linha; com `readOnly`, sem Novo e a linha abre a ficha). ~~`EffectBadges.tsx`~~ (removido: sem etiquetas).

**Alçadas (`ApprovalTiersSettings.tsx`):** os tipos oferecidos passam a ser os de **compra** que geram financeiro
(`isPurchaseType && generates_financial`), no lugar de "entrada que gera financeiro" — senão Devolução de venda
entraria. O `operation_type_uuid` das alçadas não mudou.

**Kit usado:** `PageHeader`, `ListToolbar`, `Table`, `StatusTag`, `FormContainer`, `FormSection`, `DetailGrid`
(`ViewField`), `InputReadOnly`, `ToggleRow`, `Select`, `Input`, `QueryErrorState` e o `ParameterNotice` das
parametrizações. ~~`Badge`~~ saiu.

**Menu:** a descrição de "Tipos de operação" (`cad-fis-tpo`) diz "Lista fixa da plataforma, só consulta: o que cada
tipo faz e que produtos aceita." (3 idiomas, `languageSidebarDescriptions.ts`).

**Textos:** módulo `fiscalOperations` nos 3 idiomas (`languageFiscalOperations.ts`) e tipo em
`src/@types/language/module-fiscal-operations/index.ts` (02/12: `options.purchaseUse`, `productType`, `linkKind`,
`classification`; `facts`; `operationType.detail`; `operation.form` com modelo, duplicidade, padrões e dados fiscais;
~~`options.purpose`~~, ~~`operationType.form`~~ e ~~`inUseError`~~ saíram). Onda F1 (02/12/2026):
`operationType.list.export`, `operationType.detail.platformDefault`/`platformDefaultHint` (~~`readOnlyNote`~~ saiu) e
`productFilter` (busca de itens pelo tipo de produto), nos 3 idiomas e no tipo.

**Dados de demonstração (não portar):** `src/mocks/dev-api/handlers/fiscalOperationsDemo.ts`, caminhos
`/prototype/operation-types` (só leitura: lista, `/options`, detalhe; ~~criar, editar, excluir~~),
`/prototype/fiscal-operations` (lista, `/options?direction=`, `/templates`, detalhe, criar, editar, excluir) e
`/prototype/financial-categories/options`. São **16 tipos** (~~7~~; os 7 de 01/12 com os mesmos uuids), **27 modelos**
(`demo-om-001…027`, por tipo), **10 categorias financeiras** (Custeio: Insumos agrícolas, Combustíveis e lubrificantes,
Manutenção de máquinas, Serviços de terceiros, Mão de obra, Fretes, Material de consumo; Investimento: Máquinas e
implementos, Benfeitorias, Formação de lavoura) e 14 operações, agora com modelo de origem, categoria padrão coerente
(ex.: defensivos → Insumos agrícolas; frete → Fretes; energia elétrica sem categoria) e "exige ordem" nas compras de
insumos e de imobilizado. O mock exporta, para os outros mocks (a próxima leva usa no rateio da Ordem):
**`DEMO_FINANCIAL_CATEGORIES`** (a lista), **`DEMO_FINANCIAL_CATEGORY`** (uuids por chave), **`demoFinancialCategory(uuid)`**
e **`demoOperationDefaultCategory(operationUuid)`** (categoria padrão de uma operação).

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
Operação** das listas de Suprimentos (`useOperationFilterOptions`). **02/12 (lista fixa):** com `direction=entrada`,
as opções trazem só operações de **tipo de compra** (`isPurchaseType`; Devolução de venda, Transferência recebida e
Simples remessa recebida ficam de fora da Solicitação, Cotação e Ordem); cada opção traz também `operation_type_uuid`
(aviso de duplicidade), `purchase_use` e `financial_category_uuid` (rateio da Ordem, próxima leva). Sem `direction`,
vêm todas as ativas (o formulário da Operação usa para o aviso de duplicidade).

## Como validar

1. (02/12) Cadastros › Fiscais › Tipos de operação: 16 tipos numa página, entradas primeiro; sem botão "Novo" e sem
   ações de editar ou excluir. "Bonificação recebida": Uso da compra Bonificação, Gera "Estoque"; "Venda de produção":
   Uso da compra "—", Gera "Financeiro, Estoque", aceita Produção própria. ~~7 tipos; Fiscal e Contábil.~~
2. (02/12) Clicar em "Devolução de venda": ficha só leitura com "Desfaz: Venda de produção" e "Nenhuma operação usa
   este tipo". Clicar em "Compra de insumos": "Desfeito por: Devolução de compra" e os links para Compra de defensivos,
   de fertilizantes e de sementes. Abrir `/cadastros-base/tipos-de-operacao/novo` volta para a lista.
   ~~Novo tipo: trocar a Finalidade sugere os efeitos. Excluir "Compra de insumos" mostra o aviso de tipo em uso.~~
3. (02/12) Operações: colunas Tipo de operação, Direção, Uso da compra e Categoria padrão ("Compra de defensivos":
   Compra de insumos · Entrada · Insumo · Insumos agrícolas; "Venda de soja": Saída, "—", "—").
4. (02/12) Operações › Novo: o primeiro campo é **Modelo**. Escolher "Compra de defensivos — Compra de insumos" preenche
   o Nome, a Categoria (Insumos agrícolas) e liga "Exige ordem de compra na entrada"; o quadro mostra Compra de insumos ·
   Entrada · Produto · Insumo · Gera financeiro Sim · Movimenta estoque Sim · Insumo. Aparece o **aviso** "Já existe a
   operação ativa "Compra de defensivos" deste tipo…" com "Abrir operação". Trocar o nome para "Compra de defensivos
   biológicos" mantém o aviso (nome parecido); "Compra de corretivos" (outro modelo) não avisa. Salvar funciona mesmo
   com o aviso. Escolher "Venda de milho": sem "Padrões da compra" (saída). "Bonificação de fornecedor": só o
   interruptor (não gera financeiro). ~~A seção "Dados fiscais" mostra só a frase.~~ Não há seção "Dados fiscais".
   Salvar sem modelo: "Escolha o modelo."
5. (02/12) Editar "Compra de defensivos": "Modelo" só leitura com "Compra de defensivos"; sem seletor de tipo; o aviso
   não aparece (a própria operação não conta).
6. Ordens de compra › Nova ordem avulsa: o seletor Operação lista só as operações ativas de entrada (não aparece
   "Venda de soja"); desde 02/12, só as de **tipo de compra** (uma operação nova de "Devolução de venda" ou
   "Transferência recebida" não aparece).
6a. (02/12, objeto único) Solicitações de compra › Novo: o campo é **Operação** (as mesmas opções); escolher "Compra de
   fertilizantes" grava o tipo P por baixo. Com `?tipo=S`, só aparecem as operações de serviço. Conferido no navegador
   em 02/12/2026 (nova solicitação 0032 com "Compra de fertilizantes"; coluna e filtro Operação na lista).
6b. (02/12) Suprimentos › Alçadas de aprovação: o seletor de tipo oferece só os de compra que geram financeiro
   (Compra para consumo, de insumos, para revenda, de imobilizado, para entrega futura, Serviço tomado, Frete sobre
   compra); Devolução de venda não aparece. As alçadas de demonstração abrem como antes.
6c. (02/12, leva 2 da Ordem) Ordem **0031**, aba Itens → "Rateio do custo": o diesel nasce com a categoria padrão da
   Operação "Compra de combustíveis e lubrificantes" (Combustíveis e lubrificantes · Custeio · origem Operação) e o
   centro "Geral — Santa Rita" (da fazenda, não da Operação). Conferido no navegador em 02/12/2026.
7. (02/12) Cadastros › Fiscais não tem "Natureza de Operação"; "Operações" abre `/cadastros-base/operacoes`. Abrir
   `/cadastros-base/natureza-operacao` (ou `/natureza-operacao/novo`) leva às Operações; abrir
   `/cadastros-base/operacoes-fiscais/novo` leva a `/cadastros-base/operacoes/novo`. Conferido no navegador em
   02/12/2026 (menu Fiscais: Emissores NFe, Sincronização DFe, NFSe Recebidas, Regras Fiscais, Contador, Operações,
   Tipos de operação, Informações Complementares, Plano de Contas; trilha "Cadastros Base / Operações").
7a. (02/12, onda F1, com `FISCAL_PROTOTYPE`) Tipos de operação: "O que significa?" abre o glossário (buscar "centro"
   deixa Centro de custo e Custo de Produção); "Exportar" baixa `tipos-de-operacao.csv` com 17 linhas (cabeçalho e 16
   tipos), ex.: "Compra de insumos;…;Desfeito por: Devolução de compra;Compra de defensivos, Compra de fertilizantes,
   Compra de sementes". A ficha de "Compra de insumos" mostra "Padrão Cerne" com hint, sem subtítulo. Entrar como
   `contador@cerne-demo.test` (qualquer senha): Operações sem "Novo" e sem menu de ações; a linha abre "Compra de
   defensivos" com o nome no título, campos desabilitados e só "Cancelar". Conferido no navegador em 02/12/2026.
   Com `VITE_FISCAL_PROTOTYPE=false`: sem "Exportar" e sem "O que significa?"; a linha de Operação volta a pedir
   `natop_edit`.
8. Testes: `npx vitest run src/pages/CadastrosBase/OperacoesFiscais` (inclui `operationTypesExport.test.ts` e
   `productFilterText.test.ts`, F1) e `npx tsc --noEmit -p .`.

## A fazer

- [x] ~~**Produto:** decidir se "Operações" substitui a "Natureza de Operação" no menu (um cadastro só) ou se as duas
  convivem até a frente fiscal terminar.~~ Decidido em 02/12/2026: substitui ("Natureza de Operação" passa a se chamar
  "Operações"); feito no protótipo (menu, rotas e redirecionamentos).
- [x] ~~**Produto:** o menu passa a ter duas "Operações" (Agrícolas, que é a operação de campo, e Fiscais). Decidir o nome
  definitivo de uma delas.~~ Decidido em 02/12/2026: a "Operações" agrícola sai do menu (frente de Tipos de serviço) e
  "Operações" é a fiscal, em `/cadastros-base/operacoes`.
- [ ] **Merge (Atlas):** juntar com a branch da frente de serviços — lá sai a rota agrícola de `/cadastros-base/operacoes`
  e o item `cad-agr-ope`; aqui entra a rota fiscal no mesmo caminho (declarada antes da agrícola, com o protótipo).
- [ ] **Frente fiscal (onda F5):** levar os campos da natureza de operação (CFOP do cenário, finalidade da NF-e, grupo
  de intenção, regras por UF, mensagens — ESP-08) para a Operação; ~~hoje só a frase em "Dados fiscais"~~ (a seção saiu
  em 02/12/2026); definir permissões próprias no lugar de `natop_*`.
- [x] ~~**Produto:** tipos de operação fixos × editáveis.~~ Decidido em 02/12/2026: lista fixa da plataforma, só
  consulta; feito no protótipo.
- [ ] **Backend (proposta, D-15):** a Operação é a **mesma tabela** da natureza de operação; entram `operation_type`
  (lista fixa), `template` (modelo de origem; os modelos já são linhas globais da mesma tabela), `financial_category_uuid`
  e `requires_purchase_order`. O Tipo de operação é tabela nova da plataforma, com tipos de produto aceitos e regras de
  vínculo (ESP-03). Hoje só no simulador.
- [x] **Front (leva 2 da Ordem, 02/12/2026):** rateio da Ordem de compra partindo da categoria padrão da Operação
  (`demoOperationDefaultCategory`, `DEMO_FINANCIAL_CATEGORIES`), com a classificação Custeio/Investimento em leitura;
  `demoOperationMovesStock` para a linha sem produto (doc da Ordem).
- [ ] **Front:** "Exige ordem de compra na entrada" ainda não tem efeito na nota de entrada (ESP-19); hoje só é
  gravado.
- [ ] **Validar com o especialista:** a tabela de tipos de produto aceitos e de vínculos (montada pela equipe Cerne a
  partir do Doc. 2; a de efeitos segue a ESP-03, regra 6); se "Compra para entrega futura" fica com uso "Insumo".
- [x] **Exportar para o contador** a lista de tipos (T-26, ação "exportar"): feito na onda F1 (02/12/2026), arquivo
  gerado no navegador. ~~Fora deste protótipo.~~
- [ ] **Backend:** exportação dos Tipos de operação pela API (hoje o arquivo nasce no navegador, da mesma lista).
- [x] **Front:** usar a Operação na Ordem de compra, no lugar de Tipo e Categoria (Onda 2 do plano, 01/12).
- [x] **Front:** usar a Operação na Cotação, quando ela virar tela própria (Onda 4 do plano). 02/12: também na
      Solicitação, no lugar de "Produto ou serviço" (decisão do dono), e como coluna e filtro das listas.
- [ ] **Backend:** `operation_uuid` no POST/PUT de `/request-purchases` e no filtro das listas; tipo legado derivado do
      Tipo de operação (ou o `type` deixa de ser pedido).
- [x] **Front:** restringir os tipos de operação pelo tipo de produto do item (Onda 4 do plano). Feito na onda F1
  (02/12/2026) no sentido da ESP-08, aceite 11: a busca de itens da Ordem e da Cotação só traz os produtos aceitos
  pelo Tipo da Operação. A nota de entrada e a NF-e seguem nas F6 e F7.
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
| 02/12/2026 | (commit da leva fiscal) | Decisões do dono (convergência com a fiscal): Tipos de operação viram lista fixa só de consulta (16 tipos, ficha só leitura com tipos de produto aceitos e vínculos; sem Novo/Editar/Excluir); efeitos só financeiro e estoque; "Finalidade" vira "Uso da compra" (sem "Outros", só compra); Operação = natureza evoluída (D-15), nasce de modelo, aviso de duplicidade, "Categoria financeira padrão" e "Exige ordem de compra na entrada", seção "Dados fiscais"; categorias financeiras de demonstração (D-21) e rota `/prototype/financial-categories/options`; opções de entrada só com tipos de compra; Alçadas só com tipos de compra; sem etiquetas (`EffectBadges` removido) |
| 02/12/2026 | (commit da leva 2 da Ordem) | A categoria padrão da Operação vira a 1ª origem do rateio da Ordem (só item sem armazém e serviço; centro de custo da fazenda, nunca da Operação); `demoOperationMovesStock` (linha sem produto); "A fazer (próxima leva)" do rateio marcado como feito |
| 02/12/2026 | (commit da varredura de textos) | Textos explicativos retirados da tela (alta fidelidade); explicações viraram hint |
| 02/12/2026 | (commit da onda F1 fiscal) | Onda F1 da fila fiscal (`FISCAL_PROTOTYPE`): "Exportar" dos Tipos de operação (CSV no navegador), "O que significa?" nas duas listas, ficha com "Padrão Cerne" + hint no lugar do subtítulo, hint de "Vínculos" reescrito, Operação aberta em modo leitura por quem só consulta, `accepted_product_types` na opção de Operação e `acceptsProductType`; regra e validação de "Dados fiscais" riscadas (a seção já tinha saído da tela); caixas de exportação e de restrição por tipo de produto marcadas |
