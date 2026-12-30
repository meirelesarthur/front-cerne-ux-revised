import { describe, expect, it } from 'vitest';

import {
  changedTaxFields,
  isTaxationComplete,
  missingTaxFields,
  type OperationUfRule,
  resolveTaxation,
  ruleForUf,
  ruleFromPackage,
  ruleValueOrigin,
  taxFieldsFor,
} from './taxPrecedence';

const rules: OperationUfRule[] = [
  { uf: 'TO', regime: 'normal', values: { icms_cst: '41', pis_cst: '06', cofins_cst: '06', ipi_cst: null } },
  { uf: 'GO', regime: 'simples', values: { icms_csosn: '102', pis_cst: '49', cofins_cst: '49' } },
];

const product = { icms_cst: '51', icms_csosn: '400', pis_cst: '08', cofins_cst: '08', ipi_cst: '53' };

describe('taxPrecedence', () => {
  it('os campos seguem o regime do emissor (CST no normal, CSOSN no Simples)', () => {
    expect(taxFieldsFor('normal')).toContain('icms_cst');
    expect(taxFieldsFor('normal')).not.toContain('icms_csosn');
    expect(taxFieldsFor('simples')).toContain('icms_csosn');
    expect(taxFieldsFor('simples')).not.toContain('icms_rate');
  });

  it('uma Operação, duas UFs: cada emissor sai com a regra da sua UF (aceite 4)', () => {
    const to = resolveTaxation({ regime: 'normal', issuer_uf: 'TO', rules, product });
    expect(to.find((f) => f.field === 'icms_cst')).toMatchObject({ value: '41', origin: 'operation', uf: 'TO' });
    const go = resolveTaxation({ regime: 'simples', issuer_uf: 'go', rules, product });
    expect(go.find((f) => f.field === 'icms_csosn')).toMatchObject({ value: '102', origin: 'operation', uf: 'GO' });
  });

  it('UF sem regra usa o produto, com a etiqueta "Do produto" (aceite 5)', () => {
    const mt = resolveTaxation({ regime: 'normal', issuer_uf: 'MT', rules, product });
    expect(mt.every((f) => f.origin === 'product')).toBe(true);
    expect(mt.find((f) => f.field === 'icms_cst')?.value).toBe('51');
  });

  it('campo vazio na regra cai para o produto', () => {
    const to = resolveTaxation({ regime: 'normal', issuer_uf: 'TO', rules, product });
    expect(to.find((f) => f.field === 'ipi_cst')).toMatchObject({ value: '53', origin: 'product' });
  });

  it('só duas origens: a regra da Operação e, na falta, o produto (decisão do dono, 04/12/2026, presunção 6)', () => {
    const to = resolveTaxation({ regime: 'normal', issuer_uf: 'TO', rules, product });
    expect(new Set(to.map((f) => f.origin))).toEqual(new Set(['operation', 'product']));
    expect(to.find((f) => f.field === 'icms_cst')).toMatchObject({ value: '41', origin: 'operation' });
  });

  // Veio de `taxExceptionPrecedence.test.ts` (29/12/2026: as Exceções fiscais saíram e o arquivo delas também).
  it('sem regra, o produto vence o grupo; campo que o produto não guarda vem do grupo', () => {
    const taxes = Object.fromEntries(
      resolveTaxation({ regime: 'normal', issuer_uf: 'MT', rules, product: { icms_cst: '40' }, group: { icms_cst: '51', pis_cst: '06' } }).map((f) => [f.field, f])
    );
    expect(taxes.icms_cst).toMatchObject({ value: '40', origin: 'product' });
    expect(taxes.pis_cst).toMatchObject({ value: '06', origin: 'group' });
    expect(taxes.cofins_cst).toMatchObject({ value: null, origin: 'product' });
  });

  it('completude: obrigatórios por regime e alíquota só quando tributa', () => {
    expect(isTaxationComplete('normal', rules[0].values)).toBe(true);
    expect(missingTaxFields('normal', { icms_cst: '00', pis_cst: '01', cofins_cst: '01' })).toEqual(['icms_rate']);
    expect(missingTaxFields('simples', {})).toEqual(['icms_csosn', 'pis_cst', 'cofins_cst']);
  });

  it('origem dentro da Operação: padrão do pacote ou alterado por você', () => {
    expect(ruleValueOrigin('41', '41')).toBe('package');
    expect(ruleValueOrigin('40', '41')).toBe('changed');
    expect(ruleValueOrigin(null, undefined)).toBe('package');
    const defaults = { normal: { icms_cst: '41', pis_cst: '06', cofins_cst: '06' } };
    const rule = ruleFromPackage('to', 'normal', defaults);
    expect(rule).toMatchObject({ uf: 'TO', values: { icms_cst: '41', icms_rate: null } });
    expect(changedTaxFields({ ...rule, values: { ...rule.values, icms_cst: '40' } }, defaults)).toEqual(['icms_cst']);
    expect(ruleForUf(rules, null)).toBeNull();
  });
});
