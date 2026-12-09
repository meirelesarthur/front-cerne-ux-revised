// src/@types/language/module-identidade-visual/index.ts
// Interface de tradução da tela Configurações › Identidade visual (white-label,
// protótipo de 08/12/2026). Conteúdo em src/constants/languages/{idioma}/languageIdentidadeVisual.ts.

export interface ModuleIdentidadeVisual {
  title: string;
  subtitle: string;
  status: {
    custom: string;
    standard: string;
    unsaved: string;
  };
  actions: {
    restore: string;
    discard: string;
    apply: string;
  };
  toasts: {
    applied: string;
    restored: string;
    logoTooBig: string;
    logoInvalid: string;
  };
  logos: {
    title: string;
    hint: string;
    full: string;
    fullHelp: string;
    fullDark: string;
    fullDarkHelp: string;
    symbol: string;
    symbolHelp: string;
    upload: string;
    remove: string;
  };
  color: {
    title: string;
    hint: string;
    custom: string;
    customLabel: string;
    presets: {
      cerne: string;
      blue: string;
      wine: string;
      terracotta: string;
      graphite: string;
    };
    /** `{ratio}` = contraste calculado. */
    contrastOk: string;
    contrastLow: string;
  };
  accent: {
    title: string;
    hint: string;
    presets: {
      amber: string;
      cyan: string;
      violet: string;
      olive: string;
    };
  };
  background: {
    title: string;
    hint: string;
    neutral: string;
    warm: string;
    cool: string;
  };
  font: {
    title: string;
    hint: string;
  };
  name: {
    title: string;
    hint: string;
    placeholder: string;
  };
  preview: {
    title: string;
    tabSystem: string;
    tabLogin: string;
    breadcrumb: string;
    pageTitle: string;
    newOrder: string;
    open: string;
    pending: string;
    spend: string;
    number: string;
    value: string;
    status: string;
    approved: string;
    pendingStatus: string;
    cancelled: string;
    newBadge: string;
    focusedField: string;
    focusedValue: string;
    welcome: string;
    loginTitle: string;
    email: string;
    password: string;
    forgot: string;
    signIn: string;
    poweredBy: string;
  };
}
