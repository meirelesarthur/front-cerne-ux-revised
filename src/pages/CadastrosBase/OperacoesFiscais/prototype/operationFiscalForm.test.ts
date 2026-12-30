// Conferência pura da gravação da Operação: as mesmas regras do simulador, com as frases do i18n. 29/12/2026: a ficha
// passou a ser a do front oficial, então estes testes mudaram com a regra — ~~CFOP vazio não bloqueia~~ (os dois de
// contribuinte são obrigatórios), ~~tributação obrigatória na regra por UF~~ (o que falta vem do padrão do regime ou do
// produto) e ~~substituição tributária bloqueia~~ (o oficial grava; aqui a situação só fica marcada no seletor).
import { describe, expect, it } from 'vitest';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageFiscalOperations } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import { languageOperationFiscal } from '@/constants/languages/languagePtBr/languageOperationFiscal';
import { languageOperationRecord } from '@/constants/languages/languagePtBr/languageOperationRecord';
import { DEMO_FISCAL_CATALOGS } from '@/mocks/dev-api/handlers/fiscalCatalogsDemo';
import type { FiscalCodeEntry } from '@/utils/fiscalCodeRules';

import {
  blankOperationDraft,
  isOperationNameTaken,
  type OperationDraft,
  type OperationFormTexts,
  operationFormErrors,
  operationPayload,
  taxCodeContext,
  unsupportedCodesFor,
} from './operationFiscalForm';

const entries: FiscalCodeEntry[] = Object.values(DEMO_FISCAL_CATALOGS).flat();
const V = languageOperationRecord.validation;
const PROBLEMS = languageFiscalKit.codeSelect.problems;

const texts: OperationFormTexts = {
  nameRequired: languageOperationFiscal.errors.nameRequired,
  nameTaken: languageOperationFiscal.errors.nameTaken,
  directionRequired: languageFiscalOperations.operation.form.validation.directionRequired,
  record: V,
  codeProblems: PROBLEMS,
};

const draft = (over: Partial<OperationDraft> = {}): OperationDraft => ({
  ...blankOperationDraft(),
  name: 'Venda de soja — Tocantins',
  direction: 'saida',
  operation_type_uuid: 'tipo-1',
  finality: '1',
  cfops: { inside: '5101', inside_non_contributor: null, outside: '6101', outside_non_contributor: '6107' },
  taxation: [
    { regime: 'normal', uf: null, values: { icms_cst: '00', icms_rate: 12, pis_cst: '06', cofins_cst: '06', ipi_cst: '53' } },
    { regime: 'normal', uf: 'TO', values: { icms_rate: 7 } },
  ],
  ...over,
});

const check = (over: Partial<OperationDraft> = {}) =>
  operationFormErrors(draft(over), { other_names: ['Venda de soja — Goiás', 'Venda de milho'], entries }, texts);

