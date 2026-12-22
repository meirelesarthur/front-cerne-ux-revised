// Fiscal kit pieces (C-01 to C-16) and canonical glossary (ESP-07), EN-US. Fiscal queue wave F1 (12/02/2026).

import type { ModuleFiscalKit } from '@/@types/language/module-fiscal-kit';

export const languageFiscalKit: ModuleFiscalKit = {
  valueOrigin: {
    package: 'Package default',
    operation: 'From the Operation',
    product: 'From the product',
    exception: 'From the exception',
    document: 'From the document',
    changed: 'Changed by you',
    service: 'From the Service',
    provider: 'From the supplier',
    category: 'Category default split',
    adjusted: 'Adjusted',
    group: 'From the group',
    // 22/12/2026 (ajustes fiscais de 18 a 21/12): PIS/COFINS do emissor; CST da Operação de devolução.
    issuer: 'From the issuer',
    return_operation: 'From the return Operation',
    withUf: '{origin} · {uf}',
    changedBy: '{name} on {date}',
  },
  codeSelect: {
    placeholder: 'Search by code or description',
    empty: 'No code applies to this case',
    problems: {
      unknown: 'Choose a code from the list.',
      not_in_force: 'Code no longer in force since {date}. Choose another one.',
      direction: 'This code does not apply to the Operation direction.',
      scope: 'This code does not apply to the invoice destination.',
      regime: 'This code does not apply to the issuer tax regime.',
    },
  },
  impact: {
    title: 'This change affects',
    standard: 'Affects {drafts} and {records}; issued invoices do not change.',
    draftsOne: '1 draft invoice',
    draftsMany: '{count} draft invoices',
    recordsOne: '1 record',
    recordsMany: '{count} records',
    none: 'No documents affected',
    issuedUnchanged: 'Invoices already issued do not change.',
    notify: 'Will be notified: {names}',
    open: 'See list',
  },
  history: {
    ariaLabel: 'Change history',
    empty: 'No changes recorded.',
    emptyValue: '(empty)',
    effectiveFrom: 'In force from {date}',
    scheduled: 'Takes effect on {date}',
  },
  confirm: {
    cancel: 'Cancel',
    confirm: 'Confirm',
    summaryTitle: 'What will happen',
    acknowledge: 'I have read the summary and want to continue.',
  },
  completeness: {
    ready: 'Ready for invoicing',
    missingOne: '1 item missing',
    missingMany: '{count} items missing',
    missingList: 'Missing: {items}',
    blocking: 'Missing to issue · {count}',
    recommended: 'Recommended · {count}',
    recommendedOne: '1 recommended item',
    recommendedMany: '{count} recommended items',
    recommendedList: 'Recommended to fill in: {items}',
  },
  record: {
    code: 'Code',
    status: 'Status',
    origin: 'Origin',
    completeness: 'Completeness',
    lastChange: 'Last change',
    tabErrorsOne: '1 error',
    tabErrorsMany: '{count} errors',
    back: 'Back',
  },
  environment: {
    homologation: 'Test environment — invoices have no tax validity',
    hint: 'Invoices from this issuer are tests and are not valid before the tax authority. To issue real invoices, activate production on the issuer.',
  },
  advanced: {
    show: 'Show',
    hide: 'Collapse',
    changed: 'With changed values',
    errors: 'Fix the fields in this section',
  },
  effectiveDate: {
    label: 'In force from',
    now: 'Now',
    fromDate: 'From a date',
    date: 'Date',
    hint: 'The change applies to invoices issued from this date on. Invoices already issued do not change.',
    errors: {
      past: 'Choose today or a future date.',
      invalid: 'Enter the date.',
    },
  },
  changeLog: {
    reasonLabel: 'Reason for the change',
    reasonPlaceholder: 'E.g.: adjustment requested by the accountant',
    errors: {
      reason: 'Enter the reason for the change.',
      none: 'No field changed.',
    },
  },
  apportionment: {
    title: 'Cost split',
    category: 'Financial category',
    costCenter: 'Cost center',
    value: 'Amount',
    percent: '%',
    account: 'Ledger account',
    noAccount: 'No ledger account',
    classification: 'Operating / Investment',
    classifications: { custeio: 'Operating', investimento: 'Investment' },
    origin: 'Source',
    centerHint: 'Cost centers linked to the category are listed first.',
    linkedCenter: '(linked to the category)',
    addRow: 'Add line',
    removeRow: 'Remove line',
    empty: 'No split lines.',
    total: 'Total: {value}',
    balance: { allocated: 'Split', remaining: 'Missing', over: 'Over by', balanced: 'Matches the total' },
    adjustedBy: '{name} on {date}',
    errors: {
      empty: 'Add at least one split line.',
      category: 'Line {row}: choose the financial category.',
      cost_center: 'Line {row}: choose the cost center.',
      amount: 'Line {row}: enter the amount or the percentage.',
      duplicate: 'Line {row}: the same category and cost center are already on another line.',
      percent_sum: 'The split adds up to {percent}% (difference of {diff}%).',
      value_sum: 'The split adds up to {value} (difference of {diff}).',
    },
  },
  intentSelect: {
    placeholder: 'Search by name or by what you want to do',
    empty: 'Nothing found for this search',
    unavailable: 'Unavailable',
  },
  preValidation: {
    checking: 'Checking…',
    ready: 'Nothing prevents moving on.',
    blockingOne: '1 issue prevents moving on.',
    blockingMany: '{count} issues prevent moving on.',
    warningsOne: '1 warning, which does not prevent it.',
    warningsMany: '{count} warnings, which do not prevent it.',
    blocking: 'Blocks',
    warning: 'Warning',
  },
  sidePanel: {
    close: 'Close panel',
  },
  conference: {
    columns: { item: 'Invoice item', invoice: 'Invoice', order: 'Order', received: 'Received', balance: 'Balance', check: 'Check' },
    quantityPrice: '{quantity} × {price}',
    noLine: 'No line',
    states: {
      ok: 'Matches',
      priceBelow: 'Price below the order',
      noOrder: 'No order',
      noProduct: 'Choose the product',
      rejected: 'Refused',
    },
    divergences: {
      quantity: 'Above the balance',
      price: 'Price {diff}% above',
      unmatched: 'No line in the order',
      noBalance: 'Line with no balance',
    },
    decisions: { accept: 'Accept', reject: 'Refuse the item', adjust: 'Ask for a fix' },
    decisionLabel: 'Decision on {item}',
    decide: 'Decide on the difference',
    acceptPriceHint: 'Accepting posts the item at the invoice price. The difference from the order is recorded.',
  },
  itemBalance: {
    columns: { item: 'Item', original: 'Ordered', moved: 'Received', balance: 'Balance' },
    zero: 'No balance',
  },
  glossary: {
    link: 'What does it mean?',
    title: 'What it means',
    searchPlaceholder: 'Search term',
    empty: 'No term found.',
    close: 'Close',
    terms: [
      {
        term: 'Operation',
        definition:
          'What the document represents and what it does; it is the former nature of operation and serves the invoice, the request, the quotation, each order item, freight and the RPA.',
      },
      {
        term: 'Operation type',
        definition:
          'The rule behind the Operation, in a fixed platform list: sale, return, shipment, future delivery, purchase for consumption, purchase of inputs and others.',
      },
      {
        term: 'Nature of operation',
        definition: 'The legal term shown on the DANFE and in the invoice XML; in the register, it is the Operation.',
      },
      {
        term: 'Purchase use',
        definition: 'What the purchase is for: consumption, input, resale, fixed asset, service, freight or bonus.',
      },
      {
        term: 'Service type and Service',
        definition: 'The farm field work, formerly called Operations and Activities.',
      },
      {
        term: 'Product type (fiscal)',
        definition:
          'How the product goes into the invoice: input, own production, use and consumption, fixed asset or service. Resale is set by the Operation.',
      },
      {
        term: 'Management classification',
        definition: 'Whether the expense is operating cost or investment; on screen it shows as "Operating cost / Investment".',
      },
      {
        term: 'Financial category',
        definition: 'What the expense or revenue is; it sets the income statement line, the management classification and the ledger account.',
      },
      {
        term: 'Cost center',
        definition: 'Where the expense or revenue is allocated.',
      },
      {
        term: 'Ledger account',
        definition:
          "The account in the company's chart of accounts, copied from the standard catalog; in allocations, it comes from the financial category.",
      },
      {
        term: 'Income statement',
        definition: 'The official result, monthly and yearly, built from the income statement line of each financial category.',
      },
      {
        term: 'Production cost',
        definition: 'The cost analysis by activity and by cost center, regular and accumulated.',
      },
    ],
  },
};
