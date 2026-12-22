// src/@types/language/module-operation-fiscal/index.ts
// -----------------------------------------------------------------------------
// Textos COMPARTILHADOS da Operação completa (onda F5 da fila fiscal, 03/12/2026; protótipo, não portar enquanto a
// API não existir): grupos de intenção, direção, origem, rótulos dos impostos e do CFOP, o que falta (C-10), frases
// dos efeitos, frase da ordem da tributação, cenário não suportado, prontidão do modelo, uso em 90 dias, as recusas
// (o simulador usa as mesmas frases, em PT-BR) e os rótulos dos campos do histórico. A lista usa também
// `operationFiscalList`; o detalhe, `operationFiscalDetail`.
// -----------------------------------------------------------------------------

export interface ModuleOperationFiscal {
  pageTitle: string;
  /** Os 9 grupos de intenção da T-05, nesta ordem. */
  intentGroups: {
    vender: string;
    comprar: string;
    remessas: string;
    parceria: string;
    armazem: string;
    ativo: string;
    devolucoes: string;
    bonificacoes: string;
    outras: string;
  };
  directions: { entrada: string; saida: string };
  /** Modelo, cópia renomeada ou Operação própria (T-05, critério de aceite). */
  originKind: { template: string; renamed: string; own: string };
  status: { active: string; inactive: string };
  regimes: { normal: string; simples: string };
  /** Rótulos dos campos de tributação (os mesmos na regra por UF, na prévia e no histórico). */
  taxFields: {
    icms_cst: string;
    icms_csosn: string;
    icms_rate: string;
    pis_cst: string;
    cofins_cst: string;
    ipi_cst: string;
  };
  /** Campos do CFOP do cenário (ESP-08, regra 2). */
  cfopFields: { inside: string; outside: string; export: string };
  /** C-10: o que falta, na dica da completude. */
  missing: {
    /** "{field}" = campo do CFOP em minúsculas. */
    cfop: string;
    finality: string;
    /** "{uf}". */
    ufRule: string;
  };
  /** Frases dos efeitos (ESP-08, regra 6). */
  effects: {
    receivable: string;
    payable: string;
    noFinancial: string;
    stockOut: string;
    stockIn: string;
    /** Estoque com terceiro (presunção 3, 04/12/2026): remessa e retorno de armazém geral ou parceria rural. */
    stockToThirdParty: string;
    stockFromThirdParty: string;
    noStock: string;
  };
  /** Frase da ordem da tributação, no lugar das duas chaves de sobreposição (ESP-08, regra 3 e aceite 3). */
  precedence: string;
  /** Dica da frase: a exceção ativa (Regras Fiscais) vale antes. */
  precedenceHint: string;
  /** Cenário que o Cerne não emite (ESP-08, regra 12; C-16). */
  unsupported: {
    title: string;
    reasons: { substitution: string; import: string; difal: string; suframa: string };
    nextStep: string;
    /** Selo curto (lista, seletor por intenção). */
    badge: string;
  };
  /** Prontidão do modelo para o regime (ESP-13, regra 4). */
  readiness: { ready: string; incomplete: string; unavailable: string };
  /** Uso em 90 dias (T-05). */
  usage: { none: string; one: string; many: string };
  /** "Padrão Cerne" e quem validou (ESP-13, regra 2). */
  packageDefault: string;
  /** "{name} em {date}". */
  validatedBy: string;
  notValidated: string;
  /** Recusas: a tela e o simulador usam as mesmas frases (critério geral 11). */
  errors: {
    nameRequired: string;
    nameTaken: string;
    templateRequired: string;
    templateUnavailable: string;
    unsupported: string;
    /** "{uf}". */
    taxRequired: string;
    rate: string;
    /** Regra para UF sem emissor do cliente. */
    ufNotIssuer: string;
    /** Restaurar uma Operação sem modelo de origem. */
    noTemplate: string;
    fixBefore: string;
    inUse: string;
    keepRequired: string;
    nothingToDeactivate: string;
    packageEmpty: string;
    notFound: string;
  };
  /**
   * Rótulos dos campos do histórico (C-04). As chaves da tributação são montadas pela tela: `tax.{UF}.{campo}` e
   * `uf_rule.{UF}`, com os moldes abaixo.
   */
  historyFields: {
    name: string;
    description: string;
    is_enabled: string;
    /** 19/12/2026: Tipo e Entrada/Saída se editam na Operação. */
    operation_type: string;
    direction: string;
    finality: string;
    cfop_inside: string;
    cfop_outside: string;
    cfop_export: string;
    export_enabled: string;
    financial_category: string;
    requires_purchase_order: string;
    messages: string;
    /** "{uf} · {field}". */
    taxField: string;
    /** "Regra de {uf}". */
    ufRule: string;
  };
  /** Valores legíveis no histórico. */
  historyValues: {
    yes: string;
    no: string;
    ruleOn: string;
    ruleOff: string;
  };
}
