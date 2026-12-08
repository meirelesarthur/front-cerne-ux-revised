// Regras puras da ficha do fornecedor (decisão do dono de 08/12/2026).
import { describe, expect, it } from 'vitest';

import { isValidCnpj, isValidCpf } from '@/utils/masks/document';

import {
  cnpjWithCheckDigits,
  cpfWithCheckDigits,
  EMPTY_SUPPLIER_RECORD,
  firstSupplierTabWithProblem,
  isValidSupplierDocument,
  normalizeSupplierRecord,
  supplierMainCity,
  supplierOnTimeRate,
  type SupplierRecordData,
  supplierRecordProblems,
  supplierRecordTabs,
  supplierTabProblemCounts,
  supplierWinRate,
} from './supplierRecordRules';

const valid = (): SupplierRecordData => ({
  ...EMPTY_SUPPLIER_RECORD,
  name: 'Fornecedor de Teste Ltda',
  document: cnpjWithCheckDigits('112223330001'),
  state_registration: '123.456.789',
  tax_regime: 'simples',
  categories: ['insumos'],
  addresses: [{ key: 'a1', kind: 'sede', zip: null, street: 'Rua A', number: '10', district: null, city: 'Uberaba', state: 'MG' }],
  contacts: [{ key: 'c1', name: 'Ana', role: 'Vendas', email: 'ana@fornecedor.test', phone: null, receives_quotation: true }],
  commercial: { payment_terms: '30 dias', lead_time_days: 5, freight: 'CIF', minimum_order: 100, accepts_partial: true },
  bank_accounts: [
    { key: 'b1', bank: 'Banco X', agency: '0001', account: '12345-6', kind: 'corrente', pix_kind: null, pix_key: null, is_default: true },
  ],
});

const NONE = { products: 0, purchases: 0, history: 0 };

describe('documentos fictícios com dígito verificador válido', () => {
  it('CNPJ e CPF gerados passam no validador do projeto', () => {
    expect(isValidCnpj(cnpjWithCheckDigits('845170320001').replace(/\D/g, ''))).toBe(true);
    expect(isValidCpf(cpfWithCheckDigits('302715846').replace(/\D/g, ''))).toBe(true);
    expect(cnpjWithCheckDigits('845170320001')).toMatch(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/);
    expect(cpfWithCheckDigits('302715846')).toMatch(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/);
  });

  it('pessoa jurídica pede CNPJ e pessoa física pede CPF', () => {
    expect(isValidSupplierDocument('PJ', cnpjWithCheckDigits('845170320001'))).toBe(true);
    expect(isValidSupplierDocument('PF', cnpjWithCheckDigits('845170320001'))).toBe(false);
    expect(isValidSupplierDocument('PF', cpfWithCheckDigits('302715846'))).toBe(true);
    expect(isValidSupplierDocument('PJ', '11.222.333/0001-00')).toBe(false);
  });
});

