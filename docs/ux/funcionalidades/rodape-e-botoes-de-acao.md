# Rodapé e botões de ação (padrão único)

Atualizado em 08/12/2026 · Status: em uso
Relacionados: [componentes-ds.md](../componentes-ds.md) (seção "Padrão de rodapé e botões de ação") ·
[safras.md](safras.md), [produtos.md](produtos.md), [fazendas.md](fazendas.md), [implantacao-fiscal.md](implantacao-fiscal.md) (telas com `StepFooter`) ·
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md), [entrega-futura.md](entrega-futura.md) (rodapé da Ordem de compra)

## Regras vigentes

Decisão do dono em 08/12/2026, válida para todo o app (menos Dashboards e Relatórios, que não são tocados):

- **Botões juntos à direita.** Nenhum rodapé ou barra de ações espalha botões pela largura (`space-between`) nem estica
  botão (`flex="1"`). O espaço entre botões é fixo: 8px.
- **Ordem de importância, da esquerda para a direita:** ação de perigo ("Excluir", "Cancelar saldo", em estilo de perigo)
  · terciárias ("Voltar", "Cancelar") · secundárias (contorno) · ação **principal** (verde), que é sempre a mais à direita.
- **Com etapas:** à esquerda "Etapa X de N"; à direita Voltar/Anterior e Próximo/Salvar. Todo assistente usa o
  `StepFooter` do kit; não se monta rodapé de etapas à mão.
- **Diálogos:** Cancelar à esquerda do principal, os dois à direita.
- **Ações da ficha ficam no rodapé, nunca no cabeçalho (08/12/2026, correção do dono).** Nas fichas com cabeçalho e
  abas (`RecordHeader`), os botões (Editar, Duplicar, Desativar, Salvar, Cancelar, Conferir e emitir…) vão para o
  rodapé fixo da página (`ActionFooter` no `footer` do `FormContainer`) ou para o rodapé do diálogo, na ordem acima. O
  cabeçalho fica só com identidade, resumo e `aside` (completude, última alteração), em uma linha. "Voltar"/fechar é o
  X do `FormContainer` (não se repete no rodapé). Ficha só de leitura, sem nenhuma ação permitida, fica sem rodapé.
- **Todo botão de ação tem ícone.** O ícone vem do mapa central `src/design/actionIcons.ts` (ação → ícone); a tela informa
  a ação (`<Button action="save" />`) e nunca escolhe desenho nem importa biblioteca de ícone. Ícone à esquerda do
  rótulo; só "Próximo" e "Continuar" levam a seta à direita.
- ~~**Rótulo genérico já resolve:** só "Salvar", "Cancelar", "Voltar", "Próximo", "Anterior", "Concluir", "Fechar",
  "Confirmar", "Continuar" e "Deletar"; rótulo próprio da tela ("Vincular nota") precisa de `action`~~ — Substituída em
  08/12/2026 (segunda rodada) pela regra abaixo.
