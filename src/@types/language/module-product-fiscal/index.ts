// src/@types/language/module-product-fiscal/index.ts
// -----------------------------------------------------------------------------
// Textos da etapa Fiscal do produto, da lista com a completude e do bloco fiscal do detalhe (T-09, ESP-11).
// Onda F4 da fila fiscal (03/12/2026). PROTÓTIPO (não portar enquanto a API não existir); os rótulos dos tipos de
// produto vêm de `fiscalOperations.options.productType` (fonte única, ESP-03).
// -----------------------------------------------------------------------------

/** Campos da classificação (tela, prévia "antes e depois" e histórico). */
export interface ProductFiscalFieldTexts {
  issues_invoice: string;
  product_type: string;
  ncm: string;
  cest: string;
  origin: string;
  tax_unit: string;
  benefit_code: string;
  anp_code: string;
  icms_cst: string;
  icms_csosn: string;
  icms_rate: string;
  pis_cst: string;
  cofins_cst: string;
  ipi_cst: string;
  reform_cst: string;
  reform_class: string;
}

export interface ModuleProductFiscal {
  fields: ProductFiscalFieldTexts;
  /** Ajuda (C-07): o que é, quando usar, o que acontece se mudar. */
  hints: {
    question: string;
    product_type: string;
    ncm: string;
    cest: string;
    origin: string;
    tax_unit: string;
    benefit_code: string;
    anp_code: string;
    taxation: string;
    reform: string;
    operations: string;
    icms_rate: string;
  };
  step: {
    title: string;
    question: string;
    yes: string;
    no: string;
    sections: {
      classification: string;
      taxation: string;
      reform: string;
      operations: string;
    };
    /** Selo da seção da reforma (Q-07). */
    reformBadge: string;
    actions: {
      applyTemplate: string;
      copyFrom: string;
      clear: string;
      /** Volta a seguir o tipo do grupo do produto (decisão do dono de 04/12/2026). */
      useGroupType: string;
    };
    operations: {
      chooseType: string;
      none: string;
      columns: { name: string; type: string; direction: string };
    };
    selectPlaceholder: string;
  };
  list: {
    pageTitle: string;
    pageSubtitle: string;
    newProduct: string;
    filterLabel: string;
    filters: { all: string; incomplete: string };
    table: {
      code: string;
      description: string;
      group: string;
      productType: string;
      invoice: string;
      status: string;
    };
    active: string;
    inactive: string;
    notIssuing: string;
    view: string;
    edit: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
    /** Estado vazio guiado (07/12/2026): o motivo para quem não pode cadastrar. */
    emptyNoPermission: string;
  };
  /** "Sim" → "Não" (ESP-11, regra 2). */
  stop: {
    title: string;
    /** "{count}" = informações preenchidas. */
    descriptionOne: string;
    descriptionMany: string;
    choiceLabel: string;
    keepTitle: string;
    keepValue: string;
    keepDescription: string;
    clearTitle: string;
    clearValue: string;
    clearDescription: string;
    confirmKeep: string;
    confirmClear: string;
  };
  /** Confirmação reforçada de apagar (C-05). */
  clear: {
    title: string;
    description: string;
    /** "{count}". */
    summaryFieldsOne: string;
    summaryFieldsMany: string;
    summaryNoInvoice: string;
    summaryHistory: string;
    confirm: string;
  };
  template: {
    title: string;
    choose: string;
    placeholder: string;
    previewTitle: string;
    field: string;
    before: string;
    after: string;
    noChanges: string;
    confirm: string;
    emptyValue: string;
  };
  copy: {
    title: string;
    choose: string;
    placeholder: string;
    confirm: string;
  };
  save: {
    title: string;
    confirm: string;
    cancel: string;
    savedToast: string;
    createdToast: string;
    /** C-03: "{count}". */
    draftsOne: string;
    draftsMany: string;
  };
  /** Bloco fiscal do detalhe do produto. */
  summary: {
    title: string;
    history: string;
    notIssuing: string;
  };
  values: {
    yes: string;
    no: string;
    /** Tipo que vem do grupo, no histórico: "{type} (do grupo)" (decisão do dono de 04/12/2026). */
    fromGroup: string;
  };
  /** Recusas (a tela e o simulador usam as mesmas frases). */
  errors: {
    required: {
      product_type: string;
      ncm: string;
      origin: string;
      tax_unit: string;
      anp_code: string;
    };
    type: string;
    rate: string;
    fixBefore: string;
  };
}
