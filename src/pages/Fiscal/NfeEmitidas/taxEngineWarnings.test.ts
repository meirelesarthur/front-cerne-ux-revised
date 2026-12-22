// Esteira 116, 05-J — os avisos do motor de tributação (05-D) na nota têm frase nos 3 idiomas, com as marcas
// preenchidas pelo `context`; código desconhecido cai na frase da API. Portado do front oficial (22/12/2026).
import { describe, expect, it } from 'vitest';

import { getLanguageRouter } from '@/utils/get-language-route';

import { taxEngineWarningText } from './taxEngineWarnings';

const BR = getLanguageRouter('BR')!.nfeEmission;
const US = getLanguageRouter('US')!.nfeEmission;
const ES = getLanguageRouter('ES')!.nfeEmission;

describe('taxEngineWarningText', () => {
  it('rule_tie: cita as duas regras empatadas, no idioma da tela', () => {
    const pendency = {
      code: 'ibs_cbs.rule_tie',
      context: {
        level: 21,
        rules: [
          { cst: '200', classification: '200054' },
          { cst: '410', classification: '410014' },
        ],
      },
    };
    expect(taxEngineWarningText(pendency, BR)).toContain('200/200054 e 410/410014');
    expect(taxEngineWarningText(pendency, US)).toContain('200/200054 and 410/410014');
    expect(taxEngineWarningText(pendency, ES)).toContain('200/200054 y 410/410014');
  });

  it('product_group_missing: leva o NCM', () => {
    const pendency = { code: 'ibs_cbs.product_group_missing', context: { ncm: '12019000' } };
    [BR, US, ES].forEach((text) => expect(taxEngineWarningText(pendency, text)).toContain('12019000'));
  });

  it('recipient_not_classified: frase de cliente ou de fornecedor, pelo papel', () => {
    const buyer = { code: 'ibs_cbs.recipient_not_classified', context: { role: 'buyer' } };
    const supplier = { code: 'ibs_cbs.recipient_not_classified', context: { role: 'supplier' } };
    expect(taxEngineWarningText(buyer, BR)).toBe(BR.taxWarnings.recipient_not_classified);
    expect(taxEngineWarningText(supplier, BR)).toBe(BR.taxWarnings.recipient_not_classified_supplier);
    expect(BR.taxWarnings.recipient_not_classified).not.toBe(BR.taxWarnings.recipient_not_classified_supplier);
  });

  it('recipient_classification_missing: frase própria nos 3 idiomas (decisão 21/12)', () => {
    const pendency = { code: 'ibs_cbs.recipient_classification_missing', context: {} };
    expect(taxEngineWarningText(pendency, BR)).toBe(
      'Falta a classificação de destinatário correspondente à condição da empresa'
    );
    [US, ES].forEach((text) =>
      expect(taxEngineWarningText(pendency, text)).toBe(text.taxWarnings.recipient_classification_missing)
    );
  });

  it('rates_year_fallback e rates_missing: levam o ano', () => {
    [BR, US, ES].forEach((text) => {
      expect(taxEngineWarningText({ code: 'ibs_cbs.rates_year_fallback', context: { year: 2027 } }, text)).toContain('2027');
      expect(taxEngineWarningText({ code: 'ibs_cbs.rates_missing', context: { year: 2028 } }, text)).toContain('2028');
    });
  });

  it('not_calculated: traduz cada grupo e junta com vírgula', () => {
    const pendency = {
      code: 'ibs_cbs.not_calculated',
      context: { groups: ['presumed_credit', 'monophasic', 'linked_return', 'outro'] },
    };
    expect(taxEngineWarningText(pendency, BR)).toContain('crédito presumido, monofasia, devolução vinculada, outro');
    expect(taxEngineWarningText(pendency, US)).toContain('presumed credit, monophasic taxation');
    expect(taxEngineWarningText(pendency, ES)).toContain('crédito presunto, régimen monofásico');
  });

  it('regular_default_invalid: frase própria nos 3 idiomas', () => {
    const pendency = { code: 'ibs_cbs.regular_default_invalid', context: { shortcut: 'ibs-cbs-defaults' } };
    [BR, US, ES].forEach((text) =>
      expect(taxEngineWarningText(pendency, text)).toBe(text.taxWarnings.regular_default_invalid)
    );
    expect(BR.taxWarnings.regular_default_invalid).toContain('Parâmetros IBS/CBS');
  });

  it('taxation.issuer_pis_cofins_rate_missing: pede a alíquota no emissor (decisão do dono 21/12)', () => {
    const pendency = { code: 'taxation.issuer_pis_cofins_rate_missing', context: {} };
    expect(taxEngineWarningText(pendency, BR)).toBe('Cadastre a alíquota padrão de PIS/COFINS no emissor.');
    expect(taxEngineWarningText(pendency, US)).toBe(US.taxWarnings.issuer_pis_cofins_rate_missing);
    expect(taxEngineWarningText(pendency, ES)).toBe(ES.taxWarnings.issuer_pis_cofins_rate_missing);
    expect(taxEngineWarningText({ code: 'taxation.outro', context: {} }, BR)).toBeNull();
  });

  it('código desconhecido devolve nulo e contexto ausente não quebra', () => {
    expect(taxEngineWarningText({ code: 'ibs_cbs.novo', context: {} }, BR)).toBeNull();
    expect(taxEngineWarningText({ code: 'icms.sem_cst', context: {} }, BR)).toBeNull();
    expect(typeof taxEngineWarningText({ code: 'ibs_cbs.rule_tie' }, BR)).toBe('string');
  });
});
