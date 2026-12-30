// src/@types/language/module-product-record/index.ts
// -----------------------------------------------------------------------------
// Textos da ficha do produto com abas (decisões do dono de 07/12/2026: ficha única para detalhe, edição e criação;
// D-50 fornecedores; D-51 tributação padrão no grupo). PROTÓTIPO (não portar enquanto a API não existir). Os textos
// da classificação fiscal continuam em `module-product-fiscal`.
// -----------------------------------------------------------------------------

export interface ModuleProductRecord {
  tabs: {
    general: string;
    units: string;
    stock: string;
    suppliers: string;
    fiscal: string;
    agronomic: string;
    operations: string;
    history: string;
    /** A aba de estoque sem rastreio (imobilizado, PR-12). */
    stockOnly: string;
  };
  /** Leitura do contador de erros da aba ("1 erro", "{count} erros"). */
  tabErrorsOne: string;
  tabErrorsMany: string;
  header: {
    newProduct: string;
    code: string;
    group: string;
    productType: string;
    stockUnit: string;
    lastChange: string;
    invoice: string;
    /** Título do modal ao editar o produto sem sair da tela. */
    editProduct: string;
    /** O produto aberto para editar não está no cadastro de produtos. */
    notFound: string;
  };
  actions: {
    edit: string;
    save: string;
    cancel: string;
    duplicate: string;
    deactivate: string;
    activate: string;
    back: string;
    useGroup: string;
  };
  status: {
    active: string;
    inactive: string;
  };
  copySuffix: string;
  selectPlaceholder: string;
  general: {
    sections: { identification: string; classification: string };
    /** `unit`: a unidade de medida na Geral quando não há aba Unidades e embalagens (serviço, PR-12). */
    fields: { description: string; group: string; category: string; brand: string; reference: string; isEnabled: string; unit: string };
    placeholders: { description: string };
    hints: { group: string; category: string };
  };
  units: {
    sections: { stock: string; packagings: string };
    fields: {
      stockUnit: string;
      taxUnit: string;
      unit: string;
      use: string;
      conversion: string;
      factor: string;
      grossWeight: string;
      netWeight: string;
      gtinMode: string;
      gtin: string;
      isActive: string;
    };
    hints: { stockUnit: string; taxUnit: string; gtin: string; conversion: string };
    uses: { purchase: string; sale: string; both: string };
    conversions: { multiply: string; divide: string };
    gtinModes: { gtin: string; none: string };
    addPackaging: string;
    emptyPackagings: string;
    /** "1 {unit} = {qty} {stock}" */
    equivalence: string;
    /** Cadastro em linha + tabela das embalagens (08/12/2026). `{name}` = a embalagem da linha. */
    savePackaging: string;
    editPackaging: string;
    removePackaging: string;
    editingRow: string;
    columns: { status: string; actions: string };
    statuses: { active: string; inactive: string };
  };
  stock: {
    sections: { control: string; tracking: string; farms: string; finance: string };
    fields: {
      controlsStock: string;
      lot: string;
      expiry: string;
      manufacture: string;
      germination: string;
      purity: string;
      farm: string;
      minStock: string;
      warehouse: string;
      costCenter: string;
      financialCategory: string;
    };
    hints: { controlsStock: string; tracking: string; farms: string; financialCategory: string };
    addFarm: string;
    emptyFarms: string;
    noStockControl: string;
  };
  /** Aba "Códigos nos fornecedores" (29/12/2026: nomes, colunas e regras do front oficial). */
  suppliers: {
    description: string;
    ariaLabel: string;
    columns: {
      provider: string;
      code: string;
      unit: string;
      factor: string;
      lastOperation: string;
      updated: string;
      isDefault: string;
      actions: string;
    };
    fields: { supplier: string; code: string; unit: string; factor: string };
    placeholders: { supplier: string; code: string; unit: string };
    hints: { factor: string; unit: string };
    add: string;
    saveRow: string;
    editingRow: string;
    /** `{name}` = o código da linha. */
    editRow: string;
    removeRow: string;
    /** `{code}` = o código da linha. */
    removeTitle: string;
    removeDescription: string;
    removeConfirm: string;
    lastCodeWarning: string;
    empty: string;
    defaultBadge: string;
    defaultBadgeInactive: string;
    /** `{name}` = o fornecedor padrão. */
    summaryNone: string;
    summaryCurrent: string;
    summaryInactive: string;
    setDefault: string;
    unsetDefault: string;
    inactiveCannotDefault: string;
  };
  agronomic: {
    sections: { ingredients: string; registry: string; seed: string };
    fields: {
      ingredient: string;
      concentration: string;
      concentrationUnit: string;
      mapa: string;
      toxClass: string;
      prescription: string;
      cultivar: string;
    };
    hints: { prescription: string; mapa: string; ingredients: string };
    addIngredient: string;
    emptyIngredients: string;
  };
  problems: {
    required: string;
    positive: string;
    not_negative: string;
    max_length: string;
    gtin_invalid: string;
    duplicate: string;
    weights: string;
    other_farm: string;
    one_default: string;
    code_taken: string;
    inactive_default: string;
    percent: string;
  };
  save: {
    title: string;
    confirm: string;
    cancel: string;
    savedToast: string;
    createdToast: string;
    fixBefore: string;
    deactivateTitle: string;
    deactivateDescription: string;
    deactivateConfirm: string;
    activatedToast: string;
    deactivatedToast: string;
  };
}
