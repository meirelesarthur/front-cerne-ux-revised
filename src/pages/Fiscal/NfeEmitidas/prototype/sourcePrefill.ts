// src/pages/Fiscal/NfeEmitidas/prototype/sourcePrefill.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial) — regra PURA das 4 origens da NF-e (Venda, Venda de animais, Baixa de
// estoque e Pesagem). A tela de origem navega para a nota nova com o rascunho dela no `location.state`; aqui ele vira
// o começo do rascunho da nota:
//   - Venda: cliente, forma de pagamento, itens e parcelas, com a Operação do Pedido só como sugestão;
//   - Venda de animais: cliente, guia e itens;  - Baixa: itens (o destinatário é escolhido na nota);
//   - Pesagem: pesos e o item com o peso líquido (o valor unitário é digitado na nota).
// Frete, ICMS e outros valores do topo da Venda não são levados. A origem que já gerou financeiro trava o da nota.
// -----------------------------------------------------------------------------

import type { NfeInstallment } from '@/utils/nfeFinancialEffect';

import type { ModuleWeighingNfePrefill } from '@/@types/v2/ModuleWeighing/module-weighing';
import type { MovementSaleNfeHandoffPayload } from '@/@types/v2/MovementSales';
import type { SaleNfeDraft } from '@/@types/v2/Sales';
import type { StockWriteoffNfeDraft } from '@/@types/v2/StockWriteoffs';

import type {
  NfeDraft,
  NfeDraftItem,
  NfeSourceKind,
  NfeSourceRef,
} from '@/pages/Fiscal/prototype/nfeService';

export interface NoteSourceOperation {
  uuid: string;
  label: string;
}