describe('conferência da ficha', () => {
  it('ficha completa não tem problema', () => {
    expect(supplierRecordProblems(valid())).toEqual({});
  });

  it('ficha vazia acusa os obrigatórios da aba Geral', () => {
    expect(supplierRecordProblems(EMPTY_SUPPLIER_RECORD)).toEqual({
      name: 'required',
      document: 'required',
      tax_regime: 'required',
      state_registration: 'required',
      categories: 'required',
    });
  });

  it('isento dispensa a inscrição estadual; pessoa física não tem inscrição', () => {
    expect(supplierRecordProblems({ ...valid(), state_registration: null, state_registration_exempt: true })).toEqual({});
    expect(
      supplierRecordProblems({ ...valid(), person: 'PF', document: cpfWithCheckDigits('302715846'), state_registration: null })
    ).toEqual({});
  });

  it('um contato, e só um, recebe o link de cotação, e precisa de e-mail ou telefone', () => {
    const data = valid();
    const second = { ...data.contacts[0], key: 'c2', name: 'Beto' };
    expect(supplierRecordProblems({ ...data, contacts: [data.contacts[0], second] })['contacts.quotation']).toBe(
      'one_quotation_contact'
    );
    expect(
      supplierRecordProblems({ ...data, contacts: [{ ...data.contacts[0], receives_quotation: false }] })['contacts.quotation']
    ).toBe('one_quotation_contact');
    expect(supplierRecordProblems({ ...data, contacts: [{ ...data.contacts[0], email: null }] })['contacts.0.email']).toBe(
      'quotation_contact_channel'
    );
  });

  it('endereço, condições e conta: campos e limites', () => {
    const data = valid();
    const problems = supplierRecordProblems({
      ...data,
      addresses: [{ ...data.addresses[0], state: 'XX', city: null }],
      commercial: { ...data.commercial, lead_time_days: 0, minimum_order: -1 },
      bank_accounts: [{ ...data.bank_accounts[0], pix_kind: 'email', pix_key: null, is_default: false }],
    });
    expect(problems).toEqual({
      'addresses.0.city': 'required',
      'addresses.0.state': 'invalid_state',
      'commercial.lead_time_days': 'not_positive',
      'commercial.minimum_order': 'negative',
      'bank_accounts.0.pix_key': 'pix_key_required',
      'bank_accounts.default': 'one_default_account',
    });
    expect(supplierTabProblemCounts(Object.keys(problems))).toEqual({ contacts: 2, commercial: 2, bank: 2 });
    expect(firstSupplierTabWithProblem(Object.keys(problems))).toBe('contacts');
  });
});

describe('abas da ficha (nenhuma aba visível vazia)', () => {
  it('no detalhe, só aparecem as abas com conteúdo', () => {
    expect(supplierRecordTabs('view', valid(), { products: 3, purchases: 2, history: 1 })).toEqual([
      'general',
      'contacts',
      'commercial',
      'products',
      'purchases',
      'bank',
      'history',
    ]);
    expect(supplierRecordTabs('view', { ...EMPTY_SUPPLIER_RECORD, name: 'Novo' }, NONE)).toEqual(['general']);
  });

  it('na edição, as abas que a pessoa preenche sempre aparecem; na criação, só elas', () => {
    expect(supplierRecordTabs('edit', EMPTY_SUPPLIER_RECORD, { products: 0, purchases: 0, history: 2 })).toEqual([
      'general',
      'contacts',
      'commercial',
      'bank',
      'history',
    ]);
    expect(supplierRecordTabs('create', valid(), { products: 9, purchases: 9, history: 9 })).toEqual([
      'general',
      'contacts',
      'commercial',
      'bank',
    ]);
  });
});

describe('gravação, lista e indicadores', () => {
  it('normaliza textos, UF e inscrição do isento', () => {
    const data = valid();
    const saved = normalizeSupplierRecord({
      ...data,
      name: '  Fornecedor  ',
      nickname: '  ',
      state_registration_exempt: true,
      addresses: [{ ...data.addresses[0], state: 'mg' }],
    });
    expect(saved.name).toBe('Fornecedor');
    expect(saved.nickname).toBeNull();
    expect(saved.state_registration).toBeNull();
    expect(saved.addresses[0].state).toBe('MG');
  });

  it('cidade/UF da sede para a lista', () => {
    expect(supplierMainCity(valid())).toBe('Uberaba/MG');
    expect(supplierMainCity({ addresses: [] })).toBeNull();
  });

  it('taxa de vitória e entregas no prazo', () => {
    expect(supplierWinRate({ answered: 4, won: 1 })).toBe(25);
    expect(supplierWinRate({ answered: 0, won: 0 })).toBeNull();
    expect(supplierOnTimeRate({ on_time: 2, deliveries: 3 })).toBe(67);
    expect(supplierOnTimeRate({ on_time: 0, deliveries: 0 })).toBeNull();
  });
});
