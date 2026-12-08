# Componentes do kit alinhados ao DS (porte fiel)

Fonte de verdade visual: `C:\Users\Arthur\Downloads\GB-CERNE\04.Code\cerne\src\components\ui\`.
Regra do projeto: **tudo é componente** — a tela só importa e compõe; nunca copia, nunca estiliza por cima.
Quando o DS muda, o componente do front muda **uma vez** e todas as telas herdam.

Convenções do porte:
- O componente vive em `src/components/ui/` (ou o equivalente central já existente) e expõe por props o que o DS expõe.
- Texto vem por props (i18n via `languageGB`, caminho completo) — componente não tem string própria.
- Substituir cópias locais por import do kit (ex.: `StepHeading` local → `StepHeader`).
- Escala de fontes do front ≠ nomes do DS (ver `alinhamento-ds.md`, T2): usar tokens do front ou px explícito.

| Componente DS | Front | Status | Consumidores | Observações |
|---|---|---|---|---|
| Stepper | `ui/steps.tsx` | **portado** | Fazendas, Pessoas, Pesagem Rodoviária | pontos 12/16px sem número (número só com `indicatorSize`), concluída preenchida, linha 2px alinhada ao centro do ponto |
| StepHeader | `ui/StepHeader.tsx` | **portado (novo)** | Fazendas, Pessoas (`StepHeading` agora re-exporta) | título 24px bold centralizado + subtítulo |
| StepFooter | `ui/StepFooter.tsx` | **portado (novo)** | Fazendas, Pessoas | "Etapa X de N" à esquerda; Voltar (secundário) + Próximo (primário) com 190px; `FarmFormShell` removido |
| Pagination | `components/Pagination.tsx` | **portado** | todas as grids (via `Table`) | botões 34px com raio md, contorno neutro, página atual brand600; lógica 1-based mantida; `PageButton` único |
| Modal | `components/CustomDialog.tsx` | **portado** | 43 modais | raio 20, sombra `modal`, contorno 1px, overlay rgba(0,0,0,.45), header/footer 16×20, título 16px semibold, larguras sm 400 / md 520 / lg 640 |
| ConfirmDialog | `components/DeleteConfirmDialog.tsx` | **portado** | ~270 telas | ícone 40px à esquerda + título/mensagem; Cancelar `ghost`, Excluir `destructive`; sempre com ícone de tom; `colorPalette` deprecada |
| Button destructive | `styles/recipes/button.ts` | **portado** | 5 usos diretos + diálogos | DS: fundo branco, texto red700, contorno red100 (antes: vermelho sólido) |
| Breadcrumb | `ui/BreadcrumbTrail.tsx` (novo) | **portado** | Topbar (`Header`) | separador "/", ancestrais secundários, atual primário; `components/Breadcrumb.tsx` (legado, `string[]`) permanece para as telas antigas |
| ToggleSwitch | `ui/switch.tsx` | **portado** | 43 arquivos | trilho 42×22, bolinha 18, off neutro200 / on green600, rótulo 13px medium |
| Badge | `ui/Badge.tsx` (novo) | **portado** | Fazendas (referência) | pílula 4×10, 12px medium, variantes success/danger/warning/neutral/info/purple/cyan por token. **~328 `<Badge colorPalette>` do Chakra em 221 arquivos ainda não migrados** |
| Icon (HugeIcons) | `ui/Icon.tsx` + `design/icons.ts` (registry do DS) | **portado (novo)** | NavRail, SecondaryNav, Header, Home | papéis (`dashboard`, `cattle`, `wallet`…) em vez de import de biblioteca; traço 1.5; tamanhos xs13/sm15/md17/lg20/xl26. Papel `menu` acrescentado ao registry |
| Sidebar/NavRail (nível 1) | `Layout/NavRail.tsx` | **portado** | todas as telas | ícones HugeIcons (15px, 16px colapsado), chevrons 13px |
| SecondaryNav (nível 2) | `Layout/SecondaryNav.tsx` | **portado** | todas as telas | ícones por item/grupo/filho (14/13px), favorito preenchido, chevrons 10-11px |
| Árvore de navegação | `config/v2/navigationTree.ts` | **convertida** | menu, Home, busca | 407 ícones Lucide → papéis do DS (por `id` do `menuData` do DS; 28 por tabela de fallback) |
| ReconciliationWorkspace / Summary / Row / DetailPanel | `ui/Reconciliation*.tsx` (novos) | **evolução do DS** | Conciliação OFX | mestre–detalhe com resumo em R$, linha com ação rápida e painel de situação; o `ReconciliationWorkspace` do DS era só 2 colunas |
| QueueTabs | `ui/QueueTabs.tsx` (novo) | novo | Conciliação OFX | abas de fila com contador |
| ProgressRing | `ui/ProgressRing.tsx` (novo) | novo | Conciliação OFX | anel 0–100 em CSS |
| FormSurface | `ui/FormSurface.tsx` (novo) | novo | 3 formulários da Conciliação | mesmo formulário como modal (`dialog`) ou painel inline (`panel`) |
| SegmentedControl | `ui/SegmentedControl.tsx` (novo) | novo | Conciliação OFX | 2–4 opções exclusivas |
| RemainingBalance | `ui/RemainingBalance.tsx` (novo) | novo | `MovementAllocationEditor` (todas as telas com rateio) | saldo ao vivo: faltam/passou/fechou |
| ConfidenceMeter | `ui/ConfidenceMeter.tsx` (novo) | novo | Conciliação OFX | % + barra + faixa (alta ≥90 · média 60–89 · baixa <60) |
| MatchCandidateCard | `ui/MatchCandidateCard.tsx` (novo) | novo | Conciliação OFX | candidato com motivos (✓/≈), medidor e seleção por rádio |
| BulkActionBar | `ui/BulkActionBar.tsx` (novo) | **portado do DS** | Conciliação OFX | contagem + ações em lote (há cópias locais em Animais/XML a migrar) |
| Button (secondary) | `styles/recipes/button.ts` | parcial | todo o app | borda neutra 1.5px com props separadas (o shorthand `border` descartava a cor); raio 8; `sm` 34px |
| FormPageHeader (subtítulo) | `Layout/FormContainer.tsx` | parcial | wizards passam `subtitle` | |
| Input | `styles/recipes/input.ts` | parcial | todo o app | raio 8, glow de foco |
| PageCard | `ui/PageCard.tsx` | parcial | 17 telas | sombra `cardShadow` |
| RecordHeader | `ui/RecordHeader.tsx` (novo, 07/12/2026) | novo (portável) | Fichas do protótipo fiscal: Produto, Operação, Emissor, Exceção fiscal, Mensagem da nota, NF-e, Nota de entrada, Devolução e Perfil | cabeçalho de ficha com abas ~~fixo (`position: sticky`)~~ (substituída em 07/12/2026, decisão do dono: o cabeçalho rola com a página; `sticky` existe, desligado por padrão, e nenhuma ficha o liga), fundo `cardBG`, linha `semanticNeutral.200`: ~~linha pequena (código), título com a situação ao lado, resumo em pares rótulo/valor~~ (substituída em 08/12/2026, decisão do dono) **uma linha só**: código e nome, depois o resumo (grupo, tipo, unidade…) separado por divisórias e, à direita, o `aside` (completude, última alteração)~~ e as ações~~ (substituída em 08/12/2026, decisão do dono: a prop `actions` saiu; as ações da ficha ficam no rodapé, `ActionFooter` no `footer` do `FormContainer` ou no rodapé do diálogo); em tela estreita quebra, com o grupo da direita alinhado à direita; as abas embaixo (`children`). Mesmo cabeçalho no detalhe, na edição e na criação. Ver [produtos.md](funcionalidades/produtos.md) |
| RecordTabList | `ui/RecordTabList.tsx` (novo, 07/12/2026) | novo (portável) | As mesmas fichas do `RecordHeader` | `Tabs.List` (variante outline, a do detalhe do Emissor) com contador de erros por aba (pílula `feedBack.error`/`feedBack.errorMain`, leitura pelo `errorLabel`); usar dentro de `Tabs.Root` |
| EntryTable | `ui/EntryTable.tsx` (novo, 08/12/2026) | novo (portável) | Ficha do produto (aba Unidades e embalagens, embalagens) | cadastro em linha + tabela que acumula (padrão das Alçadas de compra): campos em cima (`fields`) com Adicionar; editar devolve a linha aos campos (Salvar alteração + Cancelar, marca "Em edição"); remover; coluna de ações com `IconButtonTable`; `SimpleTable` embaixo; vazio tracejado; `readOnly` = só a tabela; `actionsPlacement` `inline` (ao lado, poucos campos) ou `below` (embaixo, grade de vários campos). Aceita controle na própria linha numa célula (ex.: `Switch` da situação, que muda o valor sem abrir a edição; em leitura, a tela troca por `StatusTag`). Apresentacional: a tela guarda o rascunho e valida. As Alçadas (`ApprovalRuleLevels.tsx`) ainda não usam a peça (junção de nível repetido, faixa aberta e avisos por aprovador próprios); migrar quando for revisitar. Ver [produtos.md](funcionalidades/produtos.md) |
| DetailGrid / ViewField (variante `field`) | `Form/DetailGrid.tsx`, `Form/ViewField.tsx` (aditivo, 08/12/2026) | parcial | Aba Fiscal do detalhe da ficha do produto (`ProductFiscalSummary` com `compact`) | `variant="field"`: campo de leitura na altura do formulário — rótulo normal acima, caixa de 38px com contorno 1.5px e fundo do campo desabilitado, valor em uma linha com reticências e o texto inteiro no tooltip; `aside` por item (ex.: `ValueOrigin`) à direita do rótulo. Padrão `card` sem mudança |
| PlannedValueField | `ui/PlannedValueField.tsx` (novo, 07/12/2026) | novo | Visualização do Apontamento | previsto só leitura + etiqueta da diferença (`Badge`: acima danger, abaixo success, igual neutral); dica no rótulo |
| LocationField | `ui/LocationField.tsx` (novo, 07/12/2026) | novo | Visualização do Apontamento (aba Execução) | coordenadas só leitura + link "Ver no mapa" (OpenStreetMap, outra aba) |
| ActionFooter | `ui/ActionFooter.tsx` (novo, 08/12/2026) | novo (portável) | `StepFooter`; ficha do Aprovador; qualquer rodapé com informação à esquerda | rodapé e barra de ações padrão: `info` à esquerda (contador, resumo, aviso), botões **juntos à direita** com espaço fixo de 8px (`FOOTER_ACTIONS_GAP`). Ver "Padrão de rodapé e botões de ação" abaixo |
| StepFooter | `ui/StepFooter.tsx` (08/12/2026: montado sobre `ActionFooter`) | fiel | Fazenda, Pessoa, Produto, Safra, Implantação fiscal, Equipamento, Curral de confinamento, Pesagem rodoviária | "Etapa X de N" à esquerda; Voltar e Próximo/Salvar juntos à direita, com ícone pelo mapa central (seta do "Próximo" à direita). Novos: `backAction`/`nextAction`, `nextFormId` (o principal envia um `<form>`) e `stepCounterLabel()` com o texto genérico `defaltStrings.stepCounter` |
| Button (ícone por ação) | `components/Button.tsx` + `design/actionIcons.ts` (08/12/2026) | novo (portável) | todo o app | `action` (ícone e posição pelo mapa central), `iconName` (papel de `design/icons.ts`), `iconPosition`; o rótulo resolve a ação sozinho (genérico de `defaltStrings` ou palavra que abre o rótulo, `defaltStrings.actionWords`, PT/EN/ES — `design/actionLabels.ts`); `action="none"` desliga. O `icon` legado (`react-icons`) passou para a **esquerda** do rótulo |
| ButtonIconMode | `components/ButtonIconMode.tsx` (novo, 08/12/2026) | novo (portável) | `src/router` (Relatórios, Dashboards e `/home`; login) | modo do ícone dos botões por região: `ButtonLegacyIconProvider` mantém o botão como era (ícone legado à direita, nada automático) em Relatórios e Dashboards sem editar esses módulos; `ButtonIconModeProvider mode="basic"` nas telas públicas de login |
| RadioCardGroup | `ui/RadioCardGroup.tsx` (novo, 08/12/2026) | novo (portável) | Fluxo de compra (perfil) | cartões de escolha única empilhados, com corpo livre (ex.: `StepTrack`): "título · legenda", hint, etiqueta à direita; escolhido com borda verde; `radiogroup`/`radio`, Tab entra no escolhido, setas trocam, Espaço/Enter escolhem. Para grade de título/valor/descrição use `ChoiceCardGroup` |
| SettingsPanel / SettingsPanelCard | `ui/SettingsPanel.tsx` (novo, 08/12/2026) | novo (portável) | Fluxo de compra (fluxo e Aprovação) | caixa cinza de área em tela de parametrização (token `settingsPanelBG`, claro e escuro), título + hint + subtítulo; `SettingsPanelCard` é o cartão branco por dentro |
| Rodapé de diálogo (tema) | `styles/recipes/dialog.ts` (novo, 08/12/2026) | novo (portável) | todo `Dialog.Footer` | botões juntos à direita, 8px, com quebra de linha — o padrão vale para os diálogos sem conferir um a um |

## Padrão de rodapé e botões de ação (decisão do dono, 08/12/2026)

Regra única para rodapé de formulário, barra de ações de ficha, painel lateral e diálogo. Detalhe e lista de telas em
[rodape-e-botoes-de-acao.md](funcionalidades/rodape-e-botoes-de-acao.md).

1. **Botões juntos à direita, nunca espalhados pela largura.** Ordem da esquerda para a direita: ação de perigo
   (`outline_danger`: "Excluir", "Cancelar saldo") · terciárias ("Voltar", "Cancelar") · secundárias (contorno) · a ação
   **principal** (verde) por último. Espaço fixo de 8px; nada esticado (`flex="1"`) nem `space-between` entre botões.
2. **Com etapas:** "Etapa X de N" à esquerda e os botões à direita — sempre pelo `StepFooter`, nunca montado à mão.
3. **Todo botão de ação tem ícone**, escolhido pelo mapa central `src/design/actionIcons.ts` (ação → ícone). A tela escreve
   `<Button action="link-invoice" />`; não importa biblioteca de ícone. Ícone à esquerda; só "Próximo"/"Continuar" levam a
   seta à direita. Na maioria das telas nem `action` é preciso: o rótulo que começa por uma ação conhecida ("Gerar…",
   "Exportar…", "Voltar para…", "Back…", "Volver…") já resolve o ícone (80 ações no mapa; palavras por idioma em
   `languageActionWords.ts`).
4. **Onde a regra mora:** slot `footer` do `FormContainer` (alinha à direita com 8px), `ActionFooter` (quando há algo à
   esquerda), `StepFooter` (etapas), `CustomDialog`, `SidePanel` e `Dialog.Footer` pelo tema (rodapé à direita, 8px),
   `BulkActionBar` (contagem à esquerda, ações à direita). **Fichas (08/12/2026):** as ações ficam no rodapé fixo,
   nunca no cabeçalho (`RecordHeader` não tem ações); "Voltar" é o X do `FormContainer`.
5. `space-between` continua certo para **título × ações** de um cabeçalho, **rótulo × valor** de uma linha e
   **contador × botões** — o erro é só usá-lo para distribuir botões.
6. **Exceções decididas:** login e painel de notificações ficam como estão; Relatórios e Dashboards rodam no modo
   legado do botão (ícone antigo à direita), aplicado na rota.

## Próximos (ordem sugerida)
Tag · IconButton · DropdownMenu · Tabs · Tooltip · Avatar · FilterDrawer · DataTable/ListToolbar/PageHeader · EmptyState/Skeleton · TypedConfirmDialog · TreeView · migração em massa dos `<Badge colorPalette>`.

## Ícones — o que ainda usa outras bibliotecas
`lucide-react` e `react-icons` seguem em ~100 telas fora do shell (EmptyState, QueryErrorState, AccountMenu, Compras/Cotações…). Migrar por tela junto com o lote de padrões de listagem; regra do DS: nenhuma tela importa biblioteca de ícone.
