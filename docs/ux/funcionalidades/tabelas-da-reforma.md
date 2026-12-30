# Tabelas da reforma

Atualizado em 30/12/2026 · Status: protótipo (telas, serviço e regras puras portáveis; flag, rotas condicionadas e mock
não portar)

Relacionados: [origem-da-mercadoria.md](origem-da-mercadoria.md), [kit-fiscal.md](kit-fiscal.md),
[menu-por-processo.md](menu-por-processo.md), [central-de-agrupador.md](central-de-agrupador.md)

## Regras vigentes

**Base (do front oficial, fatias 05-G a 05-I)**

- Oito telas, as do ERP (OBFI5050 a OBFI5130), com os nomes do oficial: Grupo fiscal de produto, Alíquotas e transição,
  CST do CBS/IBS, Classe tributária, CST x Classe Tributária, Regras de escolha, Classificação do destinatário e
  Crédito presumido. Ids de menu e caminhos do oficial (`TaxReform/shared/taxReformRoutes.ts`): `cad-ref-gru`,
  `cad-ref-ali`, `cad-ref-cst`, `cad-ref-cla`, `cad-ref-par`, `cad-ref-esc`, `cad-ref-des`, `cad-ref-cre`, sob
  `/cadastros-base/tabelas-da-reforma/…`.
- Cada empresa edita a sua cópia; o padrão da GB só aparece na comparação. Cada linha mostra a origem (Padrão,
  Alterada por você, Criada por você, O padrão mudou) e, onde a tabela tem, a situação (Ativo, Editando, Inativo).
- Toda gravação pede **Motivo**; a confirmação mostra o que muda (antes → depois) e os avisos do servidor, que não
  impedem gravar. Quem só consulta (`tax-reform_view` sem `tax-reform_edit`) vê as listas sem nenhuma ação de gravar.

**29/12/2026 — o que faltava do front oficial (decisão do dono: cadastros fiscais iguais em função, nomes e posição)**

- **Alíquotas: "Início da vigência"**, logo depois do Ano. Opcional: vazio vale 01/01 do ano. Data de outro ano só avisa.
  A empresa pode ter duas linhas do mesmo ano, mas não duas começando no mesmo dia.
- **Valores de demonstração como no padrão oficial:** 2026 desde 01/01/2026, CBS 0,9% e "Soma no total" Não; **2027
  desde 01/03/2027, CBS 10,4%, IBS estadual e municipal 0,05% e "Soma no total" Sim**.
- **Aba Histórico nas oito telas** (Dados | Histórico) e **"Histórico da linha"** no menu "⋮". Mostra o antes e o depois,
  quem alterou, quando e o motivo. **Restaurar** pede motivo e volta os valores de antes daquela alteração. A
  atualização do padrão pela GB aparece no histórico e não se restaura. Quem só consulta vê sem Restaurar.
- **Detalhe da linha escolhida** na CST x Classe Tributária (grupos, documentos, RBSN, Doação e as contagens das regras
  de escolha) e no Crédito presumido (lei complementar e configurações).
- **Regras de escolha:** ao incluir uma regra por CFOP, a confirmação mostra as Operações alcançadas e as que têm regra
  própria e por isso ficam de fora. Havendo empate, mostra os pares que empatam.
- **O selo "Dado da lei" saiu** da lista e do diálogo. O aviso ao gravar um dado da lei continua.

**Mudanças de 18-21/12/2026 (documento dos ajustes fiscais, telas 6 a 9)**

- **Classe tributária (19/12 "A" e ajuste de 21/12):** a lista de CSTs ligados tem Vigência, Situação e Ações, com
  **Desligar** por linha; a mesma lista aparece na seção **"CSTs ligados"** do diálogo de alterar a classe. Desligar abre
  um diálogo com Motivo obrigatório e a nota "Desligar exclui a ligação criada pela empresa e inativa a que veio do
  padrão da GB. Se o CST estiver em uso, o sistema recusa e mostra onde.". A recusa aparece no próprio diálogo, legível:
  "Este CST está em uso e não pode ser desligado.", uma linha **"Em uso em: {lugar} ({quantidade})"** por lugar e o que
  fazer ("Tire o uso nesses lugares antes de desligar o CST da classe.").
