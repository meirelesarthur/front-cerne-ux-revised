// src/@types/language/module-request-purchases/quotation-flow.ts
// Textos da COTAÇÃO (lista, finalizar, itens pendentes, aprovação e perfil Simples) trazidos do front oficial em
// 29/12/2026. Usados em `requestPurchases.requestPurchase.form.prototype.quotationFlow`.

export interface ModuleQuotationFlow {
  common: {
    cancel: string;
    requiredField: string;
    empty: string;
  };
  list: {
    coversItems: string;
    pendingOne: string;
    pendingMany: string;
    pendingTitle: string;
    awaitingOne: string;
    awaitingMany: string;
    awaitingTitle: string;
    filterFarm: string;
    filterFrom: string;
    filterTo: string;
    all: string;
  };
  requote: {
    title: string;
    description: string;
    items: string;
    deadline: string;
    providers: string;
    confirm: string;
    success: string;
    /** Recusas: a mesma frase na tela e no simulador. */
    errors: {
      items: string;
      deadline: string;
      deadlinePast: string;
      providers: string;
    };
    nothing: string;
  };
  pendingItems: {
    title: string;
    subtitle: string;
    quantity: string;
    reasons: { refused: string; not_submitted: string; no_quote: string };
    requote: string;
    close: string;
    follow: string;
    nothing: string;
    awaitingDecision: string;
    followDialog: {
      title: string;
      description: string;
      noSuppliers: string;
      coverage: string;
      rejected: string;
      rejectedNote: string;
      heldBlocked: string;
      heldDropped: string;
      success: string;
    };
    closeDialog: {
      title: string;
      description: string;
      items: string;
      justification: string;
      justificationHint: string;
      confirm: string;
      success: string;
      errors: {
        items: string;
        justification: string;
        justificationMax: string;
      };
    };
  };
  detail: {
    ordersCode: string;
    coverageItem: string;
    coverageQuoted: string;
    coverageOrdered: string;
    yes: string;
    no: string;
    itemMovedTo: string;
    itemCanceled: string;
    itemInApproval: string;
    editItemOperation: {
      title: string;
      button: string;
      operation: string;
      sameOperation: string;
      confirm: string;
      success: string;
      closed: string;
      pricedLock: string;
      bonusLock: string;
      movesTop: string;
    };
  };
  finish: {
    plan: {
      title: string;
      items: string;
      routeDirect: string;
      routeAuto: string;
      routeApproval: string;
      routeQuotes: string;
      routeNoRule: string;
      routeNoApprover: string;
      science: string;
      whoApproves: string;
      required: string;
      tier: string;
      excluded: string;
      quotes: string;
      quotesOk: string;
      quotesMissing: string;
      autoWindow: string;
      autoWindowValue: string;
      autoWindowReached: string;
    };
    ordersRule: string;
    uncoveredTitle: string;
    conflictsTitle: string;
    conflictKeep: string;
    conflictsHint: string;
    markRefusedTitle: string;
    markRefusedNext: string;
    paymentOf: string;
    paymentRequired: string;
    paymentMissing: string;
    successUncovered: string;
    openRequote: string;
  };
  approval: {
    approve: string;
    reject: string;
    acknowledge: string;
    returnAction: string;
    waitingFor: string;
    brief: {
      title: string;
      overBest: string;
      best: string;
      cheaper: string;
      pricier: string;
      same: string;
      none: string;
      compareHint: string;
    };
    pendingRound: { label: string; note: string };
  };
  simple: {
    unitPrice: string;
    paymentMethod: string;
    noPrice: string;
    footerMissing: string;
    blockedNoSupplier: string;
    blockedNoPrice: string;
    itemsWithoutPrice: string;
  };
}
