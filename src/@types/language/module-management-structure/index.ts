// src/@types/language/module-management-structure/index.ts
// -----------------------------------------------------------------------------
// Textos da estrutura gerencial do protótipo fiscal (onda F2, 02/12/2026): Categorias Financeiras (T-28,
// ESP-31) e Centros de Custo (T-29, ESP-33). As recusas são as mesmas do simulador (critério geral 11). A peça
// de rateio (C-18) tem os textos no módulo do kit (`fiscalKit.apportionment`).
// -----------------------------------------------------------------------------

export interface ManagementCommonTexts {
  catalogBadge: string;
  customBadge: string;
  synthetic: string;
  analytic: string;
  yes: string;
  no: string;
  edit: string;
  save: string;
  cancel: string;
  back: string;
  view: string;
  newChild: string;
  deactivate: string;
  activate: string;
  delete: string;
  savedToast: string;
  createdToast: string;
  deactivatedToast: string;
  activatedToast: string;
  deletedToast: string;
  /** Diálogo de gravação: impacto (C-03), vigência (C-15) e motivo. */
  confirmSaveTitle: string;
  confirmSave: string;
  tabs: { data: string; history: string; usage: string };
  /** "{count} lugares" no diálogo de desativar. */
  deactivateTitle: string;
  /** "{name}", "{count}". */
  deactivateInUse: string;
  deactivateUnused: string;
  deleteTitle: string;
  /** "{name}". */
  deleteBody: string;
  readOnlyHint: string;
  farm: string;
  allFarms: string;
}

export interface ModuleManagementStructure {
  common: ManagementCommonTexts;
  categories: {
    pageTitle: string;
    pageSubtitle: string;
    catalogHint: string;
    customHint: string;
    newTitle: string;
    list: {
      onlyAttention: string;
      all: string;
      table: { code: string; name: string; dre: string; costLine: string; classification: string; status: string };
      active: string;
      inactive: string;
      outOfResult: string;
      missingDre: string;
      /** Dica da linha herdada: "Herdada de {name}". */
      inheritedHint: string;
      emptyTitle: string;
      emptyDescription: string;
      emptyFilteredTitle: string;
      emptyFilteredDescription: string;
    };
    tabs: { centers: string; defaultSplit: string };
    fields: {
      code: string;
      name: string;
      parent: string;
      level: string;
      kind: string;
      kindHint: string;
      kinds: { expense: string; income: string; both: string };
      classification: string;
      classificationHint: string;
      classifications: { custeio: string; investimento: string };
      dreLine: string;
      dreHint: string;
      outOfResult: string;
      outOfResultHint: string;
      costLine: string;
      costLineHint: string;
      account: string;
      accountHint: string;
      noAccount: string;
      /** "Herdada de {name}". */
      inheritedFrom: string;
      notApplicable: string;
      status: string;
    };
    centers: {
      title: string;
      hint: string;
      label: string;
      empty: string;
      syntheticOnly: string;
      table: { code: string; name: string; farms: string };
    };
    defaultSplit: {
      hint: string;
      /** "{farm}". */
      farmTitle: string;
      center: string;
      hectares: string;
      percent: string;
      add: string;
      remove: string;
      empty: string;
      fromHectares: string;
      balance: { allocated: string; remaining: string; over: string; balanced: string };
      syntheticOnly: string;
      errors: { cost_center: string; center_not_allowed: string; percent: string; duplicate: string; sum: string };
    };
    usage: {
      operations: string;
      services: string;
      products: string;
      documents: string;
      /** "{count} títulos de contas a pagar e a receber". */
      documentsCount: string;
      none: string;
    };
    impact: {
      /** "{count} Operações têm esta categoria como padrão". */
      operations: string;
      services: string;
      products: string;
      documents: string;
    };
    historyFields: {
      name: string;
      kind: string;
      classification: string;
      dre_line: string;
      out_of_result: string;
      cost_line: string;
      account: string;
      cost_centers: string;
      default_split: string;
      active: string;
    };
    errors: {
      nameRequired: string;
      nameDuplicate: string;
      classificationRequired: string;
      dreRequired: string;
      parentNotSynthetic: string;
      catalogLocked: string;
      linksAnalyticOnly: string;
      inUse: string;
      hasChildren: string;
    };
  };
  costCenters: {
    pageTitle: string;
    pageSubtitle: string;
    catalogHint: string;
    newTitle: string;
    farmDefault: string;
    farmDefaultHint: string;
    list: {
      table: { code: string; name: string; kind: string; farms: string; status: string };
      active: string;
      inactive: string;
      emptyFarmTitle: string;
      emptyFarmDescription: string;
      emptyFilteredTitle: string;
      emptyFilteredDescription: string;
    };
    tabs: { distribution: string; categories: string; usage: string };
    fields: {
      code: string;
      name: string;
      parent: string;
      level: string;
      kind: string;
      kindHint: string;
      kinds: { productive: string; apportioned: string };
      farms: string;
      farmsHint: string;
      receivesAppointment: string;
      receivesAppointmentHint: string;
      status: string;
    };
    distribution: {
      hint: string;
      center: string;
      percent: string;
      add: string;
      remove: string;
      empty: string;
      productiveOnly: string;
      balance: { allocated: string; remaining: string; over: string; balanced: string };
    };
    categories: { hint: string; empty: string; table: { code: string; name: string } };
    usage: {
      categories: string;
      defaultSplits: string;
      distributions: string;
      products: string;
      documentsCount: string;
      none: string;
    };
    impact: { categories: string; splits: string; distributions: string; documents: string };
    model: {
      button: string;
      title: string;
      description: string;
      farm: string;
      activities: { agriculture: string; livestock: string; administration: string };
      /** "Será criado: {name}". */
      willCreate: string;
      already: string;
      confirm: string;
      createdToast: string;
      nothing: string;
    };
    historyFields: {
      name: string;
      kind: string;
      farms: string;
      receives_appointment: string;
      distribution: string;
      active: string;
    };
    errors: {
      nameRequired: string;
      parentRequired: string;
      parentNotSynthetic: string;
      farmsRequired: string;
      catalogLocked: string;
      inUse: string;
      hasChildren: string;
      distribution: {
        empty: string;
        target: string;
        not_analytic: string;
        inactive: string;
        self: string;
        duplicate: string;
        percent: string;
        sum: string;
      };
    };
  };
}
