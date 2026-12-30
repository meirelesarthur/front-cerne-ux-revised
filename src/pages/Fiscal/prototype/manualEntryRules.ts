// src/pages/Fiscal/prototype/manualEntryRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (07/12/2026; não portar enquanto a API não existir) — regras PURAS da NOTA DE ENTRADA SEM XML
// (decisão do dono de 07/12/2026; substitui a premissa PF7-7, em que digitar a nota à mão saía da tela).
// O XML continua o caminho principal. Sem ele (nota de talão ou avulsa de produtor, nota de animais com GTA,
// fornecedor que não emite NF-e), a pessoa digita os dados do documento e diz o MOTIVO, obrigatório; o documento
// entra na fila com a origem "Digitada" e segue pela mesma conferência (`entryInvoiceCheck.ts`).
// A tela e o simulador usam a mesma conferência e a mesma frase (`manualEntryProblems`, `manualEntryProblemText`).
// Também mora aqui a aba de cada impedimento da conferência (`entryProblemTab`), para o contador de erros por aba
// da ficha (`RecordTabList`).
// -----------------------------------------------------------------------------

/** De onde veio o documento: do XML (capturado ou enviado) ou digitado por quem lança. */
export type EntrySource = 'xml' | 'manual';

/** Motivos da nota sem XML, em lista curta; "Outro" pede o texto. 29/12/2026: os cinco do front oficial. */
export const MANUAL_ENTRY_REASONS = ['talao', 'producer', 'gta', 'no_nfe', 'other'] as const;
export type ManualEntryReason = (typeof MANUAL_ENTRY_REASONS)[number];

/** 29/12/2026 (front oficial): o que a nota vira ao ser lançada (produto = NF-e; serviço = NFS-e). */
export const MANUAL_DOCUMENT_TYPES = ['product', 'service'] as const;
export type ManualDocumentType = (typeof MANUAL_DOCUMENT_TYPES)[number];

/** Limites do texto do motivo "Outro". */
export const MANUAL_REASON_TEXT_MIN = 10;
export const MANUAL_REASON_TEXT_MAX = 255;
/** Limites dos campos (29/12/2026, front oficial). */
export const MANUAL_NUMBER_MAX = 15;
export const MANUAL_SERIES_MAX = 3;
export const MANUAL_UNIT_MAX = 6;
export const MANUAL_DESCRIPTION_MIN = 2;
export const MANUAL_DESCRIPTION_MAX = 120;
/** "Cadastrar fornecedor" abre em outra aba, para não perder o que foi digitado. */
export const NEW_SUPPLIER_PATH = '/cadastros-base/fornecedores/novo';

export interface ManualEntryItemInput {
  description: string;
  unit: string;
  quantity: number | null;
  unit_price: number | null;
}

export interface ManualEntryInput {
  reason: ManualEntryReason | null;
  /** Só no motivo "Outro". */
  reason_text: string | null;
  supplier_uuid: string | null;
  /** O emissor da fazenda que recebeu a nota (destinatário). */
  issuer_uuid: string | null;
  document_type: ManualDocumentType | null;
  number: string;
  series: string | null;
  /** AAAA-MM-DD */
  issued_at: string;
  items: ManualEntryItemInput[];
}

export const EMPTY_MANUAL_ITEM: ManualEntryItemInput = { description: '', unit: '', quantity: null, unit_price: null };

export type ManualEntryProblemCode =
  | 'supplier'
  | 'issuer'
  | 'documentType'
  | 'number'
  | 'issuedAt'
  | 'issuedFuture'
  | 'reason'
  | 'reasonText'
  | 'items'
  | 'itemDescription'
  | 'itemUnit'
  | 'itemQuantity'
  | 'itemPrice';

