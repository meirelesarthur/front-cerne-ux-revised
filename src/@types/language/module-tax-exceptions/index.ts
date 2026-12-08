// src/@types/language/module-tax-exceptions/index.ts
// -----------------------------------------------------------------------------
// Textos das Regras Fiscais como CAMADA DE EXCEÇÃO (T-07 alternativa A, ESP-10; D-03). Onda F5 da fila fiscal
// (03/12/2026; protótipo, não portar enquanto a API não existir). Desde 07/12/2026 (decisão do dono) o título e o
// item de menu são "Exceções fiscais", um nome só. As recusas são as mesmas do simulador (critério geral 11).
// -----------------------------------------------------------------------------

export type TaxExceptionStatusKey = 'active' | 'scheduled' | 'ended' | 'inactive';

/** Campos de tributação da exceção (os mesmos da ordem da tributação, `taxPrecedence`). */
export interface TaxExceptionTaxLabels {
  icms_cst: string;
  icms_csosn: string;
  icms_rate: string;
  pis_cst: string;
  cofins_cst: string;
  ipi_cst: string;
}

export interface ModuleTaxExceptions {
  pageTitle: string;
  list: {
    pageSubtitle: string;
    newException: string;
    filterLabel: string;
    filters: { all: string } & Record<TaxExceptionStatusKey, string>;
    table: { name: string; appliesTo: string; taxation: string; validity: string; status: string };
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
    /** Dica do botão desabilitado para quem só consulta. */
    readOnlyHint: string;
  };
  status: Record<TaxExceptionStatusKey, string>;
  /** Resumos de escopo e de vigência (lista e leitura). */
  summary: {
    allProducts: string;
    /** Escopo por grupo de produto (07/12/2026). */
    allProductGroups: string;
    allProductTypes: string;
    allOperations: string;
    allUfs: string;
    /** "1 produto" / "{count} produtos". */
    productsOne: string;
    productsMany: string;
    operationsOne: string;
    operationsMany: string;
    ufsOne: string;
    ufsMany: string;
    /** "Desde {date}". */
    since: string;
    /** "{from} a {until}". */
    range: string;
    /** "A partir de {date}". */
    from: string;
    noValues: string;
  };
  detail: {
    newTitle: string;
    tabs: { data: string; history: string };
    sections: { general: string; scope: string; taxation: string; validity: string; affected: string };
    fields: {
      name: string;
      description: string;
      status: string;
      enabled: string;
      products: string;
      productGroups: string;
      productTypes: string;
      operations: string;
      ufs: string;
      validFrom: string;
      validUntil: string;
    };
    tax: TaxExceptionTaxLabels;
    hints: {
      general: string;
      scope: string;
      products: string;
      productGroups: string;
      productTypes: string;
      operations: string;
      ufs: string;
      taxation: string;
      enabled: string;
      validFrom: string;
      validUntil: string;
      affected: string;
      pisCofinsIpi: string;
    };
    placeholders: { name: string; description: string };
    none: string;
    noEnd: string;
    /** Início da vigência na criação: vem do "Vale a partir de" ao salvar (premissa PF5-30). */
    startsOnSave: string;
    rateValue: string;
    affected: {
      products: string;
      operations: string;
      ufs: string;
      loading: string;
      empty: string;
    };
    noPermission: { reason: string; nextStep: string; back: string };
  };
  conflict: {
    reason: string;
    nextStep: string;
    /** "Abrir {name}". */
    open: string;
  };
  actions: {
    edit: string;
    cancel: string;
    save: string;
    back: string;
    create: string;
    deactivate: string;
    activate: string;
  };
  save: {
    titleNew: string;
    title: string;
    titleDeactivate: string;
    titleActivate: string;
    confirm: string;
    confirmNew: string;
    savedToast: string;
    createdToast: string;
    draftsOne: string;
    draftsMany: string;
    productsOne: string;
    productsMany: string;
    operationsOne: string;
    operationsMany: string;
  };
  errors: {
    name: string;
    nameDuplicate: string;
    values: string;
    /** "{date}" = início da vigência. */
    untilBeforeStart: string;
    untilPast: string;
    /** "{name}", "{product}", "{operation}", "{uf}". */
    conflict: string;
    fixBefore: string;
    notFound: string;
  };
  /** Rótulos dos campos no histórico (C-04). */
  historyFields: Record<string, string>;
  /** Valores legíveis no histórico. */
  historyValues: { enabled: string; disabled: string };
}
