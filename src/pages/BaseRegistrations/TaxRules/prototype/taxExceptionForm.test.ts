// Conferência do formulário da exceção fiscal (onda F5, 03/12/2026; protótipo, não portar): campos pelo escopo,
// recusas com a mesma frase da tela e do simulador, e a frase do conflito.
import { describe, expect, it } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageTaxExceptions as PT } from '@/constants/languages/languagePtBr/languageTaxExceptions';

import type { FiscalCodeEntry } from '@/utils/fiscalCodeRules';

import {
  conflictMessage,
  exceptionTaxFields,
  firstTaxExceptionMessage,
  sanitizeExceptionValues,
  scopeDirection,
  scopeRegimes,
  taxExceptionFormErrors,
  type TaxExceptionFormInput,
} from './taxExceptionForm';

const SINCE = '2020-01-01';
const ENTRIES: FiscalCodeEntry[] = [
  { kind: 'cst_icms', code: '51', description: 'Diferimento', regimes: ['normal'], valid_from: SINCE },
  { kind: 'csosn', code: '102', description: 'Tributada pelo Simples Nacional sem permissão de crédito', regimes: ['simples'], valid_from: SINCE },
  { kind: 'cst_pis_cofins', code: '07', description: 'Operação isenta da contribuição', direction: 'saida', valid_from: SINCE },
  { kind: 'cst_pis_cofins', code: '71', description: 'Operação de aquisição com isenção', direction: 'entrada', valid_from: SINCE },
];
const TEXTS = { exc: PT, kit: KIT };
const UF_REGIMES = [
  { uf: 'GO', regime: 'simples' as const },
  { uf: 'TO', regime: 'normal' as const },
];
const OPERATIONS = [
  { uuid: 'compra', direction: 'entrada' as const },
  { uuid: 'venda', direction: 'saida' as const },
];

const input = (over: Partial<TaxExceptionFormInput> = {}): TaxExceptionFormInput => ({
  name: 'Diferimento — milho (TO)',
  values: { icms_cst: '51' },
  fields: ['icms_cst', 'icms_rate'],
  direction: null,
  valid_from: '2026-12-03',
  valid_until: null,
  until_changed: true,
  other_names: ['Diferimento do ICMS — soja em grão (TO)'],
  entries: ENTRIES,
  today: '2026-12-03',
  ...over,
});

describe('campos pelo escopo', () => {
  it('regimes pelas UFs escolhidas; sem UF, os de todas', () => {
    expect(scopeRegimes(['TO'], UF_REGIMES)).toEqual(['normal']);
    expect(scopeRegimes([], UF_REGIMES)).toEqual(['normal', 'simples']);
  });

  it('direção só quando todas as Operações têm a mesma', () => {
    expect(scopeDirection(['venda'], OPERATIONS)).toBe('saida');
    expect(scopeDirection([], OPERATIONS)).toBeNull();
  });

  it('PIS, COFINS e IPI só com direção; CSOSN só no Simples', () => {
    expect(exceptionTaxFields(['normal'], null)).toEqual(['icms_cst', 'icms_rate']);
    expect(exceptionTaxFields(['simples'], 'saida')).toEqual(['icms_csosn', 'pis_cst', 'cofins_cst', 'ipi_cst']);
  });

  it('a gravação leva só os valores preenchidos dos campos que valem', () => {
    expect(sanitizeExceptionValues({ icms_cst: '51', icms_csosn: '102', icms_rate: '12' }, ['icms_cst', 'icms_rate'])).toEqual({
      icms_cst: '51',
      icms_rate: 12,
    });
  });
});

describe('recusas', () => {
  it('aceita a exceção completa', () => {
    expect(taxExceptionFormErrors(input(), TEXTS)).toEqual({});
  });

  it('nome vazio ou repetido (sem acento nem caixa)', () => {
    expect(taxExceptionFormErrors(input({ name: ' ' }), TEXTS).name).toBe(PT.errors.name);
    expect(taxExceptionFormErrors(input({ name: 'DIFERIMENTO do ICMS — soja em grao (TO)' }), TEXTS).name).toBe(PT.errors.nameDuplicate);
  });

  it('nenhum valor nos campos que valem', () => {
    expect(taxExceptionFormErrors(input({ values: { icms_csosn: '102' } }), TEXTS).values).toBe(PT.errors.values);
  });

  it('código de outra direção é recusado com a frase do seletor (C-02)', () => {
    const errors = taxExceptionFormErrors(
      input({ fields: ['pis_cst'], direction: 'entrada', values: { pis_cst: '07' } }),
      TEXTS
    );
    expect(errors.pis_cst).toBe(KIT.codeSelect.problems.direction);
  });

  it('fim antes do início e fim passado (só quando muda)', () => {
    expect(taxExceptionFormErrors(input({ valid_from: '2026-12-10', valid_until: '2026-12-05' }), TEXTS).valid_until).toBe(
      PT.errors.untilBeforeStart.replace('{date}', '10/12/2026')
    );
    expect(taxExceptionFormErrors(input({ valid_from: '2026-01-01', valid_until: '2026-06-30' }), TEXTS).valid_until).toBe(PT.errors.untilPast);
    expect(taxExceptionFormErrors(input({ valid_from: '2026-01-01', valid_until: '2026-06-30', until_changed: false }), TEXTS)).toEqual({});
  });

  it('a primeira recusa segue a ordem da tela', () => {
    expect(firstTaxExceptionMessage({ valid_until: 'b', name: 'a' })).toBe('a');
    expect(firstTaxExceptionMessage({})).toBeNull();
  });

  it('a frase do conflito cita a outra exceção e o cruzamento', () => {
    const message = conflictMessage(
      {
        exception_uuid: 'x',
        exception_name: 'Diferimento do ICMS — soja em grão (TO)',
        product: { uuid: 'p', name: 'Soja em grão', product_type: null },
        operation: { uuid: 'o', name: 'Venda de soja — Tocantins' },
        uf: 'TO',
      },
      PT.errors.conflict
    );
    expect(message).toBe('Conflito com a exceção "Diferimento do ICMS — soja em grão (TO)": Soja em grão · Venda de soja — Tocantins · TO.');
  });
});
