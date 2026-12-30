// src/pages/Fiscal/prototype/receivedDocumentsService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — documentos recebidos (T-12,
// ESP-18) e nota de entrada por conferência (T-13, ESP-19). Só existe no simulador
// (`mocks/dev-api/handlers/receivedDocumentsDemo.ts`), com `FISCAL_PROTOTYPE`; nenhuma captura nem manifestação
// real. A conferência da nota é a MESMA regra pura na tela e no simulador (`entryInvoiceCheck.ts`, sobre o motor
// C-12 `conferEntryInvoice`); a Ordem continua a fonte única do saldo (`purchaseOrdersDemo.ts`).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ApportionmentLine } from '@/utils/apportionmentRules';
import type { ApportionmentShare, EntryInstallment } from '@/utils/entryInvoiceFinance';

import type { EntryTaxKey } from '@/@types/language/module-received-documents';
import type { Response } from '@/@types/response-api';

import type { EntryDecision } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderReceiving';
import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { PayableRef } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';

import type { EntrySource, ManualEntryInput, ManualEntryReason, ManualNoteItemInput } from './manualEntryRules';
import type { LaunchState, ManifestEvent, ManifestState, ReceivedKind, ReceivedView } from './receivedDocumentsRules';

export type { EntrySource, ManualEntryInput, ManualEntryReason } from './manualEntryRules';

export {
  ENTRY_INVOICE_ROUTE,
  entryInvoicePath,
  isLaunched,
  isPendingLaunch,
  type LaunchState,
  MANIFEST_BATCH_MAX,
  MANIFEST_EVENTS,
  MANIFEST_NEEDS_REASON,
  MANIFEST_REASON_MAX,
  MANIFEST_REASON_MIN,
  type ManifestEvent,
  type ManifestState,
  RECEIVED_DOCUMENTS_ROUTE,
  RECEIVED_PER_PAGE,
  RECEIVED_VIEWS,
  type ReceivedKind,
  type ReceivedView,
  viewIncludes,
} from './receivedDocumentsRules';

const BASE = '/prototype/received-documents';

export const receivedDocumentsQueryKey = {
  list: 'prototype-received-documents',
  filters: 'prototype-received-documents-filters',
  options: 'prototype-received-documents-options',
  detail: 'prototype-received-document',
  shares: 'prototype-received-document-shares',
} as const;

export interface ReceivedSupplier {
  /** `null` = fornecedor fora do cadastro (XML de quem ainda não é fornecedor). */
  uuid: string | null;
  name: string;
  document: string;
}

/** O emissor da fazenda que recebeu o documento (destinatário): uma fazenda pode ter vários (04/12/2026). */
export interface ReceivedIssuer {
  uuid: string;
  name: string;
  document: string;
  ie: string | null;
}

export interface ReceivedDocumentRow {
  uuid: string;
  kind: ReceivedKind;
  number: string;
  series: string | null;
  access_key: string | null;
  supplier: ReceivedSupplier;
  farm: { uuid: string; name: string } | null;
  issuer: ReceivedIssuer | null;
  issued_at: string;
  value: number;
  /** `null` = o tipo não recebe manifestação (NFS-e). */
  manifest: ManifestState | null;
  launch: LaunchState;
  /** Sugerida pelo casamento, escolhida no rascunho (29/12/2026) ou já vinculada. */
  order: { uuid: string; code: string; relation: 'suggested' | 'linked' | 'chosen' } | null;
  /**
   * Onda F8 (ESP-16): a nota lançada oferece "Devolver" (NF-e lançada, não cancelada, com Operação que tem
   * devolução). O saldo de cada item é conferido na própria devolução.
   */
  returnable?: boolean;
  /** 07/12/2026: de onde veio o documento (ausente = XML). O digitado não tem XML nem manifestação. */
  source?: EntrySource;
  /** O motivo da nota digitada, para a dica da etiqueta. */
  manual_reason?: ManualEntryReason | null;
  manual_reason_text?: string | null;
}

export interface ReceivedListFilter {
  view?: ReceivedView;
  kind?: ReceivedKind;
  /** Uuid do emissor (destinatário); como o filtro de emissor da lista de DF-e de hoje. */
  issuer?: string;
  search?: string;
}

