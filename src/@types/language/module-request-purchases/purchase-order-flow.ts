// src/@types/language/module-request-purchases/purchase-order-flow.ts
// Textos da ORDEM DE COMPRA (detalhe, lista e avulsa) trazidos do front oficial em 29/12/2026.
// Usados em `requestPurchases.requestPurchase.form.prototype.orderFlow`.

export interface ModulePurchaseOrderFlow {
  common: {
    cancel: string;
    moreActions: string;
    previousPage: string;
    nextPage: string;
    pageOf: string;
    periodStart: string;
    periodEnd: string;
    historyTab: string;
    historyTitle: string;
    historyWhen: string;
    noSupplierContact: string;
  };
  /** Recusas: a mesma frase na tela e no simulador. */
  refusals: {
    cancelStage: string;
    cancelAboveBalance: string;
    cancelJustification: string;
    lineNotFound: string;
    installmentsStage: string;
    installmentsNoPayable: string;
    installmentsRequired: string;
    installmentsBeforeOrder: string;
    installmentsSum: string;
    deliveryStage: string;
    taxesStage: string;
    physicalStage: string;
    cteStage: string;
    cteNoBalance: string;
    cteUsed: string;
    cteAccept: string;
    duplicateItem: string;
    harvestOutOfPeriod: string;
    forbidden: string;
  };
  harvest: {
    label: string;
    hint: string;
    placeholder: string;
    noneForDate: string;
    period: string;
  };
  orderList: {
    title: string;
    subtitle: string;
    newOrder: string;
    viewsAriaLabel: string;
    views: { abertas: string; em_aprovacao: string; recebidas: string; todas: string };
    // UT-001127: filtro de origem ao lado da visão, acima da busca.
    originAriaLabel: string;
    origins: { todas: string; cotacao: string; avulsa: string };
    columns: {
      situation: string;
      code: string;
      supplier: string;
      operation: string;
      origin: string;
      farm: string;
      forecast: string;
      total: string;
      balance: string;
    };
    withBalance: string;
    noBalance: string;
    empty: string;
    // UT-001181 (item 6): filtro lateral da lista de Ordens.
    emptyFiltered: string;
    filterTitle: string;
    filter: {
      supplier: string;
      farm: string;
      operation: string;
      situation: string;
    };
  };
  orderDetail: {
    title: string;
    /** Subtítulo do cabeçalho (divergências de layout de Compras, seção 9). */
    subtitle: string;
    tabs: { items: string; delivery: string; payment: string; invoices: string; origin: string };
    sections: { data: string };
    fields: {
      supplier: string;
      phone: string;
      farm: string;
      date: string;
      forecast: string;
      place: string;
      /** Aba Entrega do detalhe (layout do UX). */
      deliveryNote: string;
      /** Primeira previsão de entrega (22/12/2026), mostrada quando a atual foi trocada. */
      originalForecast: string;
      operation: string;
      financialTotal: string;
      orderTotal: string;
      financialTotalHint: string;
      orderTotalHint: string;
      /** UT-001219: IBS e CBS que somam no total a pagar. */
      payableTaxes: string;
      payableTaxesHint: string;
      /** Saldo cancelado em valor (22/12/2026): sai do total a pagar. */
      canceledTotal: string;
      canceledTotalHint: string;
      /** Aviso da aba Pagamento quando as parcelas aparecem ajustadas ao saldo cancelado. */
      installmentsAdjusted: string;
      installmentsCheck: string;
      bonusTotal: string;
      rejection: string;
      paymentMethod: string;
      freight: string;
      insurance: string;
      other: string;
      /** Desconto da proposta: a API o devolve como "Outras despesas" negativa (UT-001103). */
      discount: string;
      origin: string;
      parent: string;
      siblingOrders: string;
      siblingOrdersCurrent: string;
    };
    lines: {
      number: string;
      item: string;
      operation: string;
      quantity: string;
      unitPrice: string;
      total: string;
      received: string;
      canceled: string;
      balance: string;
      bonus: string;
      originItem: string;
      /** UT-001221 (VI-4, parte da OC): valor do item com IBS/CBS, gravado pela API. */
      itemValue: string;
      /** Dica do cabeçalho quando a cobrança de IBS/CBS ainda não vale (chave do ano "Não"). */
      itemValueInformative: string;
    };
    invoicesEmpty: string;
    /** Vazio de cada aba (mesmo quadro tracejado da aba Notas fiscais). */
    tabEmpty: {
      items: string;
      delivery: string;
      payment: string;
      origin: string;
    };
    /** Situação do pagamento: parcelas dos títulos a pagar da Ordem. */
    paymentStatus: {
      title: string;
      hint: string;
      payable: string;
      installment: string;
      dueDate: string;
      value: string;
      balance: string;
      status: string;
      paid: string;
      partial: string;
      open: string;
      overdue: string;
    };
    /** FE-180-12a (5.1): quem não tem permissão de nota não vincula; a nota vem pelo Fiscal. */
    invoicesFiscalHint: string;
    /** FE-180-12b (5.2): notas da Ordem com os itens de cada uma; estornada com selo, sem ações. */
    invoices: {
      title: string;
      /** Marcas {number} e {series}. */
      label: string;
      /** Marca {number} (sem série). */
      labelNoSeries: string;
      emission: string;
      value: string;
      linkedAt: string;
      reversedAt: string;
      reversedBadge: string;
      reversedHint: string;
      openInvoice: string;
      noItems: string;
      itemsAriaLabel: string;
      columns: {
        item: string;
        invoiced: string;
        received: string;
        orderPrice: string;
        invoicePrice: string;
        diff: string;
        decision: string;
      };
      sources: {
        entry_conference: string;
        link_invoice: string;
        legacy_receipt: string;
        physical_check: string;
        link_cte: string;
      };
      decisions: { none: string; accept: string; adjust: string };
    };
    actions: {
      transfer: string;
      receive: string;
      informStatus: string;
      orderPdf: string;
      sendOrder: string;
      /** FE-180-12a (5.1): leva à nota de entrada por conferência com a ordem marcada. */
      linkInvoice: string;
      /** FE-180-12b (5.3) e 12c (5.4). */
      physicalCheck: string;
      generateFinancial: string;
      viewPayable: string;
      cancelBalance: string;
      editInstallments: string;
      /** 22/12/2026: "Editar entrega" da Ordem em aberto. */
      editDelivery: string;
    };
    sendOrderSuccess: string;
    receiveSuccess: string;
    /** Transferir não vale com a Ordem em aprovação. */
    transferInApproval: string;
    /** 22/12/2026: diálogo "Editar entrega". */
    deliveryDialog: { title: string; save: string; success: string; freightLocked: string };
  };
  cancelBalance: {
    title: string;
    description: string;
    line: string;
    quantity: string;
    available: string;
    justification: string;
    confirm: string;
    success: string;
    nothingSelected: string;
  };
  physicalConference: {
    title: string;
    description: string;
    note: string;
    notePlaceholder: string;
    items: string;
    balance: string;
    quantity: string;
    concludes: string;
    concludesHint: string;
    ordered: string;
    received: string;
    canceled: string;
    done: string;
    /** Como o saldo baixa. Marca {operation}. */
    productRule: string;
    productRuleNoOperation: string;
    serviceRule: string;
    doneRule: string;
    /** Efeito da baixa sem nota. Marcas {quantity} e {remaining}. */
    concludeFull: string;
    concludePartial: string;
    concludeEmpty: string;
    /** Marca {balance}. */
    concludeExceeds: string;
    /** Diferença do conferido para o saldo. Marcas {difference} e {balance}. */
    differenceBelow: string;
    differenceAbove: string;
    registerOnly: string;
    previous: string;
    /** Marcas {quantity}, {date} e {name}. */
    previousLine: string;
    recorded: string;
    confirm: string;
    success: string;
    nothingSelected: string;
    listTitle: string;
    listEmpty: string;
    when: string;
    who: string;
    what: string;
    concluded: string;
    /** Marcas {item} e {quantity}. */
    itemLine: string;
  };
  installments: {
    title: string;
    number: string;
    /** Rótulo da linha: "{n}ª parcela" (UT-001181). */
    numbered: string;
    dueDate: string;
    value: string;
    /** Coluna "Forma" de cada parcela da Ordem. */
    paymentMethod: string;
    /** Coluna "%" ligada ao valor da parcela. */
    percent: string;
    add: string;
    remove: string;
    /** UT-001139 — gerador igual ao da Venda de Animais. */
    hint: string;
    count: string;
    firstDueDate: string;
    interval: string;
    generate: string;
    regenerateTitle: string;
    regenerateDescription: string;
    sumHint: string;
    validation: {
      countRequired: string;
      /** {max} */
      countMax: string;
      firstDateRequired: string;
      intervalRequired: string;
      /** {max} */
      intervalMax: string;
      totalRequired: string;
      shareTooSmall: string;
    };
    total: string;
    expected: string;
    diff: string;
    matches: string;
    save: string;
    success: string;
    empty: string;
    dueDateRequired: string;
    valueRequired: string;
    /** UT-001181 (4a/4b): "Gerar parcelas" só com o total a pagar calculado e atualizado. */
    waitingTotal: string;
    /** UT-001181 (4c): ordem sem valor a pagar (ex.: só bonificação) não tem parcelas. */
    noPayable: string;
    /** UT-001181 (4c): há parcelas preenchidas numa ordem sem valor a pagar. */
    noPayableRemove: string;
    /** UT-001181 (4d): atalho quando a soma não fecha — {total}. */
    redistribute: string;
    redistributeHint: string;
    /** Rodapé das parcelas: o que falta (ou passou) e o botão que completa sem mexer no digitado. */
    complete: {
      missing: string;
      over: string;
      blank: string;
      blankHint: string;
      addLast: string;
      takeLast: string;
      lastHint: string;
    };
  };
  standalone: {
    title: string;
    subtitle: string;
    /** Seção Entrega (opcional) da Nova ordem avulsa; rótulos reaproveitados no detalhe da Ordem. */
    delivery: {
      title: string;
      hint: string;
      freightType: string;
      cif: string;
      fob: string;
      place: string;
      carrier: string;
      unloading: string;
      note: string;
    };
    sections: { general: string; items: string; payment: string; path: string };
    fields: {
      supplier: string;
      description: string;
      operation: string;
      forecast: string;
      forecastHint: string;
      place: string;
      product: string;
      itemDescription: string;
      itemOperation: string;
      itemOperationHint: string;
      quantity: string;
      unitPrice: string;
      brand: string;
      paymentMethod: string;
      freight: string;
      insurance: string;
      other: string;
    };
    addItem: string;
    // UT-001127 (UX): linha de bonificação — Operação que não gera financeiro.
    addBonus: string;
    addBonusUnavailable: string;
    addBonusChoose: string;
    bonusTag: string;
    bonusHint: string;
    removeItem: string;
    clearItem: string;
    financialTotal: string;
    financialTotalHint: string;
    payableTotal: string;
    payableBreakdown: string;
    /** UT-001219: com IBS/CBS somando. `{taxes}` = valor somado. */
    payableBreakdownTaxes: string;
    payableTaxes: string;
    payableHint: string;
    payableCalculating: string;
    bonusTotal: string;
    create: string;
    createDisabledHint: string;
    /** Caminho da ordem: o que falta para calcular. */
    pathWaiting: string;
    /** `{n}` = posição do item. */
    pathIncompleteItem: string;
    incompatibleProduct: string;
    forecastPast: string;
    generateIncompleteItem: string;
    createAndSend: string;
    created: string;
    itemsRequired: string;
  };
  serviceInPurchase: {
    groups: {
      title: string;
      hint: string;
      names: { product: string; service: string; freight: string };
      group: string;
      document: string;
      ordered: string;
      received: string;
      canceled: string;
      balance: string;
    };
    lineGroup: {
      service: string;
      freight: string;
      serviceHint: string;
      freightHint: string;
    };
    cte: {
      action: string;
      title: string;
      description: string;
      search: string;
      empty: string;
      loadError: string;
      columns: { number: string; carrier: string; issued: string; value: string };
      /** `{value}` = saldo do frete. */
      freightBalance: string;
      /** `{cte}` = valor do CT-e; `{balance}` = saldo do frete. */
      aboveBalance: string;
      accept: string;
      confirm: string;
      success: string;
      linkedTitle: string;
      linkedHint: string;
      /** `{number}` e `{series}` do CT-e. */
      label: string;
      linkedValue: string;
      linkedAt: string;
      carrier: string;
    };
    nfse: {
      byValue: string;
      allocations: string;
    };
    split: {
      title: string;
      description: string;
      product: string;
      service: string;
      /** `{count}` = quantidade de itens. */
      items: string;
      /** `{value}` = total a pagar da Ordem. */
      total: string;
      rulesTitle: string;
      rules: { freight: string; expenses: string; installments: string; approval: string };
    };
  };
  taxes: {
    title: string;
    badge: string;
    badgeTotal: string;
    /** `{at}` = data do cálculo; `{rule}` = `payableRule` (se o IBS/CBS soma no total e por quê). */
    hint: string;
    hintNoDate: string;
    /** UT-001219: por regra da API; `none` = Ordem anterior à etapa. */
    payableRule: {
      none: string;
      added: string;
      not_due: string;
      disabled: string;
    };
    /** `{n}` = itens sem estimativa. */
    payableIncomplete: string;
    /** Saldo cancelado com o imposto só informativo (nada soma no total). */
    canceledIncluded: string;
    /** Saldo cancelado com o IBS/CBS somando; `{value}` = imposto das unidades canceladas. */
    canceledDeducted: string;
    columns: {
      item: string;
      cfop: string;
      icms: string;
      ipi: string;
      pis: string;
      cofins: string;
      st: string;
      ibs: string;
      cbs: string;
      total: string;
    };
    noProduct: string;
    noEstimate: string;
    pendenciesHint: string;
    noticesHint: string;
    stAppliesNoValue: string;
    bonus: string;
    totals: string;
    empty: string;
    recalculate: string;
    calculate: string;
    recalculated: string;
    /** `{total}` = novo total a pagar. */
    recalculatedTotal: string;
  };
}
