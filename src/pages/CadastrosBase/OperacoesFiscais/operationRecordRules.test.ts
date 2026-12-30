// Regras puras da ficha da Operação igual à do front oficial (29/12/2026).
import { describe, expect, it } from 'vitest';

import {
  autofillFourCfops,
  availableSpecialKinds,
  effectiveUfRules,
  emptyFourCfops,
  emptySpecialCfop,
  exportCfopOf,
  nonContributorCfop,
  OPERATION_FORM_TABS,
  OPERATION_TABS,
  operationErrorTab,
  operationTabFromSlug,
  pisCofinsByUfCount,
  setSpecialCode,
  suggestedFinancialTax,
  suggestedSettings,
  taxedWithoutCalculation,
  withSpecialCfop,
} from './operationRecordRules';

describe('CFOP de contribuinte e de não contribuinte', () => {
  it('vazio repete o de contribuinte; 6101 vira 6107 e 6102 vira 6108', () => {
    expect(nonContributorCfop('inside', '5101')).toBe('5101');
    expect(nonContributorCfop('outside', '6101')).toBe('6107');
    expect(nonContributorCfop('outside', '6102')).toBe('6108');
    expect(nonContributorCfop('outside', '6551')).toBe('6551');
    expect(nonContributorCfop('outside', '')).toBeNull();
  });

  it('o primeiro CFOP preenche os outros três', () => {
    const { cfops, suggested } = autofillFourCfops('inside', '5101', 'saida', emptyFourCfops());
    expect(cfops).toEqual({ inside: '5101', inside_non_contributor: '5101', outside: '6101', outside_non_contributor: '6107' });
    expect(suggested).toEqual(['inside_non_contributor', 'outside', 'outside_non_contributor']);
  });

  it('não muda o que a pessoa digitou, mas troca o que a própria sugestão preencheu', () => {
    const typed = { ...emptyFourCfops(), outside: '6949' };
    expect(autofillFourCfops('inside', '5101', 'saida', typed).cfops.outside).toBe('6949');
    const first = autofillFourCfops('inside', '5101', 'saida', emptyFourCfops());
    const second = autofillFourCfops('inside', '5102', 'saida', first.cfops, new Set(first.suggested));
    expect(second.cfops).toEqual({ inside: '5102', inside_non_contributor: '5102', outside: '6102', outside_non_contributor: '6108' });
  });

  it('código de outra direção não sugere nada', () => {
    expect(autofillFourCfops('inside', '1101', 'saida', emptyFourCfops()).suggested).toEqual([]);
  });
});

describe('CFOPs especiais', () => {
  it('um por tipo, na ordem da escolha, e Exportação só em saída', () => {
    expect(availableSpecialKinds('entrada', [])).toEqual(['receipt_invoice', 'fuel', 'st']);
    expect(availableSpecialKinds('saida', ['st'])).toEqual(['export', 'receipt_invoice', 'fuel']);
    expect(withSpecialCfop(withSpecialCfop([], 'st'), 'export').map((row) => row.kind)).toEqual(['export', 'st']);
  });

  it('o 7xxx da Exportação preenche as colunas vazias e é o CFOP de exportação da nota', () => {
    const row = setSpecialCode(emptySpecialCfop('export'), 'inside_contributor', '7101');
    expect(row.outside_non_contributor).toBe('7101');
    expect(exportCfopOf([row])).toBe('7101');
    expect(setSpecialCode(emptySpecialCfop('st'), 'inside_contributor', '5401').outside_contributor).toBeNull();
  });
});

describe('tributação', () => {
  const issuers = [
    { uf: 'TO', regime: 'normal' as const },
    { uf: 'GO', regime: 'simples' as const },
  ];

  it('a regra por UF entra por cima do padrão do regime, campo a campo; sem as duas, vale o produto', () => {
    const rows = [
      { regime: 'normal' as const, uf: null, values: { icms_cst: '00', icms_rate: 12 } },
      { regime: 'normal' as const, uf: 'TO', values: { icms_rate: 7 } },
    ];
    expect(effectiveUfRules(rows, issuers)).toEqual([{ uf: 'TO', regime: 'normal', values: { icms_cst: '00', icms_rate: 7 } }]);
  });

  it('avisa CST tributado sem cálculo e conta as regras por UF com PIS/COFINS', () => {
    const rows = [
      { regime: 'normal' as const, uf: null, values: { pis_cst: '01', cofins_cst: '06' } },
      { regime: 'normal' as const, uf: 'TO', values: { pis_cst: '06' } },
    ];
    expect(taxedWithoutCalculation({ calculates: false, special_csts: [] }, rows)).toEqual(['01']);
    expect(taxedWithoutCalculation({ calculates: true, special_csts: [] }, rows)).toEqual([]);
    expect(pisCofinsByUfCount(rows)).toBe(1);
  });
});

describe('valores de partida e abas', () => {
  it('o Tipo sugere estoque; a direção e o financeiro decidem C.P. e C.R.', () => {
    expect(suggestedSettings({ moves_stock: true, stock_with_third_party: true })).toMatchObject({ stock_movement_code: 3, stock_control_code: 2 });
    expect(suggestedSettings({ moves_stock: false, is_return: true })).toMatchObject({ stock_movement_code: 4, requires_invoice_link: true });
    expect(suggestedFinancialTax('saida', true)).toMatchObject({ generates_receivable: true, generates_payable: false });
    expect(suggestedFinancialTax('entrada', true)).toMatchObject({ generates_receivable: false, generates_payable: true });
  });

  it('oito abas na ordem do front oficial; na criação, seis', () => {
    expect(OPERATION_TABS).toEqual(['settings', 'financialTax', 'cfop', 'pisCofins', 'messages', 'taxation', 'usage', 'history']);
    expect(OPERATION_FORM_TABS).toHaveLength(6);
    expect(operationTabFromSlug('onde-e-usada', OPERATION_TABS)).toBe('usage');
    expect(operationTabFromSlug('onde-e-usada', OPERATION_FORM_TABS)).toBe('settings');
    expect(operationTabFromSlug(null, OPERATION_TABS)).toBe('settings');
  });

  it('cada erro abre a aba do campo', () => {
    expect(operationErrorTab('cfops.inside')).toBe('cfop');
    expect(operationErrorTab('taxation.normal.default.pis_cst')).toBe('pisCofins');
    expect(operationErrorTab('taxation.normal.default.icms_cst')).toBe('taxation');
    expect(operationErrorTab('taxation.1.pis_cst')).toBe('taxation');
    expect(operationErrorTab('message_lines.0.uf')).toBe('messages');
    expect(operationErrorTab('name')).toBeNull();
  });
});
