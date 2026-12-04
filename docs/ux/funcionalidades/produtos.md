# Produtos (catálogo)

Atualizado em 04/12/2026 · Status: feito (formulário em etapas) + protótipo (não portar: etapa Fiscal, lista com a
completude, bloco fiscal do detalhe e o tipo de produto fiscal no Grupo de produto, atrás de `FISCAL_PROTOTYPE`)

Relacionados: [emissores.md](emissores.md) (onda F4, mesma entrega), [kit-fiscal.md](kit-fiscal.md) (peças C-02, C-03,
C-04, C-05, C-10, C-14, C-15), [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (tipos de produto
aceitos), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F4)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-09 e ESP-11 (regras 1 a 9, aceites 1 a 5), ESP-02 (aceite 2),
> premissas D-02, Q-07 e Q-16. O texto deles não é repetido aqui.

## Regras vigentes

**Formulário (produção, sem a flag; 27/10/2026)**

- Formulário em 3 etapas: **Identificação · Estoque e Financeiro · Fiscal**. Diferença deliberada para o DS (que tem *Identificação · Estoque e unidades · Financeiro e operação*): o front mantém **Estoque e Financeiro** (já agrupa unidades, estoque e preços) e **Fiscal** (não existe no DS).
- Validação por etapa: "Próximo" com campos vazios fica na etapa e marca os erros.
- Navegação livre clicando no stepper; as 3 etapas continuam montadas (só ocultas); mesma lógica de `useProductFormController`.
- Rodapé: Cancelar na 1ª etapa, Anterior nas demais, Salvar na última, com "Etapa X de 3".
- Sem a flag, na etapa Fiscal, as seções *Fiscal Clássico*, *Reforma Tributária — IBS/CBS/IS* e *Zona Franca de Manaus / Doação* só aparecem com "Produto Fiscal = Sim". Com a flag, a etapa Fiscal é a da onda F4 (abaixo).

**Etapa Fiscal do produto (protótipo, onda F4, 03/12/2026; ESP-11)**

- A etapa abre com "Este produto sai com nota fiscal (venda, remessa, devolução)?". Com "Sim", tipo de produto, NCM,
  origem e unidade tributável passam a ser obrigatórios; com "Não", a etapa não é exigida (regra 1).
- "Sim" → "Não" com dados preenchidos nunca apaga sozinho: o diálogo mostra quantas informações deixam de ser usadas e
  oferece "Desativar o uso fiscal e manter os dados" (padrão) ou "Apagar a classificação" (regra 2).
- ~~O tipo de produto fiscal vem da lista fixa da plataforma, sem "Outros", e fica sempre à vista: ele decide em quais
  Operações o produto entra, na nota e na compra (regra 3; ESP-03).~~ Substituída em 04/12/2026 pela regra abaixo.
- **Tipo de produto fiscal pelo grupo (decisão do dono, 04/12/2026).** O tipo (lista fixa da plataforma, sem "Outros";
  regra 3, ESP-03) é marcado no Grupo de produto (Estrutura › Grupos de produto) e todo produto do grupo o segue. No
  produto ele fica sempre à vista, com a etiqueta "Do grupo" e o nome do grupo; o produto só guarda tipo próprio quando
  é diferente do grupo (exceção, etiqueta "Do produto" e o botão "Usar o do grupo"). O tipo que vale (o próprio ou o do
  grupo) decide as Operações, na nota e na compra, e a completude.
