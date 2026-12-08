# Exceções fiscais (antes "Regras Fiscais": camada de exceção)

Atualizado em 07/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`)

Relacionados: [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (ordem da tributação e prévia do
item na Operação, mesma onda), [mensagens-da-nota.md](mensagens-da-nota.md) (mesma onda), [kit-fiscal.md](kit-fiscal.md)
(C-02, C-03, C-04, C-08, C-15, C-16), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F5; a origem na
nota é da F6)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-07 (alternativa A), ESP-10 (regras 1 a 5 e 7, aceites 1 a 3) e
> ESP-04 (regras 1 a 5, aceites 2 a 4 na exceção), decisão pendente D-03. O texto deles não é repetido aqui.

## Regras vigentes

**Protótipo, onda F5 (03/12/2026; ESP-10 alternativa A).** Sem a flag, a lista e o cadastro de Regras Fiscais continuam
os de produção.

**Decisões do dono de 07/12/2026 ("aplicar todas as melhorias avaliadas"; análise do protótipo fiscal, itens 1, 9 e
10 e seções 2.1 e 2.3):**

- **A exceção vale na nota e vence.** Ordem única, campo a campo, do mais específico ao mais geral: (1) a exceção
  fiscal em vigor que cobre o item; (2) a regra da Operação para a UF do emissor; (3) o produto; (4) o grupo do
  produto. Campo que a exceção não define segue a ordem. A nota e a prévia do item na Operação mostram "Da exceção",
  com o nome da exceção na dica (`taxPrecedence.ts`, `resolveTaxation` com `exceptions` e `group`). Fecha a D-03 e a
  Q-01 do lado do produto.
- **Escopo por grupo de produto.** A exceção se aplica a produtos, grupos de produto e tipos de produto fiscal (somam;
  vazio nos três = todos), Operações e UFs de emissão. Todo produto do grupo entra, inclusive os cadastrados depois.
- **Conflito só quando os campos se sobrepõem.** Duas exceções ativas para o mesmo produto, a mesma Operação e a mesma
  UF, com vigências que se sobrepõem, só conflitam quando definem o mesmo campo de tributação (ex.: as duas no CST do
  ICMS). Uma de PIS e COFINS e outra de ICMS convivem no mesmo item, e a nota aplica as duas (`exceptionsFor`).
- **Nome único: "Exceções fiscais".** Título da tela, item de menu (`cad-fis-exc`, só com a flag) e a seção da
  Operação ("Exceções fiscais desta Operação"). O lugar no menu e o caminho (`/cadastros-base/regras-fiscais`) não
  mudam (D-14).
- **Ficha com cabeçalho e abas** (`RecordHeader` + `RecordTabList`, o padrão do Produto; o cabeçalho rola com a
  página): no cabeçalho o nome, a situação, a vigência, a quem se aplica, o alcance (produtos, Operações e UFs) e a
  última alteração; ~~com as ações (Voltar, Desativar ou Ativar, Editar; na edição, Cancelar e Salvar)~~ (substituída em
  08/12/2026: as ações ficam no rodapé, Desativar em perigo; ver [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md)). Abas **Dados ·
  A quem se aplica · Tributação · Histórico**, com contador de erros por aba (o conflito conta em "A quem se
  aplica"); salvar com erro abre a primeira aba com erro. Histórico só existe depois de gravada.
- **"Vale a partir de" só onde agenda.** Na criação, o diálogo de gravação mostra a data, porque ela é o início da
  exceção. Na edição, ativar e desativar, o diálogo não mostra a data: a mudança vale na hora.
- **Impacto com a frase padrão** ("Afeta X notas em digitação e Y cadastros; notas emitidas não mudam"), com as linhas
  da tela embaixo (notas dos emissores no escopo, produtos e Operações).

**Regras da onda F5 que continuam:**

- ~~**D-03 (pendente):** a recomendação aplicada no protótipo é a alternativa A — as Regras Fiscais viram a camada de
  exceção que participa da nota. O item de menu e o título continuam "Regras Fiscais", no mesmo lugar (Cadastros Base ›
  Fiscais), até a decisão.~~ Substituída em 07/12/2026: decidida, com o nome "Exceções fiscais" (acima). A descrição do
  cartão é "Exceções de tributação por produto, grupo, Operação e UF." (regra 1; aceite 1). ~~Desde 04/12/2026
  (presunção 6), a exceção não participa da nota até a resposta do especialista fiscal.~~ Substituída em 07/12/2026.
- Uma exceção tem nome, descrição opcional, a quem se aplica (produtos, grupos de produto, tipos de produto fiscal,
  Operações e UFs de emissão; campo vazio vale para todos; produtos, grupos e tipos somam), tributação, vigência e
  situação (ativa, agendada, encerrada ou desativada).
- ~~Na nota, cada valor que a exceção define vale antes da regra da Operação para a UF do emissor e do produto, campo a
  campo; campo vazio segue a Operação ou o produto (regra 2; a ordem é a mesma de `taxPrecedence`, premissa PF5-1 em
  [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)).~~ Substituída em 04/12/2026 pela regra abaixo.
- ~~Na nota, a tributação do item é a regra da Operação para a UF do emissor e, na falta, a do produto no emissor; a
  exceção não vem mais primeiro (decisão do dono, 04/12/2026 (presunção 6)). Onde a exceção entra é pergunta ao
  especialista fiscal; até a resposta, as exceções cadastradas não mudam a nota, nem a prévia do item na Operação.~~
  Substituída em 07/12/2026: a exceção vale na nota e vence a regra da Operação por UF (acima).
- Os campos de tributação dependem do escopo: CST do ICMS e alíquota quando alguma UF do escopo é do regime normal;
  CSOSN quando alguma é do Simples; PIS, COFINS e IPI só quando todas as Operações do escopo são da mesma direção
  (PF5-32). Código sempre pelo seletor (C-02), com descrição, nunca texto livre.
- Antes de salvar, a tela mostra os produtos, as Operações e as UFs afetados (regra 4; aceite 2).
- ~~Não existem duas exceções ativas para o mesmo produto, a mesma Operação e a mesma UF com vigências que se
  sobrepõem (PF5-34, "ao pé da letra").~~ Substituída em 07/12/2026: só conflitam quando definem o mesmo campo (acima).
  O conflito aparece na aba "A quem se aplica" pela C-16, com a outra exceção, o cruzamento e o atalho "Abrir …", e a
  gravação é bloqueada com a mesma frase (regra 3; aceite 3). Exceção desativada não conflita.
- Toda gravação passa pelo `ChangeSaveDialog`: impacto (C-03: notas em digitação dos emissores no escopo, produtos e
  Operações; PF5-33) e motivo obrigatório; o histórico guarda antes, depois, autor, data, vigência e motivo com valores
  legíveis (ESP-04, regras 1 a 5; aceites 2 a 4; regra 7 da ESP-10).
- Na criação, o "Vale a partir de" do diálogo é o início da exceção; o fim é opcional e fica no formulário (PF5-30).
  ~~Na edição, a mudança vale na hora e a data escolhida fica no histórico (PF5-31).~~ Substituída em 07/12/2026: na
  edição a mudança vale na hora e o diálogo não oferece a data; o histórico guarda a data da gravação.
- O fim nunca é antes do início; fim no passado só é recusado quando muda (a encerrada pode ter a descrição corrigida;
  PF5-38). Nome obrigatório e único (PF5-39); ao menos um valor.
- Desativar e ativar ficam na leitura, pelo mesmo diálogo; ativar uma exceção que passaria a conflitar mostra o
  conflito antes de confirmar e o simulador recusa.
- Contador e Faturista abrem em leitura (sem `tax-rules_edit` nem `tax-rules_create`): sem "Nova exceção", "Editar",
  "Desativar" nem "Ativar"; `/novo` mostra o motivo e o caminho de volta (C-16).
- O simulador recusa o mesmo que a tela, com a mesma frase (critério geral 11).

### Premissas revisáveis (decisões abertas assumidas na F5)

| Id | Premissa | Onde | Quem decide |
|---|---|---|---|
| PF5-30 | Na criação, o início da exceção é o "Vale a partir de" do diálogo de gravação (padrão "Agora"); o fim é opcional e fica no formulário | `TaxExceptionDetail.tsx`, `taxExceptionsDemo.ts` (`POST`) | dono |
| PF5-31 | Na edição, a mudança vale na hora; ~~a data escolhida fica só no histórico~~ (07/12/2026: o diálogo não oferece a data na edição); versão agendada de uma exceção fica para a API | `taxExceptionsDemo.ts` (`PUT`) | dono |
| PF5-32 | PIS, COFINS e IPI só entram na exceção quando todas as Operações do escopo são da mesma direção (o código depende dela); sem Operação escolhida, ficam de fora | `taxExceptionForm.ts` (`scopeDirection`, `exceptionTaxFields`) | especialista fiscal |
| PF5-33 | O impacto conta as notas em digitação dos emissores das UFs do escopo (aproximação de "notas com itens afetados"), os produtos e as Operações no escopo | `taxExceptionsDemo.ts` (`draftsIn`), `TaxExceptionDetail.tsx` | especialista fiscal |
| PF5-34 | ~~O conflito é por produto, Operação e UF com vigências sobrepostas, sem olhar os campos que cada exceção define~~ Decidida em 07/12/2026: conflito só quando os campos se sobrepõem | `taxExceptionScope.ts` (`exceptionConflicts`), `taxPrecedence.ts` (`overlappingTaxFields`) | decidida |
| PF5-35 | Na criação, a tela confere o conflito com início hoje e bloqueia; o simulador confere de novo com a data do diálogo. Para começar depois do fim de outra exceção, primeiro se ajusta o fim da outra | `TaxExceptionDetail.tsx`, `taxExceptionsDemo.ts` | dono |
| PF5-36 | Os campos da exceção são os mesmos da regra por UF da Operação (CST do ICMS e alíquota, CSOSN, PIS, COFINS, IPI); redução de base com percentual, benefício fiscal e diferimento parcial ficam de fora até o conteúdo do pacote | `taxPrecedence.ts` (`TAX_FIELDS`), `TaxExceptionEditFields.tsx` | especialista fiscal |
| PF5-37 | ~~O escopo de produtos é por produto e por tipo de produto fiscal; "grupo de produto" não entrou~~ Decidida em 07/12/2026: o escopo aceita grupo de produto (produtos, grupos e tipos somam) | `taxExceptionScope.ts` (`product_group_uuids`), `TaxExceptionEditFields.tsx` | decidida |
| PF5-43 | (07/12/2026) Quando duas exceções em vigor cobrem o item com campos diferentes, a nota aplica as duas, em ordem de nome; como o conflito impede o mesmo campo, a ordem não muda o resultado | `taxExceptionScope.ts` (`exceptionsFor`), `taxPrecedence.ts` | dono |
| PF5-44 | (07/12/2026) A prévia do conflito na tela manda os valores do rascunho; sem valores (chamada antiga), vale o cruzamento só do escopo | `taxExceptionsDemo.ts` (`/preview`), `TaxExceptionDetail.tsx` | revisável |
| PF5-45 | (07/12/2026) "Do grupo" aparece como origem quando o produto não guarda o campo e o grupo guarda; produto com o campo próprio continua "Do produto" | `taxPrecedence.ts` (`group`) | revisável |
| PF5-38 | Desativar e ativar ficam na leitura, com o diálogo de gravação; fim no passado só é recusado quando muda | `TaxExceptionDetail.tsx`, `taxExceptionForm.ts` | dono |
| PF5-39 | Nome único entre todas as exceções (ativas ou não), sem diferenciar acento nem maiúsculas | `taxExceptionForm.ts` (`normalizeExceptionName`) | dono |

## O que mudou

**Melhorias de 07/12/2026 (não portar, salvo as regras puras):**

- **Regras puras (portáveis):** `src/utils/taxPrecedence.ts` (`resolveTaxation` com `exceptions` e `group`; origem
  `exception` com o nome; `overlappingTaxFields`) e `src/utils/taxExceptionScope.ts` (`product_group_uuids`,
  `scopeGroups`, conflito por campo com `fields`, `exceptionsFor`). Testes: `src/utils/taxExceptionPrecedence.test.ts`
  (novo) e os dois que já existiam.
- **Ficha:** `TaxExceptionDetail.tsx` com `RecordHeader` + `RecordTabList` (abas Dados, A quem se aplica, Tributação,
  Histórico), `TaxExceptionEditFields.tsx` com a seleção de grupos e a prop `part` (uma aba por vez),
  `taxExceptionView.tsx` (grupos no resumo do escopo). Apoio das fichas: `src/pages/Fiscal/prototype/recordSheet.tsx`
  (última alteração pelo registro de alterações, indicador do cabeçalho e texto do contador de erros).
- **Simulador:** `taxExceptionsDemo.ts` com a exceção agendada "Alíquota zero de PIS e COFINS — insumos agrícolas"
  (pelo grupo), grupos nas opções, valores na prévia e conflito por campo; `operationFiscalDemo.ts` (prévia do item) e
  `nfeDemo.ts` (nota) passam as exceções em vigor a `resolveTaxation`.
- **Textos (3 idiomas + tipo):** título "Exceções fiscais", grupos de produto no escopo e no histórico, conflito "já
  define o mesmo campo"; menu `cad-fis-exc` e a seção da Operação com o mesmo nome; dicas da ordem na Operação.

**Presunção 6 (04/12/2026; substituída em 07/12/2026):** a exceção sai da tributação da nota e da prévia do item na Operação. Regra
pura `src/utils/taxPrecedence.ts` sem a camada da exceção; `nfeDemo.ts` e `operationFiscalDemo.ts` não resolvem mais a
exceção; a prévia (`OperationPreviewPanel.tsx`) perde o link "Da exceção". O cadastro, o simulador
`taxExceptionsDemo.ts` e a regra `taxExceptionScope.ts` não mudam. Na Operação, a ajuda da prévia e a seção "Exceções
cadastradas para esta Operação" passam a dizer que as exceções não mudam a tributação da nota (`precedenceHint`,
`exceptionsTitle`, `exceptionsHint`, nos 3 idiomas).

**Onde fica:** Cadastros Base › Fiscais › Regras Fiscais — rotas `/cadastros-base/regras-fiscais` (lista),
`/cadastros-base/regras-fiscais/novo` e `/cadastros-base/regras-fiscais/:taxRuleId` (detalhe; `?editar=1` abre em
edição). Mesmo item de menu, agora `cad-fis-exc` com a flag (mesmo rótulo, mesmo caminho, mesma permissão
`tax-rules_view`, descrição corrigida).

| Tela | O que a pessoa vê |
|---|---|
| Lista | `PageHeader` com a descrição corrigida e o total; `ListToolbar` com busca e `SegmentedControl` (Todas, Ativas, Agendadas, Encerradas, Desativadas); colunas exceção, a quem se aplica (resumo), tributação (código com descrição), vigência e situação (`StatusTag`); a linha abre o detalhe; sem exceção nenhuma, `GuidedEmptyState` (C-08) com "Nenhuma exceção" e "Os produtos seguem a tributação da Operação ou do produto." |
| Detalhe — leitura | ~~Cabeçalho com a situação, "Desativar" ou "Ativar" e "Editar"; abas Dados e Histórico~~ (substituída em 07/12/2026) Cabeçalho com o nome, a situação, a vigência, a quem se aplica, o alcance e a última alteração, e as ações; abas Dados (Identificação e Vigência), A quem se aplica (escopo e Itens afetados), Tributação e Histórico |
| Detalhe — edição e criação | Nome, descrição e "Exceção ativa" (`ToggleRow`); escopo com cinco seleções múltiplas (produtos, grupos, tipos, Operações, UFs); tributação pelo seletor de código (C-02) e `PercentInput`; vigência (início "Definido ao salvar" na criação; fim opcional); itens afetados ao vivo e o conflito pela C-16 com o atalho para a outra exceção; Salvar ou Criar abre o `ChangeSaveDialog` |

- **Telas novas (não portar):** `src/pages/BaseRegistrations/TaxRules/prototype/` — `TaxExceptionsList.tsx`,
  `TaxExceptionDetail.tsx`, `TaxExceptionEditFields.tsx`, `TaxExceptionAffected.tsx` (itens afetados e aviso de
  conflito), `taxExceptionView.tsx` (situação, resumos, valores legíveis) e `taxExceptionForm.ts` (conferência ao
  salvar, a mesma do simulador, com teste `taxExceptionForm.test.ts`).
- **Rotas e menu (só com a flag; feitos na mesma onda):** `src/router/index.tsx` (lista, `/novo` e `/:taxRuleId` com
  as telas acima), `src/config/v2/navigationTree.ts` (`cad-fis-reg` → `cad-fis-exc` no mesmo lugar),
  `navigationPermissions.ts` e os textos do menu nos 3 idiomas.
- **Kit usado:** `FiscalCodeSelect` (C-02), `ChangeSaveDialog` (C-03 e C-15, com `warning`), `ChangeHistory` (C-04,
  pelo `RecordHistory` do protótipo), `GuidedEmptyState` (C-08), `BlockNotice` (C-16), `FormContainer`, `FormSection`,
  `DetailGrid`, `Input`, `Textarea`, `Select`, `PercentInput`, `ToggleRow`, `StatusTag`, `SimpleTable`, `PageHeader`,
  `ListToolbar`, `SegmentedControl`, `QueryErrorState`. Nenhuma peça nova no kit.
- **Regra pura (portável):** `src/utils/taxExceptionScope.ts` (escopo, itens afetados, conflito, exceção que vale para
  o item, situação), com o teste `taxExceptionScope.test.ts`; sem mudança nesta frente.
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/taxExceptionService.ts` (lista, detalhe, opções
  com o regime por UF e os nomes, prévia com as notas em digitação, criar e salvar).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/taxExceptionsDemo.ts` — "Diferimento do ICMS — soja em grão
  (TO)" (ativa, CST 51, com duas gravações no histórico), "Isenção de PIS e COFINS — venda de milho (safra 25/26)"
  (encerrada), "Redução de base do ICMS — adubo NPK (TO)" (agendada para daqui a 4 semanas) e "Isenção do ICMS — ração
  para cães (GO)" (desativada); universo pelas fontes únicas (produtos, Operações ativas e UFs dos emissores); a
  Operação completa lê `demoTaxExceptions()` e `demoExceptionsCoveringOperation()`. Teste `taxExceptionsDemo.test.ts`.
  Registrado em `src/mocks/dev-api/index.ts` atrás da flag.
- **Textos:** módulo `taxExceptions` (`languageTaxExceptions.ts` nos 3 idiomas, tipo `module-tax-exceptions`), com
  singular e plural ("1 produto", "N produtos"; "1 Operação", "N Operações"; "1 UF", "N UFs"; "1 nota em digitação",
  "N notas em digitação"). Os tipos de produto vêm de `fiscalOperations.options.productType`.

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `responsavel.fiscal@cerne-demo.test` (qualquer senha). Perfis em
`src/services/v2/Auth/dev-demo-profiles.ts`.

1. Cadastros Base › Fiscais › Exceções fiscais (07/12/2026: nome novo no menu e no título): o cabeçalho diz "Exceções
   de tributação por produto, grupo, Operação e UF."; cinco exceções (duas agendadas: a do NPK e a do grupo Insumos
   agrícolas); os filtros separam por situação.
2. Abrir "Diferimento do ICMS — soja em grão (TO)": Itens afetados com "1 produto" (Soja em grão), as Operações ativas
   e "TO"; aba Histórico com a criação e a edição da descrição, cada uma com motivo.
3. "Nova exceção": produto Soja em grão e UF TO → aviso de conflito com a exceção da soja, o cruzamento e "Abrir
   Diferimento do ICMS — soja em grão (TO)"; com nome e CST 40 preenchidos, "Criar exceção" recusa com a mesma frase.
4. Trocar a UF para GO: o conflito some, o CST do ICMS dá lugar ao CSOSN; escolher 102, dar um nome e criar: o diálogo
   mostra "1 nota em digitação dos emissores no escopo", "1 produto no escopo" e as Operações; sem motivo, o erro fica
   no campo do motivo; com motivo, a exceção abre no detalhe e o Histórico mostra a criação.
5. Na exceção da soja, "Desativar" → diálogo com impacto e motivo → situação "Desativada" e a gravação no Histórico.
6. Entrar com `contador@cerne-demo.test` ou `faturista@cerne-demo.test`: lista sem o botão "Novo", detalhe sem
   "Editar", "Desativar" ou "Ativar"; `/cadastros-base/regras-fiscais/novo` mostra o motivo e "Voltar para a lista".
7. Com `VITE_FISCAL_PROTOTYPE=false`: lista e cadastro de produção, item de menu `cad-fis-reg` com a descrição antiga.

**Melhorias de 07/12/2026:**

8. Abrir "Diferimento do ICMS — soja em grão (TO)": cabeçalho com a situação "Ativa", "Desde 20/11/2026", a quem se
   aplica, o alcance e a última alteração; abas Dados, A quem se aplica, Tributação e Histórico, todas com conteúdo.
9. "Nova exceção" com Soja em grão, UF TO e a Operação de venda de soja: escolha só o CST do PIS — sem aviso de
   conflito; escolha também o CST do ICMS — a aba "A quem se aplica" ganha o contador 1 e o aviso aponta a exceção da
   soja. "Criar exceção" sem nome abre a aba Dados com o contador.
10. Em "A quem se aplica", o campo "Grupos de produto" lista os grupos; "Alíquota zero de PIS e COFINS — insumos
    agrícolas" mostra o grupo e os produtos dele em Itens afetados.
11. Editar uma exceção e salvar: o diálogo mostra a frase "Afeta … notas em digitação e … cadastros; notas emitidas
    não mudam." e não mostra "Vale a partir de"; ao criar, mostra.
12. Operações › "Venda de soja" › aba Tributação › prévia do item com o emissor de TO e Soja em grão: CST do ICMS 51
    com a etiqueta "Da exceção" (o nome na dica) e a alíquota "Da Operação · TO". Na NF-e de soja do emissor de TO, o
    item mostra o mesmo.

Testes (07/12/2026): `npx vitest run src/utils/taxExceptionPrecedence.test.ts src/utils/taxPrecedence.test.ts
src/utils/taxExceptionScope.test.ts src/mocks/dev-api/handlers/taxExceptionsDemo.test.ts
src/mocks/dev-api/handlers/operationFiscalDemo.test.ts`.

Testes da onda F5: `npx vitest run src/mocks/dev-api/handlers/taxExceptionsDemo.test.ts
src/pages/BaseRegistrations/TaxRules/prototype/taxExceptionForm.test.ts src/utils/taxExceptionScope.test.ts` (34
testes) e `npx tsc --noEmit -p .`, verificados em 03/12/2026. Em 04/12/2026 (presunção 6), os mesmos três passam, com
`src/utils/taxPrecedence.test.ts`, `src/mocks/dev-api/handlers/operationFiscalDemo.test.ts` e
`src/mocks/dev-api/handlers/nfeDemo.test.ts` (a soja em TO sai "Da Operação · TO", sem o CST 51 da exceção).

Conferido no navegador em 03/12/2026: passos 1, 2 e 6 (lista com as quatro situações; "Diferimento do ICMS — soja em
grão (TO)" com os itens afetados e as duas gravações no Histórico; Contador e Faturista sem "Novo", "Editar",
"Desativar" ou "Ativar") e a leitura de "Isenção do ICMS — ração para cães (GO)", aberta pelo link da Operação. Não
conferidos no navegador: passos 3 a 5 (cobertos pelos testes do simulador e de `taxExceptionForm`) e o passo 7
(conferido no código: sem a flag, as rotas abrem as telas de produção).

## A fazer

- [x] **Front (07/12/2026):** na nota e na prévia da Operação, o item que usa a exceção mostra "Da exceção" com o nome
  (C-01; regra 5) e a tributação da exceção. ~~Suspensa em 04/12/2026 (presunção 6).~~
- [x] **Front (07/12/2026):** ficha com cabeçalho e abas, escopo por grupo, conflito por campo, nome "Exceções fiscais".
- [ ] **Front (navegador):** conferir os passos 8 a 12.
- [x] **Front (protótipo):** conferir no navegador os passos 1, 2 e 6 (03/12/2026).
- [ ] **Front (protótipo):** conferir no navegador os passos 3 a 5 (criação com conflito, gravação e desativar).
- [ ] **Backend:** exceção na tributação da emissão na ordem de 07/12/2026 (exceção, Operação por UF, produto, grupo),
  escopo com grupo de produto, prévia dos itens afetados, conflito por campo, histórico com motivo e vigência; nome
  "Exceções fiscais" e descrição do item de menu também no front oficial.
- [ ] **Especialista fiscal:** PF5-32, PF5-33 e PF5-36 (campos da exceção, direção de PIS e COFINS, impacto).
- [x] ~~**Produto:** decisão D-03 (alternativa A ou B) e o nome do item de menu.~~ Decidida em 07/12/2026.

**Pendências de decisão:** PF5-30, PF5-35, PF5-38, PF5-39 e PF5-43 (dono); PF5-32, PF5-33 e PF5-36 (especialista
fiscal). ~~D-03, PF5-31, PF5-34 e PF5-37~~ decididas em 07/12/2026.

- **Especialista fiscal (não vira regra sem ele; a ordem acima é decisão de produto):**
  - ICMS por destino: a regra por UF guarda CST e alíquota pela UF do emissor, sem separar dentro × fora do estado
    (análise, item 3.1.1); a exceção herda o mesmo limite.
  - Diferimento sem campos: CST 51 pede percentual do diferimento e CST 20 pede redução de base (PF5-36).
  - PIS e COFINS do produtor pessoa física × jurídica (o emissor só tem regime normal × Simples).
  - Reforma tributária (IBS e CBS) na exceção e na Operação (Q-07, PF5-14).
- ~~**Especialista fiscal (presunção 6, 04/12/2026):** onde a exceção fiscal entra na tributação do item?~~ Respondida
  pelo dono em 07/12/2026 (a exceção vence); o especialista confere o conteúdo, não a ordem.
- ~~**Dono:** "que valem na nota" deixou de ser verdade.~~ Resolvida em 07/12/2026: a exceção vale na nota.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F5 fiscal) | Doc novo: Regras Fiscais como camada de exceção (ESP-10 alternativa A, recomendação D-03), lista e detalhe com escopo, prévia dos itens afetados, conflito bloqueado, gravação com impacto, vigência e motivo, histórico, simulador e premissas PF5-30 a PF5-39; conferência no navegador da onda (passos 1, 2 e 6) |
| 04/12/2026 | (commit das presunções) | Presunção 6: a exceção não vem mais primeiro na nota nem na prévia da Operação (regra riscada); onde ela entra vira pergunta ao especialista fiscal; caixa "Da exceção" da F6 suspensa; cadastro sem mudança |
| 07/12/2026 | (a commitar) | Decisões do dono sobre a análise do protótipo: a exceção vale na nota e vence a regra da Operação por UF, que vence o produto e o grupo (presunção 6 riscada); escopo por grupo de produto (PF5-37); conflito só quando os campos se sobrepõem (PF5-34); nome único "Exceções fiscais"; ficha com cabeçalho e abas e contador de erros; "Vale a partir de" só na criação; frase padrão do impacto; premissas PF5-43 a PF5-45; pendências do especialista listadas |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da ficha da exceção no rodapé fixo (`ActionFooter`), não no cabeçalho: Desativar/Ativar · Editar; edição Cancelar · Salvar/Criar; "Voltar" pelo X. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
