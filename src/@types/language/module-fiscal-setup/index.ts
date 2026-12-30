// src/@types/language/module-fiscal-setup/index.ts
// -----------------------------------------------------------------------------
// Textos do ASSISTENTE DE IMPLANTAÇÃO FISCAL e do CHECKLIST DE CONFIGURAÇÃO (ESP-14; T-02, T-03, H-03). Onda F9 da
// fila fiscal (03/12/2026; protótipo, não portar enquanto a API não existir). As recusas (`errors` de cada passo e
// `checklist.notApplicable.errors`) são as mesmas do simulador (critério geral 11), montadas pelas regras puras
// `utils/fiscalSetupChecklist.ts` e `utils/activityToOperations.ts` (via `pages/Fiscal/prototype/fiscalSetupTexts.ts`).
// -----------------------------------------------------------------------------

export type FiscalSetupStepKey =
  | 'issuer'
  | 'certificate'
  | 'activities'
  | 'package'
  | 'accountant'
  | 'test_invoice'
  | 'production';

export type FiscalSetupActivityKey =
  | 'sells_production'
  | 'buys_inputs'
  | 'uses_warehouse'
  | 'rural_partnership'
  | 'exports'
  | 'transfers_between_farms'
  | 'sells_assets'
  | 'sells_with_tax_substitution'
  | 'imports_inputs';

export type FiscalChecklistItemKey =
  | 'issuer'
  | 'series'
  | 'accountant'
  | 'test_invoice'
  | 'production'
  | 'certificate'
  | 'operations'
  | 'operations_complete'
  | 'messages'
  | 'products'
  | 'categories'
  | 'cost_centers';

export type FiscalChecklistAreaKey =
  'issuer' | 'certificate' | 'operations' | 'messages' | 'products' | 'management';

