import type { ModuleFiscalReturn } from '@/@types/language/module-fiscal-return';

export const languageFiscalReturn: ModuleFiscalReturn = {
  pageTitle: 'Return',
  title: 'Return of {document}',
  subtitleEntry: 'Purchase from {partner} · issued on {date}',
  subtitleSale: 'Sale to {partner} · issued on {date}',
  kinds: { entry: 'Purchase return', sale: 'Sales return' },
  sections: {
    source: 'Source invoice',
    operation: 'Operation and partner',
    items: 'Items to return',
    taxes: 'Return taxes',
    transport: 'Freight and reason',
    returns: 'Returns of this invoice',
  },
  fields: {
    document: 'Number and series',
    supplier: 'Supplier',
    customer: 'Customer',
    issuedAt: 'Issue date',
    farm: 'Farm',
    value: 'Invoice value',
    issuer: 'Issuer',
    operation: 'Operation',
    cfop: 'CFOP',
    reason: 'Return reason',
    notes: 'Note',
    freight: 'Freight',
    partnerReason: 'Reason for changing the partner',
    changePartner: 'Change partner',
  },
  placeholders: {
    operation: 'Choose the operation',
    reason: 'E.g.: product delivered in excess',
    notes: 'Goes in the additional information of the invoice',
    partner: 'Choose the partner',
    partnerReason: 'E.g.: the return goes to another branch of the partner',
  },
  hints: {
    operation: 'Only operations that undo the operation of the source invoice are shown.',
    taxes: 'Taxes are the ones of the source invoice, in proportion to the returned quantity.',
    partner: 'The partner is the one of the source invoice. Changing it requires permission and is recorded with the reason.',
    partnerLocked: 'You are not allowed to change the partner of the return.',
    quantity: 'Enter how much to return of each item, up to the balance.',
  },
  balance: {
    item: 'Item',
    bought: 'Bought',
    sold: 'Sold',
    returned: 'Already returned',
    balance: 'Balance',
    toReturn: 'Return',
    toReturnAria: 'Quantity to return of {item}',
    zeroHint: 'The whole item was already returned.',
    fieldErrors: { overBalance: 'Over the balance.', invalid: 'Invalid quantity.' },
  },
  taxes: {
    columns: {
      item: 'Item',
      quantity: 'Quantity',
      products: 'Products',
      icms: 'ICMS',
      ipi: 'IPI',
      pis: 'PIS',
      cofins: 'COFINS',
    },
    total: 'Total',
  },
  returns: {
    ariaLabel: 'Returns of this invoice',
    empty: 'No returns of this invoice.',
    columns: { number: 'NF-e', date: 'Date', operation: 'Operation', total: 'Total', status: 'Status' },
    statuses: { processing: 'Sending', authorized: 'Authorized', rejected: 'Rejected', cancelled: 'Cancelled' },
    numberPending: 'Sending',
    cancel: 'Cancel return',
  },
  emptyState: 'All items of this invoice were already returned.',
  blocks: {
    cancelled: {
      reason: 'The source invoice is cancelled.',
      nextStep: 'There is nothing to return from a cancelled invoice.',
    },
    notLaunched: {
      reason: 'The source invoice has not been entered yet.',
      nextStep: 'Confirm the invoice entry and come back to return.',
    },
    exhausted: {
      reason: 'All items of this invoice were already returned.',
      nextStep: 'To return again, cancel a return of this invoice.',
    },
    overBalance: {
      reason: 'The quantity of {item} exceeds the balance of {balance} {unit}.',
      nextStep: 'Return at most the item balance.',
    },
    invalid: {
      reason: 'The quantity of {item} is not valid.',
      nextStep: 'Enter a positive number with up to 3 decimal places.',
    },
    empty: {
      reason: 'No items to return.',
      nextStep: 'Enter the quantity of at least one item.',
    },
    noOperation: {
      reason: 'The return operation is missing.',
      nextStep: 'Choose the operation.',
    },
    operation: {
      reason: 'The operation {operation} does not undo the operation of the source invoice.',
      nextStep: 'Choose one of the operations offered.',
    },
    partnerPermission: {
      reason: 'You are not allowed to change the partner of the return.',
      nextStep: 'Go back to the partner of the source invoice or ask someone with the permission.',
    },
    partnerReason: {
      reason: 'The reason for changing the partner is missing.',
      nextStep: 'Enter why the return goes to another partner.',
    },
    reason: {
      reason: 'The return reason is missing.',
      nextStep: 'Enter the reason.',
    },
    reasonLength: {
      reason: 'The reason exceeds {max} characters.',
      nextStep: 'Shorten the reason.',
    },
  },
  actions: {
    back: 'Back',
    check: 'Check and issue',
    openSource: 'Open the source invoice',
    cancel: 'Cancel return',
  },
  cancel: {
    summaryReturn: 'Return NF-e {number} · {partner} · {total}',
    summaryBalance: 'The item balance goes back to the source invoice.',
  },
  toasts: {
    authorized: 'Return authorized: NF-e {number}.',
    cancelled: 'Return cancelled. The balance went back to the source invoice.',
  },
  errors: {
    notFound: 'Source invoice not found.',
    notAuthorized: 'Only an authorized return can be cancelled.',
  },
};