- **O rótulo resolve o ícone sozinho (08/12/2026, segunda rodada).** Duas fontes, as duas nos arquivos de idioma, em
  PT, EN e ES: (1) o rótulo genérico inteiro de `languageGB.defaltStrings` ("Salvar", "Cancelar", "Aplicar filtro",
  "Limpar todos os filtros", "Atualizar", "Tente novamente"…); (2) a palavra que abre o rótulo, em
  `defaltStrings.actionWords` ("Gerar parcelas", "Exportar dados", "Importar XML", "Imprimir", "Emitir", "Transmitir",
  "Conferir e emitir", "Aprovar", "Recusar", "Enviar", "Reabrir", "Baixar DANFE", "Anexar", "Adicionar item", "Novo
  lançamento", "Filtrar", "Simular", "Duplicar", "Editar", "Vincular nota", "Finalizar", "Aceitar e cotar", "Usar a
  sugestão…", "Ver itens", "Voltar para a listagem", "Back to list", "Volver al listado"). A expressão mais longa
  vence: "Cancelar saldo" é a ação de perigo, não o "Cancelar" comum.
- **`action` explícito só quando o rótulo não começa pela ação** ("Mapa de cotações", "Faixas de cotação",
  "Certificado digital", "DANFE", "Não encerrados") ou quando a ação certa não é a que a palavra sugere.
- **Diálogos pelo componente central (08/12/2026).** Não se confere diálogo um a um: `Dialog.Footer` (recipe do tema),
  `CustomDialog`, `ModalAction`, `ProportionalConfirmDialog`, `DeleteConfirmDialog` e o rodapé do `SidePanel` já
  entregam os botões juntos à direita, com 8px, "Cancelar" à esquerda do principal e ícone pelo rótulo.
- **Ficam como estão (decidido em 08/12/2026):** as telas públicas de login (dois botões na largura do cartão; o
  rótulo só resolve os dez ícones genéricos da primeira rodada) e o painel de notificações ("Limpar notificações" e
  "Marcar todas como lidas" seguem como links nas duas pontas, sem ícone).
- **Relatórios e Dashboards não mudam de visual (08/12/2026).** Como esses módulos não são alterados, o conteúdo das
  rotas `/relatorios`, `/dashboards` e `/home` (Painel de Controle) roda com o botão no modo legado: ícone antigo à
  **direita** do rótulo e nenhum ícone automático. O modo é aplicado na rota, sem editar arquivo desses módulos.
- `space-between` continua certo em: título × ações de um cabeçalho, rótulo × valor de uma linha e contador × botões.
- ~~Rodapé do `FormContainer` com `space-between` ("Cancelar" no canto esquerdo e "Salvar" no canto direito)~~ —
  Substituída em 08/12/2026 pela regra acima.
- ~~Ícone do botão à direita do rótulo (prop `icon` legada)~~ — Substituída em 08/12/2026: ícone à esquerda (menos em
  Relatórios e Dashboards, que seguem no modo legado — regra acima).

## O que mudou

### Kit (uma mudança, as telas herdam)

| Peça | Arquivo | O que mudou |
|---|---|---|
| Rodapé do formulário | `src/components/Layout/FormContainer.tsx` | slot `footer` passou de `space-between` para alinhado à direita, com 8px entre botões |
| `ActionFooter` (novo) | `src/components/ui/ActionFooter.tsx` | rodapé/barra de ações padrão: `info` à esquerda, botões juntos à direita; exporta `FOOTER_ACTIONS_GAP` |
| `StepFooter` | `src/components/ui/StepFooter.tsx` | montado sobre `ActionFooter`; ícones pelo mapa central; novos `backAction`, `nextAction`, `nextFormId` e `stepCounterLabel()` |
| `Button` | `src/components/Button.tsx` | novas props `action`, `iconName`, `iconPosition`; ícone automático pelo rótulo genérico; `icon` legado agora à esquerda |
| Mapa ação → ícone (novo) | `src/design/actionIcons.ts` | 38 ações (`save`, `next`, `back`, `cancel`, `delete`, `edit`, `duplicate`, `print`, `approve`, `reject`, `link-invoice`, `physical-check`, `cancel-balance`, `accept-quote`, `finish`, `issue`, `download`…) |
| Papéis de ícone | `src/design/icons.ts` | novos: `back`, `next`, `cancel`, `duplicate`, `approve`, `reject`, `send`, `finish`, `issue`, `reopen`, `cancel-balance`, `link-invoice`, `physical-check`, `accept-quote` |
| "Salvar" dos formulários | `src/components/ButtonSaveAndNext.tsx` | ícone de salvar; largura mínima no lugar de largura fixa |
| Diálogo de confirmação | `src/components/DeleteConfirmDialog.tsx` | "Excluir" com lixeira; "Cancelar" com ícone pelo rótulo |
| Modal de ação | `src/components/ModalAction/index.tsx` | botões deixaram de dividir a largura: juntos à direita |
| Texto genérico | `defaltStrings.stepCounter` (PT/EN/ES + tipo) | "Etapa {current} de {total}" para os assistentes sem contador próprio |

Já estavam no padrão e não mudaram: `CustomDialog` e `SidePanel` (rodapé à direita, 8px), `BulkActionBar`
(contagem à esquerda, ações à direita), `PageHeader` (título × ações).

### Telas

**Herdam pelo kit, sem edição** — todos os formulários e fichas que passam botões soltos ao `footer` do `FormContainer`
(cerca de 240 telas fora de Relatórios; 145 delas no formato "Cancelar · Salvar"): antes "Cancelar" ficava no canto
esquerdo e "Salvar" no direito; agora os dois ficam juntos à direita, com ícone.

**Ordem de compra — exemplo do dono** (`src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx`):
antes "Voltar · Cancelar saldo · Conferência física · Vincular nota" espalhados; agora, à direita:
**Cancelar saldo** (perigo) · **Voltar** · **Conferência física** · (Ver título / Gerar financeiro, quando existem) ·
**Vincular nota** (principal), todos com ícone.

**Assistentes migrados para o `StepFooter`** (antes Voltar/Próximo montados à mão, sem contador):

| Tela | Arquivo |
|---|---|
| Equipamento (5 abas em sequência) | `src/pages/CadastrosBase/Inventario/CreateOrUpdateEquipamento.tsx` |
| Curral de confinamento | `src/pages/Operacional/FeedlotCorrals/CreateOrUpdateFeedlotCorral.tsx` |
| Pesagem rodoviária (assistente) | `src/pages/Operacional/PesagemRodoviaria/wizard/WizardModuleWeighingShell.tsx` |

Já usavam `StepFooter` e só ganharam os ícones: Fazenda, Pessoa, Produto, Safra e Implantação fiscal.

**Ação de perigo levada para a esquerda do grupo** (estilo `outline_danger`, com lixeira):

| Tela | Arquivo |
|---|---|
| Devolução | `src/pages/Administrativo/Devolucao/UpdateDevolucao.tsx` |
| Entrada de insumos | `src/pages/Administrativo/EntradaInsumos/CreateOrUpdateEntradaInsumos.tsx` |
| Transferência entre fazendas | `src/pages/Administrativo/FarmTransfer/FarmTransferDetalhe.tsx` |
| Requisição | `src/pages/Administrativo/Requisition/RequisitionDetalhe.tsx` |
| Aprovador | `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproverForm.tsx` (agora com `ActionFooter`) |
| Congelamento financeiro | `src/pages/Financeiro/Congelamentos/CreateOrUpdateFinancialFreeze.tsx` |
| Apontamento (detalhe) | `src/pages/Operacional/Appropriations/AppropriationDetalhe.tsx` (também: a principal por último e ícones em todas) |
| Nascimento | `src/pages/Operacional/Nascimentos/BirthAnimalDetalhe.tsx` |
| Separação | `src/pages/Operacional/Separations/SeparationDetalhe.tsx` |
| Estação de sêmen | `src/pages/Operacional/Reproducao/BullSeedSeason/BullSeedSeasonDetalhe.tsx` |
| Transferência ABC | `src/pages/Operacional/TransferAbcBatch/TransferAbcBatchDetalhe.tsx` |
| Processamento | `src/pages/Operacional/Processamentos/ProcessingDetalhe.tsx` |

**Rodapés montados à mão com `space-between` entre botões, corrigidos:**

| Tela | Arquivo |
|---|---|
| Agrupar estoques (diálogo) | `src/pages/Administrativo/SaldoEstoque/GroupStocksModal.tsx` |
| Agrupar lotes (diálogo) | `src/pages/Operacional/GrouperBatches/GroupBatchesModal.tsx` |
| Marca (identidade visual) | `src/components/Branding/BrandingForm.tsx` |
| Configurar colunas da listagem | `src/components/GridSettings/GridSettingsPanelBody.tsx` |

### Segunda rodada (08/12/2026): ícone nos rótulos próprios, Cotação e Solicitação, diálogos, Relatórios

**Kit**

| Peça | Arquivo | O que mudou |
|---|---|---|
| Rótulo → ação (novo) | `src/design/actionLabels.ts` | detecção do ícone pelo rótulo: genérico inteiro ou palavra que abre o rótulo; modos `full` e `basic` |
| Palavras de ação (novo) | `src/constants/languages/language{PtBr,EnUs,EsEs}/languageActionWords.ts`, tipo em `src/@types/language/action-words.ts`, chave `defaltStrings.actionWords` | 79 ações com palavras em cada idioma (cerca de 150 a 160 expressões por idioma) |
| Mapa ação → ícone | `src/design/actionIcons.ts` | de 38 para 80 ações (42 novas: `generate`, `simulate`, `calculate`, `transmit`, `publish`, `manifest`, `check`, `apply`, `open`, `exit`, `home`, `remove`, `clear`, `clear-filters`, `filter`, `search`, `retry`, `discard`, `restore`, `change`, `move`, `transfer`, `activate`, `deactivate`, `select`, `select-all`, `deselect-all`, `hide`, `compare`, `help`, `group`, `report`, `attach`, `link`, `unlink`, `return`, `assign`, `use-suggestion`, `quote-map`, `justify`, `appropriate`, `write-off`); 17 rótulos genéricos novos em `defaultLabelActions` |
| Papéis de ícone | `src/design/icons.ts` | 15 novos: `generate`, `simulate`, `clear`, `filter-clear`, `attach`, `unlink`, `transmit`, `move`, `activate`, `deactivate`, `publish`, `write-off`, `appropriate`, `manifest`, `deselect-all` |
| `Button` | `src/components/Button.tsx` | usa `actionLabels`; lê o modo da região (`auto`, `basic`, `legacy`) |
| Modo do ícone por região (novo) | `src/components/ButtonIconMode.tsx` | `ButtonLegacyIconProvider` (Relatórios e Dashboards) e `ButtonIconModeProvider` (login em `basic`) |
| Rodapé de todo diálogo (novo) | `src/styles/recipes/dialog.ts`, registrado em `chakra.config.ts` | `Dialog.Footer`: botões à direita, 8px (antes 12px), quebra de linha quando não cabem |
| Rotas | `src/router/index.tsx` | rota sem caminho `ButtonIconModeOutlet` (modo legado em `/relatorios`, `/dashboards` e `/home`); login em modo `basic` |

**Telas que herdam sem edição:** cerca de 730 botões fora de Relatórios e Dashboards passaram a ter ícone só pelo
rótulo (os dois botões do painel de filtros, "Importar", "Tentar novamente", "Editar", "Gerar parcelas", "Voltar para
a listagem", os "Voltar" de detalhe em inglês e espanhol…); outros 660 já tinham pelo rótulo genérico.

**Cotação e Solicitação (liberadas nesta rodada)**

| Tela | Arquivo | O que mudou |
|---|---|---|
| Cotação (detalhe) | `src/pages/Administrativo/Cotacoes/prototype/QuotationEntityDetail.tsx` | antes "Voltar · Cancelar cotação · Finalizar"; agora **Cancelar cotação** (perigo, `outline_danger`) · **Voltar** · **Finalizar e gerar ordens** (principal), com ícone |
| Nova cotação | `src/pages/Administrativo/Cotacoes/prototype/QuotationNewForm.tsx` | rodapé com `ActionFooter` (aviso de erro à esquerda); Cancelar · Criar cotação, com ícone |
| Finalizar cotação (diálogo) | `src/pages/Administrativo/Cotacoes/prototype/FinishQuotationDialog.tsx` | rodapé com `ActionFooter`; ícone em "Ver itens"/"Ocultar itens", "Usar a sugestão de menor custo", Cancelar e no principal (finalizar ou enviar para aprovação) |
| Parâmetros da cotação | `src/pages/Administrativo/Cotacoes/prototype/QuotationApprovalPanel.tsx` | "Faixas de cotação" e "Alçadas de aprovação" com ícone de abrir |
| Solicitação | `src/pages/Administrativo/Solicitacao/CreateOrUpdateSolicitacao.tsx` | cada botão do rodapé com a sua ação (Cancelar, Duplicar, Receber, Transferir, Voltar etapa, Justificativa de cotação, Finalizar, Salvar); "Salvar" na ponta direita; diálogo de justificativa com 8px |
| Ações da Solicitação | `src/pages/Administrativo/Solicitacao/prototype/PrototypeOrderActions.tsx` | "Reabrir" e "Aceitar e cotar" com ícone; diálogo de justificativa com `ActionFooter` |
| Aceitar e cotar (diálogo) | `src/pages/Administrativo/Solicitacao/prototype/AcceptAndQuoteDialog.tsx` | rodapé com `ActionFooter`; Cancelar · Aceitar e cotar, com ícone |
| Mapa de cotações e envio | `.../prototype/QuotationMapDialog.tsx`, `.../prototype/QuotationSendDialog.tsx` | "Fechar" e "Enviar e-mail…" com ícone |

Nenhuma dessas telas é assistente de etapas (não havia rodapé de etapas montado à mão para trocar por `StepFooter`).

**`action` explícito em outras telas** (rótulo que não começa pela ação): notas emitidas (`NfeEventsTab`,
`IssuerNumberingVoids`, `NfeList`, `NfePage`), notas recebidas (`ReceivedDocumentsList`, `EntryInvoicePage`), MDF-e
(`Mdfe/HeaderTable`), Emissor (`CreateOrUpdateEmissor`), Autorização (`AutorizarSolicitacao`), registros do sistema
(`SystemLogViewer`), Romaneio (`CreateOrUpdateHarvestProduct`), Pesagem (`WeightCaptureStepForm`) e o editor de texto
(`RichTextEditor`). Sem ícone por decisão: painel de notificações (`NotificationQueue`) e o "Continuar →" da
contratação de planos (o rótulo já traz a seta).

### Terceira rodada (08/12/2026): ações das fichas do cabeçalho para o rodapé

**Kit:** `src/components/ui/RecordHeader.tsx` perdeu a prop `actions` (o cabeçalho mostra só identidade, resumo e
`aside`); teste em `src/components/ui/RecordHeader.test.tsx` (o cabeçalho não tem botões).

**Fichas migradas** (botões no `ActionFooter`, da esquerda para a direita; "Voltar" saiu, fica o X):

| Ficha | Arquivo | Rodapé |
|---|---|---|
| Produto | `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProdutoFicha.tsx` | leitura: **Desativar** (perigo, `outline_danger`) ou Ativar · Duplicar · **Editar**; edição e criação: Cancelar · **Salvar** |
| Produto (diálogo) | `.../Produtos/Catalogo/prototype/ProductRecordModal.tsx` | rodapé do diálogo: Cancelar · **Salvar** |
| Fornecedor | `src/pages/CadastrosBase/Fornecedores/prototype/FornecedorFicha.tsx` | leitura: **Desativar** (perigo) ou Ativar · **Editar**; edição: Cancelar · **Salvar** |
| Operação | `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacaoDetail.tsx` | leitura: **Excluir** (perigo) · Comparar com o modelo · Desativar/Ativar · **Editar**; edição: Cancelar · **Salvar** |
| Emissor | `src/pages/CadastrosBase/Emissores/prototype/EmissorDetail.tsx` | leitura: **Editar**; edição: Cancelar · **Salvar** |
| Exceção fiscal | `src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionDetail.tsx` | leitura: Desativar/Ativar · **Editar**; edição: Cancelar · **Salvar**/**Criar** |
| Mensagem da nota | `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageDetail.tsx` | leitura: **Editar**; edição: Cancelar · **Salvar**/**Criar** |
| NF-e | `src/pages/Fiscal/NfeEmitidas/prototype/NfePage.tsx` | Duplicar · Devolver · Salvar rascunho · **Conferir e emitir** (cada um quando se aplica) |
| Nota de entrada | `src/pages/Invoices/prototype/EntryInvoicePage.tsx` | Devolver · Salvar rascunho · **Confirmar entrada** |
| Devolução | `src/pages/Fiscal/Devolucao/prototype/ReturnFromDocumentPage.tsx` | **Conferir e emitir** |
| Perfil de acesso | `src/pages/CadastrosBase/Perfil/prototype/ProfileDetailPage.tsx` | Cancelar · Comparar · Copiar · **Salvar**/**Criar** |

## Como validar

1. Suprimentos → Ordens de compra → abrir uma ordem em recebimento: rodapé com os quatro botões juntos à direita, na
   ordem Cancelar saldo · Voltar · Conferência física · Vincular nota, cada um com ícone; "Cancelar saldo" em vermelho.
2. Qualquer cadastro simples (ex.: novo Centro de custo): "Cancelar" e "Salvar" juntos à direita, com X e disquete;
   nada no canto esquerdo.
3. Nova Fazenda: "Etapa 1 de N" à esquerda; à direita "Voltar" (seta à esquerda) e "Próximo" (seta à direita); na
   última etapa, "Salvar" com disquete.
4. Novo Equipamento (Inventário), Curral de confinamento e o assistente da Pesagem rodoviária: mesmo rodapé de etapas,
   agora com o contador.
5. Excluir um registro em qualquer listagem: diálogo com "Cancelar" e "Excluir" (lixeira) juntos à direita.
6. Trocar o idioma para inglês e espanhol: os ícones de Salvar/Cancelar/Próximo continuam.
7. Testes: `npx vitest run src/components/ui/actionFooter.test.tsx` (mapa de ações, ícone pelo rótulo e pela palavra
   inicial nos 3 idiomas, modo legado, modo do login, ordem dos botões, `StepFooter`); `npx tsc --noEmit -p .` sem saída.
8. Qualquer listagem → Filtros: "Limpar todos os filtros" e "Aplicar filtro" com ícone, juntos à direita.
9. Suprimentos → Cotações → abrir uma cotação aberta: rodapé "Cancelar cotação" (vermelho, à esquerda do grupo) ·
   "Voltar" · "Finalizar e gerar ordens"; no diálogo de finalizar, "Ver itens" e "Usar a sugestão…" com ícone.
10. Suprimentos → Solicitações → abrir uma solicitação: todos os botões do rodapé com ícone, "Salvar" na ponta direita.
11. Um relatório (ex.: Relatórios → Financeiro → Contas a pagar) e um dashboard: os botões continuam como antes (ícone
    à direita do rótulo, "Cancelar"/"Aplicar filtro" sem ícone). Ao sair para outra tela, os ícones voltam.
12. Trocar o idioma para inglês e espanhol e abrir um detalhe (ex.: uma Requisição): "Back"/"Volver" com seta.
13. Cadastros → Produtos → abrir "Milho em grão": cabeçalho sem botões; no rodapé, à direita, Desativar (vermelho) ·
    Duplicar · Editar. Em Editar: Cancelar · Salvar no rodapé. Mesmo padrão na ficha de um Fornecedor e na NF-e
    (Conferir e emitir na ponta direita). `npx vitest run src/components/ui/RecordHeader.test.tsx`.

## A fazer

- [x] (front) Ícone nos botões de rótulo próprio — feito em 08/12/2026 pela detecção por rótulo e por `action`.
- [x] (front) Cotação e Solicitação: ordem perigo → principal e `action` — feito em 08/12/2026.
- [x] (front) Diálogos: padrão garantido pelo componente central (`Dialog.Footer` no tema) — feito em 08/12/2026.
- [ ] (front) Trocar o `icon` legado (`react-icons`, cerca de 400 usos fora de Relatórios e Dashboards) por
      `action`/`iconName`, tela a tela. Hoje ele aparece à esquerda, com desenho de outra biblioteca.
- [ ] (front) Rótulo novo que não começa por uma palavra conhecida fica sem ícone: acrescentar a palavra em
      `languageActionWords.ts` (3 idiomas) ou dar `action` na tela. Sem ícone hoje, de propósito ou por falta de ação
      óbvia: "Entrar no sistema" e "Processando…" (cadastro inicial), "Em breve" (login).
- [ ] (front) Cerca de 120 botões recebem o rótulo por propriedade ou montado em tempo de execução (ex.: confirmar de
      diálogos genéricos): o ícone sai pelo rótulo quando ele começa por uma palavra conhecida; conferir visualmente
      os que sobrarem sem ícone.
- [ ] (front) Dois diálogos do Mapa do confinamento (`FeedlotCorralBatchesDialog`, `FeedlotStreetDialog`) ainda passam
      `space-between` direto ao `Dialog.Footer`; levar para o padrão.
- [ ] (front) Telas fora de `/relatorios` e `/dashboards` que reaproveitam peças desses módulos (ex.: relatório
      consolidado da conciliação, relatório de DF-e, painel do orçamento) seguem o padrão novo (ícone à esquerda).

**Pendências de decisão**

- ~~Telas públicas de login entram no padrão ou ficam como exceção?~~ — Decidido em 08/12/2026: ficam como estão.
- ~~Painel de notificações: mantém os links nas duas pontas?~~ — Decidido em 08/12/2026: fica como está.
- "Fechar" e "Cancelar" usam o mesmo ícone (X). Quer ícones diferentes?
- Solicitação com "Aceitar e cotar" e "Salvar" ao mesmo tempo: os dois aparecem em verde, com "Salvar" na ponta
  direita. Qual deles é o principal nessa situação?
- `/home` (Painel de Controle) usa a tela de Dashboards e por isso ficou no modo legado. Confirma?

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 08/12/2026 | (este commit) | Criação: padrão único de rodapé e botões de ação; kit (`FormContainer`, `ActionFooter`, `StepFooter`, `Button`, mapa `actionIcons`), 3 assistentes migrados, 12 fichas com a ação de perigo reordenada, 4 rodapés manuais corrigidos |
| 08/12/2026 | (este commit) | Segunda rodada: ícone pelo rótulo (palavra inicial, PT/EN/ES), 42 ações e 15 papéis novos, Cotação e Solicitação no padrão, rodapé de diálogo pelo tema, login e notificações mantidos, modo legado em Relatórios e Dashboards pela rota |
| 08/12/2026 | (a commitar) | Terceira rodada (correção do dono): ações das fichas saem do cabeçalho para o rodapé (`ActionFooter`); `RecordHeader` sem a prop `actions`; 11 fichas migradas, "Voltar" pelo X |