- Trocar o tipo no grupo que tem produtos que o seguem é gravar parâmetro fiscal: diálogo com o impacto ("N produtos
  seguem o tipo do grupo", C-03), a vigência (C-15) e o motivo obrigatório; o histórico de cada um desses produtos
  registra a troca ("Insumo (do grupo)" → "Uso e consumo (do grupo)"). Produto com tipo próprio não muda.
- Sem o tipo "Mercadoria para revenda" (decisão do dono, 04/12/2026, presunção 5): a lista é insumo, produção própria,
  uso e consumo, imobilizado e serviço. Quem diz que a compra ou a venda é revenda é a Operação ("Compra para revenda"
  e "Venda de mercadoria" aceitam insumo e uso e consumo), não o produto.
- NCM, CEST, origem, unidade tributável, benefício fiscal e código ANP vêm do seletor de códigos (C-02): código sempre
  com descrição, só o que está em vigência, nunca texto livre, "0" ou vazio não valem como provisório (regra 4;
  ESP-02, aceite 2). Código gravado que saiu de vigência continua legível e vira pendência.
- Combustível e lubrificante exigem o código ANP; serviço não tem NCM, CEST, origem, código ANP nem IPI (regra 9;
  premissas PF4-2 e PF4-3). Campo que não vale para o produto sai da tela e da completude.
- "Tributação do produto" fica numa seção avançada (C-14): vale quando a Operação não tem regra para a UF do emissor;
  a regra da Operação vem antes (D-02, alternativa a). Alíquota do ICMS vazia usa a da Operação.
- "Reforma tributária" (situação do IBS e da CBS e classificação tributária) fica recolhida, com o selo "Ainda não
  obrigatório para você", e os códigos vêm do seletor (Q-07).
- Completude (C-10) no topo da etapa e na lista: "Pronto para nota", "Falta 1 informação" / "Faltam N informações" com
  o que falta, ou "Não sai com nota" (regra 5). A lista tem o filtro "Incompletos para nota" (aceite 3).
- "Operações em que pode ser usado": as Operações ativas cujo tipo aceita o tipo do produto; mudar o tipo muda a lista
  (aceite 4).
- "Aplicar modelo" e "Copiar de outro produto" mostram a prévia "antes e depois" e só aplicam ao confirmar (regra 7).
  O modelo substitui só os campos que define; copiar traz tudo, inclusive "sai com nota", menos o tipo de produto,
  que continua o do destino (PF4-19; o tipo vem do grupo desde 04/12/2026).
- "Apagar a classificação" pede a confirmação reforçada (C-05, `clear_product_classification`); o tipo de produto fica
  (PF4-5) e o histórico guarda os valores antigos.
- Gravar a classificação mudada é gravar parâmetro fiscal: diálogo com o impacto (C-03: notas em digitação que usam o
  produto), a vigência (C-15) e o motivo obrigatório (ESP-04). O histórico (C-04) guarda antes, depois, autor e motivo,
  com código e descrição. Produto novo grava a classificação junto, como criação.
- O simulador recusa o mesmo que a tela, com a mesma frase (critério geral 11; `productFiscalProblems`).
- Sem unidade fiscal por UF (Q-16).
- O NCM sai da Identificação e fica só na etapa Fiscal (PF4-1). Quem só consulta (Contador, Faturista) vê a
  classificação no detalhe e não edita (PF4-6).

### Premissas revisáveis (decisões abertas assumidas na F4)

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| PF4-1 | O NCM sai da Identificação e vai para a etapa Fiscal; a regra antiga "NCM obrigatório no grupo Produção" dá lugar a "obrigatório quando sai com nota" | `ProductFormFields.tsx` (`fiscalStep`), `product-schema.ts` (`ncmInFiscalStep`), `ProdutoDetalhe.tsx` |
| PF4-2 | **Pede decisão do especialista.** Combustível (código ANP obrigatório) = NCM que começa com 2710 (óleos de petróleo, inclusive lubrificantes) ou 2207 (álcool etílico) | `productFiscalCompleteness.ts` (`FUEL_NCM_PREFIXES`) |
| PF4-3 | **Pede decisão do especialista.** Serviço não tem NCM, CEST, origem, código ANP nem IPI | `productFiscalCompleteness.ts` (`fieldApplies`) |
| PF4-4 | Códigos ANP, de benefício fiscal (por UF) e da reforma tributária são de demonstração; conferir na carga real | `fiscalCatalogsDemo.ts` |
| PF4-5 | Desativar o uso fiscal ou apagar a classificação mantém o tipo de produto, que decide as Operações também na compra | `ProductFiscalStep.tsx` |
| PF4-6 | Editar a classificação usa a permissão de editar produto (`products_edit`); o papel de responsável fiscal é da F10 | `ProdutoFormPrototype.tsx` |
| PF4-18 | A lista com a completude não traz a exclusão que a lista de produção tem (sem regra de exclusão de produto com histórico fiscal ainda) | `prototype/ProdutosList.tsx` |
| PF4-19 | Aplicar modelo substitui só os campos que o modelo define e marca "Sim"; copiar traz a classificação do outro produto, menos o tipo de produto (desde 04/12/2026) | `productFiscalCompleteness.ts` (`applyFiscalTemplate`, `copyFiscalClassification`) |
| PF4-20 | O impacto (C-03) de mudar a classificação são as notas em digitação que usam o produto; notas emitidas não mudam | `productFiscalDemo.ts` (`draft_invoices`), `ProdutoFormPrototype.tsx` |

As premissas PF4-7 a PF4-17 são dos Emissores ([emissores.md](emissores.md)).

### Premissas revisáveis do tipo pelo grupo (04/12/2026)

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| PG-1 | O produto mostra a origem do tipo com a etiqueta "Do grupo", que não está entre as seis etiquetas da ESP-01 (regra 5) | `fiscalKit.ts` (`RegistrationValueOrigin`), `ProductFiscalStep.tsx`, `ProductFiscalSummary.tsx` |
| PG-2 | O grupo pode ficar sem tipo; aí o produto que sai com nota fica incompleto até ter o tipo (no grupo ou no próprio produto) | `productGroupsDemo.ts`, `productFiscalCompleteness.ts` (`withGroupType`) |
| PG-3 | Escolher no produto o mesmo tipo do grupo volta a seguir o grupo (não guarda cópia) | `productFiscalCompleteness.ts` (`ownProductType`) |
| PG-4 | Trocar o grupo do produto na Identificação muda o tipo que vale sem pedir motivo; o motivo é pedido ao gravar a etapa Fiscal, como qualquer mudança da classificação | `ProdutoFormPrototype.tsx` |
| PG-5 | Os grupos de demonstração nascem com o tipo: Produção → produção própria; Insumos → insumo; Combustíveis e lubrificantes e Peças e manutenção → uso e consumo; Máquinas e implementos → imobilizado; Serviços → serviço; Revenda → insumo (era "mercadoria para revenda" até o tipo sair, em 04/12/2026) | `productGroupsDemoStore.ts` |

## O que mudou

**Onde fica:** rotas `/cadastros-base/produtos` (lista) · `/cadastros-base/produtos/novo` · `/cadastros-base/produtos/:uuid` · código `src/pages/CadastrosBase/Produtos/Catalogo/` · referência DS `cerne/src/pages/cadastros/produtos/ProdutoForm.tsx` (wizard de 3 etapas com `FormSection`).

**Formulário em etapas (DS) — UX-produtos-001, 27/10/2026**

| Antes | Agora |
|---|---|
| 3 abas (Identificação · Estoque e Financeiro · Fiscal), campos soltos numa grade | **Stepper de 3 etapas** (mesmo `ui/steps` de Fazendas/Pessoas), título de etapa (`StepHeader`) e **seções** (`FormSection`): *Dados essenciais* e *Classificação* |
| Rodapé Cancelar/Anterior/Próximo/Salvar montado à mão | `ui/StepFooter` com "Etapa X de 3" (Cancelar na 1ª etapa, Anterior nas demais, Salvar na última) |
| Grupo no fim da 2ª linha e NCM em 3 colunas | Grupo abre a seção *Classificação* (Grupo · Categoria · Classe · Ativo / É Equipamento · Controla Lote · NCM em 2 colunas) |

- Textos novos (`form.stepTitles`, `form.sections`, `form.stepCounter`) em PT/EN/ES.

**Seções nas etapas 2 e 3 — UX-produtos-002, 27/10/2026**

Etapas organizadas com `FormSection` (título + grade, sem divisor), como o DS:

| Etapa | Seções |
|---|---|
| 2 · Estoque e financeiro | **Controle de estoque** (mín., controla estoque, valor de referência, custo médio) · **Informações adicionais** (princípio ativo) · **Financeiro e armazenagem** (categoria financeira, armazém, centro de custo, endereçamento) · **Cultura e qualidade** · **Embalagens** |
| 3 · Dados fiscais | **Tributação do produto** (produto fiscal, regra fiscal…) · **Fiscal Clássico** · **Reforma Tributária — IBS/CBS/IS** · **Zona Franca de Manaus / Doação** (as três últimas aparecem com "Produto Fiscal = Sim") |

- As três seções fiscais já tinham título; trocou o título solto + caixa com borda pelo `FormSection` (mesmo visual das demais). Nenhum campo, regra ou ordem de campos mudou.
- Textos novos: `form.stockSections` e `form.fiscalGeneral` (PT/EN/ES).

**Etapa Fiscal, lista e detalhe — onda F4 da fila fiscal, 03/12/2026 (protótipo, não portar)**

Tudo atrás de `FISCAL_PROTOTYPE`; sem a flag, as rotas abrem as telas de produção.

| Tela | O que a pessoa vê |
|---|---|
| Lista (`/cadastros-base/produtos`) | Colunas código, descrição, grupo, tipo de produto, nota fiscal (C-10, com o que falta na dica) e situação; filtro "Todos" / "Incompletos para nota" (`SegmentedControl`); a linha abre o detalhe; "Editar" só com `products_edit` |
| Formulário (`/novo` e `/:uuid`) | Identificação e Estoque iguais aos de produção (o NCM sai da Identificação); etapa Fiscal nova: pergunta "Sim/Não", completude, tipo de produto, "Classificação" (C-02), "Tributação do produto" (C-14), "Reforma tributária" recolhida com selo, "Operações em que pode ser usado", ações "Aplicar modelo", "Copiar de outro produto" e "Apagar a classificação"; ao salvar com a classificação mudada, o `ChangeSaveDialog` (impacto, vigência, motivo) |
| Detalhe (`/:uuid/detalhe`) | Bloco "Classificação fiscal" no fim: completude, a classificação em leitura (código com descrição), as Operações e o "Histórico da classificação" (C-04); o NCM sai dos dados de identificação |

- **Telas novas:** `src/pages/CadastrosBase/Produtos/Catalogo/prototype/` — `ProdutosList.tsx` (lista),
  `ProdutoFormPrototype.tsx` (formulário; reaproveita `useProductFormController` e `ProductFormFields`),
  `ProductFiscalStep.tsx` (etapa), `ProductFiscalDialogs.tsx` (Sim → Não, apagar, aplicar modelo, copiar),
  `ProductFiscalSummary.tsx` (bloco do detalhe) e `productFiscalView.tsx` (rótulos, valores e a prévia "antes e
  depois").
- **Produção, aditivo e só com a flag:** `ProductFormFields.tsx` (prop `fiscalStep`; com ela, o NCM some da
  Identificação), `useProductFormController.ts` e `product-schema.ts` (opção `ncmInFiscalStep`), `ProdutoDetalhe.tsx`
  (NCM escondido e o bloco fiscal). Sem a prop e sem a opção, nada muda.
- **Kit usado:** `FiscalCodeSelect` (C-02), `CompletenessIndicator` (C-10, com o estado "Não sai com nota"),
  `AdvancedSection` (C-14, com o selo da reforma), `ProportionalConfirmDialog` (C-05; largura `lg` nas prévias),
  `ChangeSaveDialog` (C-03 e C-15), `ChangeHistory` (C-04, pelo `RecordHistory` do protótipo), `ChoiceCardGroup`, `SelectCombobox`,
  `SegmentedControl`, `ListToolbar`, `PageHeader`, `FormSection`, `PercentInput` (com `onClear` e `tooltip`),
  `SimpleTable`, `StatusTag`. Mudanças do kit em [kit-fiscal.md](kit-fiscal.md).
- **Regras puras (portáveis):** `src/utils/productFiscalCompleteness.ts` (obrigatórios, problemas com a frase de cada
  campo, completude, combustível, campos por tipo, desativar, apagar, aplicar modelo, copiar, prévia) e o teste;
  `src/utils/fiscalCodeRules.ts` ganhou as listas `unidade_tributavel`, `anp`, `beneficio`, `cst_ibs_cbs` e
  `cclass_trib`.
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/productFiscalService.ts`;
  `src/pages/Fiscal/prototype/fiscalTexts.ts` (frases das recusas, iguais na tela e no simulador).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/productFiscalDemo.ts` — dez produtos fictícios (soja pronta
  com 2 notas em digitação, milho sem NCM, diesel com ANP, lubrificante sem ANP, pulverizador imobilizado, pulverização
  aérea como serviço, ureia, NPK, ração que deixou de sair com nota e filtro de óleo), quatro modelos de tributação,
  histórico inicial e o cadastro de produção desses mesmos produtos (com a classe pelo grupo); teste
  `productFiscalDemo.test.ts`. `fiscalCatalogsDemo.ts` ganhou as listas acima e NCM de ração, filtro, pulverizador e
  plantadeira; `fiscalOperationsDemo.ts` ganhou duas Operações de saída (só com a flag fiscal) e
  `demoOperationsAcceptingProductType`.
  Registrados em `src/mocks/dev-api/index.ts` atrás da flag.
- **Textos:** módulo novo `productFiscal` (`languageProductFiscal.ts` nos 3 idiomas, tipo `module-product-fiscal`,
  registrado nos 3 índices e em `@types/language/index.d.ts`), com singular e plural ("1 informação", "N
  informações"; "1 nota em digitação", "N notas").

**Tipo de produto fiscal pelo grupo — 04/12/2026 (protótipo, não portar)**

| Tela | O que a pessoa vê |
|---|---|
| Grupos de produto (`/cadastros-base/produtos/grupos`) | Coluna "Tipo de produto fiscal" na lista; na ficha, o campo "Tipo de produto fiscal" (com dica). Salvar um tipo novo com produtos que seguem o grupo abre o `ChangeSaveDialog` ("N produtos seguem o tipo do grupo", vigência e motivo) |
| Produto › etapa Fiscal | O tipo mostra o que vale; abaixo, "Do grupo" com o nome do grupo, ou "Do produto" com o botão "Usar o do grupo" quando é exceção |
| Produto › detalhe | "Tipo de produto" com a etiqueta "Do grupo" ou "Do produto" |

- **Telas de produção, aditivo e só com a flag:** `BaseRegistrations/ProductGroups/CreateOrUpdateProductGroups.tsx`
  (campo, diálogo de alteração, recarga das consultas do protótipo) e `BaseRegistrations/ProductGroups/index.tsx`
  (coluna). Sem a flag, nada muda.
- **Protótipo:** `ProductFiscalStep.tsx` (props `groupType` e `groupName`; etiqueta e "Usar o do grupo"),
  `ProdutoFormPrototype.tsx` (busca o grupo escolhido na Identificação e grava `group_uuid`), `ProductFiscalSummary.tsx`,
  `ProductFiscalDialogs.tsx` (copiar mantém o tipo), `NfeProductPanel.tsx` (classificar o produto pela NF-e também
  segue o grupo) e `productFiscalService.ts` (`group` no detalhe, `getProductGroupUsage`).
- **Kit:** `ValueOrigin` ganhou a origem `group` ("Do grupo"; `RegistrationValueOrigin` em `fiscalKit.ts`), detalhe em
  [kit-fiscal.md](kit-fiscal.md).
- **Regras puras (portáveis):** `productFiscalCompleteness.ts` ganhou `withGroupType` (tipo que vale) e `ownProductType`
  (o que o produto guarda); `copyFiscalClassification` mantém o tipo do destino.
- **Simulador (não portar):** `productGroupsDemoStore.ts` (sete grupos de demonstração com o tipo, PG-5) e
  `productGroupsDemo.ts` (lista, opções, ficha, criar, alterar com motivo e histórico de cada produto que segue o grupo,
  excluir só grupo sem produto, impacto em `/prototype/product-groups/:uuid/usage`); `productFiscalDemo.ts` guarda só a
  exceção e entrega o tipo que vale à lista, às Operações, à NF-e e à nota de entrada. Tipos em
  `@types/v2/ProductGroups/product-group.d.ts` (campos opcionais).
- **Textos:** `languageGruposProduto` (seção `fiscal`), `languageProductFiscal` (`useGroupType`, `fromGroup` e a dica nova
  do tipo) e `languageFiscalKit` (`valueOrigin.group`), nos 3 idiomas e nos tipos.

## Como validar

1. Abrir `/cadastros-base/produtos/novo`: conferir título, seções e rodapé.
2. Clicar "Próximo" com tudo vazio: fica na 1ª etapa com 6 campos inválidos.
3. Clicar em "Fiscal" no stepper: mostra "Dados fiscais" e "Etapa 3 de 3" com Anterior/Salvar.
4. Etapa 2 mostra as 5 seções; etapa 3, com Produto Fiscal = Sim, mostra as 4 seções.

Passos 1 a 4 sem a flag. Com a flag (`yarn dev` com `VITE_DEV_MOCKS=true`; login
`responsavel.fiscal@cerne-demo.test`, qualquer senha):

5. Estrutura › Produtos: a coluna "Nota fiscal" mostra "Pronto para nota", "Falta 1 informação" (milho 000102, sem NCM;
   lubrificante 000202, sem ANP) e "Não sai com nota"; "Incompletos para nota" deixa só os dois.
6. Editar o milho › etapa Fiscal: completude "Falta 1 informação"; escolher o NCM 1005.90.10 pelo seletor (buscar por
   "milho"): passa a "Pronto para nota". Salvar: o diálogo pede o motivo (vazio é recusado com "Informe o motivo da
   alteração.") e mostra a vigência; o detalhe mostra o NCM com a descrição e o histórico com antes, depois e motivo.
7. "Aplicar modelo" e "Copiar de outro produto": a prévia mostra só o que muda; "Cancelar" não muda nada.
8. "Apagar a classificação": confirmação reforçada, com o botão liberado só depois de marcar a ciência; o tipo de
   produto fica.
9. Mudar "Sim" para "Não": o diálogo oferece manter (padrão) ou apagar.
10. Diesel (000201): código ANP preenchido; trocar o NCM por um de fora da 27.10 tira o campo ANP. Pulverização aérea
    (000401, serviço): ao responder "Sim", a etapa não mostra NCM, CEST, origem, ANP nem IPI.
11. "Reforma tributária" recolhida com o selo; "Tributação do produto" em "Avançado", com a dica da ordem.
12. Entrar com `contador@cerne-demo.test` ou `faturista@cerne-demo.test`: a lista sem "Editar"; o detalhe mostra a
    classificação, as Operações e o histórico, sem editar.
13. Com `VITE_FISCAL_PROTOTYPE=false`: lista, formulário e detalhe de produção, com o NCM na Identificação.

Tipo pelo grupo (com a flag; navegar pelo menu, porque recarregar a página reinicia o simulador):

14. Estrutura › Grupos de produto: a coluna "Tipo de produto fiscal" mostra Insumos = Insumo, Produção = Produção
    própria.
15. Editar a Ureia (000501) › etapa Fiscal: "Insumo" com "Do grupo · Insumos". Trocar para "Uso e consumo": aparece "Do
    produto" e "Usar o do grupo"; o botão volta a "Insumo · Do grupo". O detalhe mostra a mesma etiqueta.
16. Abrir o grupo Insumos, trocar o tipo para "Uso e consumo" e salvar: o diálogo diz "2 produtos seguem o tipo do
    grupo" e recusa sem motivo; com motivo, grava. Em Produtos (aba "Todos"), Ureia e NPK passam a "Uso e consumo"; o
    histórico da Ureia mostra "Insumo (do grupo)" → "Uso e consumo (do grupo)". (Conferido em 04/12/2026 com
    "Mercadoria para revenda", antes de o tipo sair.)

Testes automáticos: os 9 testes de Produtos e `npx tsc --noEmit -p .` sem erros — verificados em 27/10/2026. Onda F4:
`npx vitest run src/utils/productFiscalCompleteness.test.ts src/mocks/dev-api/handlers/productFiscalDemo.test.ts
src/components/ui/fiscalKitPieces.test.tsx` (44 testes) e `npx tsc --noEmit -p .`, verificados em 03/12/2026.

Conferido no navegador em 03/12/2026 (flag ligada): passos 5, 6, 7, 8, 11 e 12 e o bloco do detalhe. Não conferidos
no navegador: o passo 9 (Sim → Não), a criação de um produto novo pelo protótipo e o passo 13 (flag desligada, só pelo
código).

Tipo pelo grupo (04/12/2026): `npx vitest run src/mocks/dev-api/handlers/productGroupsDemo.test.ts
src/mocks/dev-api/handlers/productFiscalDemo.test.ts src/utils/productFiscalCompleteness.test.ts` e os simuladores
fiscais (21 arquivos, 225 testes), mais `npx tsc --noEmit -p .`, sem erros. Passos 14, 15 e 16 conferidos no navegador
(o histórico da Ureia, só pelo teste). Não conferidos: trocar o grupo na Identificação (PG-4) e a NF-e classificando o
produto.

## A fazer

- [ ] O modal "Criar produto" (`ProductFormModal`) herda o stepper, mas manteve o rodapé antigo.
- [ ] Conferir o salvamento ponta a ponta.
- [ ] Conferir o modal "Criar produto" no navegador.
- [ ] **Front (protótipo):** o modal "Criar produto" (a partir do XML) continua com a aba fiscal de produção; levar a
  etapa Fiscal para ele quando a nota de entrada for feita (F7).
- [ ] **Front (protótipo):** conferir no navegador o Sim → Não com as duas escolhas e a criação de produto novo.
- [ ] **Backend:** classificação fiscal do produto na API (tipo de produto, códigos pelas listas oficiais, tributação
  do produto, reforma), recusa com as mesmas regras, histórico com motivo e vigência, filtro "incompletos para nota" e
  Operações que aceitam o tipo.
- [ ] **Especialista fiscal:** conferir os códigos ANP, de benefício e da reforma (PF4-4) e os modelos de tributação.
- [ ] **Backend:** campo do tipo de produto fiscal no Grupo de produto; no produto, o tipo vira exceção (vazio = segue o
  grupo); as consultas de Operações, NF-e e nota de entrada usam o tipo que vale; trocar o tipo do grupo com produtos
  que o seguem pede motivo e grava o histórico de cada produto.
- [ ] **Front (protótipo):** conferir no navegador a troca do grupo na Identificação (PG-4) e a classificação pela NF-e.

**Pendências de decisão:** PF4-2 e PF4-3 (especialista); PF4-1, PF4-5, PF4-6, PF4-18 a PF4-20 e PG-1 a PG-5 (produto,
revisáveis); Q-16 (unidade fiscal por UF) segue fora. Grupo que mistura usos (ex.: combustível que é insumo numa fazenda
e uso e consumo em outra) usa a exceção no produto ou se divide em dois grupos.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 27/10/2026 | cd40283 | UX-produtos-001 · Formulário em etapas (Steps, `StepHeader`, `FormSection`, `StepFooter`) como no DS. |
| 27/10/2026 | 0f48ea1 | UX-produtos-002 · Seções `FormSection` nas etapas Estoque/Financeiro e Fiscal. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
| 03/12/2026 | (commit da onda F4 fiscal) | Protótipo fiscal da onda F4: etapa Fiscal nova (ESP-11), lista com a completude e o filtro "Incompletos para nota", bloco fiscal no detalhe, simulador de produtos e premissas PF4-1 a PF4-6 e PF4-18 a PF4-20 |
| 04/12/2026 | (este commit) | Decisão do dono: o tipo de produto fiscal vem do Grupo de produto e o produto guarda só a exceção; regra 3 substituída, PF4-19 ajustada, premissas PG-1 a PG-5, simulador e ficha dos grupos |
