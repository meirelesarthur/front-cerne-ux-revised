import { describe, expect, it } from 'vitest';

import { languageFiscalOperations as en } from '@/constants/languages/languageEnUs/languageFiscalOperations';
import { languageFiscalOperations as pt } from '@/constants/languages/languagePtBr/languageFiscalOperations';

import { acceptedTypesText, fillTemplate, hiddenProductsText, productNotAcceptedText } from './productFilterText';

describe('mensagens da busca de itens pelo tipo de produto (ESP-03, aceite 3)', () => {
  const rule = { operation: 'Compra de defensivos', type: 'Compra de insumos', acceptedTypes: ['insumo' as const] };

  it('a recusa diz o produto, a Operação, o tipo e o que ele aceita', () => {
    expect(productNotAcceptedText(pt, { ...rule, product: 'Diesel S10' })).toBe(
      '"Diesel S10" não é aceito pela Operação "Compra de defensivos": o tipo "Compra de insumos" aceita só Insumo.'
    );
    expect(productNotAcceptedText(en, { ...rule, product: 'Diesel S10' })).toContain('only accepts Input');
  });

  it('um produto escondido é citado pelo nome; vários, pela contagem e pelo que foi digitado', () => {
    expect(hiddenProductsText(pt, { ...rule, products: ['Diesel S10'], search: 'die' })).toBe(
      '"Diesel S10" não aparece na busca: a Operação "Compra de defensivos" é do tipo "Compra de insumos", que aceita só Insumo.'
    );
    expect(hiddenProductsText(pt, { ...rule, products: ['Filtro A', 'Filtro B'], search: ' filtro ' })).toBe(
      '2 produtos com "filtro" não aparecem na busca: a Operação "Compra de defensivos" é do tipo "Compra de insumos", que aceita só Insumo.'
    );
  });

  it('lista os tipos aceitos no idioma e preenche só os marcadores conhecidos', () => {
    expect(acceptedTypesText(pt, ['insumo', 'uso_consumo', 'producao_propria'])).toBe('Insumo, Uso e consumo, Produção própria');
    expect(fillTemplate('{a} e {b}', { a: 1 })).toBe('1 e {b}');
  });
});
