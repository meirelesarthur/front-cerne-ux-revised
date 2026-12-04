# Documentos recebidos (DFe Recebidas)

Atualizado em 04/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`)

Relacionados: [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) ("Lançar" abre a conferência),
[kit-fiscal.md](kit-fiscal.md) (C-05, C-16, usuários de demonstração),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (ordem sugerida e
vinculada), [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md) ("Devolver" no documento
lançado), [entrega-futura.md](entrega-futura.md) (remessa e saldo), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md)
(ondas F7a e F8)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-12; ESP-18 (regras 1 a 10, aceites 1 a 5); ESP-16 (regra 1, aceite
> 1); fluxo F-05. O texto deles não é repetido aqui.

## Regras vigentes

**Protótipo, onda F7a (03/12/2026; ESP-18).** Sem a flag, `/fiscal/dfes` e `/cadastros-base/nfse-recebidas` ficam
como estão.

- Uma lista só para NF-e, CT-e e NFS-e emitidas para as fazendas, com tipo, número e série, fornecedor (com CNPJ),
  valor, emissão, situação da manifestação e situação do lançamento: "A lançar", "Em conferência", "Com divergência",
  "Aguardando aprovação", "Lançado", "Vinculado à ordem" e "Ignorado" (regra 2; aceite 2).
- A ordem de compra aparece embaixo da situação do lançamento: a sugerida ("Sugerida"), a vinculada ("Vinculada") ou a
  que espera a alçada ("Na alçada") (ESP-19, regra 3).
- Visões prontas: "A lançar" (padrão; junta a lançar, em conferência e com divergência), "Com divergência",
  "Aguardando aprovação", "Lançados" (lançado e vinculado à ordem), "Ignorados" e "Todos". Filtro por tipo (fica no
  endereço, `?tipo=`, e volta ao recarregar) e busca por número, fornecedor ou chave (regra 7).
- Filtros salvos por pessoa: "Salvar filtro" guarda a visão, o tipo e a busca com um nome; o filtro volta no acesso
  seguinte e pode ser excluído (regra 7; aceite 4; PF7-20).
- "Lançar" abre a nota de entrada por conferência; o documento já lançado (ou na alçada) mostra "Ver lançamento" no
  lugar de "Lançar" e abre o lançamento em leitura (regras 3 e 5; aceite 3). "Lançar retorno" e "Lançar animal" ficam
  na NF-e a lançar e abrem os fluxos de hoje (regra 5; PF7-22).
- Manifestação só na NF-e: ciência, confirmação, desconhecimento e operação não realizada, de um documento ou em lote
  de até 20 (seleção pelas caixas, barra de ações). Desconhecimento e operação não realizada pedem justificativa de 15
  a 255 caracteres; CT-e e NFS-e mostram "—" com a explicação na dica (regra 4; PF7-21).
- "Ignorar" pede o motivo e tira o documento da fila a lançar sem apagá-lo: ele fica em "Ignorados", com o motivo no
  histórico, e volta com "Voltar para a fila". Documento lançado não pode ser ignorado (regra 6; aceite 5; PF7-23).
- "Baixar XML" em todos os documentos; "Enviar XML" acrescenta um documento à lista (NF-e, CT-e ou NFS-e). O mesmo
  documento não entra duas vezes: a recusa diz qual é (regra 3).
- O cabeçalho mostra a hora da última captura, com a explicação na dica; com falha, a próxima tentativa (regra 8).
- A NFS-e segue o mesmo lançamento, sem estoque (regra 9). "NFSe Recebidas" abre esta lista já no tipo NFS-e
  (`?tipo=nfse`) e Favoritos › DF-e abre esta lista (aceite 1, parcial; PF7-18).
- Quem faz o quê: ver pede `dfe_view`, `dfe_fiscal_view` ou `nfse_view`; manifestar, `dfe_manifest` ou
  `dfe_fiscal_manifest`; lançar, ignorar e voltar para a fila, `dfe_launch`, `dfe_fiscal_launch` ou `nfse_launch`;
  enviar XML, `dfe_create`, `dfe_fiscal_create` ou `nfse_create`; baixar XML, `dfe_xml`, `dfe_fiscal_xml` ou
  `nfse_xml`. O Contador vê a lista toda e abre o lançamento em leitura, sem manifestar, lançar nem ignorar.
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
| PF7-23 | **Dono** | Ignorar é desfeito por "Voltar para a fila" (com histórico), por quem pode lançar; o documento lançado não é ignorado | `ReceivedDocumentsList.tsx`, `receivedDocumentsDemo.ts` (`/ignore`, `/restore`) |
| PF7-21 | **Especialista fiscal** | Manifestação como hoje: só NF-e; justificativa de 15 a 255 caracteres só em desconhecimento e operação não realizada; lote de até 20. Nenhum prazo legal na tela: quem recusa fora do prazo é a SEFAZ | `receivedDocumentsRules.ts` (`MANIFEST_*`), `ReceivedDocumentsDialogs.tsx` |
| PF7-19 | Revisável | "Com divergência" junta o item com divergência (decidida ou não), o bloqueio da conferência (fornecedor, ordem cancelada, nota repetida, ordem exigida) e a recusa da alçada | `receivedDocumentsDemo.ts` (`launchStateOf`) |
| PF7-20 | Revisável | Filtros salvos por pessoa (pelo nome de quem entra); no protótipo, guardados no navegador | `receivedDocumentsDemo.ts` (`/filters`) |
| PF7-22 | Revisável | "Lançar retorno" abre o retorno de hoje (`/fiscal/dfes/:id/retorno`) e "Lançar animal", a compra de animais; os dois só na NF-e a lançar | `ReceivedDocumentsList.tsx` (`actionsFor`) |

## O que mudou

**Onda F10 (03/12/2026; ESP-27):** a semente traz a falha da última busca do emissor Boa Vista Grãos (há 40 minutos);
a lista mostra a falha e a próxima tentativa, e o sino avisa quem manifesta e quem cuida do emissor
([avisos.md](avisos.md); `demoCaptureFailures`, em `receivedDocumentsDemo.ts`). No simulador não há busca nova: a
falha fica até recarregar a página.

**Onde fica:** Gestão Fiscal › NF-e › DFe Recebidas e Administrativo › Estoque › DFe Recebidas — `/fiscal/dfes`
(`?tipo=nfse` abre no tipo NFS-e). Nenhum item novo no menu.

| Tela | O que a pessoa vê |
|---|---|
| Lista | `PageHeader` com a última captura (dica) e "Enviar XML"; `ListToolbar` com busca, filtro por tipo (`SegmentedControl`) e as visões e filtros salvos (`ViewSelect`, com "Salvar filtro" e "Excluir filtro"); colunas documento (número, série e emissão), fornecedor (nome e CNPJ), valor, manifestação e lançamento (situação e a ordem embaixo); menu de ações por linha |
| Seleção | Caixa nas NF-e (até 20) e `BulkActionBar` com "Manifestar" e "Limpar seleção" |
| Diálogos | Manifestar (um ou em lote; a manifestação com a explicação de cada uma e a justificativa com contador); Ignorar (motivo); Salvar filtro (nome, sem repetir); Enviar XML (arquivo `.xml`, recusa do repetido) |

- **Telas novas (não portar):** `src/pages/Fiscal/Dfe/prototype/` — `ReceivedDocumentsList.tsx`,
  `ReceivedDocumentsDialogs.tsx` (manifestar, ignorar, salvar filtro, enviar XML; o envio também é usado na nota de
  entrada) e `receivedDocumentsView.tsx` (rótulo do documento, situação do lançamento e da manifestação).
- **Rotas (só com a flag):** `src/router/index.tsx` — `/fiscal/dfes` abre esta lista; `/cadastros-base/nfse-recebidas`
  redireciona para `/fiscal/dfes?tipo=nfse`; `/favoritos/dfe` redireciona para `/fiscal/dfes`. Sem a flag, as de
  produção.
- **Kit usado:** `PageHeader`, `ListToolbar`, `SegmentedControl`, `ViewSelect`, `SimpleTable`, `BulkActionBar`,
  `Checkbox`, `Badge`, `HintIcon`, `Actions`, `CustomDialog`, `Select`, `toaster`. Nenhuma peça nova nesta tela.
- **Regras puras do protótipo (não portar):** `src/pages/Fiscal/prototype/receivedDocumentsRules.ts` (visões,
  limites da manifestação, caminho da nota de entrada).
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/receivedDocumentsService.ts` (lista, filtros,
  manifestação, envio de XML, ignorar e voltar, XML, e as chamadas da nota de entrada).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/receivedDocumentsDemo.ts` (rotas
  `/prototype/received-documents`, sem captura nem SEFAZ) com `receivedDocumentsDemo.test.ts`; registrado em
  `src/mocks/dev-api/index.ts` atrás da flag. Fornecedores fictícios (CNPJ e CPF inventados com dígito válido): Posto
  Estrada Real (NF-e 5612 e 5640), Campo Forte Fertilizantes (30118 e 30131), AgroNutri Insumos (77452, 77310 lançada
  e 77501 com bonificação), Cerrado Agro (9921), Transportes Rio Grande (CT-e 1185), TratorMaq (NFS-e 418) e Sementes
  Brasil Central (11873 ignorada).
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

1. Gestão Fiscal › NF-e › DFe Recebidas: visão "A lançar" com as contagens; a 5612 com a 0031 "Sugerida", a 77310 em
   "Lançados" com a 0012 "Vinculada", a 11873 em "Ignorados" com o motivo.
2. Filtro por tipo NFS-e e busca por "AgroNutri"; "Salvar filtro" com um nome; recarregar a página: o filtro continua
   em "Filtros salvos"; "Excluir filtro" tira.
3. Selecionar duas NF-e e "Manifestar" › Confirmação da operação: as duas mudam. "Desconhecimento da operação" com
   menos de 15 caracteres é recusado.
4. "Ignorar" sem motivo é recusado; com motivo, o documento vai para "Ignorados"; "Voltar para a fila" traz de volta.
5. "Lançar" na 5612 abre a nota de entrada; depois de confirmada, a linha mostra "Ver lançamento".
6. "Enviar XML" com o XML baixado de um documento da lista: recusado como repetido.
7. Cadastros Base › Fiscais › NFSe Recebidas: abre esta lista no tipo NFS-e.
8. Com `contador@cerne-demo.test`: sem caixas, sem "Enviar XML", ações só "Ver lançamento" e "Baixar XML".
9. Com `VITE_FISCAL_PROTOTYPE=false`: a lista de DF-e e a de NFS-e de produção.
10. Visão "Lançados", NF-e 30144 da Campo Forte: o menu da linha tem "Devolver", que abre a devolução com os 50
    herbicidas. Com `contador@cerne-demo.test`, a ação não aparece.

Testes: `src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts` (lista, visões, filtros salvos, manifestação,
ignorar e voltar, envio de XML, conferência e confirmação pelo simulador), `returnsDemo.test.ts` (quando a nota
lançada oferece "Devolver" e quando deixa de oferecer) e `npx tsc --noEmit -p .`, verificados em 03/12/2026.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 px): passos 1 a 5, 7 e 8. A 768 px, com o menu principal
recolhido, a lista cabe; as colunas da direita ficam na rolagem da tabela. Não conferidos no navegador: o envio de XML
(o navegador de teste não escolhe arquivo; provado pelo teste do simulador) e o passo 9 (flag desligada, só pelo
código).

Passo 10 conferido no navegador em 03/12/2026 (1366 px) com a Responsável fiscal; a ação escondida para o Contador foi
conferida na nota de entrada e na NF-e, e na lista só pelo código (`canReturn`).

## A fazer

- [ ] **Produto (D-14):** um item de menu só para documentos recebidos; sair os de Administrativo, Favoritos e
  Cadastros Base (ESP-18, regra 1).
- [x] **Front (F8):** "Devolver" no documento lançado com saldo a devolver (ESP-16, regra 1).
- [ ] **Front:** DANFE do documento recebido; marcas "pessoal" e "remessa" com a explicação (a de remessa segue a
  ESP-20, regra 10, e ficou fora da F8); estado vazio que leva à configuração da captura do emissor (ESP-18, regras 8
  e 10).
- [ ] **Backend:** `returnable` na linha e no detalhe do documento (NF-e lançada, Operação com devolução e saldo a
  devolver).
- [ ] **Backend:** lista única de NF-e, CT-e e NFS-e com as duas situações e a ordem sugerida; manifestação em lote;
  ignorar com motivo e voltar; filtros salvos por pessoa; envio de XML que recusa o repetido; hora da última captura e
  da próxima tentativa.

**Pendências de decisão:** PF7-18 e PF7-23 (dono); PF7-21 (especialista fiscal); as demais (PF7-19, PF7-20 e PF7-22)
são revisáveis.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F7a fiscal) | Doc novo: DFe Recebidas no protótipo (lista única de NF-e, CT-e e NFS-e, situação da manifestação e do lançamento, ordem sugerida ou vinculada, visões e filtros salvos, manifestação em lote, ignorar e voltar, enviar e baixar XML, NFS-e e Favoritos redirecionando), simulador e premissas PF7-18 a PF7-23 |
| 03/12/2026 | (commit da onda F8 fiscal) | "Devolver" no menu da linha do documento lançado com saldo (`nfe_create`, PF8-1); sementes 012 a 019 (devolução de 10 dos 50 herbicidas, entrega futura e remessas da AgroVale, saldo aberto da Campo Forte); passo 10 e caixa da F8 em "A fazer" |
| 03/12/2026 | (commit da onda F10 fiscal) | Falha da última captura do emissor Boa Vista Grãos na semente (a lista mostra a falha e a próxima tentativa; o sino avisa quem manifesta e quem cuida do emissor) |
| 03/12/2026 | (commit da rodada final fiscal) | Envio de XML: o campo do arquivo mostra "Trocar arquivo" e "Remover arquivo" no idioma da pessoa (`ReceivedDocumentsDialogs.tsx`, textos `upload.changeFile` e `upload.removeFile` nos três idiomas e no tipo); envio conferido no navegador |
| 04/12/2026 | (commit do termo fornecedor) | Texto: "a segunda revenda" vira "o segundo fornecedor" nas sementes da entrega futura (decisão do dono; ver `entrega-futura.md`) |
