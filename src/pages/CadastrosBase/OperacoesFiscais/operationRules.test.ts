import { describe, expect, it } from 'vitest';

import {
  acceptsDefaultCategory,
  acceptsProductType,
  activeEffects,
  areSimilarOperationNames,
  findSimilarOperation,
  FISCAL_PRODUCT_TYPES,
  hiddenProductsMatching,
  isPurchaseType,
  linkLines,
  movesStockWithThirdParty,
  normalizeOperationName,
  OPERATION_EFFECT_KEYS,
  productsForOperationType,
  PURCHASE_USES,
  typeLinksOf,
} from './operationRules';

describe('tipos de produto aceitos (ESP-03, regra 4; ESP-08, aceite 11)', () => {
  const insumos = { accepted_product_types: ['insumo' as const] };
  const bonificacao = { accepted_product_types: ['insumo' as const, 'uso_consumo' as const] };
  const catalog = [
    { name: 'Ureia 45%', product_type: 'insumo' as const },
    { name: 'Diesel S10', product_type: 'uso_consumo' as const },
    { name: 'Pulverizador de barras', product_type: 'imobilizado' as const },
    { name: 'Produto sem classificação', product_type: null },
  ];

  it('aceita só o tipo de produto que o tipo da Operação aceita; sem tipo fiscal, não entra', () => {
    expect(acceptsProductType(insumos, 'insumo')).toBe(true);
    expect(acceptsProductType(insumos, 'uso_consumo')).toBe(false);
    expect(acceptsProductType(insumos, null)).toBe(false);
    expect(acceptsProductType({ accepted_product_types: [] }, 'insumo')).toBe(false);
  });

  it('a busca da linha traz só os aceitos; os demais ficam para a mensagem de bloqueio', () => {
    const { accepted, hidden } = productsForOperationType(catalog, insumos);
    expect(accepted.map((p) => p.name)).toEqual(['Ureia 45%']);
    expect(hidden.map((p) => p.name)).toEqual(['Diesel S10', 'Pulverizador de barras', 'Produto sem classificação']);
    expect(productsForOperationType(catalog, bonificacao).accepted.map((p) => p.name)).toEqual(['Ureia 45%', 'Diesel S10']);
  });

  it('"Mercadoria para revenda" não é tipo de produto fiscal (presunção 5, 04/12/2026)', () => {
    expect(FISCAL_PRODUCT_TYPES).toEqual(['insumo', 'producao_propria', 'uso_consumo', 'imobilizado', 'servico']);
  });

  it('sem Operação escolhida, nada aparece', () => {
    expect(productsForOperationType(catalog, null).accepted).toEqual([]);
  });

  it('o que foi digitado e ficou de fora é achado sem acento e sem caixa', () => {
    const { hidden } = productsForOperationType(catalog, insumos);
    expect(hiddenProductsMatching(hidden, 'diesel').map((p) => p.name)).toEqual(['Diesel S10']);
    expect(hiddenProductsMatching(hidden, 'PULVERIZADOR').map((p) => p.name)).toEqual(['Pulverizador de barras']);
    expect(hiddenProductsMatching(hidden, 'ureia')).toEqual([]);
    expect(hiddenProductsMatching(hidden, '  ')).toEqual([]);
  });
});

describe('efeitos (decisão do dono de 02/12/2026)', () => {
  it('só restam "Gera financeiro" e "Movimenta estoque"', () => {
    expect(OPERATION_EFFECT_KEYS).toEqual(['generates_financial', 'moves_stock']);
  });

  it('activeEffects devolve só os ligados, na ordem fixa', () => {
    expect(activeEffects({ moves_stock: true, generates_financial: true })).toEqual(['generates_financial', 'moves_stock']);
    expect(activeEffects({ moves_stock: true, generates_financial: false })).toEqual(['moves_stock']);
    expect(activeEffects({ moves_stock: false, generates_financial: false })).toEqual([]);
  });

  it('estoque com terceiro só vale com "Movimenta estoque" (presunção 3, 04/12/2026)', () => {
    expect(movesStockWithThirdParty({ moves_stock: true, stock_with_third_party: true })).toBe(true);
    expect(movesStockWithThirdParty({ moves_stock: true })).toBe(false);
    expect(movesStockWithThirdParty({ moves_stock: false, stock_with_third_party: true })).toBe(false);
  });
});

