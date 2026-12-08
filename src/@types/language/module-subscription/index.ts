// src/@types/language/module-subscription/index.ts
// Interface de tradução da página "Contratar ou alterar plano" (simulador de assinatura).
// Placeholders `{x}` são trocados em tempo de execução. Conteúdo em
// src/constants/languages/{idioma}/languageSubscription.ts.

export interface ModuleSubscription {
  pageTitle: string;
  pageSubtitle: string;
  simulationNotice: string;
  steps: {
    label: string;
    plan: string;
    modules: string;
  };
  plan: {
    title: string;
    perMonth: string;
    accessesIncluded: string;
    current: string;
    taglinePro: string;
    taglineDeluxe: string;
    taglineEnterprise: string;
    accessesUnlimited: string;
    hintQuantity: string;
    listBase: string;
    listInherits: string;
    moreItems: string;
    compare: string;
    compareTitle: string;
    compareSubtitle: string;
  };
  billing: {
    title: string;
    hint: string;
    monthly: string;
    annual: string;
  };
  accesses: {
    title: string;
    hint: string;
    decrease: string;
    increase: string;
    quantity: string;
    included: string;
    extra: string;
    extraLine: string;
    info: string;
    infoUnlimited: string;
  };
  modules: {
    title: string;
    hint: string;
    groupDeluxe: string;
    groupEnterprise: string;
    groupAny: string;
    included: string;
    onlyFrom: string;
    areas: {
      management: string;
      livestock: string;
      crops: string;
      operation: string;
      other: string;
    };
    activity: {
      cab: string;
      ha: string;
      mix: string;
    };
    recommended: string;
    otherActivities: string;
    hideOtherActivities: string;
    includedIn: string;
    upgradeSaving: string;
    upgradeOffer: string;
    upgradeAction: string;
  };
  nav: {
    next: string;
    back: string;
    toModules: string;
  };
  summary: {
    title: string;
    plan: string;
    baseValue: string;
    accesses: string;
    contracted: string;
    includedInPlan: string;
    extras: string;
    none: string;
    seatsNote: string;
    modules: string;
    noModules: string;
    alreadyIncluded: string;
    totalMonth: string;
    totalAnnual: string;
    perYear: string;
    annualInstead: string;
    compare: string;
    cheapest: string;
    unavailable: string;
    vsCurrent: string;
    sameAsCurrent: string;
    copy: string;
    copied: string;
    copyError: string;
    requestNew: string;
    requestUpgrade: string;
    requestChange: string;
    size: string;
    qtyIncluded: string;
    qtyAddon: string;
    qtyContracted: string;
    ai: string;
    aiValue: string;
    consult: string;
    totalWithConsult: string;
    choices: string;
    planLine: string;
    planDetail: string;
    qtyLine: string;
    qtyDetailAddon: string;
    withinPlan: string;
    includedValue: string;
    accessesLine: string;
    accessesDetailExtra: string;
    accessesUnlimited: string;
    moduleAddon: string;
    includedModules: string;
    planIncludesTitle: string;
  };
  messages: {
    moduleRequires: string;
    moduleRemoved: string;
    upgradeCheaper: string;
    otherCheaper: string;
    otherCheaperLoses: string;
    andMore: string;
  };
  request: {
    title: string;
    body: string;
    confirm: string;
    done: string;
    devNotice: string;
  };
  view: {
    label: string;
    simulate: string;
    plans: string;
  };
  size: {
    title: string;
    unitLabel: string;
    cab: string;
    ha: string;
    mix: string;
    mixCab: string;
    mixHa: string;
    hintQuantity: string;
    quantityLabel: string;
    minIncluded: string;
    adjustedToMin: string;
    decreaseBlock: string;
    increaseBlock: string;
    addonNone: string;
    addonBlocks: string;
    graduatedHint: string;
    stepUpTo: string;
    stepAbove: string;
    contracted: string;
    roundedUp: string;
  };
  quantity: {
    integerOnly: string;
    adjustedToMax: string;
    aboveScaleTitle: string;
    aboveScaleConfirm: string;
    accessesUnit: string;
  };
  consult: {
    title: string;
    optional: string;
    hint: string;
    perMonth: string;
    softwareOnly: string;
    none: string;
    noneSelected: string;
    note: string;
    withService: string;
    summaryName: string;
  };
  gia: {
    overviewTitle: string;
    overviewNote: string;
    includedIn: string;
    allPlans: string;
    futureTag: string;
    inherits: string;
    window: string;
    windowValue: string;
    economy: string;
    economyValue: string;
    extraPack: string;
    extraPackValue: string;
    statusAvailable: string;
    statusBuild: string;
    statusDecide: string;
  };
  /** Cadastro público `/criar-conta` (F5/UT-000898/899). */
  signup: {
    title: string;
    haveAccount: string;
    enter: string;
    back: string;
    requestAccessLink: string;
    steps: {
      plan: string;
      account: string;
      contractor: string;
      payment: string;
    };
    plan: {
      heading: string;
      sub: string;
      continue: string;
    };
    account: {
      title: string;
      subtitle: string;
      acceptPrefix: string;
      termsLink: string;
      and: string;
      privacyLink: string;
      marketing: string;
      submit: string;
      legalLoading: string;
      legalError: string;
      legalRetry: string;
      passwordRules: { length: string; letter: string; number: string };
      passwordRulesLabel: string;
      passwordRuleMet: string;
      errors: {
        terms: string;
        consent: string;
        captcha: string;
        captchaFailed: string;
      };
    };
    payment: {
      title: string;
      subtitle: string;
      secure: string;
      configLoading: string;
      configError: string;
      configRetry: string;
      checkoutStarting: string;
      checkoutError: string;
      checkoutUnavailable: string;
      checkoutRetry: string;
      sessionLostTitle: string;
      sessionLostBody: string;
      sessionExpiredTitle: string;
      sessionExpiredBody: string;
      sessionResume: string;
      sessionGoLogin: string;
      confirming: string;
      confirmingHint: string;
      fallbackTitle: string;
      fallbackBody: string;
      fallbackLogin: string;
      refundedTitle: string;
      refundedBody: string;
    };
    summary: {
      title: string;
      dueNow: string;
      cycleMonthly: string;
      cycleAnnual: string;
      annualMonthlySum: string;
      annualEquivalent: string;
    };
    contractor: {
      title: string;
      subtitle: string;
      district: string;
      cityHint: string;
      cepNotFound: string;
      cepLookup: string;
      optional: string;
      contactLine: string;
      contactChange: string;
      cepManual: string;
      state: string;
      cityPlaceholder: string;
      cityLoading: string;
      cityEmpty: string;
      cityLoadError: string;
      cityRetry: string;
      submit: string;
      submitting: string;
      errors: {
        cellphone: string;
        city: string;
        cityManual: string;
        street: string;
      };
    };
    email: {
      title: string;
      body: string;
      hint: string;
      resend: string;
      resendWait: string;
      resent: string;
      enter: string;
      emailLabel: string;
    };
    /** Celebração ao concluir o checkout (ON-1C, D-ON-17). */
    success: {
      title: string;
      subtitle: string;
      /** 2ª fase: "Conta criada". */
      created: string;
      /** 2ª fase: "Entrando no Cerne…". */
      entering: string;
    };
    support: {
      cta: string;
    };
    errors: {
      rateLimited: string;
      consentOutdated: string;
      catalogUnavailable: string;
      unavailable: string;
      generic: string;
      quoteChangedTitle: string;
      quoteChangedBody: string;
      quoteChangedConfirm: string;
      quoteChangedReview: string;
      modules: string;
      identityUnavailable: string;
      identityForgot: string;
      identityUnavailableHint: string;
      rateLimitedWait: string;
      rateLimitedWaitEmail: string;
      rateLimitedWaitDocument: string;
      rateLimitedSupport: string;
      retry: string;
    };
    /** K-27: retomada do pedido pelo link do lembrete (`?retomar=`). */
    resume: {
      loading: string;
      catalogChanged: string;
      invalid: string;
      failed: string;
      /** M1: oferta de retomar o pedido abandonado em outra aba. */
      abandonedTitle: string;
      abandonedBody: string;
      abandonedContinue: string;
      abandonedRestart: string;
    };
    confirm: {
      loading: string;
      trialTitle: string;
      trialBody: string;
      pendingTitle: string;
      pendingBody: string;
      enter: string;
      invalidTitle: string;
      invalidBody: string;
      signupAgain: string;
      askNewLink: string;
      conflictTitle: string;
      unavailableTitle: string;
      rateLimitedTitle: string;
      errorTitle: string;
      conflictBody: string;
      unavailableBody: string;
      errorBody: string;
      retry: string;
    };
  };
  onboarding: {
    title: string;
    haveAccount: string;
    enter: string;
    back: string;
    steps: {
      plan: string;
      account: string;
      payment: string;
      contractor: string;
      done: string;
    };
    plan: {
      heading: string;
      sub: string;
      continue: string;
    };
    account: {
      title: string;
      subtitle: string;
      name: string;
      email: string;
      password: string;
      passwordConfirm: string;
      passwordHint: string;
      terms: string;
      submit: string;
      errors: {
        required: string;
        email: string;
        passwordShort: string;
        passwordMismatch: string;
        passwordConfirmRequired: string;
        terms: string;
      };
    };
    payment: {
      title: string;
      subtitle: string;
      method: {
        card: string;
        pix: string;
        boleto: string;
      };
      cardNumber: string;
      cardName: string;
      expiry: string;
      cvc: string;
      testCard: string;
      pixHelp: string;
      boletoHelp: string;
      pay: string;
      payPix: string;
      payBoleto: string;
      processing: string;
      secure: string;
      orderTitle: string;
      dueNow: string;
      recurring: string;
      monthly: string;
      annual: string;
      errors: {
        cardNumber: string;
        cardName: string;
        expiry: string;
        cvc: string;
      };
    };
    contractor: {
      title: string;
      subtitle: string;
      personType: {
        pj: string;
        pf: string;
      };
      sections: {
        identity: string;
        contact: string;
        address: string;
      };
      fields: {
        document: string;
        legalName: string;
        name: string;
        tradeName: string;
        phone: string;
        cellphone: string;
        contactName: string;
        contactEmail: string;
        zip: string;
        address: string;
        number: string;
        complement: string;
        city: string;
        state: string;
      };
      submit: string;
      errors: {
        required: string;
        document: string;
        email: string;
        zip: string;
      };
    };
    done: {
      title: string;
      subtitle: string;
      contract: string;
      plan: string;
      paid: string;
      paidValue: string;
      nextTitle: string;
      next: string[];
      enter: string;
      devNote: string;
    };
  };
  overview: {
    entryTag: string;
    entryTitle: string;
    entryBody: string;
    accesses: string;
    unlimited: string;
    extraSeat: string;
    baseList: string;
    inheritsList: string;
    addonsAvailable: string;
    addonsNone: string;
    addonsAll: string;
    addonLine: string;
    priceTableNote: string;
    titleQty: string;
    subtitleQty: string;
    priceFrom: string;
    priceNoteQty: string;
    qtyTableTitle: string;
    qtyIntro: string;
    qtyColItem: string;
    qtyRowBaseSingle: string;
    qtyRowBaseMixed: string;
    qtyRowIncludedCab: string;
    qtyRowIncludedHa: string;
    qtyRowAddon: string;
    qtyRowMixedDiscount: string;
    qtyMixedDiscount: string;
    qtyStepUpTo: string;
    qtyStepAbove: string;
    qtyRowAnnual: string;
    qtyAnnualMonths: string;
    aiTitle: string;
    colPlan: string;
    colWindow: string;
    colMonthly: string;
    colEquals: string;
    aiMessages: string;
    aiWindowValue: string;
    aiTokens: string;
    aiExtraTitle: string;
    aiExtraTokens: string;
    aiExtraNote: string;
    aiNote: string;
    matrixTitle: string;
    colModule: string;
    legendIncluded: string;
    legendAddon: string;
    legendNa: string;
    addonPrice: string;
    groupBase: string;
    groupDeluxe: string;
    groupEnterprise: string;
    groupSeats: string;
    baseFinance: string;
    baseReports: string;
    rowSeats: string;
    rowExtra: string;
    unlimitedShort: string;
  };
  /**
   * Integração com a API (F3 de 109/CONTRATOS/FRONT-precificacao.md §3.3): catálogo
   * publicado/de referência, permissão de envio e erros de domínio da solicitação.
   */
  api: {
    /** Catálogo publicado com `isReference=true`. */
    referenceNotice: string;
    /** 404 `CATALOG_NOT_PUBLISHED`: simulação com o catálogo local, envio desligado (D-FE-03). */
    catalogFallbackNotice: string;
    catalogLoadError: string;
    retry: string;
    /** Usuário sem `subscription_manage`: simula, mas não envia (D-FE-04). */
    noPermission: string;
    /** Rótulo da entidade nos toasts automáticos do `useRequest`. */
    requestEntity: string;
    /** Texto do diálogo de confirmação do envio (substitui o aviso de protótipo do UX). */
    requestBody: string;
    /** Contratante com plano legado (`source=legacy_plan`). */
    currentLegacyPlan: string;
    /** Já há solicitação em análise (`pendingRequest`). */
    pendingRequestNotice: string;
    /** 409 `QUOTE_CHANGED`. */
    quoteChangedTitle: string;
    quoteChangedBody: string;
    quoteChangedPrevious: string;
    quoteChangedNew: string;
    quoteChangedConfirm: string;
    quoteChangedCancel: string;
    /** 422 `MODULE_NOT_AVAILABLE_IN_TIER` — `{modules}` = nomes. */
    moduleNotAvailable: string;
    /** Selo no módulo recusado pelo servidor. */
    moduleNotAvailableBadge: string;
    /** 409 `SUBSCRIPTION_CONFLICT`. */
    subscriptionConflict: string;
    /** 409 `SUBSCRIPTION_MANAGED_BY_STRIPE`: assinatura paga pelo cartão; mudança só pelo suporte. */
    managedByStripe: string;
    /** 422 `errors.catalogVersion`: catálogo mudou; recarrega e pede revisão (F3-01). */
    catalogUpdated: string;
    /** Confirmação mensal: `{total}`, `{charge}`. */
    confirmMonthly: string;
    /** Confirmação anual (F3-03): `{monthly}`, `{charge}`, `{months}`, `{total}`. */
    confirmAnnual: string;
  };
  /** Desfecho do envio da solicitação (`outcome` do 201). */
  result: {
    trialStartedTitle: string;
    /** `{plan}`, `{date}` (fim do teste). */
    trialStartedBody: string;
    trialNote: string;
    /** Teste de origem `self_service`: as telas e os limites do plano já valem (UT-000954). */
    trialNoteSelfService: string;
    pendingTitle: string;
    pendingBody: string;
    /** `reason = TRIAL_ALREADY_USED`. */
    pendingTrialUsedBody: string;
    newSimulation: string;
  };
  /** "Minha assinatura" (F4, UX-GAP-PREC-01: tela provisória composta com o kit). */
  mine: {
    pageTitle: string;
    pageSubtitle: string;
    provisional: string;
    changePlan: string;
    /** Troca agendada (`pendingChange`): `{date}`, `{tier}`, `{value}`. */
    changeScheduledTitle: string;
    changeScheduledBody: string;
    cancelChange: string;
    cancelChangeTitle: string;
    cancelChangeBody: string;
    cancelChangeConfirm: string;
    cancelChangeKeep: string;
    cancelChangeDone: string;
    cancelChangeError: string;
    /** 3DS pendente (`requires_action`) e pagamento em processamento (`pending_payment`). */
    paymentActionTitle: string;
    paymentActionBody: string;
    completePayment: string;
    paymentPendingTitle: string;
    paymentPendingBody: string;
    completeApplied: string;
    completeProcessing: string;
    completeFailed: string;
    contractPlan: string;
    loadError: string;
    retry: string;
    emptyTitle: string;
    emptyBody: string;
    legacyTitle: string;
    legacyValue: string;
    legacyExpires: string;
    planTitle: string;
    tier: string;
    status: string;
    statusActive: string;
    statusTrialing: string;
    declared: string;
    seats: string;
    /** `{contracted}`, `{included}`, `{extra}` */
    seatsValue: string;
    seatsUnlimited: string;
    modules: string;
    noModules: string;
    moduleIncluded: string;
    consult: string;
    noConsult: string;
    billing: string;
    monthly: string;
    annual: string;
    softwareMonth: string;
    totalMonth: string;
    listPriceMonth: string;
    annualEquivalentMonth: string;
    chargePerCycle: string;
    startedAt: string;
    origin: string;
    originSelfService: string;
    originCommercial: string;
    limitsTitle: string;
    animalsLimit: string;
    haLimit: string;
    unlimited: string;
    qtyTitle: string;
    qtyHeads: string;
    qtyHectares: string;
    qtyContracted: string;
    qtyIncluded: string;
    qtyBlocks: string;
    qtyBlocksNone: string;
    qtyBlocksValue: string;
    qtyUsed: string;
    qtyUsedValue: string;
    qtyUsedUnknown: string;
    qtyUnitHeads: string;
    qtyUnitHa: string;
    qtyReached: string;
    qtyWarning: string;
    colContractedSize: string;
    /** `{date}` */
    pendingRequest: string;
    /** UT-000953 (FE953-2) — bloco "Perfil do plano" (`planProfile` do GET /subscription). */
    planProfileTitle: string;
    planProfileName: string;
    planProfileTier: string;
    planProfileActivity: string;
    planProfileAddons: string;
    planProfileNoAddons: string;
    planProfilePermissions: string;
    planProfileRecalculatedAt: string;
    planProfileNote: string;
    /** Cobrança Stripe (T954/955-F3, §8.5): bloco `billing` do `GET /subscription`. */
    billingInfo: {
      title: string;
      statusLabel: string;
      statusActive: string;
      statusPastDue: string;
      statusCanceled: string;
      statusOther: string;
      cycle: string;
      paidThrough: string;
      accessUntil: string;
      cancelAtPeriodEnd: string;
      graceTitle: string;
      graceBody: string;
      graceBodyNoDate: string;
      payInvoice: string;
      payInvoiceHint: string;
      canceledBody: string;
      canceledOn: string;
    };
    planProfileActivities: { pec: string; agri: string; mix: string };
    requestsTitle: string;
    requestsEmpty: string;
    requestsLoadError: string;
    colDate: string;
    colPlan: string;
    colTotal: string;
    colStatus: string;
    autoApproved: string;
    requestStatus: {
      pending: string;
      in_review: string;
      approved: string;
      rejected: string;
      canceled: string;
    };
  };
  /** Teste de 14 dias (assinatura `status = trialing`). */
  trial: {
    title: string;
    /** `{date}` */
    endsAt: string;
    /** `{n}` */
    daysLeft: string;
    lastDay: string;
    stateSafe: string;
    stateAttention: string;
    stateLastDay: string;
    /** Texto fixo: o teste libera limites, não telas novas (risco §10.10 da API). */
    scope: string;
    /** Teste de origem `self_service`: telas e limites do plano escolhido já valem (UT-000954). */
    scopeSelfService: string;
    /** `{tier}` */
    afterTrialSubscription: string;
    /** `{name}` */
    afterTrialLegacy: string;
    afterTrialNone: string;
  };
  /** Textos do "Copiar resumo da proposta" (F3-02). */
  copy: {
    heading: string;
    software: string;
    perYear: string;
  };
  /** Erro de limite do plano com `meta.canExpand` (UT-000982). */
  limit: {
    expandCta: string;
  };
  /** Tela do comercial (F6, UX-GAP-PREC-02: provisória). */
  admin: {
    pageTitle: string;
    pageSubtitle: string;
    provisional: string;
    entity: string;
    colDate: string;
    colTenant: string;
    colPlan: string;
    colContractedSize: string;
    /** Cabeçalho da coluna quando a página mistura pedidos por faixa e por quantidade. */
    colTotal: string;
    colStatus: string;
    view: string;
    autoApproved: string;
    emptyTitle: string;
    emptyDescription: string;
    filter: {
      title: string;
      status: string;
      statusAll: string;
      tenant: string;
      tenantPlaceholder: string;
    };
    status: {
      pending: string;
      in_review: string;
      approved: string;
      rejected: string;
      canceled: string;
    };
    sections: {
      tenant: string;
      requestedBy: string;
      selection: string;
      quote: string;
      contact: string;
      decision: string;
    };
    fields: {
      kind: string;
      kindNew: string;
      kindChange: string;
      createdAt: string;
      tier: string;
      contractedSize: string;
      measure: string;
      users: string;
      modules: string;
      noModules: string;
      consult: string;
      noConsult: string;
      billing: string;
      monthly: string;
      annual: string;
      base: string;
      seatsTotal: string;
      modulesTotal: string;
      softwareMonth: string;
      totalMonth: string;
      chargePerCycle: string;
      clientTotal: string;
      contactName: string;
      contactPhone: string;
      message: string;
      decidedBy: string;
      decidedAt: string;
      decisionNotes: string;
    };
    clientTotalDiffers: string;
    noContact: string;
    notDecided: string;
    autoApprovedHistory: string;
    approve: string;
    reject: string;
    approveTitle: string;
    approveBody: string;
    notes: string;
    confirmApprove: string;
    invalidNumber: string;
    rejectTitle: string;
    rejectBody: string;
    reason: string;
    reasonRequired: string;
    confirmReject: string;
    notOpen: string;
    approvedTitle: string;
    resultSubscription: string;
    /** Modelo `quantity` (sem faixa): `{tier}`, `{contracted}`, `{total}`. */
    resultAccessPlan: string;
    resultAccessPlanUnchanged: string;
    /** `planProfileChanged = true` na aprovação (UT-000954). */
    resultPlanProfileChanged: string;
    resultTrialSuperseded: string;
    resultSubscriptionSuperseded: string;
    rejectedTitle: string;
    loadError: string;
    retry: string;
  };
  /** Troca de plano e de quantidade (fase B, tela `/configuracoes/assinatura/alterar`). */
  change: {
    pageTitle: string;
    pageSubtitle: string;
    review: string;
    confirm: string;
    confirmUnavailable: string;
    reviewHint: string;
    noPermission: string;
    loadError: string;
    retry: string;
    backToSubscription: string;
    blocked: {
      title: string;
      NO_STRIPE_SUBSCRIPTION: string;
      BILLING_NOT_ACTIVE: string;
      BILLING_DIVERGENCE: string;
      CANCEL_SCHEDULED: string;
      SUBSCRIPTION_CHANGE_IN_PROGRESS: string;
      payInvoice: string;
    };
    minimumHints: {
      heads: string;
      hectares: string;
      users: string;
    };
    preview: {
      title: string;
      current: string;
      immediateTitle: string;
      dueNow: string;
      credit: string;
      nextFrom: string;
      scheduledTitle: string;
      scheduledBody: string;
      scheduledNew: string;
      prorationShow: string;
      prorationHide: string;
      prorationIncomplete: string;
      validUntil: string;
      reasonsTitle: string;
      reasons: {
        TIER_UP: string;
        TIER_DOWN: string;
        MORE_BLOCKS: string;
        FEWER_BLOCKS: string;
        MORE_SEATS: string;
        FEWER_SEATS: string;
        MODULE_ADDED: string;
        MODULE_REMOVED: string;
        CONSULT_CHANGED: string;
        CYCLE_CHANGED: string;
        ACTIVITY_ADDED: string;
        ACTIVITY_REMOVED: string;
      };
      lostModules: string;
      lostActivities: string;
      stale: string;
      refreshedExpired: string;
      refreshedChanged: string;
      refreshedDiff: string;
    };
    errors: {
      SUBSCRIPTION_NOT_CHANGEABLE: string;
      SUBSCRIPTION_CHANGE_IN_PROGRESS: string;
      SUBSCRIPTION_CHANGE_NOOP: string;
      SUBSCRIPTION_CHANGE_BELOW_USAGE: string;
      CATALOG_NOT_PUBLISHED: string;
      BILLING_UNAVAILABLE: string;
      SUBSCRIPTION_CHANGE_INVALID_STATE: string;
      unknown: string;
    };
    failures: {
      CARD_DECLINED: string;
      AUTHENTICATION_FAILED: string;
      PENDING_UPDATE_EXPIRED: string;
      SCHEDULE_FAILED: string;
      SCHEDULE_CANCELED_OUTSIDE: string;
    };
    /** Desfechos da confirmação (F3). `scheduled` usa `{date}`. */
    outcome: {
      applied: string;
      scheduled: string;
      processing: string;
      goToSubscription: string;
      authenticating: string;
      waiting: string;
      stripeUnavailable: string;
      failedGeneric: string;
      confirmUnknown: string;
    };
  };
  /** Valor por ciclo × por mês (assinatura mensal ou anual). `{value}`, `{month}`, `{year}`. */
  cycle: {
    perMonth: string;
    perYear: string;
    increaseMonth: string;
    increaseYear: string;
  };
  /** Compra de mais blocos em um clique a partir do erro de limite (fase B, F4). Placeholders: `{blocks}`, `{blockWord}`, `{size}`, `{value}`, `{date}`. */
  expand: {
    title: string;
    introHeads: string;
    introHectares: string;
    loading: string;
    addedHeads: string;
    addedHectares: string;
    blockOne: string;
    blockMany: string;
    dueToday: string;
    nextFrom: string;
    confirm: string;
    adjust: string;
    cancel: string;
    atRenewal: string;
    openFull: string;
    success: string;
    loadError: string;
  };
  /** Faixa de aviso a 90% de uso. Placeholders: `{percent}`, `{measure}`, `{used}`, `{limit}`. */
  usageWarning: {
    message: string;
    heads: string;
    hectares: string;
    cta: string;
    change: string;
    dismiss: string;
  };
  /** Portal do cliente (cartão e faturas). */
  portal: {
    manage: string;
    hint: string;
    error: string;
  };
  /** Catálogo comercial da plataforma (B6-1/B6-2). Placeholders: `{date}`, `{name}`, `{count}`, `{version}`, `{tab}`, `{reason}`, `{price}`… */
  catalogAdmin: {
    list: {
      pageTitle: string;
      pageSubtitle: string;
      colVersion: string;
      colStatus: string;
      colReference: string;
      colStripe: string;
      colSubscribers: string;
      colCreated: string;
      colPublished: string;
      open: string;
      status: { draft: string; published: string; archived: string };
      referenceYes: string;
      referenceNo: string;
      sync: { never: string; running: string; synced: string; failed: string };
      openRequests: string;
      createdBy: string;
      basedOn: string;
      emptyTitle: string;
      emptyDescription: string;
      newDraft: string;
    };
    editor: {
      title: string;
      subtitle: string;
      back: string;
      loadError: string;
      retry: string;
      invalidPayload: string;
      entityName: string;
      meta: {
        basedOn: string;
        created: string;
        createdBy: string;
        publishedAt: string;
        archivedAt: string;
      };
      readOnly: {
        title: string;
        published: string;
        archived: string;
        synced: string;
        noSource: string;
        locked: string;
      };
      actions: {
        save: string;
        newDraftFrom: string;
      };
      tabs: {
        tiers: string;
        addons: string;
        seats: string;
        modules: string;
        consult: string;
        gia: string;
        general: string;
      };
      saveErrors: {
        notDraft: string;
        draftSynced: string;
        validation: string;
      };
      errorsTitle: string;
      errorsGoTo: string;
      fixedHint: string;
      fields: {
        basePrice: string;
        mixedBasePrice: string;
        includedCab: string;
        includedHa: string;
        description: string;
        highlights: string;
        highlightsHint: string;
        blockSize: string;
        upTo: string;
        noCeiling: string;
        pricePerBlock: string;
        mixedPerBlock: string;
        mixedFactor: string;
        mixedFactorHelp: string;
        seatsIncluded: string;
        seatsUnlimited: string;
        extraSeatPrice: string;
        moduleKey: string;
        moduleName: string;
        moduleDescription: string;
        moduleIncludedIn: string;
        moduleNone: string;
        modulePrice: string;
        modulePriceHelp: string;
        consultName: string;
        consultDescription: string;
        consultPrice: string;
        giaTypicalPerDay: string;
        giaWorstPerDay: string;
        giaDaysPerMonth: string;
        giaExtraPackPrice: string;
        giaExtraPackMessages: string;
        giaInternalTitle: string;
        giaInternalHint: string;
        giaCostNormal: string;
        giaCostEconomy: string;
        giaCostReduced: string;
        giaMargin: string;
        giaTiersTitle: string;
        giaLevel: string;
        giaWindow: string;
        giaEconomy: string;
        version: string;
        currency: string;
        annualBilledMonths: string;
        annualBilledMonthsHelp: string;
        notes: string;
        isReference: string;
        isReferenceHelp: string;
      };
      preview: {
        title: string;
        subtitle: string;
        invalid: string;
        measureCab: string;
        measureHa: string;
        measureMix: string;
        rowCab: string;
        rowHa: string;
        rowMix: string;
        comparing: string;
        isPublished: string;
        noBase: string;
        checkServer: string;
        checking: string;
        dirtyHint: string;
        serverOk: string;
        serverMismatch: string;
        serverError: string;
        serverCell: string;
      };
    };
    sync: {
      action: string;
      retry: string;
      restart: string;
      running: string;
      confirmTitle: string;
      confirmBody: string;
      confirmRetryBody: string;
      confirmSubmit: string;
      started: string;
      saveFirst: string;
      status: {
        title: string;
        running: string;
        synced: string;
        failed: string;
        failedHint: string;
        stale: string;
        paused: string;
        refresh: string;
      };
      errors: { running: string; notDraft: string; unavailable: string; generic: string };
    };
    publish: {
      action: string;
      title: string;
      stepLabel: string;
      step1: {
        intro: string;
        noCurrent: string;
        diffTitle: string;
        diffBase: string;
        diffMixed: string;
        noDiff: string;
        stripe: string;
        warningTitle: string;
        warning: string;
        warningNoCurrent: string;
      };
      next: string;
      back: string;
      step2: { instruction: string; versionLabel: string; ack: string };
      submit: string;
      success: string;
      errors: {
        notReady: string;
        notReadyHint: string;
        missing: string;
        mismatch: string;
        mismatchMeasure: { cab: string; ha: string; mix: string };
        mismatchCycle: { monthly: string; annual: string };
        mismatchUnits: { cab: string; ha: string };
        notDraft: string;
        confirmVersion: string;
        acknowledge: string;
        unavailable: string;
        generic: string;
      };
    };
    archive: {
      action: string;
      title: string;
      body: string;
      submit: string;
      success: string;
      errors: { running: string; notDraft: string; generic: string };
    };
    newDraft: {
      title: string;
      description: string;
      from: string;
      version: string;
      versionHelp: string;
      notes: string;
      submit: string;
      entityName: string;
      errors: {
        required: string;
        format: string;
        maxLength: string;
        exists: string;
        noOrigin: string;
      };
    };
  };
  /** Painel de plataforma (AT-1): `platform.subscriptions` e `platform.changes`. Placeholders: `{n}`, `{name}`, `{tier}`, `{size}`, `{cycle}`. */
  platform: {
    subscriptions: {
      list: {
        pageTitle: string;
        pageSubtitle: string;
        provisional: string;
        colTenant: string;
        colTier: string;
        colMeasure: string;
        colContracted: string;
        colCycle: string;
        colMonthly: string;
        colPerCycle: string;
        colState: string;
        colNextCharge: string;
        colAccessUntil: string;
        colCatalog: string;
        colOrigin: string;
        colFlags: string;
        view: string;
        emptyTitle: string;
        emptyDescription: string;
        flagDivergence: string;
        flagOpenChange: string;
        accessBlocked: string;
        legacyPlan: string;
        units: {
          heads: string;
          hectares: string;
          users: string;
        };
        measure: {
          cab: string;
          ha: string;
          mix: string;
        };
        cycle: {
          monthly: string;
          annual: string;
        };
        origin: {
          self_service: string;
          commercial: string;
          legacy: string;
        };
        billingState: {
          legacy: string;
          trialing: string;
          no_stripe: string;
          canceled: string;
          incomplete: string;
          past_due: string;
          grace: string;
          cancel_scheduled: string;
          active: string;
        };
        filter: {
          title: string;
          search: string;
          searchPlaceholder: string;
          tenant: string;
          tenantPlaceholder: string;
          state: string;
          tier: string;
          measure: string;
          cycle: string;
          origin: string;
          catalog: string;
          catalogPlaceholder: string;
          divergence: string;
          openChange: string;
          nextChargeFrom: string;
          nextChargeTo: string;
          all: string;
          yes: string;
          no: string;
          allOrigins: string;
          placeholderAny: string;
          searchMin: string;
          periodInvalid: string;
        };
      };
      detail: {
        back: string;
        title: string;
        shellNote: string;
        loadError: string;
        retry: string;
        state: string;
        accessUntil: string;
        document: string;
        accessBlocked: string;
        stripe: {
          customer: string;
          subscription: string;
          liveMode: string;
          testMode: string;
          newTab: string;
        };
        tabs: {
          ariaLabel: string;
          summary: string;
          history: string;
          invoices: string;
          changes: string;
        };
        summary: {
          contractTitle: string;
          tier: string;
          measure: string;
          cycle: string;
          catalog: string;
          origin: string;
          startedAt: string;
          trialEndsAt: string;
          monthly: string;
          perCycle: string;
          legacyPlan: string;
          noSubscription: string;
          billingTitle: string;
          paidThrough: string;
          inGrace: string;
          cancelAtPeriodEnd: string;
          pendingInvoice: string;
          noBilling: string;
          usageTitle: string;
          usageHeads: string;
          usageHectares: string;
          usageUsers: string;
          usedOf: string;
          usedUnlimited: string;
          near: string;
          over: string;
          noUsage: string;
          openChangeTitle: string;
          openChangeLink: string;
          noOpenChange: string;
          openRequestTitle: string;
          openRequestLink: string;
          changeableTitle: string;
          changeableYes: string;
          changeableNo: string;
          changeableReasons: {
            NO_STRIPE_SUBSCRIPTION: string;
            BILLING_NOT_ACTIVE: string;
            BILLING_DIVERGENCE: string;
            CANCEL_SCHEDULED: string;
            SUBSCRIPTION_CHANGE_IN_PROGRESS: string;
          };
        };
        history: {
          title: string;
          empty: string;
          colStatus: string;
          colOrigin: string;
          colTier: string;
          colContracted: string;
          colCycle: string;
          colMonthly: string;
          colPerCycle: string;
          colCatalog: string;
          colStarted: string;
          colEnded: string;
          colBilling: string;
          colChange: string;
          view: string;
          status: {
            active: string;
            trialing: string;
            superseded: string;
            canceled: string;
            expired: string;
          };
          billingStatus: {
            active: string;
            trialing: string;
            past_due: string;
            unpaid: string;
            canceled: string;
            incomplete: string;
            incomplete_expired: string;
          };
        };
        invoices: {
          title: string;
          note: string;
          empty: string;
          colNumber: string;
          colStatus: string;
          colReason: string;
          colAmountDue: string;
          colAmountPaid: string;
          colPeriod: string;
          colPaidAt: string;
          colAttempts: string;
          colChange: string;
          colStripe: string;
          openStripe: string;
          view: string;
          period: string;
          status: {
            paid: string;
            open: string;
            void: string;
            uncollectible: string;
            draft: string;
          };
          reason: {
            subscription_create: string;
            subscription_cycle: string;
            subscription_update: string;
            manual: string;
            subscription_threshold: string;
            upcoming: string;
          };
        };
        changes: {
          title: string;
          note: string;
          empty: string;
          colDate: string;
          colStatus: string;
          colTiming: string;
          colAmountDue: string;
          colFailure: string;
          view: string;
          openAll: string;
          timing: {
            immediate: string;
            at_renewal: string;
          };
        };
      };
    };
    changes: {
      list: {
        pageTitle: string;
        pageSubtitle: string;
        provisional: string;
        colDate: string;
        colTenant: string;
        colFromTo: string;
        colTiming: string;
        colStatus: string;
        colAmountDue: string;
        colCredit: string;
        colNextRecurring: string;
        colFailure: string;
        colRequestedBy: string;
        view: string;
        emptyTitle: string;
        emptyDescription: string;
        sideSummary: string;
        sizeHeads: string;
        sizeHectares: string;
        sizeUsers: string;
        cycle: {
          monthly: string;
          annual: string;
        };
        timing: {
          immediate: string;
          at_renewal: string;
        };
        status: {
          previewed: string;
          pending_payment: string;
          requires_action: string;
          scheduled: string;
          applied: string;
          failed: string;
          canceled: string;
          expired: string;
        };
        failures: {
          CARD_DECLINED: string;
          AUTHENTICATION_FAILED: string;
          PENDING_UPDATE_EXPIRED: string;
          SCHEDULE_FAILED: string;
          SCHEDULE_CANCELED_OUTSIDE: string;
        };
        filter: {
          title: string;
          status: string;
          timing: string;
          tenant: string;
          tenantPlaceholder: string;
          search: string;
          searchPlaceholder: string;
          from: string;
          to: string;
          failureCode: string;
          includePreviews: string;
          all: string;
          yes: string;
          no: string;
          placeholderAny: string;
          searchMin: string;
          periodInvalid: string;
        };
      };
      detail: {
        back: string;
        title: string;
        shellNote: string;
        loadError: string;
        retry: string;
        createdAt: string;
        effectiveAt: string;
        tenant: string;
        requestedBy: string;
        catalog: string;
        summary: {
          title: string;
          status: string;
          timing: string;
          appliedAt: string;
          failedAt: string;
          canceledAt: string;
          expiresAt: string;
          prorationDate: string;
        };
        sides: {
          fromTitle: string;
          toTitle: string;
          tier: string;
          measure: string;
          cycle: string;
          size: string;
          totalMonth: string;
        };
        amounts: {
          title: string;
          amountDue: string;
          credit: string;
          nextRecurring: string;
        };
        failure: {
          title: string;
          help: {
            CARD_DECLINED: string;
            AUTHENTICATION_FAILED: string;
            PENDING_UPDATE_EXPIRED: string;
            SCHEDULE_FAILED: string;
            SCHEDULE_CANCELED_OUTSIDE: string;
          };
        };
        stripeItems: {
          title: string;
          note: string;
          empty: string;
          colLookupKey: string;
          colQuantity: string;
          colState: string;
          removed: string;
          kept: string;
        };
        timeline: {
          title: string;
          empty: string;
          source: {
            system: string;
            audit: string;
            webhook: string;
          };
          kind: {
            created: string;
            applied: string;
            failed: string;
            canceled: string;
            status_changed: string;
          };
          statusChange: string;
          byActor: string;
          processing: string;
          processingStatus: {
            processed: string;
            ignored: string;
            failed: string;
            received: string;
          };
        };
        links: {
          title: string;
          tenant: string;
          history: string;
          request: string;
          invoice: string;
          newTab: string;
        };
        sync: {
          button: string;
          hint: string;
          confirmTitle: string;
          confirmBody: string;
          confirm: string;
          entity: string;
          applied: string;
          failed: string;
          stillOpen: string;
          closed: string;
          rateLimited: string;
          unavailable: string;
        };
      };
    };
  };
  // Tutorial guiado (do revisado; usado por components/GuidedTour).
  tour: {
    helper: string;
    title: string;
    subtitle: string;
    level: string;
    points: string;
    levels: string[];
    start: string;
    resume: string;
    restart: string;
    completed: string;
    paused: string;
    minutes: string;
    pts: string;
    stepOf: string;
    next: string;
    prev: string;
    done: string;
    pause: string;
    pausedNote: string;
    showHint: string;
    skip: string;
    progress: string;
    allDone: string;
    reset: string;
  };
}
