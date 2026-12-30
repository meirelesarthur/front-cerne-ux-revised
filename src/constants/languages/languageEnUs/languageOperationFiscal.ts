// Shared texts of the complete Operation (fiscal wave F5, 03/12/2026; prototype, do not port).
import type { ModuleOperationFiscal } from '@/@types/language/module-operation-fiscal';
import { operationRecordHistoryLabels } from '@/utils/operationHistoryLabels';

import { languageOperationRecord } from './languageOperationRecord';

const REGIMES = { normal: 'Standard regime', simples: 'Simples Nacional' };

export const languageOperationFiscal: ModuleOperationFiscal = {
  pageTitle: 'Operations',
  intentGroups: {
    vender: 'Sell',
    comprar: 'Buy and receive',
    remessas: 'Shipments and returns',
    parceria: 'Rural partnership',
    armazem: 'Warehouse and storage',
    ativo: 'Fixed assets',
    devolucoes: 'Returns',
    bonificacoes: 'Bonuses, samples and gifts',
    outras: 'Other',
  },
  directions: { entrada: 'Inbound', saida: 'Outbound' },
  originKind: { template: 'Template', renamed: 'Renamed copy', own: 'Own' },
  status: { active: 'Active', inactive: 'Inactive' },
  regimes: REGIMES,
  taxFields: {
    icms_cst: 'ICMS tax situation (CST)',
    icms_csosn: 'ICMS tax situation (CSOSN)',
    icms_rate: 'ICMS rate',
    pis_cst: 'PIS tax situation',
    cofins_cst: 'COFINS tax situation',
    ipi_cst: 'IPI tax situation',
  },
  cfopFields: { inside: 'in-state for ICMS taxpayers', outside: 'interstate for ICMS taxpayers', export: 'for export' },
  missing: {
    cfop: 'CFOP {field}',
    finality: 'Invoice purpose',
    ufRule: 'Taxation for {uf}',
  },
  effects: {
    receivable: 'When issued, creates a receivable.',
    payable: 'When the invoice is posted, creates a payable.',
    noFinancial: 'Does not create financial entries.',
    stockOut: 'When issued, reduces stock.',
    stockIn: 'When the invoice is posted, adds to stock.',
    stockToThirdParty: 'When issued, moves to stock held by a third party, without leaving the farm assets.',
    stockFromThirdParty: 'When the invoice is posted, moves back from stock held by a third party to the farm stock.',
    noStock: 'Does not move stock.',
  },
  unsupported: {
    title: 'Cerne does not issue this scenario yet',
    reasons: {
      substitution: 'Tax situations with tax substitution are not issued by Cerne.',
      import: 'Import invoices are not issued by Cerne.',
      difal: 'Operations with rate differential are not issued by Cerne.',
      suframa: 'Operations with the Suframa benefit are not issued by Cerne.',
    },
    nextStep: "Issue this invoice in your accountant's system and choose another situation or template here.",
    badge: 'Unavailable',
  },
  readiness: { ready: 'Ready', incomplete: 'Incomplete', unavailable: 'Unavailable' },
  usage: { none: 'Not used', one: '1 invoice', many: '{count} invoices' },
  packageDefault: 'Cerne default',
  validatedBy: 'Validated by {name} on {date}',
  notValidated: 'No validation recorded',
  errors: {
    nameRequired: 'Enter the Operation name.',
    nameTaken: 'An Operation with this name already exists. Use another name or open the existing one.',
    templateRequired: 'Choose the Operation template.',
    templateUnavailable: 'Cerne does not issue this scenario yet. Choose another template.',
    noTemplate: 'This Operation was not created from a template, so there is no default to restore.',
    fixBefore: 'Fix the highlighted fields before saving.',
    inUse: 'This Operation already has invoices. Deactivate it instead of deleting.',
    keepRequired: 'Choose the Operation that stays active.',
    nothingToDeactivate: 'There are no copies to deactivate in this group.',
    packageEmpty: 'Choose at least one template.',
    notFound: 'Operation not found.',
  },
  historyFields: {
    // 2026-12-29: the record labels come from the record texts (single source).
    ...operationRecordHistoryLabels(languageOperationRecord, REGIMES),
    description: 'Note',
    cfop_export: 'Export CFOP',
    export_enabled: 'Export',
    taxField: '{uf} · {field}',
    ufRule: '{uf} rule',
  },
  historyValues: {
    yes: 'Yes',
    no: 'No',
    ruleOn: 'With a rule by state',
    ruleOff: 'No rule by state',
  },
};
