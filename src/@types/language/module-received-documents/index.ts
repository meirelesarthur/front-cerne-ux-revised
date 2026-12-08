// src/@types/language/module-received-documents/index.ts
// -----------------------------------------------------------------------------
// Textos dos DOCUMENTOS RECEBIDOS (T-12, ESP-18) e da NOTA DE ENTRADA POR CONFERÊNCIA (T-13, ESP-19). Onda F7a da
// fila fiscal (03/12/2026; protótipo, não portar enquanto a API não existir). As recusas são as mesmas do simulador
// (critério geral 11): `manifest.errors`, `upload.errors`, `saveFilter.errors`, `entry.blocks` e `entry.errors`.
// Plurais em pares `One`/`Many` (`{count}` no plural). Sem "Ignorar" desde 04/12/2026 (decisão do dono, presunção 13).
// -----------------------------------------------------------------------------

export type ReceivedKindKey = 'nfe' | 'nfse';
export type ManifestStateKey = 'pending' | 'awareness' | 'confirmed' | 'unknown' | 'notPerformed';
export type ManifestEventKey = 'awareness' | 'confirmed' | 'unknown' | 'notPerformed';
export type LaunchStateKey = 'toLaunch' | 'draft' | 'divergent' | 'awaitingApproval' | 'launched' | 'linked';
export type ReceivedViewKey = 'pending' | 'divergent' | 'awaitingApproval' | 'launched' | 'all';
export type EntryDestinationKey = 'stock' | 'asset' | 'expense';
export type EntryCostTimingKey = 'now' | 'onExit' | 'asset';
export type EntryHistoryKind =
  | 'captured'
  | 'uploaded'
  /** 07/12/2026: nota sem XML, digitada por quem lança (`{reason}`). */
  | 'typed'
  | 'manifested'
  | 'draft'
  | 'launched'
  | 'linked'
  | 'approval'
  | 'approved'
  | 'rejected'
  | 'memory_learned'
  | 'memory_corrected'
  /** Onda F8: a nota abriu o saldo de entrega futura; a remessa baixou o saldo de uma entrega futura. */
  | 'delivery_opened'
  | 'delivery_received';

/** Bloqueio (C-16): motivo e próximo passo. */
export interface EntryBlockText {
  reason: string;
  nextStep: string;
}

/** Bloqueio com contagem: motivo no singular e no plural (`{count}`). */
export interface EntryCountBlockText {
  reasonOne: string;
  reasonMany: string;
  nextStep: string;
}

export interface ModuleReceivedDocuments {
  kinds: Record<ReceivedKindKey, string>;
  /** "NF-e 5612 · Série 1". */
  numberSeries: string;
  /** "NFS-e 2026/118". */
  numberOnly: string;
  manifestStates: Record<ManifestStateKey, string>;
  launchStates: Record<LaunchStateKey, string>;

  list: {
    pageTitle: string;
    pageSubtitle: string;
    captureLast: string;
    captureFailed: string;
    captureHint: string;
    viewsLabel: string;
    views: Record<ReceivedViewKey, string>;
    kindLabel: string;
    kindAll: string;
    issuerLabel: string;
    issuerAll: string;
    issuerIe: string;
    searchPlaceholder: string;
    saveFilter: string;
    deleteFilter: string;
    columns: {
      document: string;
      supplier: string;
      issuer: string;
      value: string;
      manifest: string;
      launch: string;
      order: string;
    };
    orderSuggested: string;
    orderLinked: string;
    orderAwaiting: string;
    manifestNotApplicable: string;
    selectRow: string;
    selectPage: string;
    selectedOne: string;
    selectedMany: string;
    clearSelection: string;
    selectionLimit: string;
    actionsLabel: string;
    upload: string;
    /** 07/12/2026: caminho secundário, "Nota sem XML". */
    manual: string;
    /** `noPermission`: dica da ação desabilitada no vazio guiado (07/12/2026). */
    empty: { title: string; description: string; filteredTitle: string; filteredDescription: string; noPermission: string };
    actions: {
      launch: string;
      viewLaunch: string;
      launchReturn: string;
      launchAnimal: string;
      manifest: string;
      downloadXml: string;
      /** Onda F8: devolução a partir do documento lançado (T-14). */
      returnDocument: string;
    };
    toasts: { filterSaved: string; filterDeleted: string };
  };

  manifest: {
    title: string;
    titleMany: string;
    eventLabel: string;
    events: Record<ManifestEventKey, string>;
    eventHints: Record<ManifestEventKey, string>;
    reasonLabel: string;
    reasonPlaceholder: string;
    counter: string;
    confirm: string;
    cancel: string;
    doneOne: string;
    doneMany: string;
    errors: {
      event: string;
      reasonMin: string;
      reasonMax: string;
      onlyNfe: string;
      limit: string;
      empty: string;
    };
  };

  saveFilter: {
    title: string;
    nameLabel: string;
    namePlaceholder: string;
    confirm: string;
    errors: { name: string; duplicate: string };
  };

  upload: {
    title: string;
    fileLabel: string;
    dropzone: string;
    dropzoneDragging: string;
    changeFile: string;
    removeFile: string;
    confirm: string;
    done: string;
    errors: { file: string; type: string; invalid: string; cte: string; duplicate: string };
  };

