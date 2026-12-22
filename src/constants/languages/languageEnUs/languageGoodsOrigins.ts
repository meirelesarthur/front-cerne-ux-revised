// src/constants/languages/languageEnUs/languageGoodsOrigins.ts
// Owner decision of 12/21 ("B") — "Goods origin" screen (like the ERP ORIGEM_MERCADORIA table). Same shape as the
// pt-BR source (`ModuleGoodsOrigins`).
import type { ModuleGoodsOrigins } from '@/@types/language/module-goods-origins';

export const languageGoodsOrigins: ModuleGoodsOrigins = {
  title: 'Goods origin',
  help: 'Tells whether each NF-e origin counts as domestic or imported goods, as in the ERP. It is not used in the ICMS calculation yet (ICMS is set per item).',
  readOnly: 'You can view the origins, but not change them.',
  noAccess: {
    title: 'No access to goods origin',
    reason: 'You are not allowed to view this table. Ask whoever manages your account for access.',
  },
  loading: 'Loading goods origins',
  loadError: 'Could not load the goods origins.',
  retry: 'Try again',
  empty: 'No goods origin registered.',
  tableLabel: 'Goods origins',
  columns: {
    code: 'Code',
    description: 'Description',
    flag: 'Flag',
    actions: 'Actions',
  },
  flags: {
    N: 'Domestic',
    I: 'Imported',
  },
  overrideBadge: 'Changed by the company',
  defaultHint: 'Default: {flag}',
  actions: {
    edit: 'Change',
    editAria: 'Change the flag of origin {code}',
    restore: 'Restore default',
    restoreAria: 'Restore the default of origin {code}',
    rowActions: 'Actions for origin {code}',
  },
  dialog: {
    editTitle: 'Change the flag of origin {code}',
    restoreTitle: 'Restore the default of origin {code}',
    flagLabel: 'Flag',
    restoreInfo: 'The origin goes back to the default flag: {flag}.',
    reasonLabel: 'Reason',
    reasonPlaceholder: 'Why is the flag changing?',
    cancel: 'Cancel',
    confirmEdit: 'Save',
    confirmRestore: 'Restore default',
  },
  toast: {
    saved: 'Flag of origin {code} saved.',
    restored: 'Default of origin {code} restored.',
  },
  errors: {
    reasonRequired: 'Enter the reason for the change.',
    notFound: 'This origin no longer exists. Refresh the list.',
    flagInvalid: 'Choose Domestic or Imported.',
    forbidden: 'You are not allowed to make this change.',
    generic: 'Could not save. Try again.',
  },
};
