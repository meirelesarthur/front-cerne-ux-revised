import { describe, expect, it } from 'vitest';

import type { FiscalCodeEntry } from './fiscalCodeRules';
import {
  applyFiscalTemplate,
  classificationChanges,
  clearClassification,
  copyFiscalClassification,
  EMPTY_PRODUCT_FISCAL,
  fieldApplies,
  filledClassificationFields,
  firstProductFiscalMessage,
  groupTaxationChanges,
  isFuelNcm,
  ownFiscalValues,
  ownProductType,
  type ProductFiscalClassification,
  productFiscalCompleteness,
  productFiscalProblemMessages,
  productFiscalProblems,
  type ProductFiscalProblemTexts,
  requiredFields,
  stopFiscalUse,
  valueFromGroup,
  withGroupDefaults,
  withGroupType,
} from './productFiscalCompleteness';

const SINCE = '2020-01-01';
const ENTRIES: FiscalCodeEntry[] = [
  { kind: 'ncm', code: '1201.90.00', description: 'Soja, mesmo triturada — outros', valid_from: SINCE },
  { kind: 'ncm', code: '2710.19.21', description: 'Óleo diesel', valid_from: SINCE },
  { kind: 'ncm', code: '1005.10.00', description: 'Milho para semeadura', valid_from: SINCE, valid_until: '2025-12-31' },
  { kind: 'cest', code: '06.006.00', description: 'Óleo diesel', valid_from: SINCE },
  { kind: 'origem', code: '0', description: 'Nacional', valid_from: SINCE },
  { kind: 'unidade_tributavel', code: 'KG', description: 'Quilograma', valid_from: SINCE },
  { kind: 'unidade_tributavel', code: 'L', description: 'Litro', valid_from: SINCE },
  { kind: 'anp', code: '820101034', description: 'Óleo diesel B S10 — comum', valid_from: SINCE },
  { kind: 'cst_icms', code: '00', description: 'Tributada integralmente', regimes: ['normal'], valid_from: SINCE },
  { kind: 'csosn', code: '102', description: 'Sem permissão de crédito', regimes: ['simples'], valid_from: SINCE },
  { kind: 'cst_pis_cofins', code: '01', description: 'Alíquota básica', direction: 'saida', valid_from: SINCE },
  { kind: 'cst_pis_cofins', code: '50', description: 'Com direito a crédito', direction: 'entrada', valid_from: SINCE },
];

const TODAY = '2026-12-03';

const soy = (over: Partial<ProductFiscalClassification> = {}): ProductFiscalClassification => ({
  ...EMPTY_PRODUCT_FISCAL,
  issues_invoice: true,
  product_type: 'producao_propria',
  ncm: '1201.90.00',
  origin: '0',
  tax_unit: 'KG',
  ...over,
});

const TEXTS: ProductFiscalProblemTexts = {
  required: { ncm: 'Informe o NCM.', anp_code: 'Informe o código ANP: este produto é combustível.' },
  type: 'Escolha um tipo de produto da lista.',
  rate: 'A alíquota vai de 0 a 100%.',
  codes: {
    unknown: 'Escolha um código da lista.',
    not_in_force: 'Este código deixou de valer em {date}. Escolha outro.',
    direction: 'Este código não vale para esta direção.',
    scope: 'Este código não vale para este destino.',
    regime: 'Este código não vale para o regime do emissor.',
  },
};

describe('isFuelNcm', () => {
  it('reconhece diesel, gasolina, lubrificantes e etanol pelo NCM', () => {
    expect(isFuelNcm('2710.19.21')).toBe(true);
    expect(isFuelNcm('27101932')).toBe(true);
    expect(isFuelNcm('2207.10.10')).toBe(true);
    expect(isFuelNcm('1201.90.00')).toBe(false);
    expect(isFuelNcm(null)).toBe(false);
  });
});

describe('requiredFields', () => {
  it('não exige nada quando o produto não sai com nota', () => {
    expect(requiredFields({ ...EMPTY_PRODUCT_FISCAL })).toEqual([]);
  });

  it('exige tipo, NCM, origem e unidade tributável quando sai com nota', () => {
    expect(requiredFields(soy())).toEqual(['product_type', 'ncm', 'origin', 'tax_unit']);
  });

  it('exige o código ANP só para combustível', () => {
    expect(requiredFields(soy({ ncm: '2710.19.21', product_type: 'uso_consumo' }))).toContain('anp_code');
  });

  it('serviço não tem NCM, origem nem ANP', () => {
    const service = soy({ product_type: 'servico', ncm: null, origin: null });
    expect(requiredFields(service)).toEqual(['product_type', 'tax_unit']);
    expect(fieldApplies('cest', service)).toBe(false);
    expect(fieldApplies('ipi_cst', service)).toBe(false);
    expect(fieldApplies('pis_cst', service)).toBe(true);
  });
});

