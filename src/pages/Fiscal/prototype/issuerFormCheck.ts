// src/pages/Fiscal/prototype/issuerFormCheck.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — conferência do emissor ao salvar
// (ESP-12, regra 8: documento, ao menos uma inscrição, uma única série padrão e número que não diminui; mais nome,
// regime e horário da captura). A tela mostra cada frase no campo dela; o simulador (`issuersDemo.ts`) recusa com
// a primeira, na mesma ordem (critério geral 11). Sem chamada à API (o simulador importa este arquivo).
// -----------------------------------------------------------------------------

import {
  type DocumentNumberTexts,
  documentNumberMessage,
  documentNumberProblem,
  stateRegistrationMessage,
  stateRegistrationProblems,
} from '@/utils/documentNumberRules';
import { type IssuerSeries, type SeriesProblem, seriesProblems } from '@/utils/issuerActivation';

import type { ModuleFiscalIssuers } from '@/@types/language/module-fiscal-issuers';

import type { IssuerEditable } from './issuerService';

/** Horário da captura (HH:MM, 00:00 a 23:59). */
export const CAPTURE_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface IssuerFormTexts {
  name: string;
  regime: string;
  captureTime: string;
  document: DocumentNumberTexts;
  series: Record<SeriesProblem, string>;
  /** 29/12/2026 (front oficial): contato, endereço, autorização XML e numeração de CT-e e MDF-e. */
  fields: ModuleFiscalIssuers['errors'];
}

/** Campos do emitente que entraram em 29/12/2026, na ordem da tela. */
export const ISSUER_CONTACT_FIELDS = ['email', 'phone', 'zip_code', 'street', 'street_number', 'district', 'city'] as const;
export const ISSUER_OTHER_NUMBER_FIELDS = ['cte_last_number', 'cte_series', 'mdfe_last_number', 'mdfe_series'] as const;
export type IssuerExtraField = 'trade_name' | (typeof ISSUER_CONTACT_FIELDS)[number] | 'aut_xml' | (typeof ISSUER_OTHER_NUMBER_FIELDS)[number];

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const digits = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '');

export function issuerFormTexts(text: ModuleFiscalIssuers): IssuerFormTexts {
  return {
    name: text.errors.name,
    regime: text.errors.regime,
    captureTime: text.errors.captureTime,
    document: text.errors.document,
    series: text.errors.series,
    fields: text.errors,
  };
}

/** Nome fantasia, contato, endereço, autorização XML e numeração de CT-e e MDF-e. */
function extraFieldErrors(issuer: IssuerEditable, text: ModuleFiscalIssuers['errors']): Partial<Record<IssuerExtraField, string>> {
  const errors: Partial<Record<IssuerExtraField, string>> = {};
  if (!issuer.trade_name?.trim()) errors.trade_name = text.tradeName;
  if (!issuer.email?.trim()) errors.email = text.emailRequired;
  else if (!EMAIL_PATTERN.test(issuer.email.trim())) errors.email = text.email;
  if (digits(issuer.phone).length < 10) errors.phone = text.phone;
  if (digits(issuer.zip_code).length !== 8) errors.zip_code = text.zipCode;
  if (!issuer.street?.trim()) errors.street = text.street;
  if (!issuer.street_number?.trim()) errors.street_number = text.streetNumber;
  if (!issuer.district?.trim()) errors.district = text.district;
  if (!issuer.city?.trim() || !issuer.uf) errors.city = text.city;
  if (issuer.aut_xml?.trim() && documentNumberProblem(issuer.aut_xml)) errors.aut_xml = text.autXml;
  ISSUER_OTHER_NUMBER_FIELDS.forEach((field) => {
    const value = issuer[field];
    if (value !== null && value !== undefined && (!Number.isInteger(value) || value < 1)) errors[field] = text.otherNumber;
  });
  return errors;
}

export interface IssuerFormErrors {
  name?: string;
  document?: string;
  regime?: string;
  capture_time?: string;
  /** Nenhuma inscrição quando o emissor vai emitir nota. */
  registrations_list?: string;
  /** Por posição na lista. */
  registrations: Record<number, string>;
  /** Nenhuma ou mais de uma série padrão entre as ativas. */
  series_list?: string;
  series: Record<number, string>;
  /** Os campos que entraram em 29/12/2026. */
  fields: Partial<Record<IssuerExtraField, string>>;
}

export function issuerFormErrors(issuer: IssuerEditable, previousSeries: readonly IssuerSeries[], texts: IssuerFormTexts): IssuerFormErrors {
  const errors: IssuerFormErrors = { registrations: {}, series: {}, fields: extraFieldErrors(issuer, texts.fields) };
  if (!issuer.name?.trim()) errors.name = texts.name;
  const document = documentNumberProblem(issuer.document);
  if (document) errors.document = documentNumberMessage(document, texts.document);
  if (issuer.issues_invoice && !issuer.regime) errors.regime = texts.regime;

  const registrations = stateRegistrationProblems(issuer.state_registrations, issuer.issues_invoice);
  if (registrations.list) errors.registrations_list = stateRegistrationMessage('required', texts.document);
  Object.entries(registrations.items).forEach(([index, problem]) => {
    errors.registrations[Number(index)] = stateRegistrationMessage(problem, texts.document);
  });

  const series = seriesProblems(issuer.series, issuer.issues_invoice, previousSeries);
  if (series.list) errors.series_list = texts.series.default_count;
  Object.entries(series.items).forEach(([index, problem]) => {
    errors.series[Number(index)] = texts.series[problem];
  });

  if (!CAPTURE_TIME_PATTERN.test(issuer.capture_time ?? '')) errors.capture_time = texts.captureTime;
  return errors;
}

export function hasIssuerFormErrors(errors: IssuerFormErrors): boolean {
  return (
    !!errors.name ||
    !!errors.document ||
    !!errors.regime ||
    !!errors.capture_time ||
    !!errors.registrations_list ||
    !!errors.series_list ||
    Object.keys(errors.registrations).length > 0 ||
    Object.keys(errors.series).length > 0 ||
    Object.keys(errors.fields).length > 0
  );
}

const firstByIndex = (items: Record<number, string>) => {
  const first = Object.keys(items)
    .map(Number)
    .sort((a, b) => a - b)[0];
  return first === undefined ? undefined : items[first];
};

/** A primeira recusa, na ordem da tela; `null` = pode gravar. */
export function firstIssuerFormMessage(issuer: IssuerEditable, previousSeries: readonly IssuerSeries[], texts: IssuerFormTexts): string | null {
  const errors = issuerFormErrors(issuer, previousSeries, texts);
  return (
    errors.name ??
    errors.document ??
    errors.regime ??
    errors.registrations_list ??
    firstByIndex(errors.registrations) ??
    errors.series_list ??
    firstByIndex(errors.series) ??
    errors.capture_time ??
    Object.values(errors.fields)[0] ??
    null
  );
}
