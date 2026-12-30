// src/@types/language/module-governance/index.ts
// -----------------------------------------------------------------------------
// Textos da GOVERNANÇA (onda F10 da fila fiscal, 03/12/2026; protótipo, não portar enquanto a API não existir):
//   - `history`: Histórico de alterações (ESP-04, T-21, C-03, C-04, C-15), com a segunda checagem (D-08, a);
//   - `profiles`: Perfis de acesso por função (ESP-05, T-19);
//   - `purchase`: o que faltava das parametrizações de compra (ESP-24: simulador, modelos por porte, vigência);
//   - `notices`: os avisos do sino (ESP-27);
//   - `operationSave`: a Operação com a segunda checagem ligada.
// As recusas são as mesmas do simulador (critério geral 11): os mocks leem a versão em português.
// -----------------------------------------------------------------------------

export type GovernanceChangeArea =
  | 'operation'
  | 'operation_type'
  | 'issuer'
  | 'note_message'
  | 'tax_rule'
  | 'product_fiscal'
  | 'purchase_parameters'
  | 'approval_tier'
  | 'profile'
  | 'financial_category'
  | 'cost_center'
  | 'chart_of_accounts';

export type GovernanceNoticeKind =
  | 'nfe_rejected'
  | 'approval_pending'
  | 'certificate_expiring'
  | 'certificate_expired'
  | 'second_check_pending'
  | 'shipment_without_future_delivery'
  | 'capture_failed';

export type GovernanceProfileArea =
  'fiscal' | 'purchases' | 'stock' | 'finance' | 'field' | 'registers' | 'admin';

export type GovernanceTaskLevel = 'view' | 'operate' | 'configure' | 'approve';

export type GovernanceTaskKey =
  | 'fiscal.view'
  | 'fiscal.issue'
  | 'fiscal.tax_adjust'
  | 'fiscal.receive'
  | 'fiscal.configure'
  | 'purchases.view'
  | 'purchases.request'
  | 'purchases.buy'
  | 'purchases.configure'
  | 'purchases.approve'
  | 'stock.view'
  | 'stock.operate'
  | 'stock.configure'
  | 'finance.view'
  | 'finance.operate'
  | 'finance.configure'
  | 'field.view'
  | 'field.operate'
  | 'field.configure'
  | 'registers.view'
  | 'registers.configure'
  | 'admin.view'
  | 'admin.users'
  | 'admin.settings';

export type GovernanceTemplateKey =
  | 'administrador'
  | 'responsavel_fiscal'
  | 'faturista'
  | 'comprador'
  | 'almoxarife'
  | 'financeiro'
  | 'apontador'
  | 'gerente'
  | 'contador';

export type GovernanceSimulationRoute = 'direct' | 'auto' | 'approval' | 'noRule' | 'noApprover' | 'aboveLimit';


