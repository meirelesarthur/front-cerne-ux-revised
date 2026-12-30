# Documentos recebidos (DFe Recebidas)

Atualizado em 29/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`)

Relacionados: [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) ("Lançar" abre a conferência),
[kit-fiscal.md](kit-fiscal.md) (C-05, C-16, usuários de demonstração),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (ordem sugerida e
vinculada), [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md) ("Devolver" no documento
lançado), [entrega-futura.md](entrega-futura.md) (remessa e saldo), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md)
(ondas F7a e F8)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-12; ESP-18 (regras 1 a 10, aceites 1 a 5); ESP-16 (regra 1, aceite
> 1); fluxo F-05. O texto deles não é repetido aqui.

## Regras vigentes

**Como no front oficial (29/12/2026).**

- **Situações do lançamento:** "A lançar", "Em conferência", "Com divergência", "Lançado" e "Vinculado à ordem". **Visões:**
  "A lançar" (padrão), "Com divergência", "Lançados", "Todos" e "Digitadas" (todas as notas sem XML, em qualquer
  situação, sem contagem). "Aguardando aprovação" e "Na alçada" saíram.
- **20 documentos por página**, com "Página anterior" e "Próxima página".
- **Ordem de compra** embaixo da situação: "Sugerida", "Escolhida" (a do rascunho da conferência) ou "Vinculada"; o
  número abre a ordem.
- **"Devolver" continua no menu da linha**, só na nota lançada que ainda tem o que devolver e para quem emite NF-e
  (`nfe_create`); também na nota lançada aberta.
- **"Baixar DANFE"** ao lado de "Baixar XML", na NF-e com XML.
- **"Excluir nota digitada"**, com confirmação: só a digitada e só antes de lançar.
- **Captura com falha:** aviso no alto com o emissor, a hora da falha, a próxima tentativa e "Ver emissor"; com mais de
  um emissor, a quantidade.
- **"Nota sem XML"** só para quem lança nota (`invoices_create`); tipo Produto (vira NF-e) ou Serviço (vira NFS-e); cinco
  motivos; "Cadastrar fornecedor" ao lado do campo. Se a nota já foi digitada, "Abrir a nota digitada".
- **Excluir filtro salvo** pede confirmação.
- **Nomes:** "Visões e filtros salvos" (~~"Filtros salvos"~~), "Nenhum documento recebido" (~~"Fila vazia"~~), "Gravar e
  conferir" (~~"Criar e conferir"~~), "Emissor que recebeu" (~~"Emissor que recebeu a nota"~~). Os riscados foram
  substituídos em 29/12/2026 (front oficial).

**Decisões do dono de 07/12/2026.**

- **"Todos os emissores"** é a primeira opção do filtro por emissor e o padrão: a lista e as contagens das visões
  trazem a fila inteira (grupo familiar com vários CPFs vê tudo de uma vez). Escolher um emissor continua filtrando
  por ele. Fecha a PF7-32.
- **Nota sem XML:** caminho secundário, ao lado de "Enviar XML" (que continua o principal). A pessoa digita os dados
  do documento e o motivo, obrigatório; o documento entra na fila a lançar com a etiqueta "Digitada", sem "Baixar XML"
  e sem manifestação (não entra na seleção do lote), e abre na conferência. Detalhe em
  [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md).
- **Fila vazia:** sem filtro (visão "A lançar" ou "Todos", sem busca, tipo nem emissor), a lista vazia mostra o estado
  vazio guiado: ~~"Fila vazia"~~ "Nenhum documento recebido" (29/12/2026), o que a lista guarda e as ações "Enviar XML" e "Nota sem XML". Quem não pode enviar vê
  as ações desabilitadas com o motivo na dica. Com filtro, continua a frase "Nenhum documento neste filtro".

**Decisões do dono de 04/12/2026.**

- O CT-e recebido não entra nesta lista: fica em Gestão Fiscal › CT-e › Manifestar CTe, como no Cerne de hoje (lá
  ele recebe o desacordo e não é lançado). A lista é de NF-e e NFS-e; o filtro por tipo tem "Todos", "NF-e" e "NFS-e";
  "Enviar XML" recusa o CT-e e diz onde ele fica. Substitui a lista de NF-e, CT-e e NFS-e da onda F7a (riscada abaixo).
- Filtro por emissor: uma fazenda pode ter vários emissores (cada produtor com a sua inscrição), e a lista filtra pelo
  emissor que recebeu o documento (o destinatário da NF-e ou o tomador da NFS-e). Um emissor por vez, como hoje; o
  padrão é "Todos os emissores". A coluna Emissor mostra o nome e a IE. O filtro salvo guarda o emissor.
- Diferença com o Cerne de hoje: lá a lista só abre depois de escolher o emissor (RN-1 da tela de DF-e). Aqui o filtro
  é opcional, para as visões ("A lançar" e as outras) contarem a fila inteira (~~PF7-32, a decidir pelo dono~~;
  aceita em 07/12/2026, ver acima).
- Sem "Ignorar" (decisão do dono, 04/12/2026 (presunção 13)): todo documento fica na fila até ser lançado. Saem a
  ação "Ignorar" com motivo, "Voltar para a fila", a situação "Ignorado" e a visão "Ignorados" (substitui a regra 6 da
  ESP-18 e a PF7-23, riscadas abaixo). Nenhuma marca "pessoal".

**Protótipo, onda F7a (03/12/2026; ESP-18).** Sem a flag, `/fiscal/dfes` e `/cadastros-base/nfse-recebidas` ficam
como estão.

- Uma lista só para ~~NF-e, CT-e e NFS-e~~ NF-e e NFS-e (CT-e: substituída em 04/12/2026, ver acima) emitidas para as
  fazendas, com tipo, número e série, fornecedor (com CNPJ), emissor (desde 04/12/2026),
  valor, emissão, situação da manifestação e situação do lançamento: "A lançar", "Em conferência", "Com divergência",
  ~~"Aguardando aprovação"~~ (substituída em 29/12/2026, front oficial), "Lançado" e "Vinculado à ordem" (~~e
  "Ignorado"~~: substituída em 04/12/2026, presunção 13) (regra 2; aceite 2).
- A ordem de compra aparece embaixo da situação do lançamento: a sugerida ("Sugerida"), a vinculada ("Vinculada") ~~ou a
  que espera a alçada ("Na alçada")~~ (substituída em 29/12/2026, front oficial: a terceira é "Escolhida") (ESP-19,
  regra 3).
- Visões prontas: "A lançar" (padrão; junta a lançar, em conferência e com divergência), "Com divergência",
  ~~"Aguardando aprovação"~~ (substituída em 29/12/2026, front oficial), "Lançados" (lançado e vinculado à ordem), ~~"Ignorados"~~ (substituída em 04/12/2026,
  presunção 13) e "Todos". Filtro por tipo (fica no
  endereço, `?tipo=`, e volta ao recarregar), filtro por emissor (desde 04/12/2026) e busca por número, fornecedor ou
  chave (regra 7).
- Filtros salvos por pessoa: "Salvar filtro" guarda a visão, o tipo, o emissor e a busca com um nome; o filtro volta no acesso
  seguinte e pode ser excluído (regra 7; aceite 4; PF7-20).
- "Lançar" abre a nota de entrada por conferência; o documento já lançado (~~ou na alçada~~: desde 04/12/2026 a nota de entrada nunca vai à alçada, presunção 9, ver
  [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md)) mostra "Ver lançamento" no
  lugar de "Lançar" e abre o lançamento em leitura (regras 3 e 5; aceite 3). "Lançar retorno" e "Lançar animal" ficam
  na NF-e a lançar e abrem os fluxos de hoje (regra 5; PF7-22).
- Manifestação só na NF-e: ciência, confirmação, desconhecimento e operação não realizada, de um documento ou em lote
  de até 20 (seleção pelas caixas, barra de ações). Desconhecimento e operação não realizada pedem justificativa de 15
  a 255 caracteres; a NFS-e mostra "—" com a explicação na dica (regra 4; PF7-21; ~~CT-e e NFS-e~~: o CT-e saiu
  em 04/12/2026).
- ~~"Ignorar" pede o motivo e tira o documento da fila a lançar sem apagá-lo: ele fica em "Ignorados", com o motivo no
  histórico, e volta com "Voltar para a fila". Documento lançado não pode ser ignorado (regra 6; aceite 5; PF7-23).~~
  Substituída em 04/12/2026: sem "Ignorar" (decisão do dono, presunção 13, no alto desta seção).
- "Baixar XML" em todos os documentos; "Enviar XML" acrescenta um documento à lista (NF-e ou NFS-e; ~~CT-e~~,
  substituída em 04/12/2026: o CT-e é recusado com o caminho da Manifestar CTe). O emissor sai do destinatário (NF-e)
  ou do tomador (NFS-e) do XML. O mesmo documento não entra duas vezes: a recusa diz qual é (regra 3).
- O cabeçalho mostra a hora da última captura, com a explicação na dica; com falha, a próxima tentativa (regra 8) e,
  desde 29/12/2026, o aviso com o emissor.
- A NFS-e segue o mesmo lançamento, sem estoque (regra 9). "NFSe Recebidas" abre esta lista já no tipo NFS-e
  (`?tipo=nfse`) e Favoritos › DF-e abre esta lista (aceite 1, parcial; PF7-18).
- Quem faz o quê: ver pede `dfe_view`, `dfe_fiscal_view` ou `nfse_view`; manifestar, `dfe_manifest` ou
  `dfe_fiscal_manifest`; lançar, `dfe_launch`, `dfe_fiscal_launch` ou `nfse_launch` (~~ignorar e voltar para a
  fila~~: saíram em 04/12/2026, presunção 13); enviar XML, `dfe_create`, `dfe_fiscal_create` ou `nfse_create`; baixar
  XML, `dfe_xml`, `dfe_fiscal_xml` ou `nfse_xml`. O Contador vê a lista toda e abre o lançamento em leitura, sem
  manifestar nem lançar.
- Os textos de recusa da tela e do simulador são os mesmos (critério geral 11).

**Onda F8 (03/12/2026; ESP-16).**

- A NF-e lançada cuja Operação desfaz em devolução (compra) e que ainda tem saldo a devolver mostra "Devolver" no menu
  da linha; ele abre a devolução a partir do documento (`/administrativo/doc-fiscal/:invoiceId/devolver`). Sem saldo,
  com a nota cancelada ou com Operação sem devolução, a ação não aparece (ESP-16, regra 1; aceite 1).
- "Devolver" pede `nfe_create` (quem emite NF-e devolve; PF8-1, em
  [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md)). O Contador não vê a ação.
- A remessa de entrega futura e a remessa sem entrega futura seguem a nota de entrada (saldo, estoque e título); a
  marca "remessa" na lista ainda não existe (ESP-20, regra 10; ver "A fazer").

### Premissas revisáveis (decisões abertas assumidas na F7a)

Decisão do **dono** (em destaque) e do **especialista fiscal** separadas; as demais são revisáveis sem decisão nova.
As premissas PF7-1 a PF7-17 estão em [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md).

| Código | Quem decide | Premissa | Onde mexe se mudar |
|---|---|---|---|
| PF7-18 | **Dono (D-14)** | O menu está congelado: os itens de hoje ficam ("DFe Recebidas" em Gestão Fiscal › NF-e e em Administrativo › Estoque; "NFSe Recebidas" em Cadastros Base › Fiscais), todos abrindo esta lista; Favoritos › DF-e, que abria uma tela vazia, redireciona para ela. Tirar os itens depende da D-14 (ESP-18, regra 1 e aceite 1 parciais) | `src/router/index.tsx`, `navigationTree.ts` (quando a D-14 sair) |
| PF7-23 | Decidida em 04/12/2026 | ~~Ignorar é desfeito por "Voltar para a fila" (com histórico), por quem pode lançar; o documento lançado não é ignorado~~. Decisão do dono, 04/12/2026 (presunção 13): não existe "Ignorar"; o documento fica na fila até ser lançado | `ReceivedDocumentsList.tsx`, `receivedDocumentsDemo.ts` (sem `/ignore` e `/restore`) |
| PF7-21 | **Especialista fiscal** | Manifestação como hoje: só NF-e; justificativa de 15 a 255 caracteres só em desconhecimento e operação não realizada; lote de até 20. Nenhum prazo legal na tela: quem recusa fora do prazo é a SEFAZ | `receivedDocumentsRules.ts` (`MANIFEST_*`), `ReceivedDocumentsDialogs.tsx` |
| PF7-19 | Revisável | "Com divergência" junta o item com divergência (decidida ou não), o bloqueio da conferência (fornecedor, ordem cancelada, nota repetida, ordem exigida) ~~e a recusa da alçada~~ (substituída em 29/12/2026, front oficial) | `receivedDocumentsDemo.ts` (`launchStateOf`) |
| PF7-20 | Revisável | Filtros salvos por pessoa (pelo nome de quem entra); no protótipo, guardados no navegador | `receivedDocumentsDemo.ts` (`/filters`) |
| PF7-22 | Revisável | "Lançar retorno" abre o retorno de hoje (`/fiscal/dfes/:id/retorno`) e "Lançar animal", a compra de animais; os dois só na NF-e a lançar | `ReceivedDocumentsList.tsx` (`actionsFor`) |
| ~~PF7-32~~ | **Dono** | ~~Filtro por emissor opcional ("Todos os emissores"), para as visões contarem a fila inteira; no Cerne de hoje a lista só abre com o emissor escolhido (04/12/2026)~~ Decidida em 07/12/2026: "Todos os emissores" aceito, como opção explícita e padrão | `ReceivedDocumentsList.tsx` (`issuer`), `receivedDocumentsDemo.ts` (`listDocuments`) |

## O que mudou

**29/12/2026, front oficial (não portar: o oficial já tem).**

- **Lista** (`ReceivedDocumentsList.tsx`): visão "Digitadas", 20 por página, ordem como link, "Baixar DANFE", "Excluir nota
  digitada" e a confirmação ao excluir filtro (`DeleteConfirmDialog`); sem a situação e a visão da alçada.
- **Aviso de captura** (`CaptureFailureNotice.tsx`, novo, sobre o `BlockNotice` do kit): "Ver emissor" leva a
  `/cadastros-base/emissores/:uuid`.
- **Nota sem XML** (`ManualEntryDialog` em `ReceivedDocumentsDialogs.tsx`, regra em `manualEntryRules.ts`): tipo, cinco
  motivos (`talao`, `producer`, `gta`, `no_nfe`, `other`) e "Cadastrar fornecedor".
- **Simulador** (`receivedDocumentsDemo.ts`): paginação, visão das digitadas, `GET /:uuid/danfe`, `DELETE /:uuid`, emissores
  com falha na captura e a nota 020 (NF-e 2231 da TratorMaq, item de patrimônio).
- **Textos:** módulo `receivedDocuments` (`list`, `manual`), nos 3 idiomas e no tipo.

**07/12/2026 (não portar): "Todos os emissores", nota sem XML e vazio guiado.** Em
`src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsList.tsx`: o `Select` do emissor ganhou a opção "Todos os emissores"
(valor vazio, sem botão de limpar); o cabeçalho tem "Nota sem XML" (discreto) ao lado de "Enviar XML"; a linha do
documento digitado mostra a etiqueta "Digitada" (`Badge`) e não oferece "Baixar XML", "Manifestar" nem a caixa de
seleção; a fila vazia sem filtro usa `GuidedEmptyState` do kit (ícone `inbox`). O diálogo é o `ManualEntryDialog`
(`ReceivedDocumentsDialogs.tsx`), com a regra pura `src/pages/Fiscal/prototype/manualEntryRules.ts`. No simulador
(`receivedDocumentsDemo.ts`): `POST /manual`, `source` na linha e no detalhe, recusa de XML e de manifestação do
documento digitado, fornecedores e unidades nas opções. Textos em `receivedDocuments.list.manual`,
`list.empty.noPermission` e `receivedDocuments.manual` (3 idiomas e tipo).

**Presunção 13 (04/12/2026; não portar): sem "Ignorar".**

- **Lista:** `ReceivedDocumentsList.tsx` sem "Ignorar" e "Voltar para a fila" no menu da linha e sem a visão
  "Ignorados"; `ReceivedDocumentsDialogs.tsx` sem o diálogo de ignorar; `receivedDocumentsView.tsx` sem a cor do
  "Ignorado".
- **Regras e serviço (não portar):** `receivedDocumentsRules.ts` (`LaunchState` e visões sem `ignored`);
  `receivedDocumentsService.ts` sem `ignoreDocument`, `restoreDocument`, o campo `ignored` e os históricos de ignorar
  e voltar.
- **Simulador (não portar):** `receivedDocumentsDemo.ts` sem as rotas `/ignore` e `/restore`; a semente 011 (NF-e
  11873 da Sementes Brasil Central) fica a lançar.
- **Nota de entrada:** `EntryInvoicePage.tsx` sem o aviso e o histórico do documento ignorado (edição mínima, ver
  [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md)).
- **Textos:** saem `launchStates.ignored`, `views.ignored`, `actions.ignore` e `actions.restore`, `toasts.restored`, o
  bloco `ignore`, `launchInfo.ignored` e os históricos `ignored` e `restored`, nos 3 idiomas e no tipo
  `module-received-documents`.

**Decisões de 04/12/2026 (CT-e fora e filtro por emissor).**

- **Lista:** `ReceivedDocumentsList.tsx` — tipos "Todos", "NF-e" e "NFS-e" (`?tipo=cte` cai em "Todos"); seletor de
  emissor (`Select` do kit, "Todos os emissores") ao lado do tipo; coluna Emissor (nome e IE) depois do fornecedor;
  o filtro salvo leva o emissor. `receivedDocumentsView.tsx`: comentário da manifestação sem o CT-e.
- **Regras e serviço (não portar):** `receivedDocumentsRules.ts` — `ReceivedKind` só `nfe` e `nfse`;
  `receivedDocumentsService.ts` — `ReceivedIssuer`, `issuer` na linha e no filtro, `issuers` na resposta da lista.
- **Simulador (não portar):** `receivedDocumentsDemo.ts` — cada documento tem o emissor da fazenda que o recebeu; a
  semente 008 da Transportes Rio Grande vira NFS-e 1185 de frete municipal (sem NCM, CFOP e ICMS), para manter o caso
  de despesa direta sem ordem; 005, 008 e 011 são do segundo emissor da Santa Rita; o XML baixado traz o destinatário
  (NF-e) ou o tomador (NFS-e), e o XML enviado é lido por eles; o CT-e enviado é recusado.
  `issuersDemo.ts` — terceiro emissor, Pedro Ferreira Lima (CPF e IE inventados, Santa Rita, só recebe documentos), e
  `demoReceivingIssuers`, `demoSeedReceivingIssuer` e `demoReceivingIssuerByDocument`.
- **Textos:** `kinds` sem `cte`; subtítulo "NF-e e NFS-e emitidas para as suas fazendas."; `issuerLabel`,
  `issuerAll`, `issuerIe` e `columns.issuer`; `manifestNotApplicable` só da NFS-e; `upload.errors.invalid` sem CT-e e
  `upload.errors.cte` com o caminho do menu, nos 3 idiomas e no tipo `module-received-documents`.

**Onda F10 (03/12/2026; ESP-27):** a semente traz a falha da última busca do emissor Boa Vista Grãos (há 40 minutos);
a lista mostra a falha e a próxima tentativa, e o sino avisa quem manifesta e quem cuida do emissor
([avisos.md](avisos.md); `demoCaptureFailures`, em `receivedDocumentsDemo.ts`). No simulador não há busca nova: a
falha fica até recarregar a página.

**Onde fica:** Gestão Fiscal › NF-e › DFe Recebidas e Administrativo › Estoque › DFe Recebidas — `/fiscal/dfes`
(`?tipo=nfse` abre no tipo NFS-e). Nenhum item novo no menu.

| Tela | O que a pessoa vê |
|---|---|
| Lista | `PageHeader` com a última captura (dica) e "Enviar XML"; `ListToolbar` com busca, filtro por tipo (`SegmentedControl`), filtro por emissor (`Select`, desde 04/12/2026) e as visões e filtros salvos (`ViewSelect`, com "Salvar filtro" e "Excluir filtro"); colunas documento (número, série e emissão), fornecedor (nome e CNPJ), emissor (nome e IE), valor, manifestação e lançamento (situação e a ordem embaixo); menu de ações por linha |
| Seleção | Caixa nas NF-e (até 20) e `BulkActionBar` com "Manifestar" e "Limpar seleção" |
| Diálogos | Manifestar (um ou em lote; a manifestação com a explicação de cada uma e a justificativa com contador); Salvar filtro (nome, sem repetir); Enviar XML (arquivo `.xml`, recusa do repetido) |

- **Telas novas (não portar):** `src/pages/Fiscal/Dfe/prototype/` — `ReceivedDocumentsList.tsx`,
  `ReceivedDocumentsDialogs.tsx` (manifestar, salvar filtro, enviar XML; o envio também é usado na nota de
  entrada) e `receivedDocumentsView.tsx` (rótulo do documento, situação do lançamento e da manifestação).
- **Rotas (só com a flag):** `src/router/index.tsx` — `/fiscal/dfes` abre esta lista; `/cadastros-base/nfse-recebidas`
  redireciona para `/fiscal/dfes?tipo=nfse`; `/favoritos/dfe` redireciona para `/fiscal/dfes`. Sem a flag, as de
  produção.
- **Kit usado:** `PageHeader`, `ListToolbar`, `SegmentedControl`, `ViewSelect`, `SimpleTable`, `BulkActionBar`,
  `Checkbox`, `Badge`, `HintIcon`, `Actions`, `CustomDialog`, `Select`, `toaster`. Nenhuma peça nova nesta tela.
- **Regras puras do protótipo (não portar):** `src/pages/Fiscal/prototype/receivedDocumentsRules.ts` (visões,
  limites da manifestação, caminho da nota de entrada).
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/receivedDocumentsService.ts` (lista, filtros,
  manifestação, envio de XML, XML, e as chamadas da nota de entrada).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/receivedDocumentsDemo.ts` (rotas
  `/prototype/received-documents`, sem captura nem SEFAZ) com `receivedDocumentsDemo.test.ts`; registrado em
  `src/mocks/dev-api/index.ts` atrás da flag. Fornecedores fictícios (CNPJ e CPF inventados com dígito válido): Posto
  Estrada Real (NF-e 5612 e 5640), Campo Forte Fertilizantes (30118 e 30131), AgroNutri Insumos (77452, 77310 lançada
  e 77501 com bonificação), Cerrado Agro (9921), Transportes Rio Grande (NFS-e 1185 de frete; CT-e até 04/12/2026), TratorMaq (NFS-e 418) e Sementes
  Brasil Central (11873 a lançar; ignorada até 04/12/2026).
- **Textos:** módulo novo `receivedDocuments` (`languageReceivedDocuments.ts` nos 3 idiomas, tipo
  `module-received-documents`, registrado nos 3 índices e em `@types/language/index.d.ts`), com singular e plural ("1
  selecionado", "N selecionados"; "Manifestação registrada.", "N documentos manifestados.").

**Onda F8 (03/12/2026).**

- **Lista:** `ReceivedDocumentsList.tsx` — item "Devolver" (ícone de devolução) no menu da linha, só quando o documento
  vem com `returnable` e a pessoa tem `nfe_create`; o caminho sai de `returnPath` em
  `src/pages/Fiscal/prototype/returnRules.ts`. Nenhuma peça nova do kit.
- **Serviço e simulador (não portar):** `receivedDocumentsService.ts` ganhou `returnable` na linha e no detalhe;
  `receivedDocumentsDemo.ts` calcula `returnable` (`entryReturnable`: NF-e lançada, Operação com devolução e saldo
  a devolver), expõe a nota como origem da devolução (`demoEntryReturnSource`, lida por `returnsDemo.ts`) e traz as
  sementes 012 a 019 (Campo Forte e AgroVale, CNPJ inventados): a compra de 50 herbicidas para a devolução de 10, a
  entrega futura de 100 SC com a remessa de 40, a remessa sem entrega futura e o segundo fornecedor com saldo aberto.
- **Textos:** `actions.returnDocument` ("Devolver", "Return", "Devolver") no módulo `receivedDocuments`, nos 3 idiomas e
  no tipo `module-received-documents`.

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `faturista@cerne-demo.test`, `responsavel.fiscal@cerne-demo.test` ou
`contador@cerne-demo.test` (qualquer senha). O simulador volta ao começo quando a página é recarregada.

**29/12/2026:** o aviso do alto diz que a captura do emissor Boa Vista Grãos falhou, com "Ver emissor". Não há visão nem
situação de aprovação. Na 5612, escolher outra ordem e "Salvar rascunho": a lista mostra a ordem "Escolhida". "Nota sem
XML" do tipo Serviço entra como NFS-e e aparece em "Digitadas"; o menu da linha tem "Excluir nota digitada". Na NF-e
30144, "Baixar DANFE" e "Devolver". Teste: `receivedDocumentsDemo.test.ts`, bloco "lista e nota como no front oficial".
As frases "Escolha o motivo da nota sem XML.", "Fila vazia" e a contagem de 19 abaixo são de antes: hoje são "Escolha o
motivo.", "Nenhum documento recebido" e 20.

**07/12/2026:** o filtro de emissor abre em "Todos os emissores" (19 documentos em "Todos"); escolher "Pedro Ferreira
Lima" deixa 3 e voltar a "Todos os emissores" traz a fila inteira. "Nota sem XML" sem motivo recusa com "Escolha o
motivo da nota sem XML."; criada, a nota abre na conferência e aparece na lista com "Digitada", sem "Baixar XML" nem
"Manifestar". Para ver o vazio guiado, busque algo que não existe e limpe os filtros numa visão sem documentos
(ex.: lance tudo de um emissor): "Fila vazia" com "Enviar XML" e "Nota sem XML". Testes:
`npx vitest run src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts src/pages/Fiscal/prototype/manualEntryRules.test.ts`.

1. Gestão Fiscal › NF-e › DFe Recebidas: visão "A lançar" com as contagens; a 5612 com a 0031 "Sugerida", a 77310 em
   "Lançados" com a 0012 "Vinculada", a 11873 em "A lançar"; não há visão "Ignorados".
2. Filtro por tipo NFS-e e busca por "AgroNutri"; "Salvar filtro" com um nome; recarregar a página: o filtro continua
   em "Filtros salvos"; "Excluir filtro" tira.
3. Selecionar duas NF-e e "Manifestar" › Confirmação da operação: as duas mudam. "Desconhecimento da operação" com
   menos de 15 caracteres é recusado.
4. O menu da linha não tem "Ignorar" nem "Voltar para a fila" (presunção 13).
5. "Lançar" na 5612 abre a nota de entrada; depois de confirmada, a linha mostra "Ver lançamento".
6. "Enviar XML" com o XML baixado de um documento da lista: recusado como repetido.
7. Cadastros Base › Fiscais › NFSe Recebidas: abre esta lista no tipo NFS-e.
8. Com `contador@cerne-demo.test`: sem caixas, sem "Enviar XML", ações só "Ver lançamento" e "Baixar XML".
9. Com `VITE_FISCAL_PROTOTYPE=false`: a lista de DF-e e a de NFS-e de produção.
10. Visão "Lançados", NF-e 30144 da Campo Forte: o menu da linha tem "Devolver", que abre a devolução com os 50
    herbicidas. Com `contador@cerne-demo.test`, a ação não aparece.
11. O tipo tem só "Todos", "NF-e" e "NFS-e". Emissor "Pedro Ferreira Lima": "A lançar" mostra 3 (NF-e 30131, NFS-e
    1185 e, desde a presunção 13, NF-e 11873), com a coluna Emissor "Pedro Ferreira Lima" e "IE 290000034"; "Todos os emissores" volta à fila inteira.
12. "Enviar XML" com um XML de CT-e: recusado com "CT-e recebido fica em Gestão Fiscal › CT-e › Manifestar CTe.".

Testes: `src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts` (lista, visões, filtros salvos, manifestação,
envio de XML, conferência e confirmação pelo simulador; ignorar e voltar até 04/12/2026), `returnsDemo.test.ts` (quando a nota
lançada oferece "Devolver" e quando deixa de oferecer) e `npx tsc --noEmit -p .`, verificados em 03/12/2026.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 px): passos 1 a 5, 7 e 8. A 768 px, com o menu principal
recolhido, a lista cabe; as colunas da direita ficam na rolagem da tabela. Não conferidos no navegador: o envio de XML
(o navegador de teste não escolhe arquivo; provado pelo teste do simulador) e o passo 9 (flag desligada, só pelo
código).

Passo 10 conferido no navegador em 03/12/2026 (1366 px) com a Responsável fiscal; a ação escondida para o Contador foi
conferida na nota de entrada e na NF-e, e na lista só pelo código (`canReturn`).

Passo 11 conferido no navegador em 04/12/2026 (painel de 800 px), sem erro no console. Passo 12 só pelo teste do
simulador (o navegador de teste não escolhe arquivo). Testes de 04/12/2026: `receivedDocumentsDemo.test.ts` (filtro
por emissor, lista de emissores, emissor pelo destinatário e pelo tomador, recusa do CT-e, 008 como NFS-e de frete),
`issuersDemo.test.ts` (três emissores) e os demais do fiscal ligados ao emissor (9 arquivos, 99 testes), mais
`npx tsc --noEmit -p .`.

Presunção 13 (04/12/2026): `receivedDocumentsDemo.test.ts` (contagens sem "Ignorados", a 011 na fila, rota de ignorar
inexistente) e `src/pages/Fiscal/prototype/entryInvoiceCheck.test.ts` passam, e `npx tsc --noEmit -p .` sai vazio;
passos 1, 4 e 11 não conferidos no navegador.

## A fazer

- [ ] **Produto (D-14):** um item de menu só para documentos recebidos; sair os de Administrativo, Favoritos e
  Cadastros Base (ESP-18, regra 1).
- [x] **Front (F8):** "Devolver" no documento lançado com saldo a devolver (ESP-16, regra 1).
- [x] **Front (29/12/2026):** como no oficial: "Digitadas", DANFE, excluir nota digitada, aviso de captura, 20 por página,
  tipo e motivos da nota sem XML, saída de "Aguardando aprovação".
- [ ] **Front (navegador):** conferir os passos de 29/12/2026.
- [ ] **Front:** ~~DANFE do documento recebido~~ (feito em 29/12/2026); marca "remessa" com a explicação (segue a ESP-20, regra 10, e ficou fora
  da F8; a marca "pessoal" saiu em 04/12/2026, presunção 13); estado vazio que leva à configuração da captura do emissor (ESP-18, regras 8
  e 10).
- [ ] **Backend:** `returnable` na linha e no detalhe do documento (NF-e lançada, Operação com devolução e saldo a
  devolver).
- [ ] **Backend:** filtro por emissor (a `DfeIndexRequest` de hoje já aceita `issue_uuid`) e o emissor que recebeu o
  documento na linha (nome e IE do destinatário ou do tomador), com a lista dos emissores das fazendas da pessoa.
- [ ] **Backend:** lista única de NF-e e NFS-e (sem CT-e desde 04/12/2026) com as duas situações e a ordem sugerida; manifestação em lote;
  filtros salvos por pessoa; envio de XML que recusa o repetido; hora da última captura e
  da próxima tentativa.

- [ ] **Front (navegador):** conferir os passos 1, 4 e 11 sem "Ignorar".
- [x] **Front (07/12/2026):** "Todos os emissores" explícito, "Nota sem XML" e vazio guiado da fila.
- [ ] **Front (navegador):** conferir o vazio guiado (a semente nunca fica com a fila vazia sem filtro) e o diálogo
  "Nota sem XML".
- [ ] **Backend:** documento digitado (origem e motivo), sem XML e sem manifestação; a fila inteira sem emissor.

**Pendências de decisão:** do especialista fiscal [ESP], sem virar regra até a resposta: prazo restante de
manifestação e de cancelamento mostrado na lista, com aviso antes de vencer (PF7-21); nota de entrada própria na compra
de pessoa física sem nota; GTA na nota de animais (Q-34 ampliada); energia elétrica com CFOP 1.256/2.256; PF7-2/Q-31,
PF7-9/Q-06 e PF7-10/Q-27 (na nota de entrada). Do dono: PF7-18 (PF7-32 decidida em 07/12/2026; PF7-23 decidida em 04/12/2026, presunção 13); o que fazer com o
documento que nunca será lançado (nota pessoal ou recebida por engano) agora que ele não sai da fila (dono); PF7-21 (especialista fiscal); as demais (PF7-19, PF7-20 e
PF7-22) são revisáveis. Aberta e fora desta tela: o frete pago pela fazenda que chega por CT-e não vira despesa pelo
XML (no Cerne de hoje o CT-e recebido só tem desacordo).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F7a fiscal) | Doc novo: DFe Recebidas no protótipo (lista única de NF-e, CT-e e NFS-e, situação da manifestação e do lançamento, ordem sugerida ou vinculada, visões e filtros salvos, manifestação em lote, ignorar e voltar, enviar e baixar XML, NFS-e e Favoritos redirecionando), simulador e premissas PF7-18 a PF7-23 |
| 03/12/2026 | (commit da onda F8 fiscal) | "Devolver" no menu da linha do documento lançado com saldo (`nfe_create`, PF8-1); sementes 012 a 019 (devolução de 10 dos 50 herbicidas, entrega futura e remessas da AgroVale, saldo aberto da Campo Forte); passo 10 e caixa da F8 em "A fazer" |
| 03/12/2026 | (commit da onda F10 fiscal) | Falha da última captura do emissor Boa Vista Grãos na semente (a lista mostra a falha e a próxima tentativa; o sino avisa quem manifesta e quem cuida do emissor) |
| 03/12/2026 | (commit da rodada final fiscal) | Envio de XML: o campo do arquivo mostra "Trocar arquivo" e "Remover arquivo" no idioma da pessoa (`ReceivedDocumentsDialogs.tsx`, textos `upload.changeFile` e `upload.removeFile` nos três idiomas e no tipo); envio conferido no navegador |
| 04/12/2026 | (commit do termo fornecedor) | Texto: "a segunda revenda" vira "o segundo fornecedor" nas sementes da entrega futura (decisão do dono; ver `entrega-futura.md`) |
| 04/12/2026 | (commit da DFe sem CT-e e com emissor) | Decisões do dono: o CT-e recebido sai da lista (fica na Manifestar CTe; envio de CT-e recusado) e a lista filtra pelo emissor, com a coluna Emissor; semente 008 vira NFS-e de frete; segundo emissor da Santa Rita; PF7-32; passos 11 e 12 |
| 04/12/2026 | (commit das presunções) | Presunção 13: sem "Ignorar", "Voltar para a fila", situação "Ignorado" e visão "Ignorados" (regra 6 da ESP-18 riscada, PF7-23 decidida); a 11873 fica a lançar; marca "pessoal" fora do "A fazer"; passos 1, 4 e 11 |
| 07/12/2026 | (a commitar) | Decisões do dono ("aplicar todas as melhorias avaliadas"): "Todos os emissores" como opção explícita e padrão (PF7-32 decidida); "Nota sem XML" como caminho secundário com motivo (documento "Digitada", sem XML e sem manifestação); estado vazio guiado da fila com "Enviar XML" e "Nota sem XML"; pendências do especialista fiscal listadas |
| 22/12/2026 | (revisão visual das capturas, a commitar) | Lista (`Dfe/prototype/ReceivedDocumentsList.tsx`): busca, visão, tipo, emissor e "Salvar filtro" numa `ListToolbar` só (`quickFilters` e `actions`); antes eram duas linhas. Em 1440px "Salvar filtro" ainda quebra para a linha de baixo. |
| 29/12/2026 | (a commitar) | Como no front oficial: sai "Aguardando aprovação"; entram a visão "Digitadas", 20 por página, "Escolhida", "Baixar DANFE", "Excluir nota digitada", o aviso de captura com o emissor e o tipo e os cinco motivos da nota sem XML; nomes do oficial; "Devolver" fica no menu da linha |
| 30/12/2026 | (a commitar) | Item do menu com a mesma permissão da tela: DF-e, DF-e fiscal ou NFS-e (`navigationPermissions.ts`). |
