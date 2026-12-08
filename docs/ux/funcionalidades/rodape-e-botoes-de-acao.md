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
- **Todo botão de ação tem ícone.** O ícone vem do mapa central `src/design/actionIcons.ts` (ação → ícone); a tela informa
  a ação (`<Button action="save" />`) e nunca escolhe desenho nem importa biblioteca de ícone. Ícone à esquerda do
  rótulo; só "Próximo" e "Continuar" levam a seta à direita.
- **Rótulo genérico já resolve:** "Salvar", "Cancelar", "Voltar", "Próximo", "Anterior", "Concluir", "Fechar",
  "Confirmar", "Continuar" e "Deletar" (textos de `languageGB.defaltStrings`, nos 3 idiomas) ganham o ícone sozinhos.
  Rótulo próprio da tela ("Vincular nota", "Conferência física") precisa de `action`.
- `space-between` continua certo em: título × ações de um cabeçalho, rótulo × valor de uma linha e contador × botões.
- ~~Rodapé do `FormContainer` com `space-between` ("Cancelar" no canto esquerdo e "Salvar" no canto direito)~~ —
  Substituída em 08/12/2026 pela regra acima.
- ~~Ícone do botão à direita do rótulo (prop `icon` legada)~~ — Substituída em 08/12/2026: ícone à esquerda.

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
7. Testes: `npx vitest run src/components/ui/actionFooter.test.tsx` (mapa de ações, ícone pelo rótulo, ordem dos botões,
   `StepFooter`); `npx tsc --noEmit -p .` sem saída.

## A fazer

- [ ] (front) Dar `action` aos botões de rodapé com rótulo próprio que ainda não têm ícone (ex.: "Gerar", "Exportar",
      "Apropriar", "Finalizar pedido", botões de detalhe em inglês e espanhol cujo texto não é o genérico).
- [ ] (front) Cotação e Solicitação (`QuotationEntityDetail`, `QuotationNewForm`, `CreateOrUpdateSolicitacao`): já herdam o
      alinhamento à direita; falta a ordem perigo → principal e o `action` de cada botão. Ficaram fora desta rodada porque
      outra frente está editando essas telas.
- [ ] (front) Trocar o `icon` legado (`react-icons`, cerca de 500 usos) por `action`/`iconName`, tela a tela.
- [ ] (front) Diálogos que usam `Dialog.Footer` direto (cerca de 100): conferir um a um a ordem Cancelar → principal e
      o `action` dos botões de rótulo próprio.

**Pendências de decisão**

- Telas públicas de login ("Esqueci a senha", "Nova senha", "Verificação em duas etapas") têm dois botões ocupando a
  largura do cartão, em estilo próprio. Entram no padrão (juntos à direita) ou ficam como exceção?
- Painel de notificações: "Limpar notificações" × "Marcar como lidas" são links nas duas pontas. Mantém?
- "Fechar" e "Cancelar" usam o mesmo ícone (X). Quer ícones diferentes?

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 08/12/2026 | (este commit) | Criação: padrão único de rodapé e botões de ação; kit (`FormContainer`, `ActionFooter`, `StepFooter`, `Button`, mapa `actionIcons`), 3 assistentes migrados, 12 fichas com a ação de perigo reordenada, 4 rodapés manuais corrigidos |
