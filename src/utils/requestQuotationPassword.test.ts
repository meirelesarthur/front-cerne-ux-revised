// src/utils/requestQuotationPassword.test.ts — senha do link público (Onda 3, 01/12/2026).

import { describe, expect, it } from 'vitest';

import {
  QUOTATION_PASSWORD_MAX_ATTEMPTS,
  evaluateQuotationUnlock,
  isQuotationPasswordComplete,
  isQuotationPasswordCorrect,
  quotationPasswordFromDocument,
  sanitizeQuotationPasswordInput,
} from './requestQuotationPassword';

const CNPJ = '71.439.026/0001-89';
const CPF = '846.239.170-96';

describe('quotationPasswordFromDocument', () => {
  it('usa os 4 primeiros dígitos do CNPJ, ignorando a pontuação', () => {
    expect(quotationPasswordFromDocument(CNPJ)).toBe('7143');
  });

  it('usa os 4 primeiros dígitos do CPF', () => {
    expect(quotationPasswordFromDocument(CPF)).toBe('8462');
  });

  it('documento vazio ou fora do formato de CPF/CNPJ não tem senha', () => {
    expect(quotationPasswordFromDocument(null)).toBeNull();
    expect(quotationPasswordFromDocument('')).toBeNull();
    expect(quotationPasswordFromDocument('1234567')).toBeNull();
  });
});

describe('sanitizeQuotationPasswordInput e isQuotationPasswordComplete', () => {
  it('mantém só números e corta em 4', () => {
    expect(sanitizeQuotationPasswordInput('7a1-4.3 9')).toBe('7143');
    expect(sanitizeQuotationPasswordInput(undefined)).toBe('');
  });

  it('só está completa com exatamente 4 números', () => {
    expect(isQuotationPasswordComplete('7143')).toBe(true);
    expect(isQuotationPasswordComplete('714')).toBe(false);
    expect(isQuotationPasswordComplete('71a3')).toBe(false);
    expect(isQuotationPasswordComplete('71434')).toBe(false);
  });
});

describe('isQuotationPasswordCorrect', () => {
  it('confere com o documento do fornecedor', () => {
    expect(isQuotationPasswordCorrect('7143', CNPJ)).toBe(true);
    expect(isQuotationPasswordCorrect('7144', CNPJ)).toBe(false);
  });

  it('nunca confere quando o fornecedor não tem documento válido', () => {
    expect(isQuotationPasswordCorrect('', null)).toBe(false);
    expect(isQuotationPasswordCorrect('1234', '1234')).toBe(false);
  });
});

describe('evaluateQuotationUnlock', () => {
  it('senha certa desbloqueia e zera os erros', () => {
    expect(evaluateQuotationUnlock('7143', CNPJ, 3)).toEqual({ result: 'unlocked', failures: 0 });
  });

  it('senha errada conta o erro e diz quantas tentativas restam', () => {
    expect(evaluateQuotationUnlock('0000', CNPJ, 0)).toEqual({ result: 'wrong', failures: 1, remaining: 4 });
    expect(evaluateQuotationUnlock('0000', CNPJ, 3)).toEqual({ result: 'wrong', failures: 4, remaining: 1 });
  });

  it('a 5ª senha errada bloqueia', () => {
    expect(evaluateQuotationUnlock('0000', CNPJ, QUOTATION_PASSWORD_MAX_ATTEMPTS - 1)).toEqual({
      result: 'locked',
      failures: QUOTATION_PASSWORD_MAX_ATTEMPTS,
    });
  });

  it('depois de bloqueado, nem a senha certa abre', () => {
    expect(evaluateQuotationUnlock('7143', CNPJ, QUOTATION_PASSWORD_MAX_ATTEMPTS)).toEqual({
      result: 'locked',
      failures: QUOTATION_PASSWORD_MAX_ATTEMPTS,
    });
  });
});
