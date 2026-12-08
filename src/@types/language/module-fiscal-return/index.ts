// src/@types/language/module-fiscal-return/index.ts
// -----------------------------------------------------------------------------
// Textos da DEVOLUÇÃO A PARTIR DO DOCUMENTO (T-14, ESP-16). Onda F8 da fila fiscal (03/12/2026; protótipo, não portar
// enquanto a API não existir). As recusas (`blocks`) são as mesmas do simulador (critério geral 11), montadas pela
// regra pura `utils/returnBalance.ts`.
// -----------------------------------------------------------------------------

export interface FiscalReturnBlockText {
  reason: string;
  nextStep: string;
}

export type FiscalReturnStatusKey = 'processing' | 'authorized' | 'rejected' | 'cancelled';

export interface ModuleFiscalReturn {
  pageTitle: string;
  /** "Devolução da {document}" */
  title: string;
  subtitleEntry: string;
  subtitleSale: string;
  kinds: { entry: string; sale: string };
  sections: {
    source: string;
    operation: string;
    items: string;
    taxes: string;
    transport: string;
    returns: string;
  };
  /** Abas da ficha (`RecordTabList`; 07/12/2026). */
  tabs: { items: string; invoice: string; returns: string; source: string };
  /** Resumo do cabeçalho fixo (`RecordHeader`; 07/12/2026). */
  header: { returnTotal: string; lastReturn: string; sourceStates: { active: string; cancelled: string; notLaunched: string } };
  fields: {
    document: string;
    supplier: string;
    customer: string;
    issuedAt: string;
    farm: string;
    value: string;
    issuer: string;
    operation: string;
    cfop: string;
    reason: string;
    notes: string;
    freight: string;
    partnerReason: string;
    changePartner: string;
  };
  placeholders: {
    operation: string;
    reason: string;
    notes: string;
    partner: string;
    partnerReason: string;
  };
  hints: {
    operation: string;
    taxes: string;
    partner: string;
    partnerLocked: string;
    quantity: string;
  };
  balance: {
    item: string;
    bought: string;
    sold: string;
    returned: string;
    balance: string;
    toReturn: string;
    toReturnAria: string;
    zeroHint: string;
    /** Erro curto no campo da quantidade (a frase completa fica no C-16). */
    fieldErrors: { overBalance: string; invalid: string };
  };
  taxes: {
    columns: { item: string; quantity: string; products: string; icms: string; ipi: string; pis: string; cofins: string };
    total: string;
  };
  returns: {
    ariaLabel: string;
    empty: string;
    columns: { number: string; date: string; operation: string; total: string; status: string };
    statuses: Record<FiscalReturnStatusKey, string>;
    numberPending: string;
    cancel: string;
  };
  emptyState: string;
  blocks: {
    cancelled: FiscalReturnBlockText;
    notLaunched: FiscalReturnBlockText;
    exhausted: FiscalReturnBlockText;
    overBalance: FiscalReturnBlockText;
    invalid: FiscalReturnBlockText;
    empty: FiscalReturnBlockText;
    noOperation: FiscalReturnBlockText;
    operation: FiscalReturnBlockText;
    partnerPermission: FiscalReturnBlockText;
    partnerReason: FiscalReturnBlockText;
    // Presunção 19 (04/12/2026): o motivo da devolução é opcional; só o tamanho é recusado.
    reasonLength: FiscalReturnBlockText;
  };
  actions: {
    back: string;
    check: string;
    openSource: string;
    cancel: string;
  };
  cancel: {
    summaryReturn: string;
    summaryBalance: string;
  };
  toasts: {
    authorized: string;
    cancelled: string;
  };
  errors: {
    notFound: string;
    notAuthorized: string;
    /** Sem `nfe_edit` (07/12/2026): a mesma permissão do cancelamento da NF-e. */
    cancelPermission: string;
  };
}
