// Conferência pura da gravação da Operação completa (onda F5 da fila fiscal, 03/12/2026): as mesmas regras do
// simulador, com as frases do i18n (ESP-08, regras 2, 5, 12 e 13, aceites 1 e 2; ESP-02, aceites 2 e 3).
import { describe, expect, it } from 'vitest';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageOperationFiscal } from '@/constants/languages/languagePtBr/languageOperationFiscal';
import { DEMO_FISCAL_CATALOGS } from '@/mocks/dev-api/handlers/fiscalCatalogsDemo';
import type { FiscalCodeEntry } from '@/utils/fiscalCodeRules';

import {
  isOperationNameTaken,
  isUnsupportedTaxValue,
  type OperationFormInput,
  type OperationFormTexts,
  operationFormErrors,
  sanitizeRuleValues,
  taxCodeContext,
} from './operationFiscalForm';

const entries: FiscalCodeEntry[] = Object.values(DEMO_FISCAL_CATALOGS).flat();

const texts: OperationFormTexts = {
  nameRequired: languageOperationFiscal.errors.nameRequired,
  nameTaken: languageOperationFiscal.errors.nameTaken,
  taxRequired: languageOperationFiscal.errors.taxRequired,
  unsupported: languageOperationFiscal.errors.unsupported,
  codeProblems: languageFiscalKit.codeSelect.problems,
  rate: 'Alíquota entre 0 e 100.',
};

const base = (over: Partial<OperationFormInput> = {}): OperationFormInput => ({
  name: 'Venda de soja — Tocantins',
  direction: 'saida',
  cfop: { inside: '5101', outside: '6101', export: null, export_enabled: false },
  finality: '1',
  uf_rules: [
    { uf: 'TO', values: { icms_cst: '00', icms_rate: 12, pis_cst: '06', cofins_cst: '06', ipi_cst: '53' } },
    { uf: 'GO', values: { icms_csosn: '102', pis_cst: '49', cofins_cst: '49', ipi_cst: '53' } },
  ],
  uf_regimes: [
    { uf: 'TO', regime: 'normal' },
    { uf: 'GO', regime: 'simples' },
  ],
  other_names: ['Venda de soja — Goiás', 'Venda de milho'],
  entries,
  ...over,
});

describe('operationFormErrors', () => {
  it('uma Operação de saída coerente grava sem erro', () => {
    expect(operationFormErrors(base(), texts)).toEqual({});
  });

  it('nome obrigatório e único no cliente (sem acento, sem caixa)', () => {
    expect(operationFormErrors(base({ name: '  ' }), texts).name).toBe(texts.nameRequired);
    expect(operationFormErrors(base({ name: 'VENDA DE SOJA  GOIAS' }), texts).name).toBe(texts.nameTaken);
    expect(isOperationNameTaken('venda de milho', ['Venda de Milho'])).toBe(true);
  });

  it('CFOP de entrada num campo de saída é recusado no campo (aceite 2; ESP-02, aceite 3)', () => {
    const errors = operationFormErrors(base({ cfop: { inside: '1101', outside: '6101', export: null, export_enabled: false } }), texts);
    expect(errors['cfop.inside']).toBe(languageFiscalKit.codeSelect.problems.direction);
  });

  it('CFOP de outro destino é recusado no campo', () => {
    const errors = operationFormErrors(base({ cfop: { inside: '6101', outside: '6101', export: null, export_enabled: false } }), texts);
    expect(errors['cfop.inside']).toBe(languageFiscalKit.codeSelect.problems.scope);
  });

  it('código fora da lista é recusado (ESP-02, aceite 2)', () => {
    const errors = operationFormErrors(base({ finality: '9' }), texts);
    expect(errors.finality).toBe(languageFiscalKit.codeSelect.problems.unknown);
  });

  it('CFOP e finalidade vazios não bloqueiam (completude indicativa, PF5-3)', () => {
    expect(operationFormErrors(base({ cfop: { inside: null, outside: null, export: null, export_enabled: false }, finality: null }), texts)).toEqual({});
  });

  it('a exportação só conta na saída e com o interruptor ligado (nenhum campo escondido obrigatório)', () => {
    expect(operationFormErrors(base({ cfop: { inside: '5101', outside: '6101', export: '1101', export_enabled: false } }), texts)).toEqual({});
    const errors = operationFormErrors(base({ cfop: { inside: '5101', outside: '6101', export: '6101', export_enabled: true } }), texts);
    expect(errors['cfop.export']).toBe(languageFiscalKit.codeSelect.problems.scope);
  });

  it('regra de UF ligada exige os campos do regime, no campo da UF (regra 5)', () => {
    const errors = operationFormErrors(
      base({ uf_rules: [{ uf: 'TO', values: { icms_cst: '00', pis_cst: '06', cofins_cst: '06' } }, { uf: 'GO', values: { pis_cst: '49' } }] }),
      texts
    );
    expect(errors['tax.TO.icms_rate']).toBe(texts.taxRequired.replace('{uf}', 'TO'));
    expect(errors['tax.GO.icms_csosn']).toBe(texts.taxRequired.replace('{uf}', 'GO'));
    expect(errors['tax.GO.cofins_cst']).toBe(texts.taxRequired.replace('{uf}', 'GO'));
    expect(errors['tax.GO.ipi_cst']).toBeUndefined();
  });

  it('UF sem regra (usa o produto) não exige nada', () => {
    expect(operationFormErrors(base({ uf_rules: [] }), texts)).toEqual({});
  });

  it('situação de substituição tributária bloqueia com a frase do cenário não suportado (regra 12)', () => {
    const errors = operationFormErrors(
      base({ uf_rules: [{ uf: 'TO', values: { icms_cst: '10', pis_cst: '06', cofins_cst: '06' } }] }),
      texts
    );
    expect(errors['tax.TO.icms_cst']).toBe(texts.unsupported);
    expect(isUnsupportedTaxValue('icms_csosn', '500')).toBe(true);
    expect(isUnsupportedTaxValue('icms_csosn', '102')).toBe(false);
  });

  it('CST de PIS de entrada numa Operação de saída é recusado (direção)', () => {
    const errors = operationFormErrors(
      base({ uf_rules: [{ uf: 'TO', values: { icms_cst: '41', pis_cst: '70', cofins_cst: '06' } }] }),
      texts
    );
    expect(errors['tax.TO.pis_cst']).toBe(languageFiscalKit.codeSelect.problems.direction);
  });

  it('o contexto do seletor segue o regime (CST × CSOSN) e a direção (PIS, COFINS, IPI)', () => {
    expect(taxCodeContext('icms_csosn', 'simples', 'saida')).toEqual({ regime: 'simples' });
    expect(taxCodeContext('pis_cst', 'normal', 'entrada')).toEqual({ direction: 'entrada' });
  });
});

describe('sanitizeRuleValues', () => {
  it('grava só os campos do regime e tira a alíquota quando o CST não tributa', () => {
    expect(sanitizeRuleValues('simples', { icms_cst: '00', icms_csosn: '102', pis_cst: '49' })).toEqual({ icms_csosn: '102', pis_cst: '49' });
    expect(sanitizeRuleValues('normal', { icms_cst: '41', icms_rate: 12, pis_cst: '49' })).toEqual({ icms_cst: '41', pis_cst: '49' });
    expect(sanitizeRuleValues('normal', { icms_cst: '00', icms_rate: 7 })).toEqual({ icms_cst: '00', icms_rate: 7 });
  });
});