/** 29/12/2026 (front oficial): emissor com a captura falhando, com a frase da falha. */
export interface CaptureFailingIssuer {
  uuid: string;
  name: string;
  last_failure_at: string | null;
  message: string | null;
}

export interface ReceivedCapture {
  last_at: string;
  failed_at: string | null;
  next_at: string | null;
  failing_issuers: CaptureFailingIssuer[];
}

export interface ReceivedList {
  /** Os documentos da visão (só a página pedida, quando há `page`). */
  rows: ReceivedDocumentRow[];
  /** Quantos documentos a visão tem ao todo. */
  total: number;
  pages: number;
  counts: Record<ReceivedView, number>;
  capture: ReceivedCapture;
  /** Os emissores do contratante, para o filtro. */
  issuers: ReceivedIssuer[];
}

export interface SavedReceivedFilter {
  uuid: string;
  name: string;
  filter: ReceivedListFilter;
}

// ---- nota de entrada ---------------------------------------------------------------------------------------------

export interface EntryDocItem {
  key: string;
  supplier_code: string;
  description: string;
  ncm: string | null;
  cfop: string | null;
  unit: string;
  quantity: number;
  unit_price: number;
  total: number;
  taxes: { icms: number; ipi: number; pis: number; cofins: number };
  /** 29/12/2026 (front oficial): o que o documento traz além dos quatro de cima (ausente = não traz). */
  extra_taxes?: Partial<Record<Exclude<EntryTaxKey, 'icms' | 'ipi' | 'pis' | 'cofins'>, number>>;
  /** Desconto do item (só na nota digitada). */
  discount?: number;
}

export interface EntryDocument {
  uuid: string;
  kind: ReceivedKind;
  number: string;
  series: string | null;
  access_key: string | null;
  supplier: ReceivedSupplier;
  farm: { uuid: string; name: string } | null;
  issued_at: string;
  value: number;
  manifest: ManifestState | null;
  items: EntryDocItem[];
  /** Duplicatas do documento (as parcelas quando não há ordem). */
  duplicates: EntryInstallment[];
  /** O emissor da fazenda que recebeu o documento (destinatário); vai no cabeçalho da ficha. */
  issuer?: ReceivedIssuer | null;
  /** 07/12/2026: XML (capturado ou enviado; ausente = XML) ou digitado ("Nota sem XML"), com o motivo. */
  source?: EntrySource;
  manual_reason?: ManualEntryReason | null;
  /** O texto do motivo "Outro". */
  manual_reason_text?: string | null;
  /** XML que chegou pela captura ou enviado pela tela (ausente = capturado). */
  uploaded?: boolean;
  /** Valores do documento fora dos itens (ausente = zero). */
  charges?: { freight?: number; insurance?: number; other?: number; discount?: number };
  /** 29/12/2026 (front oficial): o emissor da nota soma IBS/CBS/IS no total (vNFTot). */
  rtc_in_total?: boolean;
}

/** Linha da ordem como a nota lê (C-12 e C-17), com o rateio herdado. */
export interface EntryOrderLine {
  uuid: string;
  index: number;
  product: string;
  description: string;
  operation_uuid: string | null;
  operation: { uuid: string; name: string } | null;
  quantity: number;
  received_quantity: number;
  cancelled: boolean;
  unit_price: number;
  generates_financial?: boolean;
  /** A linha tem produto cadastrado (sem ele, o "produto" é a descrição da linha de serviço). */
  registered: boolean;
  apportionment: ApportionmentShare[];
  /** 29/12/2026 (front oficial): imposto previsto na Ordem para a quantidade pedida; `null` = sem cálculo. */
  taxes?: { ibs: number | null; cbs: number | null } | null;
}

export interface EntryOrderView {
  uuid: string;
  code: string;
  status: number;
  provider_uuid: string;
  provider_name: string;
  farm: { uuid: string; description: string };
  operation: { uuid: string; name: string } | null;
  cancelled: boolean;
  open: boolean;
  lines: EntryOrderLine[];
  installments: (EntryInstallment & { status?: 'open' | 'paid' })[];
  existing: { number: string; series: string }[];
  total: number;
}

