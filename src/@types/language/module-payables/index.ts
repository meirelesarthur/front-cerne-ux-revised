// src/@types/language/module-payables/index.ts
// -----------------------------------------------------------------------------
// Textos de CONTAS A PAGAR do protótipo fiscal (onda F7b da fila fiscal, 03/12/2026; protótipo, não portar enquanto
// a API não existir): lista e detalhe do título a pagar, "Gerar financeiro" da Ordem de compra e o atalho da nota
// de entrada. As recusas (`problems`) são as mesmas do simulador (critério geral 11; `payablesDemo.ts` importa o
// arquivo em PT-BR).
// -----------------------------------------------------------------------------

export type PayableOriginKey = 'document' | 'order' | 'manual';
export type PayableStatusKey = 'open' | 'partial' | 'paid';
export type PayableListViewKey = 'open' | 'paid' | 'all';
export type PayableHistoryKind = 'created_document' | 'created_order' | 'created_manual' | 'adjusted' | 'paid';

export interface ModulePayables {
  pageTitle: string;
  pageSubtitle: string;
  originKinds: Record<PayableOriginKey, string>;
  /** Marcas: {document} (nota) e {code} (ordem). */
  originLabels: Record<PayableOriginKey, string>;
  status: Record<PayableStatusKey, string>;
  list: {
    viewsLabel: string;
    views: Record<PayableListViewKey, string>;
    searchPlaceholder: string;
    columns: {
      code: string;
      provider: string;
      origin: string;
      nextDue: string;
      value: string;
      /** Linha embaixo do valor quando já houve pagamento. Marca {value}. */
      balance: string;
    };
    /** Uma parcela (singular). */
    installmentsCountOne: string;
    /** Marca {count}. */
    installmentsCount: string;
    newTitle: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
  };
  detail: {
    /** Marca {code}. */
    title: string;
    /** Marcas {provider} e {value}. */
    subtitle: string;
    back: string;
    tabs: { data: string; history: string };
    sections: { data: string; installments: string; apportionment: string };
    fields: {
      provider: string;
      farm: string;
      description: string;
      origin: string;
      launchedAt: string;
      launchedBy: string;
      value: string;
      balance: string;
    };
    installments: { seq: string; due: string; value: string; status: string; total: string };
    installmentStatus: { open: string; paid: string };
    /** Marca {value}. */
    stockPart: string;
    /** Marca {value}. */
    apportionedPart: string;
    stockHint: string;
    apportionmentHint: string;
    allStock: string;
    openDocument: string;
    openOrder: string;
    /** Marcas {name} e {date}. */
    adjustedBy: string;
    notFound: string;
  };
  history: {
    ariaLabel: string;
    empty: string;
    /** Marcas: {document}, {code}, {seq}. */
    kinds: Record<PayableHistoryKind, string>;
  };
  /** As recusas da regra `payableFromPurchase` (as mesmas do simulador). */
  problems: {
    documentHasPayable: string;
    orderHasPayable: string;
    orderHasInvoice: string;
    orderNotDone: string;
    provider: string;
    value: string;
    installments: { empty: string; date: string; value: string; sum: string };
  };
  next: {
    duplicate: string;
    order: string;
    installments: string;
    apportionment: string;
    provider: string;
  };
  /** "Gerar financeiro" na Ordem de compra (ESP-25, regra 5). */
  generate: {
    action: string;
    viewAction: string;
    title: string;
    /** Marcas {code} e {provider}. */
    subtitle: string;
    inheritedHint: string;
    fields: { provider: string; farm: string; value: string; description: string };
    /** Marca {code}. */
    description: string;
    installmentsTitle: string;
    dueDate: string;
    installmentValue: string;
    addInstallment: string;
    removeInstallment: string;
    /** Marcas {sum} e {total}. */
    installmentsBalance: string;
    apportionmentTitle: string;
    cancel: string;
    confirm: string;
    /** Marca {code}. */
    created: string;
  };
  /** Títulos na aba Pagamento da Ordem e o atalho da nota de entrada. */
  links: {
    orderPayablesTitle: string;
    orderPayablesHint: string;
    /** Marca {code}. */
    entryLaunched: string;
    viewPayable: string;
  };
}