- **Classificação do destinatário (19/12 "A"):** colunas e campos Sim/Não novos **"Simples Nacional?"** e
  **"Cooperativa?"**, na ordem Contribuinte, Produtor, Simples Nacional, Cooperativa, Decl. créd. presum. A combinação
  das cinco marcas não repete (nem contra inativa): a recusa "Já existe uma classificação com essa combinação de marcas
  (mesmo inativa). Edite a existente." aparece no campo do primeiro marcador ligado (nenhum ligado → Contribuinte).
- **Regras de escolha (tela 5110; 20/12 e 21/12 "A"):** o bloco se chama **"Parâmetros CST × classe (CFOP /
  Operação)"**, com a nota "Cada linha vale para um CFOP ou para uma Operação, como no ERP.", coluna e filtro Operação.
  Ao incluir, **"Informar: Por CFOP | Por Operação"** (rádio) mostra só o campo escolhido. No bloco de destinatário,
  sem coluna Papel nem filtro por papel.
- **Lista e diálogo comuns:** texto longo quebra linha com largura máxima de **360px** (o texto completo fica no
  `title`); o seletor de município mostra **"Nome — UF"**, sem o código IBGE.

**Decisões de UX deste pacote (22/12/2026, para o dono validar)**

- **Menu:** as oito telas formam o grupo **Fiscal › Tabelas da reforma** (`fis-reforma`), logo depois de Configuração,
  na ordem do ERP. Oito telas não cabem bem dentro de Configuração (já com 11) e o menu não tem 4º nível; o grupo dá a
  central `/central/fis-reforma` com os oito cartões (com a descrição de cada tabela), como Parametrizações de compra
  virou grupo. O item `cad-ref` do catálogo vai para `MENU_DROPPED_IDS` ("Virou o grupo…").
  `/cadastros-base/tabelas-da-reforma` leva à central.
- **Apelidos da busca** (3 idiomas): o número da tela no ERP (OBFI5050 a OBFI5130), as siglas da reforma (IBS, CBS,
  imposto seletivo, cClassTrib, LC 214) e os termos de cada tabela (alíquota do IBS, CST do IBS, crédito presumido,
  produtor rural, Simples Nacional, cooperativa, CFOP, NCM).
