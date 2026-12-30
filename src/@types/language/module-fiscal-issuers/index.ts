// src/@types/language/module-fiscal-issuers/index.ts
// -----------------------------------------------------------------------------
// Textos da lista e do detalhe dos Emissores NFe (T-04, ESP-12; T-24 absorvida). Onda F4 da fila fiscal
// (03/12/2026). PROTÓTIPO (não portar enquanto a API não existir); o "Novo" emissor continua o de produção (o
// assistente é da F9).
// -----------------------------------------------------------------------------

import type { ModuleIssuerIbsCbs } from './ibs-cbs';

export interface ModuleFiscalIssuers {
  list: {
    pageTitle: string;
    pageSubtitle: string;
    newIssuer: string;
    filterLabel: string;
    filters: { all: string; homologation: string; attention: string };
    table: {
      issuer: string;
      uf: string;
      regime: string;
      environment: string;
      certificate: string;
      series: string;
      status: string;
    };
    view: string;
    edit: string;
    /** "Série {number}". */
    series: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
    /** Estado vazio guiado (07/12/2026): a próxima ação e o motivo para quem não pode criar. */
    emptyAction: string;
    emptyNoPermission: string;
  };
  environment: { producao: string; homologacao: string };
  regime: { simples: string; normal: string };
  status: { active: string; inactive: string; notIssuing: string };
  /** Certificado (nome e validade; o envio do arquivo não muda nesta tela). */
  certificate: {
    none: string;
    /** "{date}". */
    validUntil: string;
    expiresToday: string;
    expiresTomorrow: string;
    /** "{count}". */
    expiresIn: string;
    /** "{date}". */
    expiredOn: string;
  };
  detail: {
    /** Abas da ficha (07/12/2026): Dados · Ambiente e numeração · Inscrições e fazendas · Padrões · Histórico. */
    tabs: { data: string; numbering: string; registrations: string; defaults: string; history: string };
    sections: {
      general: string;
      environment: string;
      series: string;
      registrations: string;
      farms: string;
      accountant: string;
      capture: string;
      icmsRelief: string;
      /** 29/12/2026 (front oficial). */
      contact: string;
      otherDocuments: string;
      fiscalFiles: string;
    };
    fields: {
      name: string;
      tradeName: string;
      document: string;
      issuesInvoice: string;
      regime: string;
      environment: string;
      certificate: string;
      certificateValidity: string;
      testInvoice: string;
      address: string;
      city: string;
      phone: string;
      email: string;
      status: string;
      series: string;
      lastNumber: string;
      isDefault: string;
      isActive: string;
      registration: string;
      farms: string;
      accountant: string;
      captureTime: string;
      icmsRelief: string;
      appliesTo: string;
      /** 29/12/2026 (front oficial): endereço, contato e dados fiscais do emitente. */
      zipCode: string;
      street: string;
      streetNumber: string;
      district: string;
      cnae: string;
      spedProfile: string;
      autXml: string;
      sellsToFinalConsumer: string;
      taxBurdenSource: string;
      cteLastNumber: string;
      cteSeries: string;
      mdfeLastNumber: string;
      mdfeSeries: string;
      /** 21/12/2026 (front oficial): alíquotas padrão de PIS e de COFINS (%), só quando emite nota. */
      percPisPadrao: string;
      percCofinsPadrao: string;
    };
    hints: {
      issuesInvoice: string;
      regime: string;
      environment: string;
      certificate: string;
      testInvoice: string;
      series: string;
      lastNumber: string;
      registrations: string;
      farms: string;
      accountant: string;
      captureTime: string;
      icmsRelief: string;
      contact: string;
      autXml: string;
      sellsToFinalConsumer: string;
      taxBurdenSource: string;
      /** Ajuda única do par PIS/COFINS (21/12/2026). */
      percPisCofins: string;
    };
    /** "Nota {number} autorizada em {date}". */
    testInvoiceDone: string;
    testInvoiceNone: string;
    yes: string;
    no: string;
    none: string;
    noFarms: string;
    spedProfiles: Record<'A' | 'B' | 'C', string>;
    taxBurdenSources: Record<'ibpt' | 'own', string>;
    taxBurdenPlaceholder: string;
    spedPlaceholder: string;
    cityPlaceholder: string;
    /** Aviso: emissor do Simples com alíquota padrão de PIS ou COFINS maior que zero. */
    simplesPisCofins: { title: string; reason: string };
    addSeries: string;
    addRegistration: string;
    remove: string;
    selectPlaceholder: string;
  };
  actions: {
    edit: string;
    save: string;
    cancel: string;
    back: string;
    activate: string;
    backToHomologation: string;
    issueTest: string;
  };
  /** Ativar produção (C-05 reforçada; bloqueio C-16). */
  activation: {
    blockers: {
      not_issuing: string;
      already_production: string;
      certificate_missing: string;
      certificate_expired: string;
      no_default_series: string;
      no_test_invoice: string;
    };
    nextSteps: {
      certificate: string;
      series: string;
      testInvoice: string;
    };
    title: string;
    description: string;
    /** "{name}". */
    summaryIssuer: string;
    /** "{number}" e "{next}". */
    summarySeries: string;
    /** "{date}". */
    summaryCertificate: string;
    summaryValidity: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    confirm: string;
    doneToast: string;
    /** 29/12/2026: o número da primeira nota em produção, quando a numeração da série ainda não começou. */
    productionNumber: {
      label: string;
      /** "{floor}". */
      hint: string;
      hintNone: string;
      suggestionHint: string;
      /** "{number}" e "{next}". */
      summary: string;
      /** `tooLow` leva "{floor}". */
      errors: { required: string; invalid: string; tooLow: string; tooHigh: string };
    };
  };
  backToHomologation: {
    title: string;
    description: string;
    summaryValidity: string;
    summaryTest: string;
    confirm: string;
    doneToast: string;
  };
  /** Trocar o regime (C-05 reforçada com o impacto). */
  regimeChange: {
    title: string;
    /** "{from}" e "{to}". */
    description: string;
    /** "{count}". */
    operationsOne: string;
    operationsMany: string;
    productsOne: string;
    productsMany: string;
    draftsOne: string;
    draftsMany: string;
    confirm: string;
  };
  save: {
    title: string;
    confirm: string;
    savedToast: string;
    /** C-03: "{count}". */
    operationsOne: string;
    operationsMany: string;
    productsOne: string;
    productsMany: string;
    draftsOne: string;
    draftsMany: string;
  };
  /** Recusas (a tela e o simulador usam as mesmas frases). */
  errors: {
    name: string;
    tradeName: string;
    emailRequired: string;
    email: string;
    phone: string;
    zipCode: string;
    street: string;
    streetNumber: string;
    district: string;
    city: string;
    autXml: string;
    /** Séries e números de CT-e e MDF-e. */
    otherNumber: string;
    regime: string;
    captureTime: string;
    /** "{number}": série com nota emitida não sai da lista. */
    seriesInUse: string;
    document: {
      required: string;
      length: string;
      cpf_digit: string;
      cnpj_digit: string;
      registration_required: string;
      /** "{min}" e "{max}". */
      registration_format: string;
      registration_duplicate: string;
    };
    series: {
      default_count: string;
      number: string;
      duplicate: string;
      last_number: string;
      last_number_decreased: string;
    };
    fixBefore: string;
  };
  /** Rótulos do histórico (C-04), por campo gravado. */
  historyFields: Record<string, string>;
  /** Condição IBS/CBS do emissor (29/12/2026). */
  ibsCbs: ModuleIssuerIbsCbs;
  /** Emissor padrão de NF-e, na edição da Fazenda (29/12/2026; antes ficava na ficha do emissor). */
  farmDefaults: {
    title: string;
    hint: string;
    farmLabel: string;
    mineLabel: string;
    placeholder: string;
    save: string;
    clear: string;
    saved: string;
    cleared: string;
    saveError: string;
    noOptions: string;
    farmReadOnly: string;
    mineReadOnly: string;
    noticeTitle: string;
    reasons: Record<'disabled' | 'not_nfe' | 'no_series' | 'not_linked', string>;
  };
}
