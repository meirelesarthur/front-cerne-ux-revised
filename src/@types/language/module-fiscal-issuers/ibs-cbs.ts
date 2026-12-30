// src/@types/language/module-fiscal-issuers/ibs-cbs.ts
// -----------------------------------------------------------------------------
// Textos da condição IBS/CBS do emissor (29/12/2026, igual ao front oficial): condição em vigor e agendada, base legal
// ("Por quê"), data em que passa a valer e motivo. PROTÓTIPO (não portar: o oficial já tem os dele).
// -----------------------------------------------------------------------------

import type { IssuerIbsCbsBasis, IssuerIbsCbsCondition } from '@/utils/issuerIbsCbsCondition';

export type IssuerIbsCbsEventBasis = Extract<
  IssuerIbsCbsBasis,
  'option' | 'renunciation' | 'exceeded_over_20' | 'exceeded_up_to_20'
>;

export interface ModuleIssuerIbsCbs {
  title: string;
  /** Ajuda do título. */
  hint: string;
  notMandatoryBadge: string;
  current: string;
  /** "{date}". */
  since: string;
  /** "{basis}" e "{date}". */
  basisSince: string;
  undeclared: string;
  /** "{label}". */
  defaultSource: string;
  undeclaredAlert: { title: string; reason: string };
  scheduled: string;
  /** "{label}" e "{date}". */
  scheduledFrom: string;
  noScheduled: string;
  change: string;
  register: string;
  conditions: Record<IssuerIbsCbsCondition, string>;
  bases: Record<IssuerIbsCbsBasis, string>;
  eventDateLabels: Record<IssuerIbsCbsEventBasis, string>;
  effectiveRules: Record<IssuerIbsCbsEventBasis, string>;
  dialog: {
    title: string;
    conditionLabel: string;
    basisLabel: string;
    validFromLabel: string;
    validFromHint: string;
    /** "{date}" e "{rule}". */
    effectiveFrom: string;
    optionTitle: string;
    optionReason: string;
    /** "{date}". */
    invoicesOne: string;
    /** "{count}" e "{date}". */
    invoicesMany: string;
    invoicesReason: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    confirm: string;
    /** "{name}". */
    summaryIssuer: string;
    /** "{from}" e "{to}". */
    summaryChange: string;
    /** "{date}". */
    summaryFrom: string;
  };
  /** Recusas (a tela e o simulador usam as mesmas frases). */
  errors: {
    conditionRequired: string;
    basisRequired: string;
    dateRequired: string;
    reasonRequired: string;
    pastStart: string;
    dateTaken: string;
    sameAsCurrent: string;
    basisMismatch: string;
    futureEvent: string;
    irrevocableInYear: string;
  };
  doneToast: string;
}
