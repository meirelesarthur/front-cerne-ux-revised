# Kit fiscal, catálogos, registro de alterações, glossário e usuários por perfil (onda F1)

Atualizado em 22/12/2026 · Status: feito (peças do kit, portáveis) + protótipo (não portar: flag, mocks, serviços e
usuários de demonstração)

Relacionados: [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (fila F1 a F10; esta é a F1; a F2 acrescentou a
C-18 e o diálogo de gravação; a F3, o aviso do diálogo, a segunda ação da C-16 e a importação na C-05 reforçada; a F4,
a C-09 e os acréscimos da C-05, C-10, C-14, `ViewField` e `PercentInput`; a F5, a C-11 e os acréscimos da C-01, C-02
e C-16; a F6, a C-06 e o `SidePanel`; a F7a, a C-12 e a C-17; a F8, a coluna de entrada da C-17; a F9, as etapas
feitas e o rótulo abaixo no `StepIndicator` e o erro único do `FileUpload`; a F10, o diálogo de gravação sem vigência
e com a dica e a linha final trocáveis),
[historico-de-alteracoes.md](historico-de-alteracoes.md), [perfis-de-acesso.md](perfis-de-acesso.md),
[produtos.md](produtos.md), [emissores.md](emissores.md), [implantacao-fiscal.md](implantacao-fiscal.md),
[nfe-emissao.md](nfe-emissao.md), [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md),
[documentos-recebidos.md](documentos-recebidos.md),
[devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md), [entrega-futura.md](entrega-futura.md),
[mensagens-da-nota.md](mensagens-da-nota.md),
[regras-fiscais.md](regras-fiscais.md),
[plano-de-contas.md](plano-de-contas.md), [rateio-unico.md](rateio-unico.md),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (exportar, glossário, modo leitura),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (busca de itens pelo tipo de
produto), [cotacao-de-compra.md](cotacao-de-compra.md), [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md)

> Fontes (fora deste repositório): Doc. 2 v1.6, §6.3 (C-01 a C-18), §6.4 (ESP-01, ESP-02, ESP-03, ESP-04, ESP-05,
> ESP-07) e §7.3, §7.4, §7.9; Doc. 1 v1.6, §6.5 (UT-01 a UT-07). O texto deles não é repetido aqui.

## Regras vigentes

**Flag (02/12/2026, recomendação da fila aprovada para a F1)**

- `FISCAL_PROTOTYPE` (`src/config/v2/fiscalPrototype.ts`) = `PURCHASE_ORDER_PROTOTYPE` e
  `VITE_FISCAL_PROTOTYPE !== 'false'`. Liga junto com Suprimentos e desliga sozinha. Tudo o que as ondas fiscais criam ou
  mudam nas telas fica atrás dela; sem ela, as telas ficam como antes da F1. Registrada no `CLAUDE.md` (não portar).

**Decisões do dono de 07/12/2026 ("aplicar todas as melhorias avaliadas"; análise do protótipo fiscal, seções 2.1 e
2.3)**

- **Padrão de ficha:** toda ficha do fiscal usa `RecordHeader` + `RecordTabList` (cabeçalho com abas): código ou
  linha de apoio, nome, situação, resumo em pares rótulo e valor (origem incluída), completude e última alteração à
  direita, as ações e, embaixo, as abas com **contador de erros por aba**. Vale para Produto, Operação, Emissor,
  Exceção fiscal, Mensagem da nota, NF-e, Nota de entrada, Devolução e Perfil de acesso. O cabeçalho **rola com a
  página** (decisão do dono de 07/12/2026: fixo ficou ruim no produto; `sticky` existe na peça, desligado por padrão,
  e nenhuma ficha o liga). Aba que não se aplica fica escondida; nenhuma aba visível fica vazia nos dados de
  demonstração. Rótulos comuns em `fiscalKit.record` (código, situação, origem, completude, última alteração, "1
  erro"/"N erros", voltar).
- **C-03, frase padrão do impacto:** com algo afetado, o painel abre com a mesma frase em toda tela — "Afeta X notas
  em digitação e Y cadastros; notas emitidas não mudam." — e as linhas da tela ficam embaixo, como detalhe. A linha de
  chave `drafts` (ou `kind: 'draft'`) conta notas; as demais contam cadastros (`impactTotals`). Fora do fiscal
  (`footnote` trocado ou `null`: faixas e alçadas de compra) o painel segue com o título e a linha final da tela.
- **C-15 no `ChangeSaveDialog`, data só onde agenda:** "Vale a partir de" aparece por padrão só nas áreas em que a
  data futura agenda de verdade — mensagem da nota, faixas e alçadas de compra (`schedulesEffectiveDate`). Nas demais
  (Operação, Tipo de operação, emissor, produto, exceção na edição, categorias, centros, plano de contas, perfis) a
  gravação vale na hora e o diálogo não oferece a data, para a pessoa não achar que agendou. A tela pode pedir a data
  com `effectiveDate` quando ela é o início do registro (criar uma exceção fiscal).
- **C-10, dois estados:** o que falta aparece como **"Falta para emitir · N"** (barra a nota; padrão; ex.: produto,
  emissor) ou **"Recomendado · N"** (indicado, não barra; `level="recommended"`; ex.: Operação). `missingLabel` troca o
  rótulo quando o que se barra não é a emissão (a nota de entrada diz "Falta para lançar · N").
- **C-01, "Do grupo" é origem oficial:** entra na lista da ESP-01, regra 5, entre "Da Operação" e "Do produto"
  (`VALUE_ORIGINS`), e passa a valer também na tributação (o campo que o produto não guarda vem do grupo). "Da
  exceção" volta a ser usada na NF-e e na prévia da Operação, com o nome da exceção na dica.

**Peças do kit (ESP-01, regras 1 a 6; portáveis, em `src/components/ui/`)**

- Cada peça tem um único comportamento; de uma tela para outra muda só o conteúdo (regra 1). Nenhuma tela cria versão
  própria (aceite 2): quem precisar, usa estas.
- **C-01 `ValueOrigin`:** nos valores fiscais, só as etiquetas "Padrão do pacote", "Da Operação", "Do grupo" (oficial
  desde 07/12/2026), "Do produto", "Da
  exceção", "Do documento" e "Alterado por você" (no rateio, também as da F2, abaixo) e, desde 22/12/2026 (ajustes
  fiscais de 18 a 21/12, front oficial), "Do emissor" (alíquota de PIS/COFINS) e "Da Operação de devolução" (CST na
  NF-e de devolução; ver [nfe-emissao.md](nfe-emissao.md)); com UF quando o valor vem de regra por UF; quem e quando na dica (regra 5).
  Peça nova de 22/12/2026: `PendencyList` (pendências de um cálculo, só aviso; frases longas quebram a linha).
  Desde a F5, aceita o nome do registro que deu o valor (`name`; ex.: a exceção na etiqueta "Da exceção"), na dica,
  antes de quem e quando; a etiqueta continua curta. Desde 04/12/2026 há também "Do grupo" (o tipo de produto fiscal
  que o produto segue do Grupo de produto, com o nome do grupo; premissa PG-1 em [produtos.md](produtos.md)). ~~A peça
  continua com "Da exceção", mas desde 04/12/2026 a NF-e e a prévia da Operação não a usam: a exceção fiscal não muda a
  nota até o especialista dizer onde ela entra (presunção 6).~~ Substituída em 07/12/2026: a exceção vale na nota e a
  etiqueta "Da exceção" aparece na NF-e e na prévia da Operação ([regras-fiscais.md](regras-fiscais.md)).
- **C-02 `FiscalCodeSelect`:** busca por código ou descrição; mostra só o que vale para o contexto (direção e destino no
  CFOP, regime na situação tributária) e está em vigência; código sempre com descrição; nunca texto livre; código já
  gravado fora de vigência continua legível e o campo diz por que trocar (ESP-02, regras 2 a 4). Desde a F5, aceita os
  códigos de cenário que o Cerne não emite (`unavailableCodes`): continuam na lista com o selo (`unavailableLabel`) e,
  escolhidos, o campo mostra o erro (`unavailableError`); a tela explica e bloqueia pela C-16. Sem a prop, como antes.
- **C-03 `ImpactPanel`:** o que a mudança afeta, com link para a lista, quem será avisado e ~~a linha "Notas já emitidas
  não mudam."~~ (substituída em 07/12/2026 pela frase padrão, que já diz isso; a linha continua só fora do fiscal);
  sem nada afetado, uma linha só: "Sem documentos afetados" (Doc. 2, §7.6). Desde a F10, a linha final é
  trocável (`footnote`: outro texto, ou `null` para tirar), para telas fora do fiscal (faixas e alçadas de compra);
  sem a prop, como antes.
- **C-04 `ChangeHistory`** (sobre o `EventTimeline`): por gravação, antes e depois de cada campo, autor, data e hora,
  vigência ("Vale a partir de" ou "Passa a valer em") e motivo; só leitura (o histórico só se acrescenta).
- **C-05 `ProportionalConfirmDialog`** (sobre o `CustomDialog`): simples para o reversível; reforçada (resumo + "Li o
  resumo e quero continuar.") só em cancelar nota, inutilizar numeração, ativar produção, trocar regime ou ambiente do
  emissor, apagar a classificação fiscal do produto (regra 4; `confirmationLevel`) e, desde a F3, importar o plano de
  contas excluindo contas (ESP-32, regra 18; premissa PF3-7, decisão do dono em aberto). Desde a F4, aceita a largura
  (`size`: `sm`, `md` ou `lg`); sem ela, a largura sai do nível, como antes (`lg` quando a descrição traz uma prévia
  em tabela, como em "Aplicar modelo" e "Copiar de outro produto").
- **C-06 `PreValidationPanel`** (onda F6, 03/12/2026): acha o erro antes da SEFAZ. Lista de pendências agrupada (os
  grupos e as frases vêm da tela), o que impede primeiro, cada pendência com o selo "Impede" ou "Aviso" e o caminho para
  resolver (até duas ações: "Ir para o campo", "Completar produto"); grupo sem pendência não aparece. Resumo de uma
  linha ("1 pendência impede seguir." / "N pendências…", avisos à parte) ou o da tela (`summary`). Estados: conferindo,
  pronta ("Nada impede seguir."), com o que impede e só com avisos. Usada na emissão da NF-e (F6) e, pelo mesmo
  diálogo de emissão, na da devolução (F8); serve também à nota de entrada (F7). Regra de contagem pura:
  `preValidationCounts`.
- **`SidePanel`** (onda F6, 03/12/2026): resolve algo sem sair da tela (completar o produto a partir da nota, corrigir
  na origem). Mesmo visual do painel de filtros: cartão à direita, cabeçalho com título, subtítulo e fechar, corpo com
  rolagem e rodapé fixo para as ações (`footer`); `size` `md`, `lg` ou, desde 08/12/2026, `xl` (960px, aditivo: painel
  largo do "Aceitar e gerar ordens" por fornecedor, ver `cotacao-de-compra.md`); em tela estreita ocupa a largura toda; o foco
  vai para o painel ao abrir e volta ao fechar.
- **C-07 = `HintIcon`** (já existia): ajuda em até 3 linhas, "o que é, quando usar, o que acontece se mudar" (regra 3).
- **C-08 `GuidedEmptyState`:** lista de configuração vazia diz em uma linha o que guarda e oferece "Usar modelo" ou
  "Criar a partir de modelo"; sem permissão, a ação fica desabilitada com o motivo na dica (ESP-05, regra 7).
- **C-09 `EnvironmentBanner`** (onda F4, 03/12/2026): em homologação, a faixa "Homologação — notas sem validade
  fiscal" fica sempre visível no topo do conteúdo, fixa ao rolar, com a explicação na dica (C-07); em produção, não
  aparece (critério geral 9). Usada no emissor (F4) e na NF-e, da digitação aos eventos (F6).
- **C-10 `CompletenessIndicator`:** "Pronto para nota" ou ~~"Falta 1 informação" / "Faltam N informações"~~ (substituída
  em 07/12/2026 por "Falta para emitir · N" × "Recomendado · N", acima), com o que falta
  na dica. Desde a F4, com `notApplicableLabel`, mostra o estado neutro (ex.: "Não sai com nota" no produto).
- **C-11 `IntentSelect`** (onda F5, 03/12/2026): escolhe uma Operação (ou o modelo de onde ela nasce) pelo que a pessoa
  quer fazer: itens agrupados pela intenção ("Vender", "Comprar e receber", "Remessas e retornos"…), cada um com a
  descrição de uso em uma frase e um exemplo. A busca olha o nome, a descrição, o exemplo e o grupo, palavra por
  palavra, sem diferença de acento nem de maiúscula ("vender soja" acha "Venda de soja" no grupo "Vender"). Item
  indisponível (cenário que o Cerne não emite) aparece com o selo e não pode ser escolhido; item com selo neutro (ex.:
  "Já criada") pode. Estados: normal, foco, erro, desabilitado, carregando e sem resultado. Usado na criação da
  Operação (F5) e na escolha da Operação da NF-e, "O que você vai fazer?" (F6).
- **C-14 `AdvancedSection`:** recolhida por padrão, lembra a escolha (no navegador), avisa erro e valor alterado mesmo
  recolhida (regra 6); o conteúdo continua montado. Desde a F4, aceita um selo neutro no cabeçalho, visível mesmo
  recolhida (`badge`; ex.: "Ainda não obrigatório para você" na reforma tributária do produto, Q-07).
- **C-15 `EffectiveDateField`:** "Vale a partir de" com "Agora" (hoje) ou uma data; data passada é recusada no campo; a
  dica diz que notas emitidas não mudam (ESP-04, regra 3). Desde a F10, a dica é trocável (`hint`; ex.: nas faixas e
  alçadas de compra, "compra já enviada segue com a regra de quando foi enviada"); sem a prop, como antes.
- **C-16 `BlockNotice`:** motivo, próximo passo e o botão para o caminho certo; nunca só um campo desabilitado (regra
  2). Nasceu do `ParameterNotice`, que agora a usa. Desde a F3, aceita uma segunda ação ao lado da principal
  (`secondaryAction`; ex.: "Criar à mão" e "Dispensar" no aviso da conta do catálogo que não coube). Desde a F5, aceita
  linhas depois do motivo, cada uma com a sua ação (`items`; ex.: os grupos de Operações parecidas num aviso só, com
  "Desativar cópias" em cada grupo), no lugar de vários avisos empilhados.
- **C-12 `ItemConference`** (onda F7a, 03/12/2026): casa o documento com a origem, item a item. Cada item mostra o nome
  e uma linha de apoio (ex.: o código do fornecedor), documento × origem (quantidade × preço; "Sem linha" quando não
  casa), recebido e saldo (a mesma leitura da C-17) e o estado: "Confere", "Preço abaixo da ordem" (só destaque), "Sem
  ordem", "Escolha o produto" ou "Recusado" (esmaecido). Divergência ("Acima do saldo", "Preço X% acima", "Sem linha na
  ordem", "Linha sem saldo") fica destacada, com borda de alerta e "Decida a divergência" até a decisão: "Aceitar",
  "Recusar o item" ou "Pedir ajuste" (a tela diz quais valem para o item). A peça continua com as três ações, mas desde
  04/12/2026 a nota de entrada não oferece "Recusar o item" e a dica do "Aceitar" não fala mais de alçada (presunções 9
  e 10, em [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md)). Embaixo de cada item, o espaço
  da tela (`detail`: produto, destino, armazém; o destino vai embaixo do campo pela `FieldNote`). Quem só consulta vê a mesma
  peça sem os botões (`readOnly`). Em tela estreita, os números passam para duas colunas. A regra que decide estado,
  divergência e decisões possíveis é da tela (na F7a, `conferEntryInvoice`); a peça só mostra. Usada na nota de entrada
  (F7a), inclusive na entrega futura e na remessa (F8). A devolução (F8) não precisou dela: o que se devolve é
  escolhido na C-17.
- **C-17 `ItemBalance`** (onda F7a, 03/12/2026): saldo por item — original, já movimentado e saldo, calculado na peça
  (nunca digitado, nunca negativo); saldo zero com o selo "Sem saldo"; quando nenhum item tem saldo, o aviso C-16 logo
  abaixo, com motivo, próximo passo e ação (`blockedNotice`). Rótulos das colunas trocáveis (`labels`; o padrão é Item,
  Pedido, Recebido e Saldo). Usada na ordem da nota de entrada (F7a). Desde a F8, aceita uma coluna de entrada à
  direita do saldo (`entry`: título, largura mínima e o conteúdo de cada linha, que recebe a linha e o saldo calculado
  pela peça), onde a tela põe o que vai movimentar; sem a prop, como antes. Usada na devolução (Comprado ou Vendido, Já
  devolvido, Saldo e a quantidade a devolver), no painel da entrega futura (Comprado, Recebido, Saldo) e na nota de
  entrada da entrega futura e da remessa (com a coluna "Esta remessa").
- **C-18 `CostApportionment`** (onda F2, 02/12/2026): rateio por categoria e centro, valor e percentual (um calcula o
  outro), conta e "Custeio / Investimento" da categoria em leitura, centros ligados primeiro, origem por linha (C-01),
  total e diferença à vista, a mesma regra de fechamento em todas as telas (`utils/apportionmentRules.ts`); leitura para
  quem só consulta. Detalhe em [rateio-unico.md](rateio-unico.md).
- **C-01 no rateio** (onda F2, premissa PF2-1): além das etiquetas fiscais, "Do Serviço", "Do fornecedor",
  "Rateio padrão da categoria" e "Ajustado" (`APPORTIONMENT_VALUE_ORIGINS`), só nas linhas da C-18.
- **Gravação de configuração `ChangeSaveDialog`** (onda F2): impacto (C-03), vigência (C-15; desde 07/12/2026 só nas
  áreas que agendam, regra acima) e motivo num diálogo só,
  com o motivo obrigatório em parâmetro fiscal (`reasonRequired`) e a recusa do servidor no campo certo. Usado por
  categorias e centros (F2), pelo plano de contas (F3), pela classificação fiscal do produto e o emissor (F4) e pela
  Operação, a mensagem da nota e a exceção fiscal (F5). Desde a F3, mostra um aviso antes do impacto (`warning`, pela C-16; ex.: a conta do catálogo deixa de
  receber as atualizações). Desde a F10 (aditivos; sem as props, como antes): `effectiveDate={false}` tira o campo de
  vigência (vale agora; perfis de acesso, PF10-8); `effectiveHint` troca a dica da vigência e `impactFootnote` a linha
  final do impacto (faixas e alçadas de compra, que não falam de notas). Usado também no restaurar do histórico de
  alterações e nos perfis (F10).
- **`ViewField`/`DetailGrid` com `hint`** (onda F2, aditivo): ajuda (C-07) ao lado do rótulo nos campos em leitura.
  Desde a F4, valor que não é texto (selo, etiqueta) vai num bloco, e não dentro de parágrafo (HTML válido).
- **`PercentInput` com `onClear` e `tooltip`** (onda F4, aditivo): com `onClear`, apagar todos os dígitos deixa o campo
  vazio (ex.: alíquota do ICMS do produto, que vazia usa a da Operação); sem a prop, devolve 0 como antes. `tooltip`
  põe a ajuda no rótulo, como nos outros campos.
- **`StepIndicator` com `isStepDone` e `labelPlacement`** (onda F9, aditivo): `isStepDone` mostra a etapa concluída
  com o ícone de "feito" (tokens de sucesso) no lugar do número, menos a ativa; `labelPlacement="below"` põe o rótulo
  abaixo do número, para caber sete etapas numa linha (assistente de implantação). Sem as props, nada muda.
- **`FileUpload`** (onda F9, correção): o erro aparece uma vez só, no aviso abaixo do campo; antes, o `errorText` do
  `Field` repetia a mesma frase.
- As demais peças nascem no kit na onda que as usa: C-13 (fatia de nome de exibição, cortada da F10 em 03/12/2026
  enquanto a D-01 está aberta). ~~C-11 (F5)~~ nasceu na F5 (03/12/2026); ~~C-06
  (F6)~~ nasceu na F6 (03/12/2026), com o `SidePanel`; ~~C-12 (F7)~~ e ~~C-17 (F8)~~ nasceram na F7a (03/12/2026), na
  nota de entrada; a F8 só acrescentou a coluna de entrada da C-17.

**Catálogos fiscais oficiais (ESP-02; base)**

- Uma fonte única de demonstração (`fiscalCatalogsDemo.ts`): CFOP, CST do ICMS (regime normal), CSOSN (Simples
  Nacional), CST de PIS/COFINS e de IPI (por direção), origem, NCM e CEST do agro, finalidades da NF-e e UFs. Desde a
  F4, também unidade tributável, código ANP, benefício fiscal (por UF), CST do IBS e da CBS e classificação tributária
  da reforma (de demonstração; premissa PF4-4 em [produtos.md](produtos.md)). O cliente só consulta: não existe
  gravação de lista (aceite 5).
- Regras puras em `src/utils/fiscalCodeRules.ts` (portável): vigência, contexto, recusa de texto livre
  (`checkFiscalCode`) e direção e destino do CFOP pelo primeiro dígito (`cfopFacts`).

**Tipos de produto aceitos (ESP-03, regras 3 e 4; aceites 1, 3, 5 e 6)**

- Todo produto do catálogo de compra tem um tipo de produto fiscal; um produto só entra em Operação cujo tipo aceita o
  tipo dele (`acceptsProductType`). Produto sem tipo fiscal não entra.
- Na F1: a busca de itens da Ordem avulsa e da Cotação direta só traz os aceitos, com C-16 e atalho para a ficha do tipo
  (detalhe no doc da Ordem). Os Tipos de operação seguem sem criar nem editar (aceite 1), ~~com "Exportar"~~ (saiu em
  04/12/2026, presunção 22) e as Operações
  do cliente na ficha (aceite 5), e com "Compra para consumo" e "Compra de insumos" separados, cada um com a sua alçada
  (aceite 6, já existia).

**Registro de alterações (base da ESP-04)**

- Toda gravação de configuração guarda área, registro, campo, antes, depois, autor, data e hora, vigência e motivo
  (regra 1). Motivo obrigatório em parâmetro fiscal: Operação, emissor, mensagem, regra ou exceção, classificação fiscal
  do produto (regra 2). Vigência padrão "agora", sem data passada (regra 3). Só acrescenta (regra 6).
- Regras puras em `src/utils/changeLogRules.ts` (portável): `diffFields`, `reasonRequired`, `effectiveFromProblem`,
  `validateChange`, `changeProblemMessage` (a mesma frase na tela e no simulador), `valueOn` (o valor numa data:
  ESP-04, aceite 1) e `filterChangeLog`.
- As telas passam a gravar e mostrar o histórico nas ondas seguintes (F2 em diante); a F1 entrega a base.

**Glossário canônico (ESP-07)**

- "O que significa?" (`GlossaryLink`, kit) abre um diálogo, sem rota, com os 12 termos da seção 7.9 do Doc. 2 e a
  definição em uma frase, com busca (aceite 4). Fica nas listas de Operações e de Tipos de operação e nas quatro telas de
  parametrização de compra.
- Varredura dos textos das telas do protótipo (aceite 2): não há "Operação de compra" nem "Operação" para trabalho de
  campo; o título de cada tela do protótipo é o nome do item de menu (aceite 3). "Natureza de Operação" só aparece no
  item de menu de produção, que sai com o protótipo ligado.
- Varredura completa do aceite 1 (onda F6, 03/12/2026): com a flag, "Natureza da operação" fica no campo legal do DANFE
  (e no `natOp` do XML), na ajuda do campo da Operação na NF-e e neste glossário. Ainda é rótulo de campo na nota de
  produção aberta pelos repasses, na visualização de produção e no CT-e (fora da fila): premissa PF6-11, decisão do
  dono, em [nfe-emissao.md](nfe-emissao.md).

**Usuários de demonstração por perfil (base da ESP-05; não portar)**

- Com a flag, o login de demonstração escolhe o perfil pelo e-mail (qualquer senha):
  `responsavel.fiscal@cerne-demo.test` (Helena Prado, Responsável fiscal: tudo liberado),
  `faturista@cerne-demo.test` (Caio Nunes, Faturista: consulta tudo e opera os documentos fiscais; não altera Operações,
  regras fiscais nem emissores) e `contador@cerne-demo.test` (Sérgio Bastos, Contador: só ver, relatórios e arquivos).
  Desde a F3, `gestor.plataforma@cerne-demo.test` (Renata Lobo, papel `Gestor_Plataf`: mantém o catálogo do plano de
  contas). Desde a F9, `implantacao@cerne-demo.test` (Antônio Carlos Mendes, papel Administrador do contratante novo
  Fazenda Nova Esperança, sem emissor, com os Primeiros passos ligados; [implantacao-fiscal.md](implantacao-fiscal.md)).
  Outro e-mail = o usuário de dev de sempre, com todas as permissões.
- Quem só consulta abre a Operação em modo leitura, sem "Salvar" (critério geral 5).

**Alta fidelidade (decisão do dono, 02/12/2026)**

- Sobra da limpeza terminada na F1: ficha do Tipo (subtítulo de regra → etiqueta "Padrão Cerne" com hint), hint de
  "Vínculos" sem "só informativo", subtítulo da lista de Tipos sem "Só consulta", e o parágrafo de regra dos diálogos
  "Vincular nota fiscal" e "Conferência física" virou hint. A frase de "Dados fiscais" já tinha saído do código e dos 3
  idiomas; o doc de Operações foi corrigido (regra riscada).

**Listas em 1280px com o menu secundário aberto (refino R3, 22/12/2026; portável)**

- Causa: a casca (barra principal 240px + vão, menu secundário 224px, moldura e margens do cartão) ocupa ~552px de 1280;
  sobram ~726px para a tabela. As listas fiscais tinham larguras pensadas para 1440px. A casca não mudou (recolher a
  barra principal sozinha mudaria todas as telas; ficou como decisão do dono).
- `Table` (listagens) ganhou `density="compact"` (opcional): 12px nas laterais das células, como a `SimpleTable`, e o
  rótulo do cabeçalho quebra em até duas linhas em vez de cortar com "…". Sem a prop, nada muda nas outras listas.
- `Table`: coluna com `meta.gridOrder: 'fixed-start'` fica presa à esquerda ao rolar (com divisor), como a
  `fixed-end` já prendia as ações à direita. Nenhuma tela usava `fixed-start` antes (só ordenava a personalização).
- `SimpleTable`: coluna com `stickyEnd` fica presa à direita (use na das ações da linha).
- Quando a rolagem é inevitável (colunas do ERP), a informação principal fica à esquerda e as ações à direita, sempre
  à vista. Nenhuma coluna saiu e nenhum nome mudou.
- `Select` sem Portal (dentro de diálogo, `disablePortal`): a lista abre com posição `fixed`, por cima do diálogo,
  com a altura toda (antes a rolagem do corpo do diálogo recortava a lista em ~4 opções).
- Menu secundário: item com nome maior que a linha de 36px continua em uma linha com "…" e mostra o nome completo em
  tooltip à direita (só quando corta). Ver [menu-por-processo.md](menu-por-processo.md).

### Premissas revisáveis (decisões abertas assumidas na F1)

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| ~~PF1-1~~ | ~~A exportação dos Tipos de operação é um CSV com `;` e BOM (abre direto no Excel em português), gerado no navegador a partir da lista inteira~~ Decidida em 04/12/2026: o "Exportar" saiu (presunção 22); `buildCsv` e `csvCell` ficam para a importação do Plano de contas | `operationTypesExport.ts` |
| PF1-2 | Perfis de demonstração pelo catálogo de permissões: Contador = sufixos de leitura (`_view`, `_report`, `_danfe`, `_xml`, `_export`, `_get`); Faturista = leitura + documentos fiscais (`nfe_`, `nfse_`, `cte_`, `mdfe_`, `dfe_`, `invoices_`, `invoicedocument_`); Responsável fiscal = tudo. O mapa tarefa → permissões de verdade é da UT-05 (F10) | `dev-demo-profiles.ts` |
| PF1-3 | Produto sem tipo de produto fiscal não entra em Operação nenhuma; item com nome fora do catálogo (texto livre de antes) passa no simulador | `acceptsProductType`, `purchaseOrdersDemo.ts` |
| PF1-4 | Tipo de produto dos itens de demonstração: defensivos, fertilizantes e sementes = insumo; combustível, lubrificantes, peças e material de escritório = uso e consumo | `purchaseOrdersDemo.ts` (`DEMO_PRODUCTS`) |
| PF1-5 | O atalho "Ver tipo de operação" da mensagem de bloqueio abre a ficha em outra aba, para não perder a ordem ou a cotação em digitação | `OperationProductField.tsx` |
| PF1-6 | O glossário mostra termo e definição; a coluna "Nunca usar" da tabela 7.9 fica só nos docs | `languageFiscalKit.ts` (3 idiomas) |
| PF1-7 | Sem a central de configurações (D-14), "O que significa?" fica no cabeçalho de cada tela fiscal e de parametrização | telas citadas acima |
| PF1-8 | A ficha do Tipo antecipa só a etiqueta "Vale para: Padrão Cerne" (§7.3); o resto da ESP-06 segue fora da fila | `TipoOperacaoFicha.tsx` |
| PF1-9 | Vigências dos códigos são de demonstração (desde 01/01/2003); o CFOP 5929 aparece vencido em 31/12/2025 só para mostrar a ESP-02, regra 2; os dois CEST precisam ser conferidos na carga real | `fiscalCatalogsDemo.ts` |
| PF1-10 | O seletor de código (C-02) é composto sobre o `SelectCombobox` do formulário (contorno 1px e foco azul, herdados); o ajuste ao campo do DS (1,5px, foco verde) vale para todos os usos do combobox, fora desta onda | `SelectCombobox.tsx` |

## O que mudou

**Flag:** `src/config/v2/fiscalPrototype.ts` (novo); `CLAUDE.md` (uma frase em "Infraestrutura só de desenvolvimento").

**Kit (`src/components/ui/`, novos):** `ValueOrigin.tsx` (C-01), `FiscalCodeSelect.tsx` (C-02), `ImpactPanel.tsx` (C-03),
`ChangeHistory.tsx` (C-04), `ProportionalConfirmDialog.tsx` (C-05), `GuidedEmptyState.tsx` (C-08),
`CompletenessIndicator.tsx` (C-10), `AdvancedSection.tsx` (C-14), `EffectiveDateField.tsx` (C-15), `BlockNotice.tsx`
(C-16), `GlossaryLink.tsx` (ESP-07) e `fiscalKit.ts` (regras puras das peças). `HintIcon.tsx` (C-07): só o comentário.
Compõem `Badge`, `EventTimeline`, `CustomDialog`, `Checkbox`, `SegmentedControl`, `ListToolbar`, `Icon`, `Tooltip`,
`SelectCombobox` e `Input`. `SelectCombobox.tsx` ganhou `onInputValueChange` (opcional, aditivo).

**Regras puras (portáveis):** `src/utils/fiscalCodeRules.ts`, `src/utils/changeLogRules.ts`; em
`CadastrosBase/OperacoesFiscais/`: `acceptsProductType`, `productsForOperationType`, `hiddenProductsMatching`
(`operationRules.ts`), `operationTypesExport.ts`, `productFilterText.ts`.

**Serviços do protótipo (não portar):** `src/pages/Fiscal/prototype/fiscalCatalogService.ts` (catálogos e produtos) e
`changeLogService.ts` (histórico).

**Simulador (não portar):** `src/mocks/dev-api/handlers/fiscalCatalogsDemo.ts` (`GET /prototype/fiscal-catalogs/:kind`,
`GET /prototype/purchase-products`) e `changeLogDemo.ts` (`GET`/`POST /prototype/change-log`, com histórico inicial da
"Compra de defensivos", uma vigência futura na "Venda de soja" e uma alçada; `recordDemoChange` para os outros mocks),
registrados em `src/mocks/dev-api/index.ts` atrás da flag. Produtos com tipo fiscal em `purchaseOrdersDemo.ts`;
`demoOperationTypeRule` e `accepted_product_types` em `fiscalOperationsDemo.ts`.

**Usuários por perfil (não portar):** `src/services/v2/Auth/dev-demo-profiles.ts` (novo), `dev-auth-bypass.ts` (o
e-mail escolhe o perfil; o perfil fica guardado com a sessão e sai no logout), `auth-service.ts` (passa o e-mail).

**Textos:** módulo novo `fiscalKit` (`languageFiscalKit.ts` nos 3 idiomas, tipo `module-fiscal-kit`, registrado nos 3
índices e em `@types/language/index.d.ts`); `fiscalOperations` ganhou `operationType.list.export`,
`detail.platformDefault`/`platformDefaultHint` e `productFilter` (~~`detail.readOnlyNote`~~ saiu).

**Onda F2 (02/12/2026):** `src/components/ui/CostApportionment.tsx` (C-18, novo), `ChangeSaveDialog.tsx` (novo),
`costApportionmentPieces.test.tsx` (estados das duas); `fiscalKit.ts` (`ApportionmentValueOrigin`,
`APPORTIONMENT_VALUE_ORIGINS`); `src/components/Form/ViewField.tsx` e `DetailGrid.tsx` (`hint` opcional); textos
`fiscalKit.valueOrigin` (+4 origens) e `fiscalKit.apportionment` (3 idiomas e tipo); regra pura
`src/utils/apportionmentRules.ts`. Telas que usam: [rateio-unico.md](rateio-unico.md),
[categorias-financeiras.md](categorias-financeiras.md), [centro-de-custo.md](centro-de-custo.md).

**Onda F3 (03/12/2026):** `fiscalKit.ts` (`import_deleting_accounts` em `REINFORCED_ACTIONS`, agora sete) e o teste;
`ProportionalConfirmDialog.tsx` (só o comentário); `ChangeSaveDialog.tsx` (`warning` opcional); `BlockNotice.tsx`
(`secondaryAction` opcional). Todas aditivas: quem não passa as props novas continua igual. Telas que usam:
[plano-de-contas.md](plano-de-contas.md), [catalogo-plano-de-contas.md](catalogo-plano-de-contas.md). Usuário de
demonstração novo (não portar): `gestor.plataforma@cerne-demo.test` (Renata Lobo, papel `Gestor_Plataf`).

**Onda F4 (03/12/2026):** `src/components/ui/EnvironmentBanner.tsx` (C-09, novo); `CompletenessIndicator.tsx`
(`notApplicableLabel`), `AdvancedSection.tsx` (`badge`), `ProportionalConfirmDialog.tsx` (`size`),
`src/components/Form/ViewField.tsx` (valor em bloco) e `PercentInput.tsx` (`onClear`, `tooltip`), todas aditivas;
`fiscalKitPieces.test.tsx` com os estados novos (C-09 visível e oculta, selo da C-14 recolhida, estado neutro da C-10,
`onClear` com e sem a prop, selo do `ViewField` fora de parágrafo); textos `fiscalKit.environment` (3 idiomas e tipo);
`src/utils/fiscalCodeRules.ts` com as cinco listas novas e `fiscalCatalogsDemo.ts` com o conteúdo delas. Telas que
usam: [produtos.md](produtos.md), [emissores.md](emissores.md).

**Onda F5 (03/12/2026):** `src/components/ui/IntentSelect.tsx` (C-11, novo; exporta também as regras puras
`intentItemMatches`, `visibleIntentItems` e `resolveIntentChoice`) com `IntentSelect.test.tsx`; `ValueOrigin.tsx`
(`name`), `FiscalCodeSelect.tsx` (`unavailableCodes`, `unavailableLabel`, `unavailableError`) e `BlockNotice.tsx`
(`items`, tipo `BlockNoticeItem`), todas aditivas; `fiscalKitPieces.test.tsx` com os estados novos (nome na dica da
C-01, código indisponível com selo e erro na C-02, linhas com a ação de cada uma na C-16); textos `fiscalKit.intentSelect` (3 idiomas e tipo);
`fiscalCatalogsDemo.ts` com os CFOP do pacote padrão (ativo, armazém geral, brinde, amostra, conserto e os retornos).
O motor do combobox (zag) não responde a eventos sintéticos no jsdom: a busca e a escolha da C-11 ficam provadas
pelas regras puras e a lista aberta, pela renderização. Telas que usam: [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md),
[mensagens-da-nota.md](mensagens-da-nota.md), [regras-fiscais.md](regras-fiscais.md).

**Onda F6 (03/12/2026):** `src/components/ui/PreValidationPanel.tsx` (C-06, novo; exporta também a regra pura
`preValidationCounts`; compõe `Badge` e `Icon`) e `src/components/ui/SidePanel.tsx` (novo; sobre o `Drawer` do
Chakra); `fiscalKitPieces.test.tsx` com os estados das duas (contagem, o que impede primeiro, grupo vazio
escondido, "Ir para o campo", pronta, conferindo; painel aberto com título, conteúdo e rodapé, fechar e fechado);
textos `fiscalKit.preValidation` e `fiscalKit.sidePanel` (3 idiomas e tipo). Nenhuma peça existente mudou. Telas que
usam: [nfe-emissao.md](nfe-emissao.md) (também C-01, C-02, C-05, C-09, C-10, C-11, C-16 e C-18).

**Onda F7a (03/12/2026):** `src/components/ui/ItemConference.tsx` (C-12, novo; compõe `Badge` e `HintIcon`) e
`src/components/ui/ItemBalance.tsx` (C-17, novo; exporta também as regras puras `itemBalance` e
`itemBalanceExhausted`; compõe `SimpleTable`, `Badge` e `BlockNotice`); `fiscalKitPieces.test.tsx` com os estados das
duas (confere, divergência de preço com os botões e a decisão avisando a tela, leitura com a decisão e sem botões, sem
linha; saldo nunca negativo, selo do saldo zero, aviso quando tudo zerou, sem aviso com saldo); textos
`fiscalKit.conference` e `fiscalKit.itemBalance` (3 idiomas e tipo).
Nenhuma peça existente mudou. Telas que usam: [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md)
(também C-01, C-05, C-14, C-16 e C-18).

**Onda F8 (03/12/2026):** `src/components/ui/ItemBalance.tsx` (C-17) ganhou a coluna de entrada `entry`, aditiva;
`fiscalKitPieces.test.tsx` com o estado novo (a coluna recebe a linha e o saldo calculado pela peça, com os rótulos
trocados). Nenhuma peça nova; o `NumberInput` da devolução usa o `error` que já existia. Telas que usam:
[devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md) (também C-01 "Do documento", C-05, C-09 e
C-16, e a C-06 pelo diálogo de emissão), [entrega-futura.md](entrega-futura.md) (também C-05 e C-16) e
[nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md).

**Onda F9 (03/12/2026):** `src/components/ui/StepIndicator.tsx` ganhou `isStepDone` e `labelPlacement` (aditivos),
com o teste novo `StepIndicator.test.tsx` (sem a prop, nenhuma etapa feita; com ela, as concluídas menos a ativa;
etapa bloqueada não troca); `src/components/Form/FileUpload.tsx` passou a mostrar o erro uma vez só. Nenhuma peça
fiscal nova. Fora do kit, `IssuerActivationPanel.tsx` (protótipo, não portar) ganhou `onIssueTest`. Telas que usam:
[implantacao-fiscal.md](implantacao-fiscal.md) (também `StepHeader`, `StepFooter`, `StepBody`, C-05 reforçada pelo
painel de ativação, C-08, C-09, C-16, `ProgressRing`, `ToggleCard` e `QueryErrorState`).

**Onda F10 (03/12/2026):** `src/components/ui/ChangeSaveDialog.tsx` ganhou `effectiveDate`, `effectiveHint` e
`impactFootnote`; `ImpactPanel.tsx` (C-03), `footnote`; `EffectiveDateField.tsx` (C-15), `hint`. Todas aditivas: quem
não passa as props continua igual. `fiscalKitPieces.test.tsx` (linha final trocada e tirada na C-03; dica trocada na
C-15) e `costApportionmentPieces.test.tsx` (o diálogo sem vigência; a dica e a linha final das faixas e alçadas de
compra). Nenhuma peça nova; a C-13 ficou de fora com a fatia de nome de exibição (D-01). Logins e simulador (não
portar): `ana.ribeiro@cerne-demo.test` (Ana Paula Ribeiro, Gerente, com as permissões do modelo "Gerente" dos perfis e
o uuid dela nas alçadas); a Responsável fiscal entra com o uuid de quem grava nos dados de demonstração;
`demoTenant.ts` ganhou `currentDemoActor` (uuid e permissões de quem está usando, para o sino, a segunda checagem e os
perfis recusarem o mesmo que a tela). Telas que usam: [historico-de-alteracoes.md](historico-de-alteracoes.md)
(também C-04, `SidePanel` e `ToggleRow`), [perfis-de-acesso.md](perfis-de-acesso.md) (também C-04 e `SummaryPanel`)
e [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (também C-04, C-15 e C-16).

**Melhorias de 07/12/2026 (portáveis):** `fiscalKit.ts` (`impactTotals`, `CompletenessLevel`, "Do grupo" em
`FiscalValueOrigin` e `VALUE_ORIGINS`); `ImpactPanel.tsx` (frase padrão; `kind` na linha); `ChangeSaveDialog.tsx`
(`effectiveDate` pelo padrão da área); `CompletenessIndicator.tsx` (`level`, `missingLabel`); `ValueOrigin.tsx` (só o
comentário); `RecordHeader.tsx` (`sticky` desligado por padrão) e `RecordTabList.tsx` usados por todas as fichas;
`src/utils/changeLogRules.ts` (`SCHEDULING_AREAS`, `schedulesEffectiveDate`). Textos `fiscalKit.impact.standard`,
`draftsOne`/`draftsMany`, `recordsOne`/`recordsMany`, `fiscalKit.completeness.blocking`/`recommended`/
`recommendedList` e `fiscalKit.record.*` (3 idiomas + tipo). Testes: `fiscalKit.test.ts`, `fiscalKitPieces.test.tsx`
(frase padrão, dois estados da C-10) e `src/utils/fiscalDecisions0712.test.ts` (novo). Apoio das fichas do protótipo
(não portar): `src/pages/Fiscal/prototype/recordSheet.tsx` (última alteração pelo registro de alterações, indicador
do cabeçalho e texto do contador).

**Telas** (detalhe em cada doc): Tipos de operação (exportar, glossário, ficha), Operações (glossário, modo leitura),
Ordem avulsa e Cotação direta (busca pelo tipo de produto), Fluxo de compra, Faixas, Alçadas e Aprovadores (glossário),
diálogos "Vincular nota fiscal" e "Conferência física" (hint).

**Refino R3 (22/12/2026), peças centrais:** `src/components/Table.tsx` (`density`, `fixed-start`),
`src/components/ui/SimpleTable.tsx` (`stickyEnd`), `src/components/Form/Select.tsx` (posição `fixed` sem Portal),
`src/components/Layout/SecondaryNav.tsx` (`NavLabel`: tooltip do nome cortado). Usos: Tipos de operação, Operações,
Emissores, Orçamento (lista e itens) e as Tabelas da reforma (detalhe em cada doc). Conferido sem regressão em
Solicitações e Produtos (sem a prop nova, iguais).

## Como validar

1. `yarn dev` com `VITE_DEV_MOCKS=true` (as duas flags ligam juntas). Cadastros Base › Fiscais › Tipos de operação:
   "O que significa?" no cabeçalho (~~"Exportar"~~, fora desde 04/12/2026); roteiro em
   [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (passo 7a).
2. Nova ordem avulsa e Nova cotação: roteiro em
   [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) e
   [cotacao-de-compra.md](cotacao-de-compra.md).
3. Sair e entrar com `contador@cerne-demo.test` (qualquer senha): Operações sem "Novo"; a Operação abre em leitura.
   Entrar com outro e-mail volta ao usuário de dev.
4. Simulador (console do navegador, com a página aberta): `GET /prototype/fiscal-catalogs/cfop` traz 60 códigos;
   `GET /prototype/change-log?record_uuid=demo-op-002` traz 2 gravações; `POST /prototype/change-log` de Operação sem
   motivo devolve 422 "Informe o motivo da alteração."; com vigência passada, "Escolha hoje ou uma data futura.".
5. Com `VITE_FISCAL_PROTOTYPE=false` (e Suprimentos ligado): sem exportar, sem glossário, item da Ordem e da Cotação em
   texto livre, Operação abrindo só com `natop_edit`, login de demonstração sem perfis, e as rotas
   `/prototype/fiscal-catalogs` e `/prototype/change-log` fora do simulador.
5a. (F5) Operações › Nova operação: o campo Modelo é a C-11; buscar "vender soja" deixa "Venda de grãos para entrega
   futura" e "Venda de soja" (com "Já criada") no grupo "Vender"; um modelo "Indisponível" aparece e não é escolhido.
   Roteiro completo em [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md).
5b. (F6) NFe Emitidas › a nota em digitação de milho para Armazéns Serra Azul › Conferir e emitir: a C-06 mostra as três
   pendências que impedem, agrupadas, cada uma com o caminho; "Completar produto" abre o `SidePanel`. Roteiro completo
   em [nfe-emissao.md](nfe-emissao.md).
5c. (F7a) DFe Recebidas › 5640 › Lançar: a C-17 mostra o saldo da 0031 e a C-12 destaca o diesel "Preço 3,51% acima"
   com "Aceitar" e "Pedir ajuste" (~~"Recusar o item"~~, fora desde 04/12/2026); com `contador@cerne-demo.test`, a
   mesma peça sem os botões. Roteiro
   completo em [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md).
5d. (F8) DFe Recebidas › 30144 › Devolver: a C-17 mostra Comprado 50, Já devolvido e Saldo, com a coluna "Devolver" à
   direita; 55 é recusado no campo e no C-16. Na nota de entrada da remessa 8875, a C-17 da entrega futura traz "Esta
   remessa". Roteiros em [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md) e
   [entrega-futura.md](entrega-futura.md).
5e. (F9) Emissores NFe › Novo: o `StepIndicator` mostra as sete etapas com o rótulo abaixo; as concluídas ficam com o
   ícone de "feito". No passo 2, enviar um arquivo que não é certificado: o erro aparece uma vez só. Roteiro completo em
   [implantacao-fiscal.md](implantacao-fiscal.md).
5f. (F10) Administrativo › Compras › Alçadas de aprovação › Salvar: o diálogo mostra a compra aguardando aprovação
   e a dica de "Vale a partir de" fala de compras, sem a linha "Notas já emitidas não mudam."; Perfil de Usuário ›
   uma cópia › Salvar: o diálogo não tem "Vale a partir de". Roteiros em
   [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) e [perfis-de-acesso.md](perfis-de-acesso.md).
6. Testes: `npx vitest run src/utils/fiscalCodeRules.test.ts src/utils/changeLogRules.test.ts src/components/ui
   src/pages/CadastrosBase/OperacoesFiscais src/services/v2/Auth` (`fiscalKitPieces.test.tsx` prova os estados das
   peças) e `npx tsc --noEmit -p .`.

Conferido no navegador em 02/12/2026 (flag ligada): glossário e exportação dos Tipos, ficha com "Padrão Cerne", busca
de itens na Ordem e na Cotação (filtro, aviso, recusa e o 422 do simulador com a mesma frase), Contador em leitura,
glossário no Fluxo de compra, hint do "Vincular nota fiscal", catálogos e registro de alterações pelo simulador. A
flag desligada foi conferida só pelo código (o servidor de revisão roda com ela ligada).

## A fazer

- [x] **Front (F2):** C-03, C-04 e C-15 (pelo `ChangeSaveDialog`) ao salvar categorias e centros; C-08 nos centros da
  fazenda sem centro; C-18 nasceu no kit (02/12/2026).
- [x] **Front (F3):** `ChangeSaveDialog` com aviso e C-04 no plano de contas; C-05 reforçada na importação que exclui
  contas; C-16 com segunda ação no aviso do catálogo (03/12/2026).
- [x] **Front (F4):** `ChangeSaveDialog` ao salvar a classificação do produto e o emissor; C-02 na etapa Fiscal; C-10 na
  lista de produtos; C-14 na tributação e na reforma do produto; C-05 reforçada em ativar produção, voltar para
  homologação, trocar regime e apagar a classificação; C-16 na ativação bloqueada; C-09 nasceu no kit (03/12/2026).
- [x] **Front (F5):** `ChangeSaveDialog` ao salvar Operação, mensagem e exceção; C-02 nos campos de código; C-10 na
  lista de Operações; C-14 na tributação da Operação; C-08 nas listas vazias de mensagens e exceções; C-11 nasceu no
  kit; C-01, C-02 e C-16 com os acréscimos da onda (03/12/2026).
- [x] **Front (F6):** C-05 reforçada em cancelar nota e inutilizar numeração e simples na carta de correção; C-09 na
  emissão e nos eventos; C-11 na escolha da Operação da nota; C-01, C-02, C-10, C-16 e C-18 na nota; C-06 e
  `SidePanel` nasceram no kit (03/12/2026).
- [x] **Front (F7a):** C-12 e C-17 nasceram no kit, na nota de entrada; C-01, C-05 simples, C-14, C-16 e C-18 na
  conferência (03/12/2026).
- [x] **Front (F8):** C-17 com a coluna de entrada, na devolução, no painel da entrega futura e na remessa; C-01 "Do
  documento", C-05, C-09 e C-16 na devolução (03/12/2026).
- [x] **Front (F9):** `StepIndicator` com etapas feitas e rótulo abaixo; `FileUpload` com o erro uma vez só; C-05
  reforçada, C-08, C-09 e C-16 no assistente de implantação e no checklist (03/12/2026).
- [x] **Front (F10):** `ChangeSaveDialog` sem vigência nos perfis e com a dica e a linha final de compras nas faixas e
  alçadas; C-03 com `footnote` e C-15 com `hint`; C-04 no histórico geral, nos perfis e nas parametrizações de compra
  (03/12/2026).
- [ ] **Produto (D-01):** C-13 e a fatia de nome de exibição e glossário do cliente, cortadas da F10.
- [x] **Front (F5):** a Operação ganha detalhe em leitura com "Editar" (`prototype/OperacaoDetail.tsx`, 03/12/2026);
  ~~hoje o modo leitura é o formulário desabilitado, com "Cancelar"~~ (vale só sem a flag).
- [x] **Front (F6):** varredura completa dos textos (ESP-07, aceite 1) e o seletor de códigos da NF-e lendo a mesma
  fonte (C-02 nos detalhes fiscais do item) (03/12/2026).
- [ ] **Produto (PF6-11):** decidir se o rótulo "Natureza de Operação" da nota de produção (repasses), da visualização
  de produção e do CT-e muda com a flag (junto do campo de direção que hoje se chama "Operação").
- [ ] **Backend:** catálogos fiscais (carga do CFOP pelo script do ERP, manutenção na Administração da plataforma),
  tipos de produto fiscal no produto, recusa do produto fora do tipo na API, auditoria exposta com motivo e vigência
  (ESP-04, regra 10).
- [ ] **Produto (UT-05, F10):** mapa tarefa → permissões dos perfis-modelo (os de demonstração são provisórios, PF1-2).
- [ ] **Especialista fiscal:** conferir os CEST e as descrições resumidas; a lista inicial de tipos de produto aceitos.
- [x] **Front (07/12/2026):** padrão de ficha em todas as fichas fiscais; frase padrão do impacto; data só onde
  agenda; completude em dois estados; "Do grupo" oficial.
- [ ] **Front (navegador):** conferir, em uma ficha de cada tipo, o cabeçalho com abas, o contador de erros e o
  diálogo de gravação (com e sem "Vale a partir de"); conferir Categorias, Centros de custo e Plano de contas, que
  também deixaram de mostrar a data (PF1-11).
- [ ] **Produto:** atualizar a ESP-01 "No protótipo" (o kit já tem `RecordHeader`, `RecordTabList` e `FieldNote`; o
  padrão de ficha e "Do grupo" viram regra) e a ESP-03, aceite 3 (produto não aceito aparece desabilitado com o
  motivo, não "some da busca").

**Pendências de decisão:** PF1-11 (07/12/2026, dono): a data some também de Categorias, Centros de custo e Plano de
contas, porque só mensagem da nota, faixas e alçadas agendam de verdade; se alguma dessas três passar a agendar,
entra em `SCHEDULING_AREAS`. As premissas PF1-1 a PF1-10 acima (revisáveis); PF3-7 (a importação na lista fechada da C-05
reforçada, em [plano-de-contas.md](plano-de-contas.md)); PF6-11 (rótulos que sobram, em
[nfe-emissao.md](nfe-emissao.md)); D-14 (lugar do glossário numa central de configurações).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (commit da onda F1 fiscal) | Doc novo: flag `FISCAL_PROTOTYPE`, peças C-01 a C-16 do kit (as da F1), catálogos fiscais de demonstração, registro de alterações, glossário "O que significa?", usuários de demonstração por perfil, fim da limpeza de alta fidelidade e premissas PF1-1 a PF1-10 |
| 02/12/2026 | (commit da onda F2 fiscal) | C-18 `CostApportionment` e `ChangeSaveDialog` no kit; C-01 com as origens do rateio (PF2-1); `hint` no `ViewField`/`DetailGrid`; caixa da F2 marcada em "A fazer" |
| 03/12/2026 | (commit da onda F3 fiscal) | C-05 reforçada também na importação que exclui contas (PF3-7); `ChangeSaveDialog` com `warning`; C-16 com `secondaryAction`; usuário de demonstração do gestor da plataforma; caixa da F3 marcada em "A fazer" |
| 03/12/2026 | (commit da onda F4 fiscal) | C-09 `EnvironmentBanner` no kit; C-05 com `size`, C-10 com `notApplicableLabel`, C-14 com `badge`, `ViewField` com valor em bloco e `PercentInput` com `onClear` e `tooltip` (aditivos); cinco listas novas nos catálogos fiscais; caixa da F4 marcada em "A fazer" |
| 03/12/2026 | (commit da onda F5 fiscal) | C-11 `IntentSelect` no kit (busca palavra por palavra, também no grupo); C-01 com `name`, C-02 com `unavailableCodes`/`unavailableLabel`/`unavailableError` e C-16 com `items` (aditivos); CFOP do pacote padrão nos catálogos; nota do combobox no jsdom; caixas da F5 marcadas em "A fazer" |
| 03/12/2026 | (commit da onda F6 fiscal) | C-06 `PreValidationPanel` e `SidePanel` no kit, com os estados no teste; C-09 e C-11 já usadas na NF-e; varredura completa do ESP-07, aceite 1, com o que sobra na premissa PF6-11; caixas da F6 marcadas em "A fazer" |
| 03/12/2026 | (commit da onda F7a fiscal) | C-12 `ItemConference` e C-17 `ItemBalance` no kit, com os estados no teste (a C-17 nasceu na F7a, e não na F8: a ordem da nota de entrada já precisa do saldo); caixa da F7a marcada em "A fazer" |
| 03/12/2026 | (commit da onda F8 fiscal) | C-17 com a coluna de entrada `entry` (aditiva), com o estado no teste; usos da F8 na C-06, C-12 e C-17 corrigidos (a devolução não usa a C-12); passo 5d; caixa da F8 marcada em "A fazer" |
| 03/12/2026 | (commit da onda F9 fiscal) | `StepIndicator` com `isStepDone` e `labelPlacement` (aditivos), com o teste novo; `FileUpload` com o erro uma vez só; login de demonstração `implantacao@cerne-demo.test`; passo 5e; caixa da F9 marcada em "A fazer" |
| 03/12/2026 | (commit da onda F10 fiscal) | `ChangeSaveDialog` com `effectiveDate`, `effectiveHint` e `impactFootnote`, C-03 com `footnote` e C-15 com `hint` (aditivos), com os estados no teste; C-13 fora (D-01); login de demonstração `ana.ribeiro@cerne-demo.test` (Gerente) e `currentDemoActor`; passo 5f; caixa da F10 marcada em "A fazer" |
| 03/12/2026 | (commit da rodada final fiscal) | Peça nova `fitColumns` (`src/components/ui/fitColumns.ts`: até N colunas, cada uma com largura mínima; com espaço, igual a antes), usada no `DetailGrid` (`src/components/Form/DetailGrid.tsx`), nos filtros da Entrega futura e nas grades da Devolução; `FormContainer` com o cabeçalho que quebra linha (as ações descem em tela estreita); C-18 numa linha que quebra (`CostApportionment.tsx`); `StepIndicator` com `labelPlacement="below"` sem sobrepor rótulos (a linha de etapas rola na horizontal); recipe `tabs` sem espremer abas em 768 px |
| 04/12/2026 | (commit do tipo pelo grupo) | `ValueOrigin` (C-01) com a origem nova `group` ("Do grupo"; `RegistrationValueOrigin` em `fiscalKit.ts`) e `fiscalKit.valueOrigin.group` nos 3 idiomas e no tipo; premissa PG-1 em [produtos.md](produtos.md) |
| 04/12/2026 | (commit das presunções) | Presunção 22: o "Exportar" dos Tipos de operação saiu e a premissa PF1-1 foi decidida; o glossário diz que quem define a revenda é a Operação (o tipo de produto "Mercadoria para revenda" saiu, presunção 5) |
| 04/12/2026 | (commit das presunções) | Peça nova `FieldNote` (`src/components/ui/FieldNote.tsx`, portável): o texto discreto de um campo vai embaixo dele, com a explicação na dica, e pode ocupar o lugar de um campo sem controle; usada no destino do item da nota de entrada (presunção 20, alinhamento pedido pelo dono). C-12 (`ItemConference`) mantém as três ações, mas a nota de entrada não oferece mais "Recusar o item" (presunções 9 e 10) |
| 07/12/2026 | (a commitar) | Decisões do dono sobre a análise do protótipo: padrão de ficha (`RecordHeader` + `RecordTabList`, cabeçalho que rola com a página) em todas as fichas fiscais; C-03 com a frase padrão (`impactTotals`); `ChangeSaveDialog` com "Vale a partir de" só nas áreas que agendam (`schedulesEffectiveDate`); C-10 com dois estados (`level`) e `missingLabel`; "Do grupo" oficial na C-01 e "Da exceção" de volta na nota; premissa PF1-11 |
| 22/12/2026 | (a commitar) | C-01 com "Do emissor" e "Da Operação de devolução" (`issuer`, `return_operation` em `fiscalKit.ts`, 3 idiomas); peça nova `PendencyList` (tela 16 dos ajustes fiscais de 18 a 21/12; [nfe-emissao.md](nfe-emissao.md)) |
| 22/12/2026 | (varredura de interface, a commitar) | Origem do valor (C-01): "Padrão do pacote" passa a "Padrão" (`valueOrigin.package`, 3 idiomas). |
| 22/12/2026 | (refino R3, a commitar) | Listas em 1280px com o menu secundário aberto: `Table` com `density="compact"` e coluna `fixed-start`; `SimpleTable` com `stickyEnd`; `Select` em diálogo com a lista inteira (posição `fixed`); tooltip do nome cortado no menu secundário. Validar: 1280x800, Fiscal › Configuração › Tipos de operação (cabe sem rolagem), Classificação do destinatário (rola com Id e "⋮" à vista), diálogo "Incluir relacionado" (lista com 7+ opções). |
