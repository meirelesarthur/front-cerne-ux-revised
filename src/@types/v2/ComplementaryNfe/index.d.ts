// src/@types/v2/ComplementaryNfe/index.d.ts
// -----------------------------------------------------------------------------
// Nota complementar a partir da NF-e de origem (29/12/2026), no mesmo formato do front oficial:
//   GET  /complements/sources/nfe/{uuid}  → origem
//   POST /complements/check               → conferência sem gravar
//   POST /complements                     → 201 com a complementar gravada
//   GET  /complements/{uuid}              → a complementar gravada
// -----------------------------------------------------------------------------

/** Os 3 modos da complementar: preço, quantidade ou só imposto. */
export type ComplementaryMode = 'price' | 'quantity' | 'tax';

/** Campos digitáveis por modo. No preço, a tela pede o preço NOVO e envia a diferença. */
export type ComplementaryField =
  | 'new_unit_price'
  | 'quantity'
  | 'icms_base'
  | 'icms_amount'
  | 'ipi_base'
  | 'ipi_amount';

/** Bloqueios da origem. A cooperativa credenciada no ES não bloqueia: é aviso com confirmação (`warnings[]`). */
export type ComplementaryBlockCode =
  | 'complement.source_not_authorized'
  | 'complement.source_cancelled'
  | 'complement.source_is_complement';

export interface ComplementaryBlock {
  code: ComplementaryBlockCode;
  message: string;
}

export interface ComplementaryTaxCell {
  base: number | null;
  amount: number | null;
}

/** Item da NF-e de origem. */
export interface ComplementarySourceLine {
  uuid: string;
  position: number;
  product: { uuid: string; name: string; code: string | null } | null;
  unit: string;
  quantity: number;
  unit_price: number;
  value: number;
  icms: ComplementaryTaxCell;
  ipi: ComplementaryTaxCell;
}

/** Situação da nota, com o mesmo código da NF-e (`draft`, `authorized`, …). */
export type ComplementaryState = 'draft' | 'processing' | 'authorized' | 'rejected' | 'cancelled';

/** Complementar já criada da origem. */
export interface ComplementaryIssued {
  uuid: string;
  number: number | null;
  series: number | null;
  mode: ComplementaryMode | null;
  total: number;
  state: ComplementaryState;
}

export interface ComplementaryWarning {
  code: string;
  message: string;
  /** O aviso pede confirmação antes de gravar (cooperativa credenciada no ES). */
  requires_acknowledgement?: boolean;
}

export interface ComplementaryProblem {
  code: string;
  message: string;
  source_line_uuid?: string | null;
}

export interface ComplementarySource {
  source: {
    uuid: string;
    number: number | null;
    series: number | null;
    chave: string | null;
    issued_at: string | null;
    total: number;
    finnfe: number;
    state: ComplementaryState;
  };
  partner: { name: string | null; uf: string | null };
  issuer: { uuid: string; name: string; environment: 'producao' | 'homologacao' } | null;
  operation: { uuid: string; name: string } | null;
  lines: ComplementarySourceLine[];
  block: ComplementaryBlock | null;
  complements: ComplementaryIssued[];
  can_complement: boolean;
  warnings: ComplementaryWarning[];
}

/** Valores digitados em uma linha (campo vazio = `null` ou ausente). */
export type ComplementaryLineInput = Partial<Record<ComplementaryField, number | null>>;

export interface ComplementaryPayloadLine {
  source_line_uuid: string;
  /** Modo preço: valor a mais (R$) da linha. */
  difference?: number;
  /** Modo quantidade: quantidade a mais. */
  quantity?: number;
  /** Modo imposto: base e valor, sempre em par. */
  icms_base?: number;
  icms_amount?: number;
  ipi_base?: number;
  ipi_amount?: number;
}

export interface ComplementaryPayload {
  source_uuid: string;
  mode: ComplementaryMode;
  lines: ComplementaryPayloadLine[];
  /** Confirmação do aviso da cooperativa credenciada no ES; exigida na gravação quando o aviso vem. */
  cooperative_es_acknowledged?: boolean;
}

export interface ComplementaryTotals {
  products: number;
  icms_base: number;
  icms: number;
  ipi: number;
}

export interface ComplementaryCheckResult {
  mode: ComplementaryMode;
  totals: ComplementaryTotals;
  problems: ComplementaryProblem[];
  warnings: ComplementaryWarning[];
  blocked: boolean;
  generates_financial: boolean;
}

/** Linha da complementar gravada. */
export interface ComplementarySavedLine {
  item_uuid: string;
  product: { uuid: string; name: string } | null;
  quantity: number;
  unit_price: number;
  value: number;
  icms_base: number | null;
  icms_amount: number | null;
  ipi_base: number | null;
  ipi_amount: number | null;
}

export interface ComplementarySaved {
  nfe_uuid: string;
  source_uuid: string;
  number: number | null;
  series: number | null;
  state: ComplementaryState;
  finnfe: number;
  ref_nfe: string | null;
  mode: ComplementaryMode;
  lines: ComplementarySavedLine[];
  totals: ComplementaryTotals & { total: number };
  generates_financial: boolean;
}