export interface ModuleGovernance {
  areas: Record<GovernanceChangeArea, string>;
  history: {
    pageTitle: string;
    pageSubtitle: string;
    searchPlaceholder: string;
    filters: {
      title: string;
      area: string;
      areaAll: string;
      author: string;
      authorPlaceholder: string;
      from: string;
      to: string;
      clear: string;
    };
    columns: {
      at: string;
      area: string;
      record: string;
      changes: string;
      author: string;
      effectiveFrom: string;
    };
    changesMore: string;
    scheduled: string;
    restoredVersion: string;
    approvedBy: string;
    emptyValue: string;
    values: { yes: string; no: string };
    empty: string;
    emptyDescription: string;
    export: string;
    exportFileName: string;
    exportColumns: {
      at: string;
      area: string;
      record: string;
      field: string;
      before: string;
      after: string;
      author: string;
      effectiveFrom: string;
      reason: string;
      approvedBy: string;
    };
    settings: {
      title: string;
      secondCheck: string;
      secondCheckHint: string;
      savedOn: string;
      savedOff: string;
      errors: { permission: string };
    };
    pending: {
      title: string;
      approve: string;
      reject: string;
      rejectTitle: string;
      rejectDescription: string;
      rejectConfirm: string;
      approvedToast: string;
      rejectedToast: string;
      errors: { own: string; permission: string; missing: string };
    };
    detail: {
      title: string;
      area: string;
      record: string;
      author: string;
      at: string;
      effectiveFrom: string;
      reason: string;
      approvedBy: string;
      noReason: string;
      changesTitle: string;
      compareTitle: string;
      compareWith: string;
      versionOriginal: string;
      versionLabel: string;
      current: string;
      thisChange: string;
      columns: { field: string; from: string; to: string };
      noDifference: string;
      restore: string;
      restoreTitle: string;
      restoreConfirm: string;
      restoredToast: string;
      openRecord: string;
      close: string;
      restoreBlocked: { permission: string; current: string; area: string };
    };
    fields: {
      quoteBands: string;
      profileName: string;
      profilePermissions: string;
      approvalRule: string;
    };
    errors: {
      restoreArea: string;
      restorePermission: string;
      restoreMissing: string;
      restoreSnapshot: string;
    };
  };
  profiles: {
    pageTitle: string;
    pageSubtitle: string;
    searchPlaceholder: string;
    newProfile: string;
    compare: string;
    columns: { name: string; template: string; users: string; summary: string };
    standard: string;
    custom: string;
    empty: string;
    templates: Record<GovernanceTemplateKey, { name: string; description: string }>;
    chooseTemplate: { title: string; subtitle: string; confirm: string; cancel: string };
    areas: Record<GovernanceProfileArea, string>;
    levels: Record<GovernanceTaskLevel, string>;
    tasks: Record<GovernanceTaskKey, string>;
    form: {
      newTitle: string;
      name: string;
      namePlaceholder: string;
      template: string;
      tabs: { tasks: string; users: string; history: string };
      advanced: string;
      advancedHint: string;
      partial: string;
      save: string;
      cancel: string;
      create: string;
      edit: string;
      back: string;
      createdToast: string;
      savedToast: string;
      saveTitle: string;
      standardReadOnly: string;
      copy: string;
      copyName: string;
      impactUsersOne: string;
      impactUsersMany: string;
    };
    summary: {
      title: string;
      can: string;
      partial: string;
      cannot: string;
      hidden: string;
      none: string;
    };
    users: {
      columns: { name: string; email: string; status: string; actions: string };
      active: string;
      inactive: string;
      changeProfile: string;
      changeTitle: string;
      newProfile: string;
      confirm: string;
      cancel: string;
      changedToast: string;
      empty: string;
    };
    compareView: {
      title: string;
      first: string;
      second: string;
      onlyDifferences: string;
      columns: { area: string; task: string };
      states: { on: string; partial: string; off: string };
      equal: string;
    };
    historyValues: { on: string; partial: string; off: string };
    errors: {
      name: string;
      nameTaken: string;
      grant: string;
      lastAdmin: string;
      standard: string;
      none: string;
      missing: string;
      permission: string;
    };
  };
  purchase: {
    simulator: {
      title: string;
      hint: string;
      value: string;
      operationType: string;
      operationTypePlaceholder: string;
      farm: string;
      farmPlaceholder: string;
      date: string;
      /** 29/12/2026 (front oficial): só hoje ou adiante. */
      dateHint: string;
      datePastError: string;
      /** 29/12/2026: a tela tem alteração não salva ("{profile}" e "{auto}" = o que está salvo). */
      unsavedTitle: string;
      unsavedText: string;
      /** 29/12/2026: de onde a compra vem e quem pede. */
      kind: string;
      kinds: { quotation: string; standalone: string };
      requester: string;
      requesterPlaceholder: string;
      requesterHint: string;
      run: string;
      resultTitle: string;
      empty: string;
      routes: Record<GovernanceSimulationRoute, string>;
      reasons: Record<GovernanceSimulationRoute, string>;
      rows: {
        kind: string;
        requester: string;
        route: string;
        why: string;
        band: string;
        approvers: string;
        required: string;
        science: string;
        excluded: string;
        quotes: string;
        rulesFrom: string;
      };
      /** "{names}" = encarregados que dão a ciência. */
      scienceBy: string;
      /** Completo sem encarregado ativo de quem pede. */
      scienceNo: string;
      quotesNotApply: string;
      excludedReasons: { inactive: string; other_farm: string; requester: string };
      withoutChain: string;
      scienceHint: string;
      requiredOf: string;
      noQuotes: string;
      none: string;
    };
    effective: {
      saveTitleTiers: string;
      saveTitleBands: string;
      confirm: string;
      cancel: string;
      savedDescription: string;
      scheduledToast: string;
      scheduledWarning: string;
      impactPendingOne: string;
      impactPendingMany: string;
      historyTitle: string;
      scheduledNotice: string;
      readOnly: string;
      /** Dica de "Vale a partir de" nas faixas e alçadas (a do kit fala de notas). */
      dateHint: string;
      /** 29/12/2026 (front oficial): restaurar pelo histórico da própria tela ("{date}" = data da versão). */
      restoreVersion: string;
      restoreTitle: string;
    };
  };
  notices: Record<GovernanceNoticeKind, { message: string; detail: string }>;
  operationSave: {
    pendingToast: string;
    pendingDescription: string;
    pendingWarning: string;
    reviewers: string;
  };
}