describe('Uso da compra (era "Finalidade")', () => {
  it('não tem "Outros" nem "Venda"', () => {
    expect(PURCHASE_USES).toEqual(['consumo', 'insumo', 'revenda', 'imobilizado', 'servico', 'frete', 'bonificacao']);
  });

  it('tipo de compra = entrada com uso da compra', () => {
    expect(isPurchaseType({ direction: 'entrada', purchase_use: 'insumo' })).toBe(true);
    expect(isPurchaseType({ direction: 'entrada', purchase_use: null })).toBe(false); // devolução de venda
    expect(isPurchaseType({ direction: 'saida', purchase_use: null })).toBe(false);
  });

  it('categoria padrão só em compra que gera financeiro', () => {
    expect(acceptsDefaultCategory({ direction: 'entrada', purchase_use: 'insumo', generates_financial: true })).toBe(true);
    expect(acceptsDefaultCategory({ direction: 'entrada', purchase_use: 'bonificacao', generates_financial: false })).toBe(false);
    expect(acceptsDefaultCategory({ direction: 'saida', purchase_use: null, generates_financial: true })).toBe(false);
  });
});

describe('vínculos entre tipos (só informativos)', () => {
  const rules = [
    { from: 'devolucao-venda', kind: 'desfaz' as const, to: 'venda' },
    { from: 'remessa', kind: 'entrega' as const, to: 'entrega-futura' },
    { from: 'transf-env', kind: 'contrapartida' as const, to: 'transf-rec' },
  ];

  it('lê os dois sentidos', () => {
    expect(typeLinksOf('devolucao-venda', rules)).toEqual([{ kind: 'desfaz', type_uuid: 'venda' }]);
    expect(typeLinksOf('venda', rules)).toEqual([{ kind: 'desfeito_por', type_uuid: 'devolucao-venda' }]);
    expect(typeLinksOf('entrega-futura', rules)).toEqual([{ kind: 'entregue_por', type_uuid: 'remessa' }]);
    expect(typeLinksOf('transf-rec', rules)).toEqual([{ kind: 'contrapartida', type_uuid: 'transf-env' }]);
    expect(typeLinksOf('sem-vinculo', rules)).toEqual([]);
  });

  it('agrupa por tipo de vínculo, na ordem fixa', () => {
    expect(
      linkLines([
        { kind: 'desfeito_por', name: 'Devolução de compra' },
        { kind: 'desfaz', name: 'Venda de produção' },
        { kind: 'desfeito_por', name: 'Outra' },
      ])
    ).toEqual([
      { kind: 'desfaz', names: ['Venda de produção'] },
      { kind: 'desfeito_por', names: ['Devolução de compra', 'Outra'] },
    ]);
  });
});

describe('aviso de duplicidade da Operação', () => {
  it('normaliza acento, caixa e pontuação', () => {
    expect(normalizeOperationName('  Compra de DEFENSIVOS – agrícolas ')).toBe('compra de defensivos agricolas');
  });

  it('nomes parecidos: palavras que contam de um estão no outro (plural simples)', () => {
    expect(areSimilarOperationNames('Compra de defensivos', 'compra defensivo')).toBe(true);
    expect(areSimilarOperationNames('Compra de defensivos', 'Compra de defensivos agrícolas')).toBe(true);
    expect(areSimilarOperationNames('Frete de insumos', 'FRETE DE INSUMOS')).toBe(true);
    expect(areSimilarOperationNames('Compra de defensivos', 'Compra de fertilizantes')).toBe(false);
    expect(areSimilarOperationNames('', 'Compra')).toBe(false);
  });

  const operations = [
    { uuid: 'op-1', name: 'Compra de defensivos', operation_type_uuid: 'insumos', is_enabled: true },
    { uuid: 'op-2', name: 'Compra de sementes', operation_type_uuid: 'insumos', is_enabled: false },
    { uuid: 'op-3', name: 'Compra de defensivos', operation_type_uuid: 'consumo', is_enabled: true },
  ];

  it('acha a operação ativa do mesmo tipo com nome parecido', () => {
    expect(findSimilarOperation({ name: 'Compra defensivo', operation_type_uuid: 'insumos' }, operations)?.uuid).toBe('op-1');
  });

  it('ignora inativa, outro tipo, a própria operação e nome vazio', () => {
    expect(findSimilarOperation({ name: 'Compra de sementes', operation_type_uuid: 'insumos' }, operations)).toBeNull();
    expect(findSimilarOperation({ name: 'Compra de defensivos', operation_type_uuid: 'imobilizado' }, operations)).toBeNull();
    expect(findSimilarOperation({ uuid: 'op-1', name: 'Compra de defensivos', operation_type_uuid: 'insumos' }, operations)).toBeNull();
    expect(findSimilarOperation({ name: '  ', operation_type_uuid: 'insumos' }, operations)).toBeNull();
    expect(findSimilarOperation({ name: 'Compra de defensivos', operation_type_uuid: null }, operations)).toBeNull();
  });
});
