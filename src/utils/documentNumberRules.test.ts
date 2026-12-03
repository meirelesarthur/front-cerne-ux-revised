import { describe, expect, it } from 'vitest';

import {
  documentKind,
  documentNumberProblem,
  type DocumentNumberTexts,
  firstIssuerDocumentMessage,
  stateRegistrationProblems,
  stateRegistrationsOk,
} from './documentNumberRules';

// Documentos inventados, com dígito verificador válido (nenhum é de pessoa ou empresa real).
const CPF = '483.920.175-79';
const CNPJ = '27.461.835/0001-03';
const CNPJ_ALFA = '12.ABC.345/01DE-35';

const TEXTS: DocumentNumberTexts = {
  required: 'Informe o CPF ou o CNPJ.',
  length: 'O CPF tem 11 dígitos e o CNPJ tem 14.',
  cpf_digit: 'Este CPF não é válido. Confira os números.',
  cnpj_digit: 'Este CNPJ não é válido. Confira os números.',
  registration_required: 'Informe a inscrição estadual: ela é obrigatória para emitir nota.',
  registration_format: 'A inscrição estadual tem só números, de {min} a {max} dígitos.',
  registration_duplicate: 'Esta inscrição estadual já está na lista.',
};

describe('documentNumberProblem', () => {
  it('aceita CPF e CNPJ com dígito válido, com ou sem máscara', () => {
    expect(documentNumberProblem(CPF)).toBeNull();
    expect(documentNumberProblem('48392017579')).toBeNull();
    expect(documentNumberProblem(CNPJ)).toBeNull();
    expect(documentNumberProblem(CNPJ_ALFA)).toBeNull();
  });

  it('recusa dígito errado de CPF e de CNPJ', () => {
    expect(documentNumberProblem('483.920.175-78')).toBe('cpf_digit');
    expect(documentNumberProblem('27.461.835/0001-04')).toBe('cnpj_digit');
    expect(documentNumberProblem('111.111.111-11')).toBe('cpf_digit');
  });

  it('recusa vazio e tamanho errado', () => {
    expect(documentNumberProblem('')).toBe('required');
    expect(documentNumberProblem(null)).toBe('required');
    expect(documentNumberProblem('123.456')).toBe('length');
  });

  it('diz o tipo do documento', () => {
    expect(documentKind(CPF)).toBe('cpf');
    expect(documentKind(CNPJ)).toBe('cnpj');
    expect(documentKind('123')).toBeNull();
  });
});

describe('stateRegistrationProblems', () => {
  it('exige inscrição quando o emissor vai emitir nota', () => {
    expect(stateRegistrationProblems([], true).list).toBe('required');
    expect(stateRegistrationProblems([''], true).list).toBe('required');
    expect(stateRegistrationsOk(stateRegistrationProblems([], false))).toBe(true);
  });

  it('aceita só números, de 8 a 14 dígitos, sem repetir', () => {
    expect(stateRegistrationsOk(stateRegistrationProblems(['290000012'], true))).toBe(true);
    expect(stateRegistrationProblems(['29.000.001-2'], true).items).toEqual({ 0: 'format' });
    expect(stateRegistrationProblems(['1234'], true).items).toEqual({ 0: 'format' });
    expect(stateRegistrationProblems(['290000012', '290000012'], true).items).toEqual({ 1: 'duplicate' });
  });
});

describe('firstIssuerDocumentMessage', () => {
  it('documento primeiro, depois inscrições, com a mesma frase da tela', () => {
    expect(firstIssuerDocumentMessage({ document: '483.920.175-78', issues_invoice: true, state_registrations: [] }, TEXTS)).toBe(
      TEXTS.cpf_digit
    );
    expect(firstIssuerDocumentMessage({ document: CPF, issues_invoice: true, state_registrations: [] }, TEXTS)).toBe(
      TEXTS.registration_required
    );
    expect(firstIssuerDocumentMessage({ document: CPF, issues_invoice: true, state_registrations: ['12'] }, TEXTS)).toBe(
      'A inscrição estadual tem só números, de 8 a 14 dígitos.'
    );
    expect(firstIssuerDocumentMessage({ document: CNPJ, issues_invoice: true, state_registrations: ['104567890'] }, TEXTS)).toBeNull();
  });
});
