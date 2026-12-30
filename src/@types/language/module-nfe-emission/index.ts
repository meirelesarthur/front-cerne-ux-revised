// src/@types/language/module-nfe-emission/index.ts
// -----------------------------------------------------------------------------
// Textos da EMISSÃO DE NF-e e dos EVENTOS FISCAIS (T-10, T-11; ESP-15, ESP-17). Onda F6 da fila fiscal (03/12/2026;
// protótipo, não portar enquanto a API não existir). As recusas e as pendências são as mesmas do simulador
// (critério geral 11): `issues`, `void.errors`, `events.errors` e `override.errors`.
// -----------------------------------------------------------------------------

import type { NfeIssueCode, NfeIssueGroup } from '@/utils/nfePreValidation';

export type NfeStatusKey = 'draft' | 'processing' | 'authorized' | 'rejected' | 'cancelled';
export type NfeFreightKey = 'none' | 'issuer' | 'recipient' | 'third_party';
export type NfeScopeKey = 'dentro' | 'fora' | 'exterior';
export type NfeEventKind = 'authorization' | 'cancellation' | 'correction' | 'voiding';
export type NfeHistoryKind =
  | 'created'
  | 'duplicated'
  | 'saved'
  | 'operation_changed'
  | 'value_changed'
  | 'value_restored'
  | 'financial_changed'
  | 'origin_fixed'
  | 'transmitted'
  | 'unavailable'
  | 'rejected'
  | 'authorized'
  | 'cancelled'
  | 'correction';

/** De onde a nota pode vir (29/12/2026). */
export type NfeSourceKey = 'sale' | 'movement_sale' | 'stock_writeoff' | 'module_weighing';

/** Campos de tributação do item (mesma ordem de `taxPrecedence`). */
export interface NfeTaxLabels {
  cfop: string;
  icms_cst: string;
  icms_csosn: string;
  icms_rate: string;
  pis_cst: string;
  cofins_cst: string;
  ipi_cst: string;
}

