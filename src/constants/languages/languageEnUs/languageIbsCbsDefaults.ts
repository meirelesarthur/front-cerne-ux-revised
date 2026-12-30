// src/constants/languages/languageEnUs/languageIbsCbsDefaults.ts
// ERP alignment, slice 01-C (CONTRACT-01) — "IBS/CBS calculation parameters" screen (en-US). Same shape as the
// pt-BR source (`ModuleIbsCbsDefaults`).
import type { ModuleIbsCbsDefaults } from '@/@types/language/module-ibs-cbs-defaults';

export const languageIbsCbsDefaults: ModuleIbsCbsDefaults = {
  title: 'IBS/CBS calculation parameters',
  subtitle:
    'Where IBS/CBS is calculated in your company, the reference Operations, and the CST and class used when no rule applies.',
  singularLabel: 'IBS/CBS parameters',
  readOnly: 'You can view the parameters, but not change them.',
  noAccess: {
    title: 'No access to the IBS/CBS parameters',
    reason:
      'You do not have permission to view these parameters. Ask whoever manages your account for access.',
  },
  tabs: {
    data: 'Parameters',
    history: 'History',
  },
  loadError: 'Could not load the IBS/CBS parameters.',
  retry: 'Try again',
  notConfigured: {
    title: 'Parameters not saved yet',
    reason:
      'This company does not have IBS/CBS parameters saved yet. Check the answers, choose the default CST and class, and save.',
  },
  choice: {
    yes: 'Yes',
    no: 'No',
  },
  sections: {
    where: 'Where to calculate',
    operations: 'Reference Operations',
    legacy: 'Old invoices (issued before IBS/CBS)',
    standard: 'Default (when no rule applies)',
  },
  questions: {
    nfeOut: {
      label: 'Calculate IBS/CBS on the order and the outbound invoice?',
      hint: 'On "No", the outbound invoice is issued without IBS/CBS.',
    },
    nfeIn: {
      label: 'Calculate IBS/CBS on the inbound invoice?',
      hint: 'An inbound invoice with an XML keeps the taxes from the XML.',
    },
    nfeInOwn: {
      label: 'Consider only inbound invoices issued by the company itself?',
      hint: 'On "Yes", an invoice typed in from a supplier is not calculated. Only applies when the inbound invoice is calculated.',
      disabledHint: 'Requires "Calculate IBS/CBS on the inbound invoice?" to be "Yes".',
    },
    cte: {
      label: 'Calculate IBS/CBS on the freight waybill (CT-e)?',
      hint: 'On "No", the CT-e is issued without IBS/CBS unless someone types it in.',
    },
    nfse: {
      label: 'Calculate IBS/CBS on the service invoice (NFS-e)?',
      hint: 'Applies to the received NFS-e, at inbound conference.',
    },
    rpa: {
      label: 'Calculate IBS/CBS on the RPA?',
      value: 'No',
      locked: 'Not available yet',
      hint: 'Cerne does not have RPA yet, so this answer stays on "No" and cannot be changed.',
    },
    purchaseOrder: {
      label: 'Calculate IBS/CBS on the purchase order?',
      hint: 'Decides whether the purchase order shows the IBS/CBS estimate. It applies to every Operation of the company.',
    },
  },
  fields: {
    outboundOperation: 'Outbound Operation',
    outboundOperationHint:
      'This is not the default sales operation. For sales with suspended tax, the invoice reports how much the tax would be without the suspension, calculated as if it were this Operation.',
    inboundOperation: 'Inbound Operation',
    inboundOperationHint: 'Not used by Cerne yet. It is only recorded, as in the ERP.',
    operationPlaceholder: 'Search by code or name',
    operationEmpty: 'No Operation found',
    operationLoadError: 'Could not search Operations. Open the list again to retry.',
    legacyCst: 'CBS/IBS CST',
    legacyClassification: 'Tax classification',
    legacyHint:
      'Used for an invoice linked to an order, or to an invoice from before the reform, which has no IBS/CBS. Without this pair, that invoice is blocked.',
    cst: 'CBS/IBS CST',
    classification: 'Tax classification',
    classificationHint: 'Only classes that form a valid pair with the chosen CST are listed.',
    standardHint:
      'Last resort: used when no Operation, CFOP, product or person rule defines the pair.',
  },
  noPairs:
    'There are no valid CST and tax classification pairs yet in your company copy. They come from the Tax reform tables (CST x class).',
  copyNotReady: "The company's tax tables are still being prepared.",
  pairsLoadError: 'Could not load your company CST and tax classification pairs.',
  issuers: {
    text: "Each issuer's condition (e.g. non-contributor rural producer) is kept in Issuers.",
    open: 'Open Issuers',
  },
  lastUpdate: 'Updated on {date} by {name}',
  notSaved: 'Not saved yet',
  actions: {
    discard: 'Discard',
    save: 'Save',
  },
  save: {
    title: 'Save the IBS/CBS parameters',
    allOffWarning:
      'All documents are set to "No": no document will calculate IBS/CBS from the company parameters.',
    impactAnswer: '{question} {value}',
    impactOutboundOperation: 'Outbound Operation: {value}',
    impactInboundOperation: 'Inbound Operation: {value}',
    impactLegacyPair: 'Old invoices: CST {cst}; class {classification}',
    impactStandardPair: 'Default: CST {cst}; class {classification}',
    impactNone: 'none',
    impactScope:
      'Applies to the company’s new invoices. Invoices already saved are not recalculated.',
    successToast: 'IBS/CBS parameters saved.',
  },
  errors: {
    cstRequired: 'Choose the IBS/CBS CST.',
    classificationRequired: 'Choose the tax classification.',
    legacyClassificationRequired: 'Choose the tax classification for old invoices.',
    pairNotFound:
      'This CST and tax classification do not form a valid pair. Choose another classification.',
    rpaUnavailable: 'RPA is not available in Cerne yet and cannot be turned on.',
    generic: 'Could not save. Try again.',
  },
  history: {
    fields: {
      calc_nfe_out: 'Calculates on the order and outbound invoice',
      calc_nfe_in: 'Calculates on the inbound invoice',
      calc_nfe_in_own: 'Inbound invoice issued by the company itself (old)',
      calc_nfe_in_own_only: 'Only inbound invoices issued by the company itself',
      calc_cte: 'Calculates on the CT-e',
      calc_nfse: 'Calculates on the NFS-e',
      calc_purchase_order: 'Calculates on the purchase order',
      cst: 'Default CBS/IBS CST',
      classification: 'Default tax classification',
      legacy_cst: 'CBS/IBS CST for old invoices',
      legacy_classification: 'Tax classification for old invoices',
      outbound_operation: 'Outbound Operation',
      inbound_operation: 'Inbound Operation',
    },
  },
};