/** O que a origem entrega à nota nova. */
export interface NoteSourcePrefill {
  source: NfeSourceRef;
  /** Campos do rascunho que a origem conhece. */
  draft: Partial<NfeDraft>;
  items: Omit<NfeDraftItem, 'key'>[];
  installments: NfeInstallment[];
  /** Grupo de intenção sugerido: só vai para a frente da lista. */
  suggestedGroup: string | null;
  /** Operação do Pedido: pré-seleciona uma vez e nunca trava. */
  suggestedOperation: NoteSourceOperation | null;
  operationConflict: boolean;
  operationChoices: NoteSourceOperation[];
  operationWarning: string | null;
  hasServiceItems: boolean;
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

const round4 = (value: number) => Math.round(value * 10000) / 10000;

const emptyPrefill = (source: NfeSourceRef): NoteSourcePrefill => ({
  source,
  draft: {},
  items: [],
  installments: [],
  suggestedGroup: null,
  suggestedOperation: null,
  operationConflict: false,
  operationChoices: [],
  operationWarning: null,
  hasServiceItems: false,
});

const sourceItem = (
  productUuid: string | null | undefined,
  quantity: unknown,
  unitPrice: unknown
): Omit<NfeDraftItem, 'key'>[] =>
  productUuid
    ? [
        {
          product_uuid: productUuid,
          quantity: toNumber(quantity) ?? 0,
          unit_price: toNumber(unitPrice) ?? 0,
          overrides: {},
        },
      ]
    : [];

/** Venda. O desconto do item entra no valor unitário (a nota do protótipo não tem campo de desconto). */
export function saleToNote(draft: SaleNfeDraft): NoteSourcePrefill {
  const option = (operation: NonNullable<SaleNfeDraft['operation']>): NoteSourceOperation => ({
    uuid: operation.uuid,
    label: `${operation.code} - ${operation.description}`,
  });
  return {
    ...emptyPrefill({
      kind: 'sale',
      uuid: draft.sale.uuid,
      code: draft.sale.code ?? null,
      financial_locked: !!draft.financial_blocked,
    }),
    draft: {
      recipient_uuid: draft.client?.uuid ?? null,
      payment_type: draft.type_payment ?? null,
    },
    items: draft.items.flatMap((item) => {
      const quantity = toNumber(item.quantity) ?? 0;
      const price = toNumber(item.amount) ?? 0;
      const discount = toNumber(item.discount) ?? 0;
      return sourceItem(
        item.product?.uuid,
        quantity,
        discount > 0 && quantity > 0 ? round4(price - discount / quantity) : price
      );
    }),
    installments: (draft.financial_installments ?? []).map((installment) => ({
      due_date: installment.due_date,
      value: Number(installment.value) || 0,
    })),
    suggestedGroup: draft.suggested_intent_group ?? null,
    // Com Operações diferentes nos itens não há sugestão, só os atalhos.
    suggestedOperation:
      draft.operation && !draft.operation_conflict ? option(draft.operation) : null,
    operationConflict: !!draft.operation_conflict,
    operationChoices: draft.operation_conflict ? (draft.operations ?? []).map(option) : [],
    operationWarning: draft.operation_warning ?? null,
    hasServiceItems: !!draft.has_service_items,
  };
}

/** Venda de animais; `null` quando o rascunho não traz o uuid da venda. */
export function movementSaleToNote(
  draft: MovementSaleNfeHandoffPayload,
  code: string | null
): NoteSourcePrefill | null {
  if (!draft.model_uuid) return null;
  return {
    ...emptyPrefill({
      kind: 'movement_sale',
      uuid: draft.model_uuid,
      code,
      financial_locked: !!(draft.financial_blocked ?? draft.block_financial),
    }),
    draft: {
      recipient_uuid: draft.client?.uuid ?? draft.client_uuid ?? null,
      type_guide: draft.type_guide ?? null,
      uf_guide: draft.uf_guide ?? null,
      number_guide: draft.number_guide ?? draft.guide_number ?? null,
      gta: draft.gta ?? null,
    },
    items: draft.items.flatMap((item) => sourceItem(item.product_uuid, item.quantity, item.amount)),
    suggestedGroup: draft.suggested_intent_group ?? null,
  };
}

/** Baixa de estoque. */
export function stockWriteoffToNote(
  draft: StockWriteoffNfeDraft,
  uuid: string,
  code: string | null
): NoteSourcePrefill {
  return {
    ...emptyPrefill({ kind: 'stock_writeoff', uuid, code, financial_locked: false }),
    items: draft.items.flatMap((item) =>
      sourceItem(item.product_uuid, item.quantity, item.unit_value)
    ),
  };
}

/** Pesagem. */
export function moduleWeighingToNote(
  draft: ModuleWeighingNfePrefill,
  code: string | null
): NoteSourcePrefill {
  return {
    ...emptyPrefill({
      kind: 'module_weighing',
      uuid: draft.module_weighing_uuid,
      code,
      financial_locked: false,
    }),
    draft: {
      gross_weight: toNumber(draft.gross_weight),
      net_weight: toNumber(draft.net_weight),
    },
    items: (draft.items ?? []).flatMap((item) =>
      sourceItem(item.product_uuid, item.quantity, item.amount)
    ),
  };
}

/** O que as telas de origem mandam no `location.state`. */
interface SourceState {
  saleHandoff?: SaleNfeDraft | null;
  movementSaleHandoff?: MovementSaleNfeHandoffPayload | null;
  moduleWeighingNfePrefill?: ModuleWeighingNfePrefill | null;
  /** A Baixa manda só o uuid; a nota busca o rascunho dela. */
  stockWriteoffUuidForNfe?: string | null;
  /** Código da origem, quando a tela o conhece. */
  sourceCode?: string | null;
}

const stateOf = (state: unknown): SourceState =>
  state && typeof state === 'object' ? (state as SourceState) : {};

/** Lê o repasse da origem (menos o da Baixa, que ainda precisa do rascunho). Estado sem origem = `null`. */
export function readNoteSource(state: unknown): NoteSourcePrefill | null {
  const { saleHandoff, movementSaleHandoff, moduleWeighingNfePrefill, sourceCode } = stateOf(state);
  if (saleHandoff?.sale?.uuid && Array.isArray(saleHandoff.items)) return saleToNote(saleHandoff);
  if (movementSaleHandoff && Array.isArray(movementSaleHandoff.items))
    return movementSaleToNote(movementSaleHandoff, sourceCode ?? null);
  if (moduleWeighingNfePrefill?.module_weighing_uuid)
    return moduleWeighingToNote(moduleWeighingNfePrefill, sourceCode ?? null);
  return null;
}

/** A Baixa de estoque que abriu a nota. */
export function readStockWriteoffSource(
  state: unknown
): { uuid: string; code: string | null } | null {
  const { stockWriteoffUuidForNfe, sourceCode } = stateOf(state);
  return stockWriteoffUuidForNfe
    ? { uuid: stockWriteoffUuidForNfe, code: sourceCode ?? null }
    : null;
}

/** Põe o que a origem trouxe sobre o rascunho vazio; `newKey` dá a chave de cada item. */
export function applyNoteSource(
  draft: NfeDraft,
  prefill: NoteSourcePrefill,
  newKey: () => string
): NfeDraft {
  return {
    ...draft,
    ...prefill.draft,
    source: prefill.source,
    items: prefill.items.map((item) => ({ ...item, key: newKey() })),
    financial: {
      ...draft.financial,
      installments:
        prefill.installments.length && !prefill.source.financial_locked
          ? prefill.installments
          : null,
    },
  };
}

const SOURCE_PATHS: Record<NfeSourceKind, (uuid: string) => string> = {
  sale: (uuid) => `/operacional/vendas/${uuid}/detalhe`,
  movement_sale: (uuid) => `/operacional/venda-animais/${uuid}`,
  stock_writeoff: (uuid) => `/administrativo/baixa-estoque/${uuid}`,
  module_weighing: (uuid) => `/operacional/pesagem-rodoviaria/${uuid}`,
};

/** Tela da origem. */
export const noteSourcePath = (source: Pick<NfeSourceRef, 'kind' | 'uuid'>): string =>
  SOURCE_PATHS[source.kind](source.uuid);

/** "Venda nº 000001", ou só "Venda" sem o código. */
export function noteSourceLabel(
  source: Pick<NfeSourceRef, 'kind' | 'code'>,
  texts: { labels: Record<NfeSourceKind, string>; labelsNoCode: Record<NfeSourceKind, string> }
): string {
  return source.code
    ? texts.labels[source.kind].replace('{code}', source.code)
    : texts.labelsNoCode[source.kind];
}

/** "Transporte e guia" aparece na nota de Venda de animais ou de Pesagem, ou quando já há algum desses dados. */
export function showsTransportGuide(draft: NfeDraft): boolean {
  if (draft.source?.kind === 'movement_sale' || draft.source?.kind === 'module_weighing')
    return true;
  return [
    draft.gross_weight,
    draft.net_weight,
    draft.gta,
    draft.type_guide,
    draft.uf_guide,
    draft.number_guide,
    draft.serie_guide,
  ].some((value) => value !== null && value !== undefined && String(value).trim() !== '');
}

/** Põe o grupo sugerido na frente do seletor; a Operação continua escolhida pela pessoa. */
export function prioritizeGroup<T extends { key: string }>(
  groups: T[],
  suggested: string | null
): T[] {
  const index = suggested ? groups.findIndex((group) => group.key === suggested) : -1;
  if (index <= 0) return groups;
  return [groups[index], ...groups.slice(0, index), ...groups.slice(index + 1)];
}