describe('productFiscalProblems', () => {
  it('aceita a classificação completa', () => {
    expect(productFiscalProblems(soy(), ENTRIES, TODAY)).toEqual({});
  });

  it('acusa o obrigatório vazio', () => {
    expect(productFiscalProblems(soy({ ncm: null }), ENTRIES, TODAY)).toEqual({ ncm: 'required' });
  });

  it('recusa texto livre e "0" provisório no NCM', () => {
    expect(productFiscalProblems(soy({ ncm: '0' }), ENTRIES, TODAY)).toEqual({ ncm: 'unknown' });
    expect(productFiscalProblems(soy({ ncm: 'soja' }), ENTRIES, TODAY)).toEqual({ ncm: 'unknown' });
  });

  it('acusa código fora de vigência', () => {
    expect(productFiscalProblems(soy({ ncm: '1005.10.00' }), ENTRIES, TODAY)).toEqual({ ncm: 'not_in_force' });
  });

  it('confere o contexto da tributação: CST no regime normal, CSOSN no Simples, PIS/COFINS de saída', () => {
    expect(productFiscalProblems(soy({ icms_cst: '00', icms_csosn: '102', pis_cst: '01' }), ENTRIES, TODAY)).toEqual({});
    expect(productFiscalProblems(soy({ icms_cst: '102' }), ENTRIES, TODAY)).toEqual({ icms_cst: 'unknown' });
    expect(productFiscalProblems(soy({ pis_cst: '50' }), ENTRIES, TODAY)).toEqual({ pis_cst: 'direction' });
  });

  it('acusa alíquota fora de 0 a 100', () => {
    expect(productFiscalProblems(soy({ icms_rate: 120 }), ENTRIES, TODAY)).toEqual({ icms_rate: 'rate' });
    expect(productFiscalProblems(soy({ icms_rate: 12 }), ENTRIES, TODAY)).toEqual({});
  });

  it('exige ANP para combustível', () => {
    const diesel = soy({ product_type: 'uso_consumo', ncm: '2710.19.21', tax_unit: 'L' });
    expect(productFiscalProblems(diesel, ENTRIES, TODAY)).toEqual({ anp_code: 'required' });
    expect(productFiscalProblems({ ...diesel, anp_code: '820101034' }, ENTRIES, TODAY)).toEqual({});
  });

  it('não confere os dados guardados quando o produto não sai com nota', () => {
    expect(productFiscalProblems(soy({ issues_invoice: false, ncm: '0' }), ENTRIES, TODAY)).toEqual({});
  });
});

describe('productFiscalCompleteness', () => {
  it('"não sai com nota" não tem pendência', () => {
    expect(productFiscalCompleteness({ ...EMPTY_PRODUCT_FISCAL }, ENTRIES, TODAY)).toEqual({ status: 'not_applicable', missing: [] });
  });

  it('pronto para nota', () => {
    expect(productFiscalCompleteness(soy(), ENTRIES, TODAY)).toEqual({ status: 'ready', missing: [] });
  });

  it('lista o que falta na ordem da tela', () => {
    const result = productFiscalCompleteness(soy({ ncm: null, tax_unit: null, cest: '99.999.99' }), ENTRIES, TODAY);
    expect(result.status).toBe('incomplete');
    expect(result.missing).toEqual(['ncm', 'cest', 'tax_unit']);
  });
});

describe('mensagens', () => {
  it('a primeira recusa, na ordem da tela, com a mesma frase da tela', () => {
    expect(firstProductFiscalMessage(soy({ ncm: null }), ENTRIES, TEXTS, TODAY)).toBe('Informe o NCM.');
    expect(firstProductFiscalMessage(soy(), ENTRIES, TEXTS, TODAY)).toBeNull();
  });

  it('a data de fim de vigência entra na frase', () => {
    const fiscal = soy({ ncm: '1005.10.00' });
    const messages = productFiscalProblemMessages(fiscal, productFiscalProblems(fiscal, ENTRIES, TODAY), TEXTS, ENTRIES);
    expect(messages.ncm).toBe('Este código deixou de valer em 31/12/2025. Escolha outro.');
  });
});