export interface ModuleNfeEmission {
  pageTitle: string;
  list: {
    pageSubtitle: string;
    newNote: string;
    voidNumbering: string;
    filterLabel: string;
    filters: {
      all: string;
      draft: string;
      authorized: string;
      rejected: string;
      cancelled: string;
    };
    table: {
      note: string;
      recipient: string;
      operation: string;
      issuer: string;
      total: string;
      date: string;
      status: string;
    };
    /** "{number} · Série {series}" */
    numberSeries: string;
    noNumber: string;
    actions: { open: string; duplicate: string; danfe: string; xml: string };
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
    /** Estado vazio guiado (07/12/2026): a próxima ação e o motivo de quem não pode emitir. */
    emptyAction: string;
    emptyNoPermission: string;
  };
  status: Record<NfeStatusKey, string>;
  scope: Record<NfeScopeKey, string>;
  freight: Record<NfeFreightKey, string>;
  environment: { producao: string; homologacao: string };
  regime: { normal: string; simples: string };
  finality: Record<string, string>;
  page: {
    newTitle: string;
    /** "NF-e {number}" */
    title: string;
    draftTitle: string;
    /** "Série {series} · {recipient}" */
    subtitle: string;
    /** Abas da ficha da nota (07/12/2026); `data` é a aba única de antes (sem uso na ficha em abas). */
    tabs: {
      data: string;
      items: string;
      recipient: string;
      financial: string;
      messages: string;
      events: string;
      history: string;
    };
    /** Rótulo do ICMS no cabeçalho fixo. */
    icms: string;
  };
  sections: {
    header: string;
    /** Seções da ficha em abas (07/12/2026). */
    operation: string;
    recipient: string;
    itemMessages: string;
    issuer: string;
    items: string;
    messages: string;
    financial: string;
    transport: string;
    note: string;
  };
  fields: {
    operation: string;
    operationPlaceholder: string;
    recipient: string;
    recipientPlaceholder: string;
    stateRegistration: string;
    notContributor: string;
    foreign: string;
    destination: string;
    cfop: string;
    finality: string;
    harvest: string;
    harvestPlaceholder: string;
    departureDate: string;
    paymentType: string;
    paymentTypePlaceholder: string;
    freight: string;
    issuer: string;
    issuerRegistration: string;
    series: string;
    nextNumber: string;
    environment: string;
    product: string;
    productPlaceholder: string;
    quantity: string;
    unitPrice: string;
    itemTotal: string;
    complement: string;
    complementPlaceholder: string;
    generatesFinancial: string;
    installments: string;
    dueDate: string;
    value: string;
    number: string;
    accessKey: string;
    protocol: string;
    authorizedAt: string;
    total: string;
    email: string;
  };
  hints: {
    operation: string;
    destination: string;
    cfop: string;
    issuer: string;
    items: string;
    messages: string;
    complement: string;
    financial: string;
    installments: string;
    accessKey: string;
    icmsRelief: string;
  };
  actions: {
    saveDraft: string;
    check: string;
    emit: string;
    transmit: string;
    retry: string;
    back: string;
    cancel: string;
    close: string;
    duplicate: string;
    changeIssuer: string;
    keepIssuer: string;
    removeItem: string;
    fiscalDetails: string;
    addInstallment: string;
    removeInstallment: string;
    change: string;
    restore: string;
    goToField: string;
    fixAtOrigin: string;
    completeProduct: string;
    /** Onda F8: abre a devolução a partir desta nota (T-14). */
    returnNote: string;
    openOperation: string;
    danfe: string;
    xml: string;
    receipt: string;
    cancelNote: string;
    correctionLetter: string;
    voidNumbering: string;
  };
  item: {
    /** "Item {position}" */
    title: string;
    notAllowed: string;
    /** "{product} não é permitido nesta Operação." */
    notAllowedReason: string;
    notAllowedNext: string;
    notIssuing: string;
    /** Resumo fiscal de uma linha: "{rate}%" na alíquota. */
    rate: string;
    /** Nome curto do tributo no resumo ("ICMS 40 · PIS 07 · COFINS 07"). */
    taxNames: { icms: string; pis: string; cofins: string };
    messagesEmpty: string;
    /** "{length} de {limit} caracteres" */
    messagesCount: string;
  };
  details: {
    /** "Detalhes fiscais — {product}" */
    title: string;
    columns: { field: string; value: string; origin: string };
    product: { ncm: string; origin: string; taxUnit: string };
    icmsRelief: string;
    icmsReliefYes: string;
    icmsReliefNo: string;
    noPermission: string;
    empty: string;
    /** Dica do PIS e da COFINS zerados pela regra de 2027. */
    zeroedByReform: string;
  };
  override: {
    /** "Alterar {field}" */
    title: string;
    newValue: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    /** "Hoje: {value}" */
    current: string;
    confirm: string;
    errors: {
      permission: string;
      reason: string;
      reasonMin: string;
      reasonMax: string;
      value: string;
      format: string;
      exemptionReason: string;
      unchanged: string;
      rate: string;
    };
    exemptionReasonPlaceholder: string;
    /** "O CST {cst} do item não aceita motivo de desoneração." */
    exemptionReasonNone: string;
  };
  financial: {
    yes: string;
    no: string;
    createsReceivable: string;
    noReceivable: string;
    stock: string;
    /** Remessa para armazém geral ou parceria rural (presunção 3, 04/12/2026): não baixa o patrimônio. */
    stockWithThirdParty: string;
    noStock: string;
    changeTitle: string;
    changeDescriptionOn: string;
    changeDescriptionOff: string;
    /** Desfazer a alteração: a nota volta a seguir a Operação (sem motivo). */
    restoreDescription: string;
    noPermission: string;
    apportionmentTitle: string;
    /** "{sum} de {total}" */
    installmentsBalance: string;
    /** Leitura: "Título a receber: {count} parcela(s) — {total}" */
    receivableOne: string;
    receivableMany: string;
    receivableCancelled: string;
    noReceivableRead: string;
    errors: { permission: string; reason: string };
  };
  operationChange: {
    title: string;
    /** "{count} item(ns) muda(m) com a nova Operação: {names}." */
    changedOne: string;
    changedMany: string;
    /** "{names} têm valor alterado à mão." */
    manual: string;
    keep: string;
    replace: string;
  };
  check: {
    title: string;
    checking: string;
    ready: string;
    /** "{count} pendência(s) impedem a emissão" */
    blockingOne: string;
    blockingMany: string;
    warningsOne: string;
    warningsMany: string;
    groups: Record<NfeIssueGroup, string>;
  };
  issues: Record<NfeIssueCode, string>;
  unsupported: { substitution: string; import: string; difal: string; suframa: string };
  emission: {
    title: string;
    summary: string;
    products: string;
    icmsBase: string;
    icms: string;
    pis: string;
    cofins: string;
    total: string;
    taxesHint: string;
    sending: string;
    waiting: string;
    authorizedToast: string;
    /** "NF-e {number} autorizada." */
    authorizedTitle: string;
    rejectedToast: string;
    savedToast: string;
    createdToast: string;
    duplicatedToast: string;
    /** Onda F8: nota de origem da devolução, no resumo (ESP-16, regra 10). */
    reference: string;
    ipi: string;
    ibs: string;
    cbs: string;
  };
  rejection: {
    title: string;
    details: string;
    /** "Código {code}: {text}" */
    code: string;
    unknown: string;
    support: string;
    /** Explicações em linguagem simples por código da SEFAZ. */
    reasons: Record<string, string>;
    next: Record<string, string>;
  };
  unavailable: {
    title: string;
    description: string;
  };
  sidePanel: {
    /** "Completar {product}" */
    productTitle: string;
    productSubtitle: string;
    readOnly: string;
    saved: string;
  };
  events: {
    title: string;
    empty: string;
    kinds: Record<NfeEventKind, string>;
    /** "Protocolo {protocol}" */
    protocol: string;
    /** "Carta de correção {sequence}" */
    correctionNumber: string;
    noPermission: string;
    cancel: {
      title: string;
      description: string;
      summaryNote: string;
      summaryReceivable: string;
      summaryNoReceivable: string;
      summaryIrreversible: string;
      reasonLabel: string;
      reasonPlaceholder: string;
      confirm: string;
      done: string;
    };
    correction: {
      title: string;
      description: string;
      textLabel: string;
      textPlaceholder: string;
      confirm: string;
      done: string;
    };
    /** "{count} de {max} caracteres" */
    counter: string;
    errors: { reasonMin: string; reasonMax: string; notAuthorized: string };
  };
  void: {
    title: string;
    description: string;
    fields: { issuer: string; series: string; start: string; end: string; justification: string };
    placeholders: { justification: string };
    /** "Série {number}" + último número usado */
    seriesOption: string;
    lastNumber: string;
    confirmTitle: string;
    /** "{issuer}, série {series}: números {start} a {end}" */
    summaryRange: string;
    summaryNotice: string;
    summaryIrreversible: string;
    confirm: string;
    next: string;
    done: string;
    listTitle: string;
    listEmpty: string;
    /** "Números {start} a {end}" */
    range: string;
    /** Coluna da lista de faixas inutilizadas e a célula "{start} a {end}". */
    rangeHeader: string;
    rangeCell: string;
    errors: {
      required: {
        issuer: string;
        series: string;
        start: string;
        end: string;
        justification: string;
      };
      series_unknown: string;
      series_inactive: string;
      number_invalid: string;
      end_before_start: string;
      used: string;
      justification_min: string;
      justification_max: string;
      usedStatus: { authorized: string; cancelled: string; rejected: string; voided: string };
    };
  };
  history: {
    title: string;
    empty: string;
    kinds: Record<NfeHistoryKind, string>;
    /** "Motivo: {reason}" */
    reason: string;
  };
  files: {
    danfeTitle: string;
    /** Campo legal do DANFE (ESP-07: o termo antigo só aparece aqui e na ajuda). */
    legalNature: string;
    /** Coluna do código do produto no DANFE. */
    code: string;
    receiptTitle: string;
    /** Nome do arquivo do comprovante, sem a extensão: "comprovante-{protocol}". */
    receiptFile: string;
    protocol: string;
    /** Data e hora do evento no comprovante. */
    at: string;
    issuer: string;
    recipient: string;
    items: string;
    taxes: string;
    messages: string;
    generatedAt: string;
  };
  /** Pendencias do motor de tributacao (taxEngineWarnings.ts). `{rules}`, `{ncm}`, `{year}`, `{groups}` sao trocados. */
  taxWarnings: {
    rule_tie: string;
    product_group_missing: string;
    recipient_not_classified: string;
    recipient_not_classified_supplier: string;
    recipient_classification_missing: string;
    rates_year_fallback: string;
    rates_missing: string;
    not_calculated: string;
    regular_default_invalid: string;
    issuer_pis_cofins_rate_missing: string;
    notCalculatedGroups: {
      presumed_credit: string;
      monophasic: string;
      linked_return: string;
    };
    groupsJoiner: string;
    rulesJoiner: string;
  };
  /** Bloco IBS/CBS e pendencias do item da NF-e (ajustes fiscais de 18 a 21/12/2026). */
  ibsCbs: {
    title: string;
    notMandatoryBadge: string;
    accountantHint: string;
    cst: string;
    classification: string;
    level: string;
    /** "Nivel {level}". */
    levelValue: string;
    source: string;
    ruleOrigin: string;
    ratesYear: string;
    base: string;
    cbs: string;
    ibsState: string;
    ibsMunicipal: string;
    notApplicable: string;
    missingParameter: string;
    pendencies: string;
    pisRate: string;
    cofinsRate: string;
    sources: {
      cascade: string;
      product_reform: string;
      operation_rule: string;
      cfop_rule: string;
      tenant_default: string;
      operation_default: string;
      issuer_condition: string;
      ncm_without_condition: string;
    };
    ruleOrigins: { company: string; default: string; gb: string };
  };
  // ---- 29/12/2026 (front oficial) ----
  /** Total a receber quando difere do total da nota, e a redistribuição das parcelas. */
  payable: {
    amount: string;
    amountHint: string;
    noteTotal: string;
    total: string;
    hint: string;
    redistribute: string;
  };
  /** Ajustes do ICMS que vêm do produto e podem ser alterados no item. */
  icmsFields: {
    icms_reduction: string;
    icms_deferral: string;
    icms_exemption_reason: string;
    fcp_rate: string;
  };
  /** Vínculos que a Operação exige. */
  noteLinks: {
    title: string;
    hint: string;
    refNfe: string;
    orderNumber: string;
    vehicle: string;
  };
  /** Tipo da nota de débito (finalidade 6) ou de crédito (finalidade 5). */
  noteTypes: { title: string; hint: string; typeDebt: string; typeCredit: string };
  /** Pesos, guia de trânsito e GTA. */
  transportGuide: {
    title: string;
    hint: string;
    grossWeight: string;
    netWeight: string;
    typeGuide: string;
    ufGuide: string;
    numberGuide: string;
    serieGuide: string;
    gta: string;
  };
  /** Nota aberta a partir de Venda, Venda de animais, Baixa de estoque ou Pesagem. */
  source: {
    /** "Nota da {origin}" */
    noteFrom: string;
    /** "Venda nº {code}" */
    labels: Record<NfeSourceKey, string>;
    labelsNoCode: Record<NfeSourceKey, string>;
    hint: string;
    openOrigin: string;
    /** `{group}`: grupo de Operações que combina com a origem. */
    suggestedGroup: string;
    financialLocked: Record<NfeSourceKey, string>;
    lockedByOrigin: string;
  };
  /** Selo da Operacao gravada na nota que hoje esta inativa. */
  operationInactive: string;
  errors: {
    notFound: string;
    fixBefore: string;
    notEditable: string;
  };
}