/** Produto do item: cadastrado (`uuid`) ou a descrição de uma linha de serviço da ordem (`uuid` nulo). */
export interface EntryProductRef {
  uuid: string | null;
  name: string;
}

export interface EntryDraftItem {
  key: string;
  product: EntryProductRef | null;
  /**
   * Memória do fornecedor, descrição do documento com 90% ou mais de semelhança (04/12/2026, presunção 23), ou
   * escolhido por quem confere.
   */
  product_origin: 'memory' | 'description' | 'changed' | null;
  operation_uuid: string | null;
  /**
   * Da linha da ordem (Q-06), da memória do fornecedor, do CFOP do documento (onda F8: entrega futura e simples
   * remessa) ou escolhida por quem confere.
   */
  operation_origin: 'order' | 'memory' | 'cfop' | 'changed' | null;
  decision: EntryDecision | null;
  warehouse_uuid: string | null;
  /** Escolhido por quem confere; começa vazio (04/12/2026, presunção 20: saiu o padrão do produto). */
  warehouse_origin: 'changed' | null;
  /**
   * Onda F8 (ESP-20, regra 2): a entrega futura da simples remessa. `undefined` = a proposta (a mais antiga com saldo
   * do mesmo fornecedor e produto); com valor, a escolhida por quem confere.
   */
  future_delivery_uuid?: string | null;
  /**
   * 29/12/2026 (front oficial): o bem que nasce do item de patrimônio. Ausente = a descrição do produto e a última
   * família usada para ele (`EntryProductOption.last_asset_family_uuid`).
   */
  asset?: { description: string | null; family_uuid: string | null } | null;
}

export interface EntryApportionmentRow {
  category: { uuid: string; name: string } | null;
  cost_center: { uuid: string; name: string } | null;
  value: number;
  percent: number;
  origin: ApportionmentLine['origin'];
}

export interface EntryDraft {
  order_uuid: string | null;
  order_origin: 'suggested' | 'chosen' | null;
  items: EntryDraftItem[];
  /** `null` = herdadas (da ordem ou do documento), recalculadas com o valor. */
  installments: EntryInstallment[] | null;
  /** `null` = herdado (da ordem ou dos padrões); com valor = ajustado por quem confere. */
  apportionment: EntryApportionmentRow[] | null;
  apportionment_adjusted_by: { name: string; at: string } | null;
  /**
   * Safra da entrega futura, escolhida por quem confere, como na NF-e (decisão do dono, 04/12/2026, presunção 16;
   * substitui o cálculo pela data de emissão, PF8-7). Opcional; vai para a entrega futura aberta pela nota.
   */
  harvest?: string | null;
  /**
   * 29/12/2026: a correção dos itens da nota digitada (por chave do item), ainda não gravada no documento. Gravar o
   * rascunho ou confirmar leva para o documento.
   */
  manual_items?: Record<string, ManualNoteItemInput>;
}

export interface EntryMemoryHit {
  supplier_code: string;
  product: EntryProductRef;
  operation_uuid: string | null;
}

export interface EntryHistoryEntry {
  kind:
    | 'captured'
    | 'uploaded'
    | 'typed'
    | 'manifested'
    | 'draft'
    | 'launched'
    | 'linked'
    | 'memory_learned'
    | 'memory_corrected'
    | 'delivery_opened'
    | 'delivery_received';
  at: string;
  by: string;
  params: Record<string, string>;
}

export interface EntryLaunchRecord {
  at: string;
  by: string;
  state: 'launched' | 'linked';
  order: { uuid: string; code: string } | null;
  draft: EntryDraft;
  /** As ordens como estavam na conferência (o saldo de depois já inclui esta nota). */
  orders?: EntryOrderView[];
}