describe('uso fiscal, modelo e cópia', () => {
  it('"Desativar o uso fiscal" mantém os dados', () => {
    const stopped = stopFiscalUse(soy());
    expect(stopped.issues_invoice).toBe(false);
    expect(stopped.ncm).toBe('1201.90.00');
  });

  it('"Apagar a classificação" limpa tudo', () => {
    expect(clearClassification()).toEqual(EMPTY_PRODUCT_FISCAL);
    expect(filledClassificationFields(clearClassification())).toEqual([]);
    expect(filledClassificationFields(soy())).toEqual(['product_type', 'ncm', 'origin', 'tax_unit']);
  });

  it('aplicar modelo substitui só o que o modelo define e liga a nota', () => {
    const before = soy({ issues_invoice: false, cest: '06.006.00' });
    const after = applyFiscalTemplate(before, { icms_cst: '00', pis_cst: '01', cofins_cst: '01' });
    expect(after.issues_invoice).toBe(true);
    expect(after.cest).toBe('06.006.00');
    expect(classificationChanges(before, after).map((c) => c.field)).toEqual(['issues_invoice', 'icms_cst', 'pis_cst', 'cofins_cst']);
  });

  it('copiar de outro produto traz tudo', () => {
    const source = soy({ ncm: '2710.19.21', anp_code: '820101034' });
    expect(copyFiscalClassification(source)).toEqual(source);
    expect(classificationChanges({ ...EMPTY_PRODUCT_FISCAL }, source).length).toBeGreaterThan(0);
  });

  it('copiar para um produto mantém o tipo dele (o tipo vem do grupo de cada produto; 04/12/2026)', () => {
    const source = soy({ product_type: 'producao_propria' });
    const target = { ...EMPTY_PRODUCT_FISCAL, product_type: 'insumo' as const };
    expect(copyFiscalClassification(source, target)).toEqual({ ...source, product_type: 'insumo' });
  });
});

describe('tipo de produto vindo do grupo (decisão do dono de 04/12/2026)', () => {
  it('sem tipo próprio, vale o do grupo; com tipo próprio, vale o do produto', () => {
    expect(withGroupType({ ...EMPTY_PRODUCT_FISCAL }, 'insumo').product_type).toBe('insumo');
    expect(withGroupType({ ...EMPTY_PRODUCT_FISCAL, product_type: 'uso_consumo' }, 'insumo').product_type).toBe('uso_consumo');
    expect(withGroupType({ ...EMPTY_PRODUCT_FISCAL }, null).product_type).toBeNull();
  });

  it('o produto só guarda o tipo quando é diferente do grupo', () => {
    expect(ownProductType('insumo', 'insumo')).toBeNull();
    expect(ownProductType('uso_consumo', 'insumo')).toBe('uso_consumo');
    expect(ownProductType('uso_consumo', null)).toBe('uso_consumo');
    expect(ownProductType(null, 'insumo')).toBeNull();
  });

  it('a completude olha o tipo que vale: com o do grupo, o tipo não falta', () => {
    const issuing = soy({ product_type: null });
    expect(productFiscalCompleteness(issuing, ENTRIES).missing).toContain('product_type');
    expect(productFiscalCompleteness(withGroupType(issuing, 'producao_propria'), ENTRIES).missing).not.toContain('product_type');
  });
});

describe('tributação padrão do grupo (D-51, 07/12/2026)', () => {
  const group = { product_type: 'insumo' as const, taxation: { origin: '0', tax_unit: 'KG', icms_cst: '40', pis_cst: '06' } };

  it('o produto herda o que não guarda; o que guarda vale (exceção)', () => {
    const own: ProductFiscalClassification = { ...EMPTY_PRODUCT_FISCAL, issues_invoice: true, ncm: '1201.90.00', icms_cst: '51' };
    const effective = withGroupDefaults(own, group);
    expect(effective).toMatchObject({ product_type: 'insumo', origin: '0', tax_unit: 'KG', icms_cst: '51', pis_cst: '06' });
    expect(valueFromGroup('origin', own, group)).toBe(true);
    expect(valueFromGroup('icms_cst', own, group)).toBe(false);
    // NCM nunca vem do grupo.
    expect(valueFromGroup('ncm', { ...own, ncm: null }, group)).toBe(false);
  });

  it('o mesmo valor do grupo volta a seguir o grupo', () => {
    const chosen: ProductFiscalClassification = { ...EMPTY_PRODUCT_FISCAL, product_type: 'insumo', origin: '0', icms_cst: '51' };
    expect(ownFiscalValues(chosen, group)).toMatchObject({ product_type: null, origin: null, icms_cst: '51' });
  });

  it('a completude usa o valor que vale', () => {
    const own: ProductFiscalClassification = { ...EMPTY_PRODUCT_FISCAL, issues_invoice: true, ncm: '1201.90.00' };
    expect(productFiscalCompleteness(withGroupDefaults(own, group), ENTRIES).missing).not.toContain('origin');
    expect(productFiscalCompleteness(own, ENTRIES).missing).toContain('origin');
  });

  it('diz quais campos do modelo do grupo mudaram', () => {
    expect(groupTaxationChanges(group.taxation, { ...group.taxation, icms_cst: '41', tax_unit: 'KG' })).toEqual(['icms_cst']);
    expect(groupTaxationChanges(null, null)).toEqual([]);
  });
});