  /**
   * Nota de entrada sem XML (decisão do dono, 07/12/2026): caminho secundário, com motivo obrigatório. `errors` são
   * as recusas do simulador, com a mesma frase (`manualEntryProblemText`: `{row}`, `{min}`, `{max}`).
   */
  manual: {
    title: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    reasons: Record<'producerNote' | 'animalsGta' | 'supplierWithoutNfe' | 'other', string>;
    reasonTextLabel: string;
    reasonTextPlaceholder: string;
    supplier: string;
    supplierPlaceholder: string;
    issuer: string;
    issuerPlaceholder: string;
    number: string;
    series: string;
    issuedAt: string;
    items: string;
    item: { description: string; unit: string; quantity: string; unitPrice: string };
    addItem: string;
    removeItem: string;
    confirm: string;
    /** "{document}", "{supplier}". */
    done: string;
    /** Origem do documento, no cabeçalho da ficha e na lista. */
    sources: Record<'xml' | 'manual', string>;
    /** Dica da origem digitada: "{reason}". */
    sourceReason: string;
    notXml: string;
    errors: Record<
      | 'reason'
      | 'reasonText'
      | 'supplier'
      | 'issuer'
      | 'number'
      | 'issuedAt'
      | 'issuedFuture'
      | 'items'
      | 'itemDescription'
      | 'itemUnit'
      | 'itemQuantity'
      | 'itemPrice',
      string
    > & { duplicate: string };
  };

  entry: {
    pageTitle: string;
    title: string;
    subtitle: string;
    pickTitle: string;
    pickSubtitle: string;
    pickOrderSubtitle: string;
    pickEmpty: string;
    pickOrderEmpty: string;
    /** 07/12/2026: ficha em abas; a conferência por item abre primeiro (`data` ficou só para o rótulo antigo). */
    tabs: { data: string; history: string; conference: string; payment: string; apportionment: string; document: string };
    /** Cabeçalho fixo da ficha (`RecordHeader`, 07/12/2026). */
    header: {
      issuer: string;
      operation: string;
      severalOperations: string;
      source: string;
      total: string;
      /** Rótulo do estado pronto da completude. */
      ready: string;
      /** O que falta barra o lançamento, não a emissão: "Falta para lançar · {count}". */
      missingToLaunch: string;
      /** A nota já lançada (estado neutro da completude). */
      checked: string;
    };
    sections: { document: string; order: string; items: string; taxes: string; payment: string; delivery: string };
    fields: {
      supplier: string;
      number: string;
      key: string;
      issuedAt: string;
      farm: string;
      value: string;
      order: string;
      product: string;
      operation: string;
      destination: string;
      warehouse: string;
      supplierCode: string;
      installments: string;
      dueDate: string;
      installmentValue: string;
    };
    placeholders: { product: string; operation: string; warehouse: string; delivery: string };
    /** Onda F8 (ESP-20): entrega futura e simples remessa na conferência. */
    delivery: {
      field: string;
      futureDestination: string;
      futureHint: string;
      shipmentHint: string;
      /** Safra escolhida na nota de entrega futura (presunção 16, 04/12/2026). */
      harvest: string;
      harvestPlaceholder: string;
      option: string;
      proposed: string;
      proposedHint: string;
      balanceAria: string;
      thisShipment: string;
      openPanel: string;
      launchedFuture: string;
      launchedShipment: string;
    };
    noOrder: string;
    orderOption: string;
    orderSuggested: string;
    orderSuggestedHint: string;
    openOrder: string;
    orderBalanceAria: string;
    conferenceAria: string;
    destinations: Record<EntryDestinationKey, string>;
    costTiming: Record<EntryCostTimingKey, string>;
    destinationHint: string;
    createProduct: string;
    completeProduct: string;
    correctionHint: string;
    taxes: {
      columns: { item: string; icms: string; ipi: string; pis: string; cofins: string };
      hint: string;
      total: string;
    };
    payment: {
      stockPart: string;
      apportionedPart: string;
      stockPartHint: string;
      inheritedHint: string;
      noFinancial: string;
      installmentsBalance: string;
      addInstallment: string;
      removeInstallment: string;
      apportionmentTitle: string;
    };
    blocks: {
      launched: EntryBlockText;
      supplier: EntryBlockText;
      orderCancelled: EntryBlockText;
      duplicate: EntryBlockText;
      orderRequired: EntryBlockText;
      noProduct: EntryCountBlockText;
      noOperation: EntryCountBlockText;
      /** O motivo é a frase da Operação (`fiscalOperations.productFilter.notAccepted`), a mesma da Ordem. */
      productTypeNext: string;
      undecided: EntryCountBlockText;
      adjust: EntryCountBlockText;
      empty: EntryBlockText;
      warehouse: EntryCountBlockText;
      installments: Record<'empty' | 'date' | 'value' | 'sum', string>;
      installmentsNext: string;
      apportionmentNext: string;
    };
    actions: {
      saveDraft: string;
      confirm: string;
      back: string;
      createOrder: string;
      openOperation: string;
      uploadXml: string;
      chooseDocument: string;
      /** Onda F8: devolução a partir da nota lançada (T-14). */
      returnDocument: string;
    };
    confirmDialog: {
      title: string;
      /** Onda F8: entrega futura (fica a receber; o título nasce agora) e remessa (baixa o saldo). */
      futureOne: string;
      futureMany: string;
      shipment: string;
      stockOne: string;
      stockMany: string;
      expenseOne: string;
      expenseMany: string;
      assetOne: string;
      assetMany: string;
      order: string;
      confirm: string;
    };
    launchInfo: {
      launched: string;
      linked: string;
      awaitingApproval: string;
      rejectedBand: string;
    };
    toasts: {
      draftSaved: string;
      launched: string;
      linked: string;
      awaitingApproval: string;
    };
    history: {
      ariaLabel: string;
      empty: string;
      kinds: Record<EntryHistoryKind, string>;
    };
    errors: {
      notFound: string;
      notEditable: string;
      decision: string;
    };
  };
}
