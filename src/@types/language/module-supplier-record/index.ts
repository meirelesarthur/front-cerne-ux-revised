// Ficha do fornecedor com abas (decisão do dono de 08/12/2026). PROTÓTIPO (não portar).
import type {
  SupplierAccountKind,
  SupplierAddressKind,
  SupplierCategory,
  SupplierFreight,
  SupplierPerson,
  SupplierPixKind,
  SupplierRecordProblem,
  SupplierRecordTab,
  SupplierTaxRegime,
} from '@/utils/supplierRecordRules';

export interface ModuleSupplierRecord {
  list: {
    pageTitle: string;
    pageSubtitle: string;
    newSupplier: string;
    table: {
      name: string;
      document: string;
      city: string;
      categories: string;
      products: string;
      status: string;
    };
    filters: {
      status: string;
      active: string;
      inactive: string;
      all: string;
      category: string;
      person: string;
    };
    view: string;
    edit: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyNoPermission: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
    clearFilters: string;
  };
  tabs: Record<SupplierRecordTab, string>;
  tabErrorsOne: string;
  tabErrorsMany: string;
  header: {
    newSupplier: string;
    code: string;
    document: string;
    city: string;
    categories: string;
    lastChange: string;
    notFound: string;
  };
  actions: {
    edit: string;
    save: string;
    cancel: string;
    deactivate: string;
    activate: string;
  };
  status: { active: string; inactive: string };
  persons: Record<SupplierPerson, string>;
  regimes: Record<SupplierTaxRegime, string>;
  categories: Record<SupplierCategory, string>;
  selectPlaceholder: string;
  yes: string;
  no: string;
  general: {
    sections: { identification: string; fiscal: string; supply: string };
    fields: {
      name: string;
      nameIndividual: string;
      nickname: string;
      person: string;
      cnpj: string;
      cpf: string;
      stateRegistration: string;
      exempt: string;
      taxRegime: string;
      categories: string;
      email: string;
      phone: string;
    };
    exempt: string;
    hints: { categories: string; exempt: string };
  };
  contacts: {
    sections: { addresses: string; contacts: string };
    addAddress: string;
    addContact: string;
    emptyAddresses: string;
    emptyContacts: string;
    addressKinds: Record<SupplierAddressKind, string>;
    fields: {
      kind: string;
      zip: string;
      street: string;
      number: string;
      district: string;
      city: string;
      state: string;
      address: string;
      name: string;
      role: string;
      email: string;
      phone: string;
      receivesQuotation: string;
    };
    hints: { receivesQuotation: string };
  };
  commercial: {
    section: string;
    fields: {
      paymentTerms: string;
      leadTime: string;
      freight: string;
      minimumOrder: string;
      acceptsPartial: string;
    };
    freights: Record<SupplierFreight, string>;
    hints: { acceptsPartial: string; freight: string; leadTime: string };
    days: string;
    noMinimum: string;
    placeholders: { paymentTerms: string };
  };
  products: {
    section: string;
    hint: string;
    table: {
      product: string;
      supplierCode: string;
      packaging: string;
      factor: string;
      isDefault: string;
    };
    conversions: { multiply: string; divide: string };
    defaultTag: string;
    inactiveProduct: string;
  };
  purchases: {
    sections: { summary: string; quotations: string; orders: string };
    stats: {
      answered: string;
      winRate: string;
      openOrders: string;
      concludedOrders: string;
      onTime: string;
    };
    answeredOf: string;
    onTimeOf: string;
    hints: { winRate: string; onTime: string };
    table: {
      code: string;
      description: string;
      date: string;
      result: string;
      total: string;
      status: string;
      forecast: string;
    };
    results: { won: string; answered: string; waiting: string };
  };
  bank: {
    section: string;
    addAccount: string;
    emptyAccounts: string;
    fields: {
      bank: string;
      agency: string;
      account: string;
      kind: string;
      pixKind: string;
      pixKey: string;
      isDefault: string;
    };
    kinds: Record<SupplierAccountKind, string>;
    pixKinds: Record<SupplierPixKind, string>;
    noPix: string;
    defaultTag: string;
    hints: { isDefault: string };
  };
  history: { fields: Record<string, string> };
  save: {
    createdToast: string;
    savedToast: string;
    activatedToast: string;
    deactivatedToast: string;
    fixBefore: string;
    deactivateTitle: string;
    deactivateDescription: string;
    deactivateConfirm: string;
  };
  problems: Record<SupplierRecordProblem | 'duplicated_document', string>;
}
