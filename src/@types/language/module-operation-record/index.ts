// src/@types/language/module-operation-record/index.ts
// -----------------------------------------------------------------------------
// Textos da FICHA da Operação igual à do front oficial (29/12/2026; protótipo, não portar enquanto a API não existir):
// oito abas, campos da OPER0030, CFOP de contribuinte e não contribuinte, CFOPs e CST's especiais, tributação por
// regime e por UF, tabela de mensagens e "Onde é usada". Nomes e opções do ERP.
// -----------------------------------------------------------------------------

type Codes<K extends string> = Record<K, string>;

export interface ModuleOperationRecord {
  newTitle: string;
  ariaTabs: string;
  code: string;
  tabs: Codes<'settings' | 'financialTax' | 'cfop' | 'pisCofins' | 'messages' | 'taxation' | 'usage' | 'history'>;
  blocks: Codes<'identification' | 'settings' | 'financial' | 'taxes' | 'cst' | 'specialCsts' | 'cfops' | 'specialCfops'>;
  notUsed: string;
  listPending: string;
  fields: Codes<
    | 'code'
    | 'name'
    | 'documentType'
    | 'operationType'
    | 'finality'
    | 'direction'
    | 'status'
    | 'origin'
    | 'accounting'
    | 'fiscal'
    | 'fiscalClosing'
    | 'requiresPurchaseOrder'
    | 'requiresInvoiceLink'
    | 'requiresOrderLink'
    | 'requiresCteLink'
    | 'requiresVehicleLink'
    | 'serviceKind'
    | 'priceType'
    | 'stockMovement'
    | 'stockControl'
    | 'spedPayment'
    | 'generatesPayable'
    | 'generatesReceivable'
    | 'financialCategory'
    | 'debitNoteType'
    | 'creditNoteType'
    | 'apportionsSource'
    | 'taxOrigin'
    | 'taxDirection'
    | 'zeroSimplesValues'
    | 'simplesReturnCst'
    | 'sendsToReinf'
    | 'cstPis'
    | 'cstCofins'
    | 'creditBase'
    | 'calculates'
    | 'specialKind'
    | 'specialCalculates'
    | 'specialPis'
    | 'specialCofins'
    | 'specialDescription'
  >;
  hints: Codes<
    | 'code'
    | 'operationType'
    | 'operationTypeLocked'
    | 'direction'
    | 'requiresPurchaseOrder'
    | 'serviceKind'
    | 'stock'
    | 'financialCategory'
    | 'debitNote'
    | 'creditNote'
    | 'taxOrigin'
    | 'taxDirection'
    | 'calculates'
    | 'specialCsts'
    | 'simplesCst'
  >;
  placeholders: Codes<'automatic' | 'none' | 'choose'>;
  /** "{n}/{max}" do contador da Descrição. */
  counter: string;
  options: {
    documentSituation: Codes<'00' | '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08'>;
    serviceKind: Codes<'1' | '2' | '3' | '4'>;
    priceType: Codes<'1' | '2' | '3' | '4' | '5' | '6'>;
    stockMovement: Codes<'3' | '4'>;
    stockControl: Codes<'0' | '1' | '2' | '3' | '4' | '5'>;
    spedPayment: Codes<'0' | '1' | '2'>;
    debitNote: Codes<'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08'>;
    creditNote: Codes<'01' | '02' | '03' | '04' | '05'>;
    taxOrigin: Codes<'L' | 'E'>;
    taxDirection: Codes<'E' | 'S'>;
    specialCst: Codes<'simples_nacional' | 'autonomous_freight' | 'storage_service'>;
  };
  cfop: {
    contributorNote: string;
    fields: Codes<'inside' | 'inside_non_contributor' | 'outside' | 'outside_non_contributor'>;
    hints: Codes<'inside' | 'inside_non_contributor' | 'outside' | 'outside_non_contributor'>;
    /** Leitura do campo vazio: "Repete {code}". */
    repeats: string;
    specialHint: string;
    add: string;
    empty: string;
    kindColumn: string;
    kinds: Codes<'export' | 'receipt_invoice' | 'fuel' | 'st'>;
    kindNotes: Codes<'export' | 'receipt_invoice' | 'fuel' | 'st'>;
    slots: Codes<'inside_contributor' | 'inside_non_contributor' | 'outside_contributor' | 'outside_non_contributor'>;
    remove: string;
    removeRow: string;
    /** "{kind}: {slot}". */
    cell: string;
    entryNoExport: string;
  };
  pisCofins: { add: string; remove: string; removeRow: string; empty: string; byUf: string; taxedWithNo: string };
  taxation: {
    orderTitle: string;
    order: string;
    tabs: Codes<'defaults' | 'byUf'>;
    columns: Codes<'uf' | 'icms_cst' | 'icms_csosn' | 'icms_rate' | 'ipi_cst' | 'pis_cst' | 'cofins_cst'>;
    addDefault: string;
    addByUf: string;
    remove: string;
    emptyDefaults: string;
    emptyByUf: string;
  };
  messages: {
    columns: Codes<'uf' | 'farm' | 'scope' | 'message' | 'stMessage'>;
    hint: string;
    anyUf: string;
    allFarms: string;
    scopes: Codes<'both' | 'state' | 'interstate'>;
    add: string;
    addUfs: string;
    remove: string;
    removeRow: string;
    cell: string;
    empty: string;
  };
  usage: {
    documents: { title: string; nfe: string; cte: string; transfer_nfe: string; return: string; total: string; none: string };
    drafts: { title: string; empty: string; open: string };
    messages: { title: string; none: string; one: string; many: string };
    ibsCbs: { title: string; empty: string; outbound: string; inbound: string; open: string; error: string };
    similar: { title: string; empty: string };
  };
  validation: {
    required: string;
    cfopFormat: string;
    cfopDirection: string;
    cfopExportRange: string;
    cfopExportImport: string;
    specialDuplicated: string;
    specialRowEmpty: string;
    specialExportEntry: string;
    rate: string;
    duplicatedTaxation: string;
    messageRequired: string;
    duplicatedMessage: string;
    debitNoteRequired: string;
    creditNoteRequired: string;
    freightCstRequired: string;
    duplicatedSpecialCst: string;
  };
  save: { createTitle: string; createdToast: string };
}