describe('operationFormErrors', () => {
  it('uma Operação de saída coerente grava sem erro', () => {
    expect(check()).toEqual({});
  });

  it('a ficha em branco aponta só o que é obrigatório', () => {
    expect(operationFormErrors(blankOperationDraft(), { other_names: [], entries }, texts)).toEqual({
      name: texts.nameRequired,
      operation_type_uuid: V.required,
      direction: texts.directionRequired,
      'cfops.inside': V.required,
      'cfops.outside': V.required,
    });
  });

  it('Descrição única no cliente (sem acento, sem caixa)', () => {
    expect(check({ name: 'VENDA DE SOJA  GOIAS' }).name).toBe(texts.nameTaken);
    expect(isOperationNameTaken('venda de milho', ['Venda de Milho'])).toBe(true);
  });

  it('CFOP de outra direção ou de outro destino é recusado no campo', () => {
    const cfops = draft().cfops;
    expect(check({ cfops: { ...cfops, inside: '1101' } })['cfops.inside']).toBe(V.cfopDirection);
    expect(check({ cfops: { ...cfops, inside: '6101' } })['cfops.inside']).toBe(V.cfopDirection);
    expect(check({ cfops: { ...cfops, inside: '51' } })['cfops.inside']).toBe(V.cfopFormat);
  });

  it('código fora da lista, de outro regime ou de outra direção é recusado com a frase do seletor', () => {
    expect(check({ finality: '9' }).finality).toBe(PROBLEMS.unknown);
    const pis = check({ taxation: [{ regime: 'normal', uf: null, values: { pis_cst: '70' } }] });
    expect(pis['taxation.normal.default.pis_cst']).toBe(PROBLEMS.direction);
    const byUf = check({ taxation: [{ regime: 'simples', uf: 'GO', values: { pis_cst: '70' } }] });
    expect(byUf['taxation.0.pis_cst']).toBe(PROBLEMS.direction);
  });

  it('a regra por UF não exige os outros campos: o que falta vem do padrão do regime ou do produto', () => {
    expect(check({ taxation: [{ regime: 'normal', uf: 'TO', values: { icms_rate: 7 } }] })).toEqual({});
    expect(check({ taxation: [] })).toEqual({});
  });

  it('CFOP de exportação aceita só 7xxx e não existe em entrada', () => {
    const row = { kind: 'export' as const, inside_contributor: '6101', inside_non_contributor: null, outside_contributor: null, outside_non_contributor: null };
    expect(check({ special_cfops: [row] })['special_cfops.export.inside_contributor']).toBe(V.cfopExportRange);
    expect(check({ special_cfops: [{ ...row, inside_contributor: '7101' }] })).toEqual({});
    const entry = check({ direction: 'entrada', cfops: { ...draft().cfops, inside: '1101', outside: '2101', outside_non_contributor: null }, taxation: [], special_cfops: [row] });
    expect(entry['special_cfops.export']).toBe(V.specialExportEntry);
  });

  it('nota de débito e de crédito pedem o tipo só na finalidade delas', () => {
    expect(check({ finality: '6' })['financial_tax.debit_note_type']).toBe(V.debitNoteRequired);
    expect(check({ finality: '5' })['financial_tax.credit_note_type']).toBe(V.creditNoteRequired);
    expect(check()['financial_tax.debit_note_type']).toBeUndefined();
  });

  it('mensagem repetida na mesma UF, fazenda e tipo é recusada', () => {
    const line = { uf: 'TO', farm_uuid: null, scope: 'both' as const, message_uuid: 'm1', st_message_uuid: null };
    expect(check({ message_lines: [line, { ...line, uf: 'GO' }] })).toEqual({});
    expect(check({ message_lines: [line, line] })['message_lines.1.uf']).toBe(V.duplicatedMessage);
  });

  it('substituição tributária fica marcada no seletor, sem impedir gravar', () => {
    expect(unsupportedCodesFor('icms_csosn')).toContain('500');
    expect(check({ taxation: [{ regime: 'normal', uf: null, values: { icms_cst: '10' } }] })).toEqual({});
  });

  it('o contexto do seletor segue o regime (CST × CSOSN) e a direção (PIS, COFINS, IPI)', () => {
    expect(taxCodeContext('icms_csosn', 'simples', 'saida')).toEqual({ regime: 'simples' });
    expect(taxCodeContext('pis_cst', 'normal', 'entrada')).toEqual({ direction: 'entrada' });
  });
});

describe('operationPayload', () => {
  it('não leva o que não vale na direção, na finalidade nem no regime', () => {
    const base = draft();
    const payload = operationPayload({
      ...base,
      name: '  Venda  ',
      settings: { ...base.settings, service_kind: '1' },
      financial_tax: { ...base.financial_tax, debit_note_type: '01' },
      taxation: [
        { regime: 'normal', uf: null, values: { icms_cst: '00', icms_csosn: '102', icms_rate: 12 } },
        { regime: 'simples', uf: null, values: {} },
      ],
    });
    expect(payload.name).toBe('Venda');
    expect(payload.settings.service_kind).toBeNull();
    expect(payload.financial_tax.debit_note_type).toBeNull();
    expect(payload.taxation).toEqual([{ regime: 'normal', uf: null, values: { icms_cst: '00', icms_rate: 12 } }]);
  });
});