- **Lista:** `ListToolbar` com a busca, os filtros da tabela, a situação e "Todas | Só o que alterei | O padrão mudou
  (n)"; "Nova linha" e "Adotar o padrão em todas" à direita. As ações da linha ficam no menu "⋮" do kit (`Actions`):
  Alterar, Ativar/Inativar, Ver diferença, Adotar o padrão (e, na CST x Classe Tributária, "Abrir as regras de escolha
  do par"). Na Classe tributária, a linha escolhida ganha o círculo marcado na primeira coluna.
- **Formulário:** Sim/Não pelo `ToggleRow` (no oficial é uma lista Sim/Não); escolha única pelo `Select`; documentos
  permitidos por `Checkbox`; "Por CFOP | Por Operação" pelo rádio do kit.
- **Tabelas com várias listas** (Alíquotas e transição, Regras de escolha): cada lista numa `FormSection`, com o título
  e a nota do oficial.
- **Operações da 5110:** vêm do cadastro de Operações do protótipo fiscal (`/prototype/fiscal-operations/options`),
  mostradas pelo nome (o protótipo não tem código de Operação).

**Refino de UX de 22/12/2026 (para o dono validar)**

- No **cabeçalho da lista**, "Ainda não usado pelo Cerne" vira **hint** (ícone "i" ao lado do rótulo, com o texto no
  tooltip); ~~a nota escrita embaixo do rótulo de cada coluna~~ (substituído em 22/12/2026: na Classe tributária ela
  se repetia em quase todas as colunas e deixava o cabeçalho com 3 a 4 linhas). ~~"Dado da lei" continua como etiqueta
  visível (pede aviso e motivo ao alterar).~~ Substituída em 29/12/2026 (front oficial): sem o selo. No diálogo de alterar, a nota continua escrita.
- **Código não quebra linha** (campo-chave ou texto de até 20 caracteres): o Id da classe "000001" aparecia partido em
  "0000" / "01". Texto longo continua quebrando com largura máxima de 360px (item 9 do documento).
- A **primeira coluna** (o código) fica fixa ao rolar na horizontal as tabelas largas (Classe tributária,
  Classificação do destinatário, NCM da 5110): com 8 a 10 colunas elas não cabem em 1280px.
- **O menu da linha ("⋮") fica fixo à direita** ao rolar na horizontal (22/12/2026, refino R3; `stickyEnd` da
  `SimpleTable`): código à esquerda e ações à direita sempre à vista; nenhuma coluna saiu.
- **Classe tributária:** Descrição com largura mínima de 300px (com 200px a descrição ocupava até 10 linhas); Nome com
  200px (era 240px; o nome longo quebra linha) — refino R3.
- **Classificação do destinatário** (refino R3): Descrição com 240px (era 320px; o texto mais longo quebra em duas
  linhas) e as cinco colunas Sim/Não com 72px (eram 96px).
- **Seletor dentro do diálogo** (ex.: "Por Operação" em Nova linha das Regras de escolha) abre a lista inteira por cima
  do diálogo (refino R3, `Select` do kit; antes mostrava ~4 opções recortadas).

## O que mudou

- **29/12/2026 (front oficial):** `shared/TaxReformHistory.tsx` (nova; `EventTimeline`, `Select`, `QueryErrorState`),
  `TaxReformRestoreDialog` em `shared/TaxReformDialogs.tsx`, abas em `shared/TaxReformScreenFrame.tsx`
  (`SegmentedControl`), `rules/RuleDetail.tsx`, `credits/CreditDetail.tsx` e `choice/ConfirmExtras.tsx` (novas),
  `rates/ratesConfig.ts` (`starts_on`), `shared/TaxReformMarks.tsx` (sem o selo). Serviço: `restoreTaxReformChange`.
  Simulador: histórico, restaurar, alcance por CFOP e avisos na ordem da API; `demoTaxReformPairs()` continua.
- **Casca e lista comuns** (`src/pages/BaseRegistrations/TaxReform/shared/`): `TaxReformScreenFrame.tsx`
  (`ContainerGrid` + `HeaderGrid` + `PageHeader`, versões do padrão e da cópia, linha de só leitura, nota de rodapé),
  `TaxReformListPanel.tsx` (`ListToolbar`, `Select`, `Input`, `SegmentedControl`, `SimpleTable`, `Actions`,
  `QueryErrorState`, `FormSection`), `TaxReformRowDialog.tsx` (`CustomDialog`, `Input`, `Textarea`, `ToggleRow`,
  `Select`, `Checkbox`, `Radio`, `BlockNotice`), `TaxReformDialogs.tsx` (motivo, situação, comparação com o padrão e
  adotar o padrão), `TaxReformMarks.tsx` (`Badge` e `StatusTag`), `useTaxReform.ts`, `useTaxReformContext.ts`,
  `MunicipalityPicker.tsx` e `TaxReformEditExtra.tsx` (do oficial).
- **Regras puras copiadas do oficial (portáveis), com os testes:** `taxReformFields.ts`, `taxReformFormat.ts`,
  `taxReformErrors.ts`, `taxReformWarnings.ts`, `taxReformRoutes.ts` e as configurações de cada tela
  (`groups/`, `rates/`, `csts/`, `classes/`, `rules/`, `credits/`, `recipients/`, `choice/`).
- **Telas:** `classes/index.tsx` + `ClassLinkedCsts.tsx`, `recipients/index.tsx`, `choice/index.tsx` +
  `PairPicker.tsx` + `OperationRulesBlock.tsx` + `useTaxReformChoice.ts`, `groups/index.tsx`, `csts/index.tsx`,
  `rates/index.tsx`, `rules/index.tsx`, `credits/index.tsx`.
- **Serviço e tipos do oficial:** `src/services/v2/TaxReform/tax-reform-service.ts` (+ teste) e
  `src/@types/v2/TaxReform/index.d.ts`. **Textos:** `languageTaxReform*.ts` nos 3 idiomas (do oficial) + tipo
  `src/@types/language/module-tax-reform`, nos 3 índices; `queryKey.taxReform`.
- **Menu, permissão e busca:** `navigationTree.ts` (`cad-ref` com os oito filhos, atrás de `FISCAL_PROTOTYPE`),
  `menuLayout.ts` (grupo `fis-reforma`; `cad-ref` em `MENU_DROPPED_IDS`), `navigationPermissions.ts`,
  `permissionsCatalog.json` (`tax-reform_view`, `tax-reform_edit`), rótulos, descrições e apelidos nos 3 idiomas.
- **Rotas** em `src/router/index.tsx` (só com `FISCAL_PROTOTYPE`).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/taxReformDemo.ts` — todos os caminhos usados, com dados de
  demonstração (7 grupos, 2026 e 2027, transição, IBS de MT, GO, MS e PR, 8 CST, 5 classes, pares, 7 classificações, 2
  créditos, listas da 5110 do par 200 / 200034 e municípios de MT, GO, MS e PR). O par **200 / 200034** está em uso:
  "Desligar" o CST 200 da classe 200034 mostra a recusa com "Operações (2)" e "Parâmetros IBS/CBS (1)". O grupo 3 está
  com "O padrão mudou". Registrado em `src/mocks/dev-api/index.ts` atrás da flag.
- **Refino R3 (22/12/2026):** `shared/TaxReformListPanel.tsx` (coluna das ações com `stickyEnd`),
  `recipients/recipientsConfig.ts` e `classes/classesConfig.ts` (larguras mínimas); peças centrais em
  [kit-fiscal.md](kit-fiscal.md) (`SimpleTable` `stickyEnd`, `Select` em diálogo) e o nome completo em tooltip no menu
  ([menu-por-processo.md](menu-por-processo.md)).

## Como validar

1. `yarn dev` com os mocks. Fiscal › Tabelas da reforma (clicar no nome do grupo abre a central com os oito cartões).
   A busca acha por "cClassTrib", "OBFI5110", "IBS", "LC 214", "crédito presumido".
2. Classe tributária: clicar na linha 200034 mostra os CSTs ligados (200 Ativo, 510 Editando) com Vigência, Situação e
   Desligar. Desligar o 200: sem motivo, o campo pede o motivo; com motivo, a recusa "Em uso em: Operações (2)" e
   "Em uso em: Parâmetros IBS/CBS (1)". Desligar o 510: some da lista (regra criada pela empresa, excluída). Alterar a
   classe 200034: a seção "CSTs ligados" aparece no diálogo.
3. Classificação do destinatário: Nova linha com só "Contribuinte?" ligado → "Já existe uma classificação…" no campo
   Contribuinte?; com "Simples Nacional?" ligado junto → o erro aparece em Contribuinte? (primeiro marcador ligado).
4. Regras de escolha: escolher CST 200 e classe 200034. O bloco "Parâmetros CST × classe (CFOP / Operação)" tem a nota,
   a coluna e o filtro Operação; Nova linha → "Por CFOP" mostra só CFOP, "Por Operação" mostra só Operação; CFOP 5101 →
   aviso de venda comum na confirmação. O bloco de destinatário não tem Papel.
5. Alíquotas e transição › IBS municipal › Nova linha: o município aparece como "Sorriso — MT".
6. Testes: `npx vitest run src/pages/BaseRegistrations/TaxReform src/services/v2/TaxReform
   src/mocks/dev-api/handlers/taxReformDemo.test.ts src/config/v2/menuLayout.test.ts` e `npx tsc --noEmit -p .`.
7. (29/12) Alíquotas e transição: 2027 com início em 01/03/2027, CBS 10,4% e "Soma no total" Sim. Nova linha de 2027 com
   o mesmo início acusa no campo "Início da vigência".
8. (29/12) CST do CBS/IBS › Alterar a descrição › aba Histórico: antes, depois e motivo; Restaurar sem motivo acusa; com
   motivo, o valor volta e o histórico ganha a linha da restauração.
9. (29/12) CST x Classe Tributária: clicar na linha 200 / 200034 mostra os grupos, os documentos e as contagens. Regras de
   escolha › par 200 / 200034 › Nova linha › CFOP 5101: a confirmação mostra o alcance e o empate, se houver.

## A fazer

- [x] **Front (29/12/2026):** histórico das tabelas (aba Histórico, histórico da linha e Restaurar).
- [x] **Front (29/12/2026):** detalhe da linha escolhida na CST x Classe Tributária e no Crédito presumido.
- [x] **Front (29/12/2026):** "Alcance desta regra por CFOP" e o detalhe do empate na confirmação.
- [ ] **Front (Vendas):** `salesFiscalDemo.ts` escolhe a alíquota só pelo ano e ignora o "Início da vigência": venda de
  janeiro e fevereiro de 2027 deveria usar a linha de 2026.
- [ ] **Front (navegador):** validação visual central (claro, escuro, 1280 e 768 px).
- [ ] **Produto:** confirmar o grupo Fiscal › Tabelas da reforma no menu (decisão de UX acima).

**Pendências de decisão:** o lugar no menu (grupo próprio × seção dentro de Configuração) e o `ToggleRow` no lugar da
lista Sim/Não do oficial.

## Registro de edições

| Data | Commit | O que mudou |
| --- | --- | --- |
| 22/12/2026 | (commit do pacote P1) | Doc novo: as oito telas portadas do front oficial com o kit do ux-revised, já com as mudanças de 18-21/12 (telas 6 a 9), menu, busca e simulador. |
| 22/12/2026 | (refino R1, a commitar) | Lista comum (`shared/TaxReformListPanel.tsx`): "Ainda não usado pelo Cerne" como hint no cabeçalho, código sem quebra de linha, primeira coluna fixa; Classe tributária com Descrição de 300px (`classes/classesConfig.ts`). |
| 22/12/2026 | (varredura de interface, a commitar) | Subtítulos das oito telas sem o código do ERP (OBFI), nos 3 idiomas (o código segue só como apelido da busca). Regras de escolha: a frase da ordem de escolha saiu do corpo e virou dica (`HintIcon`) ao lado do título do par (`choice/index.tsx`). As notas de cada bloco e a nota das alíquotas passam de subtítulo a dica do `FormSection` (`shared/TaxReformListPanel.tsx`, `choice/OperationRulesBlock.tsx`). |
| 22/12/2026 | (refino R3, a commitar) | "⋮" fixo à direita nas listas largas; Classificação do destinatário e Classe tributária com colunas de texto e Sim/Não mais estreitas; seletor do diálogo com a lista inteira; nome "Classificação do destinatário" completo em tooltip no menu. Validar em 1280x800: Classificação do destinatário rola com Id e "⋮" à vista; Regras de escolha › par 200/200034 › Nova linha › Por Operação abre a lista inteira. |
| 22/12/2026 | (revisão visual das capturas, a commitar) | As notas escritas na tela viram dica do título: o `PageHeader` ganhou `hint` (ícone de ajuda ao lado do título) e a moldura `shared/TaxReformScreenFrame.tsx` recebe a regra de cada tabela (Crédito presumido, CST x Classe, Classificação do destinatário, Grupo fiscal) junto da nota "Cada empresa edita a sua cópia", que sai do rodapé. Regras de escolha: a caixa verde sem par escolhido vira uma linha curta e a explicação vai para a dica do título. Crédito presumido: a frase perde "como no ERP recebido" nos 3 idiomas. |
| 30/12/2026 | (a commitar) | O que faltava do front oficial (decisão de 29/12/2026): "Início da vigência" nas alíquotas, 2027 com CBS 10,4% e "Soma no total" Sim, aba Histórico com Restaurar, detalhe da linha, alcance por CFOP e empate, sem o selo "Dado da lei". |
