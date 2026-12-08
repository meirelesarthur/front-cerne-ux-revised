# Mensagens da nota

Atualizado em 07/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`)

Relacionados: [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (o vínculo aparece também na
Operação; onda F5), [regras-fiscais.md](regras-fiscais.md) (onda F5), [kit-fiscal.md](kit-fiscal.md) (C-01, C-03, C-04,
C-08, C-15, C-16 e `ChangeSaveDialog`), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F5; montagem na
emissão na F6)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-08, ESP-09 (regras 1 a 9; aceites 2, 4 e 6 nesta onda; 1, 3 e 5 na
> F6), ESP-13 (regras 2, 6 e 7; aceite 5 nas mensagens-modelo), ESP-04 (aceites 2 a 4 na mensagem), D-11 e Q-02. O
> texto deles não é repetido aqui.

## Regras vigentes

**Protótipo, onda F5 (03/12/2026; ESP-09).** Sem a flag, "Informações Complementares" continua a de produção, no mesmo
lugar do menu.

**Decisões do dono de 07/12/2026 ("aplicar todas as melhorias avaliadas"; análise do protótipo, seções 2.1 e 2.3 e
item 19):**

- **"Em branco" além dos modelos.** Na criação, a pessoa escolhe um modelo ou "Em branco" (texto exigido pela SEFAZ
  local raramente está no modelo). Em branco, a mensagem nasce sem texto-base e sem modelo de origem; no cabeçalho, a
  origem aparece como "Em branco". Sem escolher nenhum dos dois, a tela e o simulador recusam com "Escolha um modelo
  ou "Em branco"."
- **Ficha com cabeçalho e abas** (`RecordHeader` + `RecordTabList`, o padrão do Produto; o cabeçalho rola com a
  página): no cabeçalho o título, a situação, onde vale, a origem (modelo "Padrão Cerne" × "Em branco"), as Operações
  ligadas, o texto agendado (quando há) e a última alteração; ~~com as ações~~ (substituída em 08/12/2026: as ações
  ficam no rodapé, ver [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md)). Abas **Dados · Operações ligadas ·
  Pré-visualização · Histórico**, com contador de erros na aba Dados; na leitura, "Operações ligadas" só aparece
  quando há Operação ligada (nenhuma aba vazia).
- **A data continua agendando de verdade:** o texto novo com data futura fica agendado, então o diálogo de gravação
  mantém "Vale a partir de" nesta tela (uma das três áreas em que a data aparece; ver [kit-fiscal.md](kit-fiscal.md)).
  O impacto abre com a frase padrão ("Afeta X notas em digitação e Y cadastros; notas emitidas não mudam").

**Regras da onda F5 que continuam:**

- "Mensagens da nota" ocupa o lugar e o item de menu de "Informações Complementares" (`cad-fis-msg`, Cadastros Base ›
  Fiscais), com a mesma permissão (`additional-info_*`). As rotas antigas redirecionam: a lista e `/novo` para as
  novas; um registro antigo (`/:id`) para a lista.
- A lista mostra, sem abrir o registro, o título e o trecho do texto, as Operações ligadas, "Vale para" (UF e destino),
  o produto, o escopo e a situação, com o selo "Texto novo em …" quando há texto agendado (T-08). Filtros: situação e
  Operação; busca por título ou texto.
- ~~A mensagem nova parte de um modelo~~ (PF5-23; substituída em 07/12/2026: modelo ou "Em branco"), e o texto é
  editável (regra 1). "Usar modelos" cria só as mensagens dos
  modelos que ainda não estão em uso, sem duplicar ao reaplicar e sem gravar histórico de criação (ESP-13, regra 6).
- As mensagens-modelo trazem só o texto-base e as variáveis, sem fundamento legal, e aparecem como "Padrão Cerne" com
  quem validou e quando (ESP-13, regras 2 e 7; aceite 5). O validador é fictício até a D-11.
- O texto aceita só as variáveis da lista fechada (PF5-21), inseridas por botão. Variável fora da lista fica destacada
  no próprio texto e impede salvar, com o erro no campo (regra 2; aceite 4). Texto de até 500 caracteres (PF5-22).
- Cada mensagem diz a UF de emissão em que vale (ou todas), se vale para nota dentro do estado, para outro estado ou
  ambos (o exterior conta como outro estado) e pode valer só para um produto (regra 3). Escopo: toda a empresa, uma
  fazenda ou um emissor; o emissor tem de ser da UF da mensagem (PF5-25).
- O vínculo com a Operação aparece dos dois lados: a mensagem lista as Operações (com link) e a Operação lista as
  mensagens; qualquer lado liga ou desliga, sem opção nenhuma a ligar na Operação (regra 4; aceite 6; PF5-29).
- A pré-visualização mostra, item por item, o que sai na nota: escolhidos o emissor, a Operação, o destino e a data,
  monta as mensagens da nota com as variáveis resolvidas num exemplo, com o rascunho no lugar da mensagem gravada.
  Diz por que a mensagem não sai naquela nota (Operação, UF, destino, escopo ou inativa). É a mesma montagem da emissão
  (regras 5 e 7). Acima de 500 caracteres no item fica em destaque; nada é cortado (PF5-20). Abre num emissor dentro do
  escopo da mensagem (o próprio emissor, um da fazenda ou um da UF), para a mensagem aparecer na primeira prévia.
- O aviso "Textos com fundamento legal devem ser conferidos pelo seu contador" fica na dica do campo Texto (alta
  fidelidade; T-08). Nenhum fundamento legal nem prazo legal na tela.
- Toda gravação é parâmetro fiscal: `ChangeSaveDialog` com o impacto (Operações ligadas e as notas em digitação delas;
  PF5-28), a vigência e o motivo obrigatório (ESP-04, regras 2 a 5; aceites 3 e 4). Texto novo com data futura fica
  agendado e passa a valer na data; a nota usa o texto da data em que é emitida; o resto vale na hora (PF5-26). A aba
  "Histórico" mostra antes, depois, autor, data, vigência e motivo (aceite 2).
- O detalhe abre em leitura; "Editar" só com `additional-info_edit` e "Nova" e "Usar modelos" só com
  `additional-info_create`. Contador e Faturista ficam em leitura (T-08, "contador: consulta").
- O simulador recusa o mesmo que a tela, com a mesma frase (critério geral 11): sem modelo, sem título, título repetido,
  texto vazio, longo ou com variável fora da lista, escopo sem fazenda ou emissor, emissor de outra UF, sem motivo e
  gravação sem mudança.

### Premissas revisáveis (decisões abertas assumidas na F5)

| Id | Premissa | Onde | Quem decide |
|---|---|---|---|
| PF5-20 | O limite das mensagens montadas é de 500 caracteres **por item** (como no ERP); acima disso vira pendência na pré-validação e nada é cortado (ESP-09, regra 5: o limite fecha no refino) | `utils/noteMessages.ts` (`NOTE_MESSAGE_ITEM_LIMIT`), `NoteMessagePreviewPanel.tsx` | especialista fiscal |
| PF5-21 | Variáveis da lista fechada: produto, NCM, quantidade, unidade, emissor, UF do emissor, destinatário, UF do destino e fazenda | `utils/noteMessages.ts` (`NOTE_MESSAGE_VARIABLES`) e os rótulos em `languageNoteMessages.ts` | especialista fiscal |
| PF5-22 | O texto de uma mensagem vai até 500 caracteres (hoje o cadastro aceita 1.000; FE-31) | `utils/noteMessages.ts` (`NOTE_MESSAGE_TEXT_MAX`) | dono |
| PF5-23 | ~~A mensagem nova sempre parte de um modelo (não há "em branco")~~ Decidida em 07/12/2026: modelo ou "Em branco". Trocar o modelo na criação troca o texto e o destino; trocar para "Em branco" tira o título e o texto que vieram do modelo e mantém o que a pessoa já escreveu | `NoteMessageEditFields.tsx`, `noteMessageFormCheck.ts` (`BLANK_TEMPLATE`), `noteMessagesDemo.ts` | decidida |
| PF5-24 | O título não se repete na empresa (sem diferença de maiúscula ou acento); "Usar modelos" acrescenta "(2)" se o título já existir | `noteMessageFormCheck.ts`, `noteMessagesDemo.ts` | dono |
| PF5-25 | No escopo por emissor, com UF escolhida, o emissor tem de ser daquela UF (senão a mensagem nunca sairia) | `noteMessageFormCheck.ts` | dono |
| PF5-26 | Com vigência futura, só a troca do texto fica agendada; UF, produto, escopo, Operações e situação valem na hora, com a vigência no histórico; a mensagem nova vale na hora (como na F4). Salvar um texto "agora" substitui o agendado, com aviso no diálogo | `noteMessagesDemo.ts` (PUT), `NoteMessageDetail.tsx` | dono |
| PF5-27 | O destino da mensagem dentro do documento (ERP-08) não aparece: o texto montado sai por item. As mensagens obrigatórias do produtor (Q-14) ficam de fora | `NoteMessagePreviewPanel.tsx` | especialista fiscal |
| PF5-28 | O impacto (C-03) conta as Operações ligadas (antes e depois da mudança) e as notas em digitação dessas Operações | `NoteMessageDetail.tsx` | dono |
| PF5-29 | Ligar ou desligar pela Operação grava no histórico da Operação; a mensagem mostra o vínculo novo sem entrada própria no histórico (e vice-versa) | `noteMessagesDemo.ts` (`setDemoOperationMessages`) | dono |

## O que mudou

**Onde fica:** Cadastros Base › Fiscais › Mensagens da nota (no lugar de "Informações Complementares") — rotas
`/cadastros-base/mensagens-da-nota` (lista), `/novo` (criação; `?operacao=<uuid>` já traz a Operação ligada) e
`/:messageUuid` (detalhe; `?editar=1` abre em edição). `/cadastros-base/info-complementares*` redireciona.

| Tela | O que a pessoa vê |
|---|---|
| Lista | `PageHeader`, "Usar modelos" e "Novo" no cabeçalho (com permissão), `ListToolbar` com busca, `SegmentedControl` (Todas, Ativas, Inativas) e a Operação; colunas mensagem (título e trecho), Operações, "Vale para", produto, escopo e situação (com o selo do texto agendado); sem nenhuma mensagem, `GuidedEmptyState` com "Usar modelos" |
| Usar modelos | Diálogo com as mensagens-modelo: uso em uma frase, texto com as variáveis em destaque, "Padrão Cerne" e quem validou; as em uso ficam marcadas e desabilitadas |
| Detalhe — leitura | ~~Cabeçalho com situação e o selo do texto agendado; abas Dados e Histórico~~ (substituída em 07/12/2026: cabeçalho com abas e as quatro abas da regra acima); seções Modelo, Texto (variáveis em destaque e a origem do valor, C-01; texto novo com a data), Onde vale, Operações (com link) e Pré-visualização |
| Detalhe — edição e criação | Modelo (só na criação), título e situação, texto com contador, inserção de variável e o destaque das variáveis, UF, destino, produto, escopo e Operações; a pré-visualização acompanha o rascunho; Salvar abre o `ChangeSaveDialog` |

- **Telas novas (não portar):** `src/pages/BaseRegistrations/AdditionalInfo/prototype/` — `NoteMessagesList.tsx`,
  `NoteMessageDetail.tsx`, `NoteMessageEditFields.tsx`, `NoteMessagePreviewPanel.tsx`, `NoteMessageTemplatesDialog.tsx`,
  `noteMessageView.tsx` (rótulos e o texto com as variáveis em destaque) e `noteMessageFormCheck.ts` (conferência ao
  salvar, a mesma do simulador).
- **Rotas e menu (só com a flag):** `src/router/index.tsx` (lista, `/novo`, detalhe e os redirecionamentos) e
  `src/config/v2/navigationTree.ts` (`cad-fis-inf` vira `cad-fis-msg` no mesmo lugar), com permissão, rótulo e
  descrição nos 3 idiomas.
- **Kit usado:** `ChangeSaveDialog` (C-03, C-15 e motivo), `ChangeHistory` (C-04, pelo `RecordHistory`), `ValueOrigin`
  (C-01), `GuidedEmptyState` (C-08), `BlockNotice` (C-16, na criação sem permissão), `FormContainer`, `FormSection`,
  `DetailGrid`, `SimpleTable`, `ToggleRow`, `SegmentedControl`, `Select`, `Textarea`, `Badge`, `StatusTag`,
  `CustomDialog`, `Checkbox`, `PageHeader`, `ListToolbar`, `GlossaryLink`. Nenhuma peça nova no kit.
- **Regras puras (portáveis):** `src/utils/noteMessages.ts` (variáveis da lista fechada, problemas do texto, regra da
  mensagem, texto na data, montagem por item, fundamento legal), com os testes.
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/noteMessageService.ts` (lista paginada, detalhe,
  opções, modelos, criar, salvar, "Usar modelos" e pré-visualização).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/noteMessagesDemo.ts` — cinco mensagens: "Produto da safra"
  (todas as UFs, ligada à Venda de milho e às duas Vendas de soja), "Venda de soja para outro estado" (TO, para outro
  estado, só a soja), "Soja — Goiás" (GO, emissor Boa Vista Grãos, só a soja), "Frete por conta do destinatário"
  (inativa) e "Entrega em armazém geral" (fazenda Santa Rita, com texto novo agendado para daqui a 14 dias); seis
  mensagens-modelo sem fundamento legal, validadas por Renata Siqueira (fictícia) em 28/11/2026; histórico inicial.
  Operações, produtos, emissores e fazendas vêm dos outros simuladores (fonte única). Funções para a Operação:
  `demoNoteMessageRules`, `demoMessagesOfOperation`, `setDemoOperationMessages`, `demoNoteMessageChoices`. Teste
  `noteMessagesDemo.test.ts`. Registrado em `src/mocks/dev-api/index.ts` atrás da flag.
- **Textos:** módulo `noteMessages` (`languageNoteMessages.ts` nos 3 idiomas, tipo `module-note-messages`), com singular
  e plural ("1 mensagem criada", "N mensagens criadas"; "1 nota em digitação", "N notas"; "1 Operação ligada", "N
  Operações ligadas").
- **Onda F9 (03/12/2026; simulador, não portar):** nenhuma tela de mensagens mudou. `noteMessagesDemo.ts` separa as
  mensagens por contratante de demonstração (`demoTenant.ts`; a Fazenda Nova Esperança começa sem nenhuma) e, quando o
  passo 4 do assistente de implantação aceita o pacote, cria as mensagens-modelo das atividades já ligadas às
  Operações criadas; a mensagem de um modelo já usado não se repete e só ganha os vínculos novos. Detalhe em
  [implantacao-fiscal.md](implantacao-fiscal.md).
- **Melhorias de 07/12/2026 (não portar):** `NoteMessageDetail.tsx` no padrão de ficha (`RecordHeader`,
  `RecordTabList`, última alteração por `src/pages/Fiscal/prototype/recordSheet.tsx`); `NoteMessageEditFields.tsx` com
  a opção "Em branco" e a prop `part` (Dados ou Operações ligadas); `noteMessageFormCheck.ts` (`BLANK_TEMPLATE`);
  `noteMessagesDemo.ts` aceita `template_uuid: 'blank'`; textos `templates.blank`, dica do modelo e
  `errors.templateRequired` (3 idiomas + tipo).

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `responsavel.fiscal@cerne-demo.test` (qualquer senha).

1. Cadastros Base › Fiscais › Mensagens da nota (no lugar de "Informações Complementares"): cinco mensagens; "Entrega em
   armazém geral" com o selo "Texto novo em …"; "Inativas" deixa só "Frete por conta do destinatário". Abrir
   `/cadastros-base/info-complementares` leva para cá.
2. "Usar modelos": "Remessa para conserto" e "Entrega futura" livres; as outras "Já em uso". Criar as duas; reaplicar não
   cria de novo.
3. Abrir "Venda de soja para outro estado" (`/cadastros-base/mensagens-da-nota/demo-nm-002`): modelo com "Padrão
   Cerne" e o validador; texto "Alterado por você"; Operação "Venda de soja — Tocantins" com link. Na pré-visualização,
   emissor de TO, "Outro estado": o texto sai só no item da soja; "Dentro do estado": "Esta mensagem não sai nesta
   nota: o destino da nota é outro."
4. Editar: escrever `{safra}` no texto — fica em vermelho no destaque e Salvar mostra "Variável fora da lista:
   {safra}." no campo. Trocar por `{fazenda}`, salvar com data de amanhã: o diálogo mostra o impacto (Operações
   ligadas e notas em digitação) e pede o motivo; sem motivo, o erro fica no campo. Depois de salvar, o selo "Texto
   novo em …" e, na pré-visualização com a data de amanhã, o texto novo. A aba Histórico mostra antes, depois, autor,
   "Passa a valer em" e o motivo.
5. "Novo" (ou `/cadastros-base/mensagens-da-nota/novo?operacao=demo-op-017`): escolher o modelo preenche título e texto;
   a Operação já vem ligada; a mensagem criada aparece na Operação.
6. Entrar com `contador@cerne-demo.test` ou `faturista@cerne-demo.test`: lista sem "Novo" nem "Usar modelos", detalhe
   em leitura; `/novo` mostra o motivo e o caminho de volta.
7. Com `VITE_FISCAL_PROTOTYPE=false`: "Informações Complementares" de produção, no mesmo lugar.
8. (07/12/2026) "Novo": o campo Modelo começa com "Em branco" na lista; escolher "Em branco", dar título e texto e
   criar: a mensagem abre com a origem "Em branco" no cabeçalho e sem a seção Modelo. Sem escolher nada, "Criar" mostra
   "Escolha um modelo ou "Em branco"." no campo e o contador na aba Dados.
9. (07/12/2026) Abrir "Venda de soja para outro estado": cabeçalho com situação, onde vale, origem "Padrão Cerne",
   Operações ligadas e última alteração; abas Dados, Operações ligadas, Pré-visualização e Histórico com conteúdo.
   "Frete por conta do destinatário", sem Operação ligada, não mostra a aba "Operações ligadas" na leitura. Salvar uma
   edição: o diálogo mostra a frase padrão do impacto e mantém "Vale a partir de".

Testes: `npx vitest run src/mocks/dev-api/handlers/noteMessagesDemo.test.ts src/utils/noteMessages.test.ts` e
`npx tsc --noEmit -p .`, verificados em 03/12/2026 (16 testes do simulador).

Conferido no navegador em 03/12/2026: passos 1, 5 e 6 (lista com as cinco mensagens e o selo do texto agendado;
redirecionamento de `/cadastros-base/info-complementares`; `/novo?operacao=demo-op-017` com a Operação ligada e a
prévia; Contador e Faturista sem "Novo" nem "Usar modelos") e a leitura de "Entrega em armazém geral" (`demo-nm-005`),
cuja prévia agora abre na Fazenda Santa Rita e mostra o texto nos dois itens. Não conferidos no navegador: passos 2 a
4 (cobertos pelos testes do simulador) e o passo 7 (conferido no código: sem a flag, rotas e menu de produção).

## A fazer

- [ ] **Front (F6):** montagem por item na emissão, pendência acima do limite na pré-validação, texto gravado na nota
  emitida (ESP-09, aceites 1, 3 e 5; ESP-04, aceite 1).
- [x] **Front (protótipo):** conferir no navegador os passos 1, 5 e 6 (03/12/2026).
- [ ] **Front (protótipo):** conferir no navegador os passos 2 a 4 (gravação com texto agendado).
- [ ] **Backend:** catálogo de mensagens com UF, destino, produto, escopo e variáveis; vínculo N:N com a Operação (hoje
  cada Operação aponta para uma só); texto agendado com vigência; histórico com motivo; pré-visualização com a mesma
  montagem da emissão.
- [ ] **Especialista fiscal:** lista de variáveis (PF5-21), textos-base das mensagens-modelo validados (D-11, Q-02) e
  destino da mensagem no documento (ERP-08; PF5-27).
- [ ] **Produto:** mensagens obrigatórias do produtor (Q-14).
- [x] **Front (07/12/2026):** ficha com cabeçalho e abas; criação "Em branco".
- [ ] **Front (navegador):** conferir os passos 8 e 9.

**Pendências de decisão:** PF5-22, PF5-24 a PF5-26, PF5-28 e PF5-29 (dono); PF5-20, PF5-21 e PF5-27 (especialista
fiscal); D-11 (quem valida o pacote). ~~PF5-23~~ decidida em 07/12/2026.

- **Especialista fiscal (não vira regra sem ele):** limite e destino das mensagens (análise, item 11): 500 caracteres
  por item (informação do produto) e até 5.000 na mensagem da nota (informações complementares), com o destino à
  vista (PF5-22, PF5-27); fundamento legal de diferimento e suspensão é texto da nota, não do item. Fica como está
  (500 por item, sem destino) até a resposta.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F5 fiscal) | Doc novo: Mensagens da nota no lugar de "Informações Complementares" (T-08, ESP-09), mensagens-modelo e "Usar modelos" (ESP-13), vínculo dos dois lados com a Operação, pré-visualização por item, texto agendado com vigência, simulador e premissas PF5-20 a PF5-29; na conferência da onda, a prévia passou a abrir num emissor do escopo da mensagem (`farm_uuid` na opção de emissor) |
| 03/12/2026 | (commit da onda F9 fiscal) | Nota no simulador: mensagens por contratante de demonstração e criação das mensagens-modelo pelo assistente de implantação, já ligadas às Operações aceitas |
| 07/12/2026 | (a commitar) | Decisões do dono sobre a análise do protótipo: criação "Em branco" além dos modelos (PF5-23 riscada); ficha com cabeçalho e abas (Dados, Operações ligadas, Pré-visualização, Histórico) e contador de erros; frase padrão do impacto, mantendo "Vale a partir de" (aqui a data agenda de verdade); limite e destino das mensagens em pendências do especialista |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da ficha no rodapé fixo (`ActionFooter`), não no cabeçalho: Editar; edição Cancelar · Salvar/Criar; "Voltar" pelo X. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
