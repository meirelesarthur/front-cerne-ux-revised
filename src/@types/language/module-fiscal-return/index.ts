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

export type FiscalReturnStatusKey = 'draft' | 'processing' | 'authorized' | 'rejected' | 'cancelled';

export type FiscalReturnEffectKey =
  | 'stock_out'
  | 'stock_in'
  | 'payable_compensation'
  | 'supplier_credit'
  | 'income_reduction'
  | 'credit_pending';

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
    columns: {
      number: string;
      date: string;
      operation: string;
      total: string;
      status: string;
      actions: string;
    };
    statuses: Record<FiscalReturnStatusKey, string>;
    numberPending: string;
    open: string;
    /** `{document}` nos dois rótulos de leitor de tela. */
    openAria: string;
    cancel: string;
    cancelAria: string;
  };
  /** Situação da devolução aberta (29/12/2026, front oficial): `{document}` nas duas últimas. */
  draft: { title: string; description: string; authorized: string; cancelled: string };
  /** Estoque e título (29/12/2026, front oficial): a prévia antes de emitir e o que a autorização fez. */
  effects: {
    title: string;
    hint: string;
    preview: { line: string; none: string; credit: string; compensation: string };
    empty: string;
    columns: { effect: string; quantity: string; amount: string; status: string };
    kinds: Record<FiscalReturnEffectKey, string>;
    returnCredit: { title: string; body: string };
    /** `{installment}` e `{title}`. */
    compensationLine: string;
    applied: string;
    reversed: string;
    creditPending: { title: string; reason: string; nextStep: string };
  };
  /** NF-e complementar (29/12/2026, front oficial). */
  complementary: {
    action: string;
    title: string;
    /** `{number}` e `{series}`. */
    eyebrow: string;
    saveAndCheck: string;
    issued: string;
    issuedColumns: { number: string; mode: string; status: string };
    draftNumber: string;
    sameCfop: string;
    deadline: string;
    created: string;
    source: { recipient: string; operation: string; issuer: string };
    modes: { title: string } & Record<'price' | 'quantity' | 'tax', { label: string; when: string }>;
    columns: {
      item: string;
      original: string;
      newPrice: string;
      extraQuantity: string;
      extraIcms: string;
      extraIpi: string;
      icmsBase: string;
      ipiBase: string;
      difference: string;
    };
    /** `{field}` e `{item}`. */
    fieldAria: string;
    /** `{quantity}`, `{unit}` e `{price}`. */
    originalLine: string;
    errors: {
      reduction: string;
      ofComplementary: string;
      notAuthorized: string;
      cancelled: string;
      nothing: string;
      taxPair: string;
    };
    cooperative: { title: string; body: string; acknowledge: string; required: string };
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
    save: string;
    openSource: string;
    cancel: string;
  };
  cancel: {
    summaryReturn: string;
    summaryBalance: string;
    // 29/12/2026: uma frase por efeito que o cancelamento desfaz.
    summaryStockBack: string;
    summaryStockOut: string;
    summaryIncome: string;
    summaryCredit: string;
    /** `{amount}` */
    summaryReturnCredit: string;
    summaryCompensation: string;
  };
  toasts: {
    saved: string;
    authorized: string;
    cancelled: string;
  };
  errors: {
    notFound: string;
    notAuthorized: string;
    notDraft: string;
    /** Sem `nfe_edit` (07/12/2026): a mesma permissão do cancelamento da NF-e. */
    cancelPermission: string;
  };
}
