import { describe, expect, it } from 'vitest';

import { EMPTY_CFOP_SCENARIO } from '@/utils/cfopScenario';

import {
  effectSentences,
  INTENT_GROUPS,
  operationMissing,
  operationOriginKind,
  templateReadiness,
  unsupportedScenario,
  unsupportedTaxReason,
} from './operationFiscalRules';

const sale = { inside: '5101', outside: '6101', export: null, export_enabled: false };
const complete = { icms_cst: '41', pis_cst: '06', cofins_cst: '06' };
const simples = { icms_csosn: '102', pis_cst: '49', cofins_cst: '49' };

describe('operationFiscalRules', () => {
  it('os 9 grupos de intenção da T-05, na ordem', () => {
    expect(INTENT_GROUPS).toEqual(['vender', 'comprar', 'remessas', 'parceria', 'armazem', 'ativo', 'devolucoes', 'bonificacoes', 'outras']);
  });

  it('distingue modelo, cópia renomeada e Operação própria', () => {
    expect(operationOriginKind('Venda de soja', 'Venda de soja')).toBe('template');
    expect(operationOriginKind('Venda de soja — Goiás', 'Venda de soja')).toBe('renamed');
    expect(operationOriginKind('Minha venda', null)).toBe('own');
  });

  it('completa: CFOP do cenário, finalidade e regra completa para cada UF dos emissores', () => {
    const input = {
      direction: 'saida' as const,
      cfop: sale,
      finality: '1',
      uf_rules: [
        { uf: 'TO', regime: 'normal' as const, values: complete },
        { uf: 'GO', regime: 'simples' as const, values: simples },
      ],
      issuer_ufs: [
        { uf: 'TO', regime: 'normal' as const },
        { uf: 'GO', regime: 'simples' as const },
      ],
    };
    expect(operationMissing(input)).toEqual([]);
    expect(operationMissing({ ...input, cfop: { ...EMPTY_CFOP_SCENARIO, inside: '5101' }, finality: null, uf_rules: [input.uf_rules[0]] })).toEqual([
      { kind: 'cfop', field: 'outside' },
      { kind: 'finality' },
      { kind: 'uf_rule', uf: 'GO' },
    ]);
  });

  it('frase de cada efeito pela direção', () => {
    expect(effectSentences('saida', { generates_financial: true, moves_stock: true })).toEqual(['receivable', 'stockOut']);
    expect(effectSentences('entrada', { generates_financial: true, moves_stock: false })).toEqual(['payable', 'noStock']);
    expect(effectSentences('entrada', { generates_financial: false, moves_stock: true })).toEqual(['noFinancial', 'stockIn']);
  });

  it('armazém geral e parceria rural: estoque com terceiro, sem baixar o patrimônio (presunção 3, 04/12/2026)', () => {
    const withThirdParty = { generates_financial: false, moves_stock: true, stock_with_third_party: true };
    expect(effectSentences('saida', withThirdParty)).toEqual(['noFinancial', 'stockToThirdParty']);
    expect(effectSentences('entrada', withThirdParty)).toEqual(['noFinancial', 'stockFromThirdParty']);
    expect(effectSentences('saida', { ...withThirdParty, moves_stock: false })).toEqual(['noFinancial', 'noStock']);
  });

  it('cenário não suportado: substituição tributária e importação', () => {
    expect(unsupportedTaxReason({ icms_cst: '60' })).toBe('substitution');
    expect(unsupportedTaxReason({ icms_csosn: '500' })).toBe('substitution');
    expect(unsupportedTaxReason(complete)).toBeNull();
    expect(unsupportedScenario({ cfop: { ...EMPTY_CFOP_SCENARIO, inside: '3101' } })).toBe('import');
    expect(unsupportedScenario({ cfop: sale, declared: 'difal' })).toBe('difal');
  });

  it('modelo sem tributação validada para o regime não é oferecido como pronto (ESP-13, regra 4)', () => {
    const template = { cfop: sale, regime_defaults: { normal: complete }, validated_by: { name: 'Equipe', at: '2026-11-30' } };
    expect(templateReadiness(template, 'normal')).toBe('ready');
    expect(templateReadiness(template, 'simples')).toBe('incomplete');
    expect(templateReadiness({ ...template, validated_by: null }, 'normal')).toBe('incomplete');
    expect(templateReadiness({ ...template, cfop: { ...EMPTY_CFOP_SCENARIO, inside: '3101' } }, 'normal')).toBe('unavailable');
  });
});
