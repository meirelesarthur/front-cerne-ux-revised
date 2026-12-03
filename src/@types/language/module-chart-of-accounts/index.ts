// src/@types/language/module-chart-of-accounts/index.ts
// -----------------------------------------------------------------------------
// Textos do plano de contas do protótipo fiscal (onda F3, 02/12/2026): o Plano de Contas do contratante (T-30)
// e o Catálogo do plano de contas da plataforma (T-31), ESP-32. As recusas são as mesmas do simulador
// (`mocks/dev-api/handlers/chartOfAccountsDemo.ts`, critério geral 11). Placeholders entre chaves.
// -----------------------------------------------------------------------------

export interface ChartOfAccountsCommonTexts {
  catalogBadge: string;
  customBadge: string;
  synthetic: string;
  analytic: string;
  natures: { debit: string; credit: string; both: string };
  active: string;
  inactive: string;
  edit: string;
  save: string;
  cancel: string;
  back: string;
  view: string;
  close: string;
  newChild: string;
  deactivate: string;
  activate: string;
  delete: string;
  savedToast: string;
  createdToast: string;
  confirmSaveTitle: string;
  confirmSave: string;
  /** Linha da tabela de diferenças ("Voltar ao padrão", rascunho do catálogo). */
  diff: { field: string; before: string; after: string };
}

export interface ChartOfAccountsFieldTexts {
  code: string;
  codeHint: string;
  name: string;
  nature: string;
  natureHint: string;
  class: string;
  classHint: string;
  parent: string;
  status: string;
  origin: string;
  originCatalog: string;
  originCustomized: string;
  originOwn: string;
  children: string;
  catalogValue: string;
}

export interface ChartOfAccountsPlanTexts {
  pageTitle: string;
  pageSubtitle: string;
  catalogHint: string;
  customizedHint: string;
  ownHint: string;
  newTitle: string;
  import: string;
  list: {
    filterLabel: string;
    filters: { all: string; catalog: string; custom: string };
    table: { code: string; name: string; class: string; nature: string; categories: string; status: string };
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
  };
  notices: {
    codeTaken: string;
    missingGroup: string;
    nextStep: string;
    create: string;
    dismiss: string;
    dismissedToast: string;
  };
  fields: ChartOfAccountsFieldTexts;
  tabs: { data: string; categories: string; usage: string; history: string };
  categories: { hint: string; empty: string; table: { code: string; name: string }; open: string };
  usage: {
    categories: string;
    categoriesCount: string;
    entries: string;
    entriesCount: string;
    children: string;
    childrenCount: string;
    none: string;
  };
  impact: { categories: string; entries: string };
  leavesCatalogWarning: string;
  revert: {
    action: string;
    title: string;
    body: string;
    confirm: string;
    toast: string;
  };
  removal: {
    leavesCatalog: string;
    notBack: string;
  };
  historyFields: { code: string; name: string; nature: string; active: string; origin: string };
  history: { catalogAuthor: string; catalogReason: string; importReason: string; noticeReason: string };
  importDialog: {
    title: string;
    hint: string;
    template: string;
    templateFile: string;
    templateHeader: { code: string; name: string; nature: string; status: string };
    fileLabel: string;
    fileHint: string;
    dropzoneTitle: string;
    dropzoneDraggingTitle: string;
    changeLabel: string;
    removeLabel: string;
    errorTypeMessage: string;
    errorSizeMessage: string;
    reading: string;
    readError: string;
    summary: { create: string; update: string; delete: string; deactivate: string; unchanged: string };
    sections: { create: string; update: string; delete: string; deactivate: string };
    leavesCatalogTag: string;
    notBackTag: string;
    problemsTitle: string;
    problems: {
      columns: string;
      code_format: string;
      code_duplicate: string;
      name_required: string;
      nature_invalid: string;
      status_invalid: string;
      parent_missing: string;
    };
    empty: string;
    confirm: string;
    confirmTitle: string;
    confirmSimple: string;
    confirmDeleting: string;
    summaryDelete: string;
    summaryDeactivate: string;
    summaryOthers: string;
    importedToast: string;
  };
  errors: {
    nameRequired: string;
    natureRequired: string;
    parentAnalytic: string;
    parentMissing: string;
    codeFull: string;
    inUse: string;
    hasChildren: string;
    revert: { not_from_catalog: string; not_customized: string; catalog_missing: string; code_taken: string };
    deletionsNotAcknowledged: string;
    noticeMissing: string;
  };
}

export interface ChartOfAccountsCatalogTexts {
  pageTitle: string;
  pageSubtitle: string;
  publish: string;
  discard: string;
  tabs: { accounts: string; draft: string; publications: string };
  list: {
    table: { code: string; name: string; class: string; nature: string; tenants: string; status: string };
    standing: string;
    standingHint: string;
    retired: string;
    draftTags: { new: string; change: string; retire: string };
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
  };
  actions: { newChild: string; edit: string; retire: string };
  accountDialog: {
    newTitle: string;
    editTitle: string;
    save: string;
    savedToast: string;
  };
  retireDialog: { title: string; body: string; confirm: string; toast: string };
  draft: {
    emptyTitle: string;
    emptyDescription: string;
    table: { change: string; account: string; before: string; after: string };
    kinds: { new: string; change: string; retire: string };
    undo: string;
    undoneToast: string;
  };
  reach: {
    title: string;
    hint: string;
    summary: string;
    table: { tenant: string; reached: string; notReached: string };
    ownPlan: string;
    none: string;
    statuses: { customized: string; deleted: string; code_taken: string; missing_group: string; absent: string };
  };
  publishDialog: {
    title: string;
    loading: string;
    note: string;
    notePlaceholder: string;
    confirm: string;
    toast: string;
  };
  discardDialog: { title: string; body: string; confirm: string; toast: string };
  publications: {
    emptyTitle: string;
    emptyDescription: string;
    title: string;
    reach: string;
    notices: string;
    changeNew: string;
    changeEdit: string;
    changeRetire: string;
  };
  errors: {
    fingerprint: string;
    emptyDraft: string;
    nameRequired: string;
    natureRequired: string;
    parentAnalytic: string;
    parentMissing: string;
    codeFull: string;
    retireAnalyticOnly: string;
    alreadyRetired: string;
    noChange: string;
    changeMissing: string;
    accountMissing: string;
  };
}

export interface ModuleChartOfAccounts {
  common: ChartOfAccountsCommonTexts;
  plan: ChartOfAccountsPlanTexts;
  catalog: ChartOfAccountsCatalogTexts;
}
