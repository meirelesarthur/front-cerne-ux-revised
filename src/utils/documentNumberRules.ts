// src/utils/documentNumberRules.ts
// -----------------------------------------------------------------------------
// Regras PURAS dos documentos do emissor (ESP-12; onda F4 da fila fiscal, 03/12/2026). Portável: não depende de
// tela nem de mock. Usada pela tela do emissor e pelo simulador (`mocks/dev-api/handlers/issuersDemo.ts`), que
// recusa o mesmo que a tela, com a mesma frase (critério geral 11).
//
//   - CPF ou CNPJ com dígito verificador conferido (reaproveita os validadores canônicos de
//     `utils/masks/document.ts`, inclusive o CNPJ alfanumérico);
//   - inscrição estadual obrigatória quando o emissor vai emitir nota (Doc. 2, T-24: "inscrições");
//   - inscrição só com números, de 8 a 14 dígitos, sem repetir — conferência mínima de DEMONSTRAÇÃO; o dígito
//     da inscrição muda de estado para estado e fica com a API (premissa PF4-7 em `docs/ux/funcionalidades/emissores.md`).
// -----------------------------------------------------------------------------

import { docTypeOfDigits, isValidCnpj, isValidCpf, normalizeDocument, onlyDigits } from './masks/document';

export type DocumentKind = 'cpf' | 'cnpj';

export type DocumentNumberProblem = 'required' | 'length' | 'cpf_digit' | 'cnpj_digit';

/** CPF (11 dígitos) ou CNPJ (14 caracteres); `null` se ainda não dá para saber. */
export function documentKind(value: string | null | undefined): DocumentKind | null {
  const type = docTypeOfDigits(value ?? '');
  return type === 'unknown' ? null : type;
}

/** O que impede o documento de ser gravado; `null` = válido. */
export function documentNumberProblem(value: string | null | undefined): DocumentNumberProblem | null {
  const normalized = normalizeDocument(value ?? '');
  if (!normalized) return 'required';
  const kind = documentKind(normalized);
  if (kind === 'cpf') return isValidCpf(normalized) ? null : 'cpf_digit';
  if (kind === 'cnpj') return isValidCnpj(normalized) ? null : 'cnpj_digit';
  return 'length';
}

export const STATE_REGISTRATION_MIN = 8;
export const STATE_REGISTRATION_MAX = 14;

export type StateRegistrationProblem = 'format' | 'duplicate';

export interface StateRegistrationCheck {
  /** Nenhuma inscrição quando o emissor vai emitir nota. */
  list?: 'required';
  /** Problema por posição na lista. */
  items: Record<number, StateRegistrationProblem>;
}

/** Conferência das inscrições estaduais (lista inteira). */
export function stateRegistrationProblems(numbers: readonly string[], issuesInvoice: boolean): StateRegistrationCheck {
  const check: StateRegistrationCheck = { items: {} };
  const filled = numbers.map((n) => (n ?? '').trim()).filter((n) => n !== '');
  if (issuesInvoice && filled.length === 0) check.list = 'required';
  const seen = new Set<string>();
  numbers.forEach((raw, index) => {
    const value = (raw ?? '').trim();
    if (!value) return;
    const digits = onlyDigits(value);
    if (digits !== value || digits.length < STATE_REGISTRATION_MIN || digits.length > STATE_REGISTRATION_MAX) {
      check.items[index] = 'format';
      return;
    }
    if (seen.has(digits)) check.items[index] = 'duplicate';
    seen.add(digits);
  });
  return check;
}

export const stateRegistrationsOk = (check: StateRegistrationCheck) => !check.list && Object.keys(check.items).length === 0;

/** Textos das recusas (do i18n da tela; o simulador usa os de PT-BR). */
export interface DocumentNumberTexts {
  required: string;
  length: string;
  cpf_digit: string;
  cnpj_digit: string;
  registration_required: string;
  /** `{min}` e `{max}` = quantidade de dígitos. */
  registration_format: string;
  registration_duplicate: string;
}

export function documentNumberMessage(problem: DocumentNumberProblem, texts: DocumentNumberTexts): string {
  return texts[problem];
}

export function stateRegistrationMessage(problem: StateRegistrationProblem | 'required', texts: DocumentNumberTexts): string {
  if (problem === 'required') return texts.registration_required;
  if (problem === 'duplicate') return texts.registration_duplicate;
  return texts.registration_format.replace('{min}', String(STATE_REGISTRATION_MIN)).replace('{max}', String(STATE_REGISTRATION_MAX));
}

/** A primeira recusa dos documentos do emissor (documento, depois inscrições); `null` = pode gravar. */
export function firstIssuerDocumentMessage(
  input: { document: string | null | undefined; issues_invoice: boolean; state_registrations: readonly string[] },
  texts: DocumentNumberTexts
): string | null {
  const document = documentNumberProblem(input.document);
  if (document) return documentNumberMessage(document, texts);
  const registrations = stateRegistrationProblems(input.state_registrations, input.issues_invoice);
  if (registrations.list) return stateRegistrationMessage('required', texts);
  const first = Object.keys(registrations.items)
    .map(Number)
    .sort((a, b) => a - b)[0];
  return first === undefined ? null : stateRegistrationMessage(registrations.items[first], texts);
}
