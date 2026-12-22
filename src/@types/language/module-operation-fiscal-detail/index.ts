// src/@types/language/module-operation-fiscal-detail/index.ts
// -----------------------------------------------------------------------------
// Textos do DETALHE da Operação completa (T-06; onda F5 da fila fiscal, 03/12/2026; protótipo, não portar enquanto
// a API não existir): seções na ordem da T-06, tributação por regime e por UF, prévia de um item, mensagens, onde é
// usada, comparar com o modelo e restaurar o padrão, excluir e gravar. Os rótulos comuns (grupos, impostos, CFOP,
// efeitos, frase da ordem da tributação, recusas, histórico) ficam em `operationFiscal`.
// -----------------------------------------------------------------------------

export interface ModuleOperationFiscalDetail {
  newTitle: string;
  tabs: { data: string; history: string };
  actions: {
    edit: string;
    save: string;
    cancel: string;
    back: string;
    compare: string;
    restore: string;
    deactivate: string;
    activate: string;
    delete: string;
    close: string;
    newMessage: string;
  };
  sections: {
    identification: string;
    cfop: string;
    effects: string;
    products: string;
    taxation: string;
    messages: string;
    usage: string;
  };
  /** Dicas (C-07) das seções. */
  sectionHints: {
    identification: string;
    cfop: string;
    effects: string;
    products: string;
    taxation: string;
    messages: string;
    usage: string;
  };
  fields: {
    name: string;
    description: string;
    template: string;
    origin: string;
    operationType: string;
    intentGroup: string;
    direction: string;
    finality: string;
    status: string;
    usageDescription: string;
    example: string;
    exportEnabled: string;
    productTypes: string;
    purchaseUse: string;
    financialCategory: string;
    requiresPurchaseOrder: string;
    typeLinks: string;
    messages: string;
    usage90d: string;
    drafts: string;
    similar: string;
    completeness: string;
  };
  hints: {
    name: string;
    template: string;
    origin: string;
    operationType: string;
    finality: string;
    cfop: string;
    exportEnabled: string;
    productTypes: string;
    financialCategory: string;
    requiresPurchaseOrder: string;
    messages: string;
    usage90d: string;
    drafts: string;
    similar: string;
  };
  placeholders: {
    name: string;
    description: string;
    financialCategory: string;
    messages: string;
  };
  empty: {
    description: string;
    template: string;
    category: string;
    purchaseUse: string;
    messages: string;
    exceptions: string;
    similar: string;
    value: string;
  };
  taxation: {
    tabs: { regime: string; ufRules: string };
    /** Dica da aba "Padrão por regime". */
    regimeHint: string;
    /** Dica da aba "Regras por UF". */
    ufRulesHint: string;
    noRegimeDefaults: string;
    /** "{uf} · {regime}". */
    ufTitle: string;
    /** "Emissores: {names}". */
    issuers: string;
    /** "Usar a regra da Operação em {uf}". */
    useRule: string;
    /** "Em {uf}, vale a tributação do produto." */
    usesProduct: string;
    /** Dica do interruptor da regra por UF. */
    useRuleHint: string;
    noUfs: string;
    exceptionsTitle: string;
    exceptionsHint: string;
    exceptionStatus: { active: string; scheduled: string; ended: string; inactive: string };
  };
  preview: {
    title: string;
    hint: string;
    issuer: string;
    product: string;
    destination: string;
    exterior: string;
    empty: string;
    cfop: string;
    /** "Destino: {scope}". */
    destinationScope: string;
    scope: { dentro: string; fora: string; exterior: string };
    noCfop: string;
    taxes: string;
    messages: string;
    noMessages: string;
    /** "{count} de {max} caracteres". */
    length: string;
    overLimit: string;
    productNotAccepted: { reason: string; nextStep: string; action: string };
    /** Ajustes fiscais de 18–21/12/2026: alíquotas de PIS/COFINS "Do emissor" e as pendências do item. */
    pisRate: string;
    cofinsRate: string;
    pendencies: string;
    noPendencies: string;
    pendencyTexts: { issuer_pis_cofins_rate_missing: string };
  };
  messages: {
    allUfs: string;
    allProducts: string;
    inactive: string;
    active: string;
  };
  usage: {
    drafts: { none: string; one: string; many: string };
  };
  compare: {
    title: string;
    columns: { field: string; current: string; template: string };
    differs: string;
    none: string;
    /** "Voltam ao padrão do modelo: {fields}." */
    restoreWarning: string;
  };
  delete: {
    title: string;
    /** "{name}". */
    description: string;
    confirm: string;
    inUseTitle: string;
    deletedToast: string;
  };
  save: {
    title: string;
    titleActivate: string;
    titleDeactivate: string;
    titleRestore: string;
    confirm: string;
    savedToast: string;
    restoredToast: string;
    /** "Vale para notas a partir de {date}." */
    savedDescription: string;
    impact: {
      draftsOne: string;
      draftsMany: string;
      exceptionsOne: string;
      exceptionsMany: string;
      messagesOne: string;
      messagesMany: string;
    };
    /** "{names}" — uma parecida. */
    similarOne: string;
    /** "{count}" e "{names}". */
    similarMany: string;
  };
  errors: {
    notFoundNextStep: string;
  };
}