export interface ManualEntryProblem {
  code: ManualEntryProblemCode;
  /** Linha do item (a partir de 1), nos impedimentos de item. */
  row?: number;
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** O que impede criar a nota sem XML, na ordem dos campos (vazio = pode criar). */
export function manualEntryProblems(input: ManualEntryInput, today: string): ManualEntryProblem[] {
  const problems: ManualEntryProblem[] = [];
  if (!input.supplier_uuid) problems.push({ code: 'supplier' });
  if (!input.issuer_uuid) problems.push({ code: 'issuer' });
  if (!input.document_type || !MANUAL_DOCUMENT_TYPES.includes(input.document_type)) problems.push({ code: 'documentType' });
  const number = input.number.trim();
  if (!number || number.length > MANUAL_NUMBER_MAX) problems.push({ code: 'number' });
  if (!YMD.test(input.issued_at)) problems.push({ code: 'issuedAt' });
  else if (input.issued_at > today) problems.push({ code: 'issuedFuture' });
  if (!input.reason || !MANUAL_ENTRY_REASONS.includes(input.reason)) problems.push({ code: 'reason' });
  else if (input.reason === 'other') {
    const length = (input.reason_text ?? '').trim().length;
    if (length < MANUAL_REASON_TEXT_MIN || length > MANUAL_REASON_TEXT_MAX) problems.push({ code: 'reasonText' });
  }
  if (input.items.length === 0) problems.push({ code: 'items' });
  input.items.forEach((item, index) => {
    const row = index + 1;
    const description = item.description.trim().length;
    if (description < MANUAL_DESCRIPTION_MIN || description > MANUAL_DESCRIPTION_MAX) problems.push({ code: 'itemDescription', row });
    if (!item.unit.trim() || item.unit.trim().length > MANUAL_UNIT_MAX) problems.push({ code: 'itemUnit', row });
    if (!(typeof item.quantity === 'number' && item.quantity > 0)) problems.push({ code: 'itemQuantity', row });
    if (!(typeof item.unit_price === 'number' && item.unit_price >= 0)) problems.push({ code: 'itemPrice', row });
  });
  return problems;
}

/** A frase do impedimento (a mesma na tela e no simulador): troca `{row}`, `{min}` e `{max}`. */
export function manualEntryProblemText(problem: ManualEntryProblem, texts: Record<ManualEntryProblemCode, string>): string {
  return texts[problem.code]
    .replace('{row}', String(problem.row ?? ''))
    .replace('{min}', String(MANUAL_REASON_TEXT_MIN))
    .replace('{max}', String(MANUAL_REASON_TEXT_MAX));
}

// ---- itens da nota digitada, até confirmar (29/12/2026, front oficial) -----------------------------------------

/** Item da nota digitada como a ficha corrige ou inclui (o desconto é o valor do item inteiro). */
export interface ManualNoteItemInput {
  description: string;
  unit: string;
  quantity: number | null;
  unit_price: number | null;
  discount: number | null;
}

export type ManualNoteItemProblem = 'description' | 'unit' | 'quantity' | 'unit_price' | 'discount';

const notNegative = (value: number | null) => typeof value === 'number' && value >= 0;

/** Os campos inválidos do item digitado, na ordem da tela (vazio = pode gravar). */
export function manualNoteItemProblems(item: ManualNoteItemInput): ManualNoteItemProblem[] {
  const problems: ManualNoteItemProblem[] = [];
  const description = item.description.trim().length;
  if (description < MANUAL_DESCRIPTION_MIN || description > MANUAL_DESCRIPTION_MAX) problems.push('description');
  if (!item.unit.trim() || item.unit.trim().length > MANUAL_UNIT_MAX) problems.push('unit');
  if (!(typeof item.quantity === 'number' && item.quantity > 0)) problems.push('quantity');
  if (!notNegative(item.unit_price)) problems.push('unit_price');
  if (item.discount !== null && !notNegative(item.discount)) problems.push('discount');
  return problems;
}

/** Total do item digitado: quantidade × preço, menos o desconto (nunca abaixo de zero). */
export function manualNoteItemTotal(item: ManualNoteItemInput): number {
  const gross = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
  return Math.max(0, Math.round((gross - (Number(item.discount) || 0)) * 100) / 100);
}

// ---- abas da ficha da nota de entrada --------------------------------------------------------------------------

/** Abas da ficha (07/12/2026): a conferência por item abre primeiro; pagamento e rateio têm aba própria. */
export type EntryTab = 'conference' | 'payment' | 'apportionment' | 'document' | 'history';

export const ENTRY_TABS: readonly EntryTab[] = ['conference', 'payment', 'apportionment', 'document', 'history'];

/**
 * A aba em que a pessoa resolve cada impedimento da conferência (`EntryProblem['code']`): parcelas em Pagamento,
 * rateio em Rateio e todo o resto (ordem, produto, Operação, decisão, armazém, entrega futura) na Conferência.
 */
export function entryProblemTab(code: string): EntryTab {
  if (code === 'installments') return 'payment';
  if (code === 'apportionment') return 'apportionment';
  return 'conference';
}

/** Erros por aba, para o contador do `RecordTabList` (só as abas com erro aparecem no resultado). */
export function entryTabErrors(codes: readonly string[]): Partial<Record<EntryTab, number>> {
  const counts: Partial<Record<EntryTab, number>> = {};
  for (const code of codes) {
    const tab = entryProblemTab(code);
    counts[tab] = (counts[tab] ?? 0) + 1;
  }
  return counts;
}

/** A primeira aba com erro, na ordem das abas (`null` = nenhuma). */
export function firstEntryTabWithError(codes: readonly string[]): EntryTab | null {
  const counts = entryTabErrors(codes);
  return ENTRY_TABS.find((tab) => (counts[tab] ?? 0) > 0) ?? null;
}
