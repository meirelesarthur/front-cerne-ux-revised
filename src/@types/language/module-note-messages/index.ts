// src/@types/language/module-note-messages/index.ts
// -----------------------------------------------------------------------------
// Textos das MENSAGENS DA NOTA (T-08, ESP-09, ESP-13; onda F5 da fila fiscal, 03/12/2026). Protótipo (não portar
// enquanto a API não existir): no protótipo, a tela substitui as "Informações Complementares". As recusas
// (`errors`) são as mesmas do simulador (`mocks/dev-api/handlers/noteMessagesDemo.ts`), que usa o PT-BR.
// -----------------------------------------------------------------------------

/** Rótulos das variáveis da lista fechada (`NOTE_MESSAGE_VARIABLES`, premissa PF5-21). */
export interface NoteMessageVariableLabels {
  produto: string;
  ncm: string;
  quantidade: string;
  unidade: string;
  emissor: string;
  uf_emissor: string;
  destinatario: string;
  uf_destino: string;
  fazenda: string;
}

export interface ModuleNoteMessages {
  pageTitle: string;
  list: {
    pageSubtitle: string;
    filterLabel: string;
    filters: { all: string; active: string; inactive: string };
    allOperations: string;
    table: {
      title: string;
      operations: string;
      appliesTo: string;
      product: string;
      scope: string;
      status: string;
    };
    noOperations: string;
    /** "{count} Operações" quando não cabem os nomes. */
    operationsMany: string;
    view: string;
    edit: string;
    newMessage: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
    /** "Texto novo em {date}". */
    scheduledBadge: string;
    /** Dica da ação sem permissão. */
    readOnlyHint: string;
  };
  status: { active: string; inactive: string };
  destination: { dentro: string; fora: string; ambos: string };
  scopeKind: { cliente: string; fazenda: string; emissor: string };
  allUfs: string;
  allProducts: string;
  /** "{uf} · {destination}". */
  appliesTo: string;
  /** "{kind}: {name}". */
  scopeWith: string;
  variables: NoteMessageVariableLabels;
  templates: {
    button: string;
    title: string;
    description: string;
    standard: string;
    /** "Em branco": criar sem partir de modelo (07/12/2026). */
    blank: string;
    /** "Validado por {name} em {date}". */
    validatedBy: string;
    inUse: string;
    confirm: string;
    cancel: string;
    /** "1 mensagem criada". */
    createdOne: string;
    /** "{count} mensagens criadas". */
    createdMany: string;
    allInUse: string;
  };
  detail: {
    newTitle: string;
    tabs: { data: string; history: string };
    sections: {
      template: string;
      text: string;
      where: string;
      operations: string;
      preview: string;
      general: string;
    };
    fields: {
      template: string;
      title: string;
      text: string;
      scheduledText: string;
      uf: string;
      destination: string;
      product: string;
      scopeKind: string;
      farm: string;
      issuer: string;
      operations: string;
      status: string;
    };
    hints: {
      template: string;
      /** Aviso permanente da T-08, só como dica do campo Texto. */
      text: string;
      uf: string;
      destination: string;
      product: string;
      scope: string;
      operations: string;
      preview: string;
    };
    /** "{count} de {max} caracteres". */
    textCounter: string;
    insertVariable: string;
    /** "A partir de {date}". */
    scheduledFrom: string;
    noOperations: string;
    operationsTable: { operation: string; direction: string; status: string };
    direction: { entrada: string; saida: string };
    operationStatus: { active: string; inactive: string };
    selectPlaceholder: string;
    none: string;
    /** "{name} · validado por {by} em {date}". */
    templateValidated: string;
    standard: string;
    /** Destaque das variáveis no texto. */
    textWithVariables: string;
  };
  preview: {
    issuer: string;
    operation: string;
    destination: string;
    date: string;
    destinationOptions: { dentro: string; fora: string; exterior: string };
    /** "Item {n} · {product}". */
    item: string;
    /** "{count} de {max} caracteres". */
    length: string;
    /** "Acima de {max} caracteres". */
    overLimit: string;
    emptyItem: string;
    thisMessage: string;
    choose: string;
    /** Por que a mensagem não sai na nota do exemplo. */
    notApplied: {
      operation: string;
      uf: string;
      destination: string;
      scope: string;
      inactive: string;
    };
  };
  actions: { edit: string; save: string; cancel: string; back: string; create: string };
  save: {
    title: string;
    createTitle: string;
    confirm: string;
    createConfirm: string;
    savedToast: string;
    createdToast: string;
    /** "1 nota em digitação". */
    draftsOne: string;
    /** "{count} notas em digitação". */
    draftsMany: string;
    /** "1 Operação ligada". */
    operationsOne: string;
    /** "{count} Operações ligadas". */
    operationsMany: string;
    /** "O texto agendado para {date} será substituído." */
    scheduledWarning: string;
  };
  /** Recusas: as mesmas frases do simulador. */
  errors: {
    titleRequired: string;
    titleDuplicate: string;
    textRequired: string;
    /** "{max}". */
    textTooLong: string;
    /** "{names}". */
    invalidVariables: string;
    farmRequired: string;
    issuerRequired: string;
    /** "{issuerUf}" e "{uf}". */
    issuerUf: string;
    templateRequired: string;
    fixBefore: string;
  };
  /** Rótulos dos campos no histórico (C-04). */
  historyFields: {
    title: string;
    text: string;
    uf: string;
    destination: string;
    product: string;
    scope: string;
    operations: string;
    is_enabled: string;
  };
}
