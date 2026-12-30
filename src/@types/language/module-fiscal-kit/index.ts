// src/@types/language/module-fiscal-kit/index.ts
// -----------------------------------------------------------------------------
// Textos das peças fiscais do kit (C-01 a C-16; ESP-01) e do glossário canônico (ESP-07, seção 7.9 do Doc. 2).
// Onda F1 da fila fiscal (02/12/2026). As peças são portáveis; o conteúdo de cada tela vem da própria tela.
// -----------------------------------------------------------------------------

export interface FiscalKitGlossaryTerm {
  term: string;
  /** Uma frase (ESP-07, aceite 4). */
  definition: string;
}

export interface ModuleFiscalKit {
  /** C-01: as seis etiquetas de origem (ESP-01, regra 5). */
  valueOrigin: {
    package: string;
    operation: string;
    product: string;
    exception: string;
    document: string;
    changed: string;
    /** Origens do rateio (C-18; premissa PF2-1). */
    service: string;
    provider: string;
    category: string;
    adjusted: string;
    /** Origem nos cadastros: o valor vem do grupo do produto (decisão do dono de 04/12/2026; premissa PG-1). */
    group: string;
    /** 22/12/2026: a alíquota de PIS/COFINS vem do emissor; na NF-e de devolução, o CST vem da Operação de devolução. */
    issuer: string;
    return_operation: string;
    /** 29/12/2026 (front oficial). */
    issuer_condition: string;
    reform_2027: string;
    /** "{origin} · {uf}" — quando o valor vem de regra por UF. */
    withUf: string;
    /** Dica da etiqueta: "{name} em {date}". */
    changedBy: string;
  };
  /** C-02: seletor de código fiscal. */
  codeSelect: {
    placeholder: string;
    empty: string;
    problems: {
      unknown: string;
      /** "{date}" = último dia de vigência. */
      not_in_force: string;
      direction: string;
      scope: string;
      regime: string;
    };
  };
  /** C-03: painel de impacto. */
  impact: {
    title: string;
    /** Frase padrão (07/12/2026): "{drafts}" e "{records}", já no plural certo. */
    standard: string;
    draftsOne: string;
    /** "{count}". */
    draftsMany: string;
    recordsOne: string;
    /** "{count}". */
    recordsMany: string;
    none: string;
    issuedUnchanged: string;
    /** "{names}". */
    notify: string;
    open: string;
  };
  /** C-04: histórico do registro. */
  history: {
    ariaLabel: string;
    empty: string;
    emptyValue: string;
    /** "{date}". */
    effectiveFrom: string;
    /** "{date}" — vigência futura. */
    scheduled: string;
  };
  /** C-05: confirmação proporcional. */
  confirm: {
    cancel: string;
    confirm: string;
    summaryTitle: string;
    acknowledge: string;
  };
  /** C-10: completude. */
  completeness: {
    ready: string;
    missingOne: string;
    /** "{count}". */
    missingMany: string;
    /** Dica: "Falta: {items}". */
    missingList: string;
    /** Barra a nota (07/12/2026): "Falta para emitir · {count}". */
    blocking: string;
    /** Não barra: "Recomendado · {count}". */
    recommended: string;
    recommendedOne: string;
    recommendedMany: string;
    /** Dica do recomendado: "{items}". */
    recommendedList: string;
  };
  /** Cabeçalho e abas de ficha (`RecordHeader` + `RecordTabList`; 07/12/2026): rótulos iguais em toda ficha. */
  record: {
    code: string;
    status: string;
    origin: string;
    completeness: string;
    lastChange: string;
    tabErrorsOne: string;
    /** "{count}". */
    tabErrorsMany: string;
    back: string;
  };
  /** C-09: faixa de ambiente (onda F4, 03/12/2026): sempre visível em homologação. */
  environment: {
    homologation: string;
    /** Dica (C-07) da faixa. */
    hint: string;
  };
  /** C-14: seção avançada. */
  advanced: {
    show: string;
    hide: string;
    changed: string;
    errors: string;
  };
  /** C-15: vigência. */
  effectiveDate: {
    label: string;
    now: string;
    fromDate: string;
    date: string;
    hint: string;
    errors: { past: string; invalid: string };
  };
  /** Registro de alterações (base da ESP-04): motivo e recusas; o simulador devolve as mesmas frases. */
  changeLog: {
    reasonLabel: string;
    reasonPlaceholder: string;
    errors: { reason: string; none: string };
  };
  /** C-18: rateio (ESP-30; onda F2). As recusas são as mesmas do simulador. */
  apportionment: {
    title: string;
    category: string;
    costCenter: string;
    value: string;
    percent: string;
    account: string;
    /** Categoria sem conta ligada (ESP-30, regra 4): aviso, sem bloquear. */
    noAccount: string;
    classification: string;
    classifications: { custeio: string; investimento: string };
    origin: string;
    /** Dica do campo de centro: os ligados à categoria vêm primeiro. */
    centerHint: string;
    /** Sufixo do centro ligado à categoria na lista. */
    linkedCenter: string;
    addRow: string;
    removeRow: string;
    empty: string;
    /** "{value}" — total do documento. */
    total: string;
    balance: { allocated: string; remaining: string; over: string; balanced: string };
    /** "{name} em {date}" — quem ajustou a linha. */
    adjustedBy: string;
    /** Marcas {row}, {percent}, {diff}, {value}. */
    errors: {
      empty: string;
      category: string;
      cost_center: string;
      amount: string;
      duplicate: string;
      percent_sum: string;
      value_sum: string;
    };
  };
  /** C-11: seletor por intenção (onda F5, 03/12/2026). Grupos, itens e descrições vêm da tela. */
  intentSelect: {
    placeholder: string;
    empty: string;
    /** Selo padrão do item indisponível. */
    unavailable: string;
  };
  /** C-06: pré-validação (onda F6, 03/12/2026). Grupos e frases vêm da tela; o resumo pode vir da tela. */
  preValidation: {
    checking: string;
    ready: string;
    blockingOne: string;
    /** "{count}". */
    blockingMany: string;
    warningsOne: string;
    /** "{count}". */
    warningsMany: string;
    /** Selo da pendência que impede seguir. */
    blocking: string;
    /** Selo do aviso. */
    warning: string;
  };
  /** Painel lateral (onda F6): rótulo acessível do botão de fechar. */
  sidePanel: {
    close: string;
  };
  /** C-12: conferência item a item (onda F7a, 03/12/2026). Os nomes dos itens vêm da tela. */
  conference: {
    columns: { item: string; invoice: string; order: string; received: string; balance: string; check: string };
    /** "{quantity} × {price}". */
    quantityPrice: string;
    /** Item sem linha casada (célula da ordem). */
    noLine: string;
    states: { ok: string; priceBelow: string; noOrder: string; noProduct: string; rejected: string };
    /** `price`: "{diff}". */
    divergences: { quantity: string; price: string; unmatched: string; noBalance: string };
    decisions: { accept: string; reject: string; adjust: string };
    /** Rótulo acessível do grupo de decisões: "{item}". */
    decisionLabel: string;
    /** Divergência ainda sem decisão. */
    decide: string;
    /** Ajuda: aceitar o preço acima manda para a alçada. */
    acceptPriceHint: string;
  };
  /** C-17: saldo por item (onda F7a, 03/12/2026). */
  itemBalance: {
    columns: { item: string; original: string; moved: string; balance: string };
    /** Selo do saldo zero. */
    zero: string;
  };
  /** C-07 e C-16 não têm texto próprio: o conteúdo é da tela. */
  /** ESP-07: glossário canônico ("O que significa?"). */
  glossary: {
    link: string;
    title: string;
    searchPlaceholder: string;
    empty: string;
    close: string;
    terms: FiscalKitGlossaryTerm[];
  };
}