export interface EntryDocumentDetail {
  document: EntryDocument;
  launch: LaunchState;
  launch_record: EntryLaunchRecord | null;
  memory: EntryMemoryHit[];
  /** Ordens em aberto do fornecedor (e a vinculada, quando já lançada). */
  orders: EntryOrderView[];
  suggested_order_uuid: string | null;
  draft: EntryDraft | null;
  history: EntryHistoryEntry[];
  /**
   * Onda F7b (03/12/2026; ESP-19, aceite 6): o título a pagar que nasceu desta nota (um só). `null` enquanto a nota
   * não foi lançada.
   */
  payable?: PayableRef | null;
  /**
   * Onda F8 (ESP-20): as entregas futuras do fornecedor (em aberto, e a que esta nota abriu ou baixou), para a
   * conferência da simples remessa e o saldo (C-17).
   */
  future_deliveries?: EntryFutureDelivery[];
  /** Onda F8 (ESP-16): a nota lançada oferece "Devolver". */
  returnable?: boolean;
  /** 07/12/2026: a última alteração do documento (o último registro do histórico), para o cabeçalho da ficha. */
  updated_at?: string | null;
  updated_by?: string | null;
}

/** Entrega futura como a nota de entrada lê (ESP-20). */
export interface EntryFutureDelivery {
  uuid: string;
  label: string;
  document_uuid: string;
  supplier_uuid: string | null;
  issued_at: string;
  status: 'open' | 'concluded' | 'closed';
  items: { key: string; product: string; unit: string; purchased: number; received: number }[];
}

export interface EntryOperationOption {
  uuid: string;
  name: string;
  type_name: string;
  requires_order: boolean;
  generates_financial: boolean;
  moves_stock: boolean;
  item_kind: 'produto' | 'servico' | 'ambos';
  accepted_product_types: FiscalProductType[];
  /**
   * Onda F8 (ESP-20): o Tipo é entregue por outro (entrega futura: gera o título, não mexe no estoque e abre o
   * saldo) ou entrega outro (simples remessa: baixa o saldo e entra no estoque, sem título).
   */
  delivery?: 'future' | 'shipment' | null;
}

export interface EntryProductOption {
  uuid: string;
  name: string;
  product_type: FiscalProductType | null;
  warehouse: boolean;
  /** Armazém padrão do produto (o tipo de armazém, por fazenda). */
  warehouse_kind: 'insumos' | 'oficina' | null;
  /** 29/12/2026: a última família de bem usada para este produto (a sugestão do item de patrimônio). */
  last_asset_family_uuid?: string | null;
}

export interface EntryWarehouseOption {
  uuid: string;
  name: string;
  farm_uuid: string;
  kind: 'insumos' | 'oficina';
}

export interface EntryOptions {
  operations: EntryOperationOption[];
  products: EntryProductOption[];
  warehouses: EntryWarehouseOption[];
  /** Safras para a nota de entrega futura (presunção 16, 04/12/2026); as mesmas da NF-e. */
  harvests?: string[];
  /** 07/12/2026: fornecedores e unidades para a nota sem XML. */
  suppliers?: { uuid: string; name: string; document: string }[];
  units?: string[];
  /** 29/12/2026 (front oficial): famílias de bens, para o item de patrimônio. */
  asset_families?: { uuid: string; name: string }[];
}

export interface EntryAuthor {
  name: string;
}

// ---- chamadas ----------------------------------------------------------------------------------------------------

const userHeader = (author: EntryAuthor) => ({ headers: { 'X-Prototype-User': author.name || 'anon' } });

/** Sem `page`, todos os documentos da visão; com `page`, 20 por página. */
export async function listReceivedDocuments(filter: ReceivedListFilter & { page?: number }): Promise<ReceivedList> {
  const { data } = await api.V2.get<Response<ReceivedList>>(BASE, {
    view: filter.view,
    kind: filter.kind,
    issuer: filter.issuer || undefined,
    search: filter.search || undefined,
    page: filter.page,
  });
  return data.data;
}

export async function listSavedFilters(author: EntryAuthor): Promise<SavedReceivedFilter[]> {
  const { data } = await api.V2.get<Response<SavedReceivedFilter[]>>(`${BASE}/filters`, undefined, userHeader(author));
  return data.data;
}

export async function saveFilter(name: string, filter: ReceivedListFilter, author: EntryAuthor): Promise<SavedReceivedFilter> {
  const { data } = await api.V2.post<Response<SavedReceivedFilter>>(`${BASE}/filters`, { name, filter }, userHeader(author));
  return data.data;
}

export async function deleteSavedFilter(uuid: string, author: EntryAuthor): Promise<void> {
  await api.V2.delete(`${BASE}/filters/${uuid}`, userHeader(author));
}

