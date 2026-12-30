// src/@types/language/module-operation-fiscal-detail/index.ts
// -----------------------------------------------------------------------------
// Textos das AÇÕES da ficha da Operação (T-06; onda F5 da fila fiscal, 03/12/2026; protótipo, não portar enquanto a
// API não existir): prévia de um item, comparar com o modelo e restaurar o padrão, excluir e gravar. Desde 29/12/2026
// os campos e as abas da ficha ficam em `operationRecord` (iguais aos do front oficial); os rótulos comuns (grupos,
// impostos, recusas, histórico) ficam em `operationFiscal`.
// -----------------------------------------------------------------------------

export interface ModuleOperationFiscalDetail {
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
  hints: {
    name: string;
    origin: string;
  };
  placeholders: { name: string };
  empty: { value: string };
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
  messages: { inactive: string };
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