export interface ModuleFiscalSetup {
  pageTitle: string;
  pageSubtitle: string;
  stepsLabel: string;
  steps: Record<FiscalSetupStepKey, string>;
  /** "Passo {current} de {total}" */
  stepCounter: string;
  actions: {
    exit: string;
    back: string;
    next: string;
    finish: string;
    checklist: string;
    otherIssuer: string;
    retry: string;
  };
  switcher: {
    label: string;
    newIssuer: string;
    /** "{name} · passo {step}" */
    inProgress: string;
    /** "{name} · concluído" */
    finished: string;
    /** "{name} · sem emissão" */
    notIssuing: string;
    unnamed: string;
  };
  /** Ao começar outro emissor com uma implantação parada no meio. */
  resume: {
    /** "A implantação de {name} parou no passo {step} ({label})." */
    reason: string;
    action: string;
  };
  /** "Começada por {name} em {date}" */
  startedBy: string;
  /** "Última alteração por {name} em {date}" */
  updatedBy: string;
  readOnly: {
    reason: string;
    nextStep: string;
  };
  loadError: string;
  issuer: {
    title: string;
    subtitle: string;
    issuesInvoice: string;
    issuesInvoiceHint: string;
    yes: string;
    no: string;
    name: string;
    tradeName: string;
    document: string;
    regime: string;
    regimeHint: string;
    /** 29/12/2026 (front oficial): os dados em três grupos. */
    sections: { general: string; address: string; addressHint: string; taxes: string };
    /** "Município (UF)": a busca traz a UF junto. */
    city: string;
    stateRegistration: string;
    stateRegistrationHint: string;
    /** Fazenda do emissor (07/12/2026): a inscrição estadual é daquela propriedade. */
    farm: string;
    farmHint: string;
    /** Só avisa; `{ie}` = a inscrição cadastrada na fazenda. */
    registrationDiffers: string;
    selectPlaceholder: string;
    errors: {
      name: string;
      issuesInvoice: string;
      regime: string;
      uf: string;
      farm: string;
      city: string;
      street: string;
      streetNumber: string;
      district: string;
      zipCode: string;
      email: string;
      pis: string;
      cofins: string;
    };
  };
  certificate: {
    title: string;
    subtitle: string;
    file: string;
    fileHint: string;
    dropzoneTitle: string;
    dropzoneDragging: string;
    changeFile: string;
    removeFile: string;
    errorType: string;
    errorSize: string;
    password: string;
    passwordPlaceholder: string;
    verify: string;
    /** "{name}, válido até {date}." */
    valid: string;
    /** "Certificado em uso: {name}, válido até {date}." */
    current: string;
    expiredNextStep: string;
    seriesTitle: string;
    seriesHint: string;
    series: string;
    lastNumber: string;
    lastNumberHint: string;
    errors: {
      file: string;
      password: string;
      certificateMissing: string;
      /** `{date}` = último dia de validade */
      certificateExpired: string;
    };
  };
  activities: {
    title: string;
    subtitle: string;
    labels: Record<FiscalSetupActivityKey, string>;
    descriptions: Record<FiscalSetupActivityKey, string>;
    unsupportedTitle: string;
    unsupportedNextStep: string;
    errors: {
      none: string;
      onlyUnsupported: string;
    };
  };
  package: {
    title: string;
    subtitle: string;
    /** "Para: {activities}" */
    fromActivities: string;
    messagesTitle: string;
    messagesHint: string;
    noMessages: string;
    /** "{count} Operações marcadas" */
    selectedOne: string;
    selectedMany: string;
    selectedNone: string;
    /** "{created} Operações criadas e {messages} mensagens ligadas." */
    acceptedToast: string;
    errors: {
      empty: string;
      notOffered: string;
    };
  };
  accountant: {
    title: string;
    subtitle: string;
    choices: {
      existing: string;
      existingDescription: string;
      invite: string;
      inviteDescription: string;
      later: string;
      laterDescription: string;
    };
    accountant: string;
    name: string;
    email: string;
    /** "Convite enviado para {email}." */
    invitedToast: string;
    /** "Contador do emissor: {name} · {email}" */
    current: string;
    errors: {
      accountant: string;
      name: string;
      email: string;
    };
  };
  testInvoice: {
    title: string;
    subtitle: string;
    issuer: string;
    operation: string;
    recipient: string;
    recipientValue: string;
    item: string;
    itemValue: string;
    /** "Nota de teste": o número e a série depois da primeira emissão (29/12/2026, front oficial). */
    invoice: string;
    /** "Nº {number} · série {serie}" */
    invoiceValue: string;
    notPrepared: string;
    goToOperations: string;
    emit: string;
    /** "Nota de teste {number} autorizada pela SEFAZ em {date}." */
    authorized: string;
    viewInvoice: string;
    /** "A SEFAZ rejeitou a nota de teste {number}." */
    rejectedTitle: string;
    fixIssuer: string;
    emitAgain: string;
    inProduction: string;
    errors: {
      noOperation: string;
      notIssuing: string;
    };
  };
  production: {
    title: string;
    subtitle: string;
    /** "{name} está em produção." */
    active: string;
    errors: {
      notActive: string;
      stepLocked: string;
    };
  };
  done: {
    issuingTitle: string;
    /** "{name} está em produção. Confira no checklist o que ainda falta." */
    issuingDescription: string;
    notIssuingTitle: string;
    /** "O Cerne continua capturando as notas recebidas por {name}." */
    notIssuingDescription: string;
  };
  /** Cartão "Configuração fiscal incompleta" do Início (07/12/2026). */
  homeCard: {
    title: string;
    missingOne: string;
    /** "{count}". */
    missingMany: string;
    action: string;
  };
  checklist: {
    pageTitle: string;
    pageSubtitle: string;
    /** "{done} de {total} itens feitos" */
    progress: string;
    complete: string;
    completeDescription: string;
    openWizard: string;
    loadError: string;
    areas: Record<FiscalChecklistAreaKey, string>;
    items: Record<FiscalChecklistItemKey, string>;
    consequences: Record<FiscalChecklistItemKey, string>;
    /** Quantidade que falta, por item: "{count} Operações incompletas" */
    counts: {
      operationsOne: string;
      operationsMany: string;
      productsOne: string;
      productsMany: string;
      categoriesOne: string;
      categoriesMany: string;
    };
    status: {
      done: string;
      pending: string;
      notApplicable: string;
    };
    required: string;
    recommended: string;
    /** 07/12/2026 (tela para leitura fácil): frase grande do resumo. "Falta 1 item" / "Faltam {count} itens". */
    remainingOne: string;
    remainingMany: string;
    /** Rótulo do primeiro item da lista ("Próximo passo"). */
    nextStep: string;
    /** Grupos da tela: o que falta (obrigatório e recomendado), o que já foi feito e o que não se aplica. */
    groups: {
      required: string;
      recommended: string;
      /** "Já feito ({count})" */
      done: string;
      /** "Não se aplica ({count})" */
      notApplicable: string;
    };
    /** "Falta em: {names}" */
    pendingIn: string;
    automaticNotApplicable: string;
    /** "Motivo: {reason} · marcado por {name} em {date}" */
    manualNotApplicable: string;
    resolve: string;
    markNotApplicable: string;
    undoNotApplicable: string;
    undoneToast: string;
    markedToast: string;
    notApplicable: {
      title: string;
      description: string;
      reason: string;
      reasonPlaceholder: string;
      confirm: string;
      cancel: string;
      requiredNextStep: string;
      errors: {
        admin: string;
        required: string;
        reason: string;
      };
    };
  };
}