export async function manifestDocuments(
  uuids: string[],
  event: ManifestEvent,
  reason: string | null,
  author: EntryAuthor
): Promise<{ count: number }> {
  const { data } = await api.V2.post<Response<{ count: number }>>(`${BASE}/manifest`, { uuids, event, reason, author });
  return data.data;
}

export async function uploadDocumentXml(fileName: string, xml: string, author: EntryAuthor): Promise<ReceivedDocumentRow> {
  const { data } = await api.V2.post<Response<ReceivedDocumentRow>>(`${BASE}/upload`, { file_name: fileName, xml, author });
  return data.data;
}

/** 07/12/2026: cria o documento digitado ("Nota sem XML"), com o motivo; ele entra na fila a lançar. */
export async function createManualDocument(input: ManualEntryInput, author: EntryAuthor): Promise<ReceivedDocumentRow> {
  const { data } = await api.V2.post<Response<ReceivedDocumentRow>>(`${BASE}/manual`, { ...input, author });
  return data.data;
}

/** 29/12/2026 (front oficial): exclui a nota digitada que ainda não foi lançada. */
export async function deleteManualDocument(uuid: string): Promise<void> {
  await api.V2.delete(`${BASE}/${uuid}`);
}

/**
 * 29/12/2026 (front oficial): os itens da nota digitada, até confirmar. Incluir e remover gravam na hora; a correção
 * dos campos vai com o rascunho ou com a confirmação (`EntryDraft.manual_items`).
 */
export async function addManualItem(uuid: string, item: ManualNoteItemInput): Promise<EntryDocumentDetail> {
  const { data } = await api.V2.post<Response<EntryDocumentDetail>>(`${BASE}/${uuid}/items`, { item });
  return data.data;
}

export async function removeManualItem(uuid: string, key: string): Promise<EntryDocumentDetail> {
  const { data } = await api.V2.delete(`${BASE}/${uuid}/items/${encodeURIComponent(key)}`);
  return (data as Response<EntryDocumentDetail>).data;
}

/** 29/12/2026 (front oficial): o DANFE (ou DANFSe) do documento, em PDF. */
export async function getDocumentDanfe(uuid: string): Promise<{ file_name: string; pdf: string }> {
  const { data } = await api.V2.get<Response<{ file_name: string; pdf: string }>>(`${BASE}/${uuid}/danfe`);
  return data.data;
}

export async function getDocumentXml(uuid: string): Promise<{ file_name: string; xml: string }> {
  const { data } = await api.V2.get<Response<{ file_name: string; xml: string }>>(`${BASE}/${uuid}/xml`);
  return data.data;
}

export async function getEntryOptions(): Promise<EntryOptions> {
  const { data } = await api.V2.get<Response<EntryOptions>>(`${BASE}/options`);
  return data.data;
}

export async function getEntryDocument(uuid: string): Promise<EntryDocumentDetail> {
  const { data } = await api.V2.get<Response<EntryDocumentDetail>>(`${BASE}/${uuid}`);
  return data.data;
}

/** Rateio que nasce dos padrões (ESP-30, regra 5) para os itens sem linha de ordem, por chave do item. */
export async function getEntryDefaultShares(
  uuid: string,
  items: { key: string; operation_uuid: string | null; product: string | null }[]
): Promise<Record<string, ApportionmentShare[]>> {
  const { data } = await api.V2.post<Response<Record<string, ApportionmentShare[]>>>(`${BASE}/${uuid}/shares`, { items });
  return data.data;
}

export async function saveEntryDraft(uuid: string, draft: EntryDraft, author: EntryAuthor): Promise<EntryDocumentDetail> {
  const { data } = await api.V2.post<Response<EntryDocumentDetail>>(`${BASE}/${uuid}/draft`, { draft, author });
  return data.data;
}

export async function confirmEntry(
  uuid: string,
  draft: EntryDraft,
  author: EntryAuthor
): Promise<{ detail: EntryDocumentDetail; result: 'launched' | 'linked'; order_code: string | null }> {
  const { data } = await api.V2.post<
    Response<{ detail: EntryDocumentDetail; result: 'launched' | 'linked'; order_code: string | null }>
  >(`${BASE}/${uuid}/confirm`, { draft, author });
  return data.data;
}
