// Regras puras dos Tipos de operação com modelos do Padrão Cerne (decisão do dono de 04/12/2026) e ajustes fiscais
// de 18–21/12/2026 (características do ERP, "Uso da compra" em todo Tipo, Frete, relacionados).
import { describe, expect, it } from 'vitest';

import type { OperationTypeCharacteristicKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

import {
  activeCharacteristics,
  adoptModel,
  BLANK_CHARACTERISTICS,
  canDeleteOperationType,
  characteristicImposedByUse,
  characteristicWarnings,
  compareWithModel,
  followModel,
  linkAfterEdit,
  linkForCopy,
  modelUpdatePending,
  OPERATION_TYPE_CHARACTERISTICS,
  operationTypeOrigin,
  type OperationTypeModel,
  type OperationTypeModelLink,
  operationTypeProblems,
  type OperationTypeValues,
  purchaseUseRule,
  reconcileTypeValues,
  relatedChoices,
  relatedReasonIsValid,
  relatedTypeLabel,
  sameRuleAsModel,
  sanitizeTypeValues,
} from './operationTypeModels';

const chars = (...keys: OperationTypeCharacteristicKey[]) => ({
  ...BLANK_CHARACTERISTICS,
  ...Object.fromEntries(keys.map((key) => [key, true])),
});

const values = (over: Partial<OperationTypeValues> = {}): OperationTypeValues => ({
  name: 'Transferência recebida',
  description: 'Entrada vinda de outra fazenda ou filial do mesmo dono.',
  purchase_use: null,
  moves_stock: true,
  characteristics: chars(),
  ...over,
});

const model = (over: Partial<OperationTypeModel> = {}): OperationTypeModel => ({
  ...values(),
  uuid: 'demo-otm-010',
  version: 1,
  published_at: '2026-11-03',
  change_note: null,
  ...over,
});

const standard: OperationTypeModelLink = { template_uuid: 'demo-otm-010', template_version: 1, customized: false };
const customized: OperationTypeModelLink = { ...standard, customized: true };
const own: OperationTypeModelLink = { template_uuid: null, template_version: null, customized: false };

describe('as 14 características', () => {
  it('a ordem é a da tela do ERP, com Frete no fim, e a lista bate com o tipo completo', () => {
    expect(OPERATION_TYPE_CHARACTERISTICS).toHaveLength(14);
    expect(OPERATION_TYPE_CHARACTERISTICS[OPERATION_TYPE_CHARACTERISTICS.length - 1]).toBe('is_freight');
    expect([...OPERATION_TYPE_CHARACTERISTICS].sort()).toEqual(Object.keys(BLANK_CHARACTERISTICS).sort());
  });

  it('só as marcadas, na ordem do ERP; sem o bloco, nenhuma', () => {
    expect(activeCharacteristics({ characteristics: chars('is_freight', 'is_kit') })).toEqual(['is_kit', 'is_freight']);
    expect(activeCharacteristics({})).toEqual([]);
  });
});

describe('"Uso da compra" (todo Tipo, sem direção)', () => {
  it('devolução e transferência: vazio e travado', () => {
    expect(purchaseUseRule({ purchase_use: 'insumo', characteristics: chars('is_return') })).toEqual({ kind: 'notPurchase', because: 'is_return' });
    expect(reconcileTypeValues(values({ purchase_use: 'insumo', characteristics: chars('is_goods_transfer') })).purchase_use).toBeNull();
  });

  it('Bonificação, Imobilizado e Consumo preenchem e travam o uso no tipo de compra', () => {
    expect(purchaseUseRule({ purchase_use: 'insumo', characteristics: chars('is_bonus') })).toEqual({ kind: 'locked', use: 'bonificacao', because: 'is_bonus' });
    expect(reconcileTypeValues(values({ purchase_use: 'insumo', characteristics: chars('is_consumption') })).purchase_use).toBe('consumo');
  });

  it('"Não é compra" escolhido com a característica é respeitado (só oferece o uso dela)', () => {
    const rule = purchaseUseRule({ purchase_use: null, characteristics: chars('is_bonus') });
    expect(rule.kind).toBe('open');
    expect(rule.kind === 'open' && rule.options).toEqual(['bonificacao']);
    expect(reconcileTypeValues(values({ purchase_use: null, characteristics: chars('is_bonus') })).purchase_use).toBeNull();
  });

  it('sem característica: Insumo, Revenda, Frete ou Serviço; valor gravado fora da lista continua escolhível', () => {
    const open = purchaseUseRule({ purchase_use: null });
    expect(open.kind === 'open' && open.options).toEqual(['insumo', 'revenda', 'frete', 'servico']);
    const existing = purchaseUseRule({ purchase_use: 'consumo' });
    expect(existing.kind === 'open' && existing.existing).toBe('consumo');
  });

  it('uso "Serviço" liga Serviço e uso "Frete" liga Frete (ligada e travada na tela); o contrário não vale', () => {
    expect(characteristicImposedByUse({ purchase_use: 'servico' })).toBe('is_service');
    expect(characteristicImposedByUse({ purchase_use: 'frete' })).toBe('is_freight');
    expect(characteristicImposedByUse({ purchase_use: 'insumo' })).toBeNull();
    expect(reconcileTypeValues(values({ purchase_use: 'frete' })).characteristics.is_freight).toBe(true);
    expect(reconcileTypeValues(values({ characteristics: chars('is_service') })).purchase_use).toBeNull();
  });

  it('avisos de combinação: avisam e deixam salvar', () => {
    expect(characteristicWarnings({ characteristics: chars('is_third_party_owned', 'is_held_by_third_party') })).toEqual(['thirdPartyBoth']);
    expect(characteristicWarnings({ characteristics: chars('creates_fixed_asset') })).toEqual(['assetCreationMisplaced']);
    expect(characteristicWarnings({ characteristics: chars('is_fixed_asset', 'creates_fixed_asset') })).toEqual([]);
  });
});

describe('origem do tipo', () => {
  it('Padrão Cerne, Personalizado e Próprio', () => {
    expect(operationTypeOrigin(standard)).toBe('standard');
    expect(operationTypeOrigin(customized)).toBe('customized');
    expect(operationTypeOrigin(own)).toBe('own');
  });

  it('a primeira edição de qualquer campo (característica também) marca o tipo como Personalizado; sem mudança, nada muda', () => {
    const before = values();
    expect(linkAfterEdit(standard, before, values({ description: 'Outra descrição.' })).customized).toBe(true);
    expect(linkAfterEdit(standard, before, values({ characteristics: chars('is_goods_transfer') })).customized).toBe(true);
    expect(linkAfterEdit(standard, before, values({ name: '  Transferência recebida  ' }))).toEqual(standard);
  });

  it('o Próprio continua Próprio depois de editado', () => {
    expect(linkAfterEdit(own, values(), values({ name: 'Amostra' }))).toEqual(own);
  });

  it('a cópia de um modelo com mudança é Personalizada e guarda o modelo e a versão', () => {
    const copy = linkForCopy(model({ version: 2 }), values({ name: 'Transferência de máquinas' }));
    expect(copy).toEqual({ template_uuid: 'demo-otm-010', template_version: 2, customized: true });
  });
});

describe('modelo atualizado', () => {
  it('o aviso só aparece no Personalizado com versão nova do modelo', () => {
    expect(modelUpdatePending(customized, model({ version: 2 }))).toBe(true);
    expect(modelUpdatePending(customized, model({ version: 1 }))).toBe(false);
    expect(modelUpdatePending(standard, model({ version: 2 }))).toBe(false);
    expect(modelUpdatePending(own, model({ version: 2 }))).toBe(false);
  });

  it('o Padrão Cerne segue a versão nova sozinho; o Personalizado não muda', () => {
    const v2 = model({ version: 2, characteristics: chars('is_goods_transfer') });
    const followed = followModel(standard, v2);
    expect(followed?.link.template_version).toBe(2);
    expect(followed?.values.characteristics.is_goods_transfer).toBe(true);
    expect(followModel(customized, v2)).toBeNull();
    expect(followModel(standard, model({ version: 1 }))).toBeNull();
  });

  it('"Usar o modelo" traz a regra e mantém nome e descrição; volta a Padrão Cerne quando fica igual', () => {
    const v2 = model({ version: 2, characteristics: chars('is_goods_transfer') });
    const custom = values({ description: 'Entrada vinda da Fazenda Boa Vista.' });
    const adopted = adoptModel(custom, v2);
    expect(adopted.values.characteristics.is_goods_transfer).toBe(true);
    expect(adopted.values.description).toBe('Entrada vinda da Fazenda Boa Vista.');
    expect(adopted.link).toEqual({ template_uuid: 'demo-otm-010', template_version: 2, customized: true });
    // Mesmo nome e descrição do modelo: depois de usar o modelo, volta a ser Padrão Cerne.
    expect(adoptModel(values(), v2).link.customized).toBe(false);
  });

  it('a comparação marca só os campos diferentes', () => {
    const rows = compareWithModel(values({ description: 'Outra.' }), model());
    expect(rows.filter((r) => r.differs).map((r) => r.field)).toEqual(['description']);
    expect(sameRuleAsModel(values({ description: 'Outra.' }), model())).toBe(true);
    expect(sameRuleAsModel(values({ moves_stock: false }), model())).toBe(false);
    expect(sameRuleAsModel(values({ characteristics: chars('is_kit') }), model())).toBe(false);
  });
});

describe('conferência', () => {
  const others = [
    { uuid: 'a', name: 'Bonificação recebida' },
    { uuid: 'b', name: 'Amostra grátis recebida' },
  ];

  it('nome obrigatório, até 80 e sem repetir (sem acento e sem caixa); descrição até 300', () => {
    expect(operationTypeProblems(values({ name: ' ' }), others).name).toBe('nameRequired');
    expect(operationTypeProblems(values({ name: 'x'.repeat(81) }), others).name).toBe('nameTooLong');
    expect(operationTypeProblems(values({ name: 'bonificacao RECEBIDA' }), others).name).toBe('nameDuplicate');
    expect(operationTypeProblems(values({ name: 'Bonificação recebida' }), others, 'a').name).toBeUndefined();
    expect(operationTypeProblems(values({ description: 'x'.repeat(301) }), others).description).toBe('descriptionTooLong');
    expect(operationTypeProblems(values(), others)).toEqual({});
  });

  it('a gravação aplica a regra do uso e as características completas', () => {
    const sanitized = sanitizeTypeValues(values({ name: '  Frete de grãos ', purchase_use: 'frete', characteristics: { is_kit: true } as never }));
    expect(sanitized.name).toBe('Frete de grãos');
    expect(sanitized.characteristics.is_freight).toBe(true);
    expect(Object.keys(sanitized.characteristics)).toHaveLength(14);
  });

  it('exclui só o criado pela empresa e sem uso', () => {
    expect(canDeleteOperationType({ created_by_tenant: true, operations_count: 0 })).toBe(true);
    expect(canDeleteOperationType({ created_by_tenant: true, operations_count: 2 })).toBe(false);
    expect(canDeleteOperationType({ created_by_tenant: false, operations_count: 0 })).toBe(false);
  });
});

describe('tipos relacionados (21/12/2026)', () => {
  it('motivo de no mínimo 3 caracteres (sem contar os espaços nas pontas)', () => {
    expect(relatedReasonIsValid('  ab ')).toBe(false);
    expect(relatedReasonIsValid('abc')).toBe(true);
  });

  it('"número – nome" e as opções sem o próprio tipo e sem os já relacionados', () => {
    expect(relatedTypeLabel({ number: 6, name: 'Frete sobre compra' })).toBe('6 – Frete sobre compra');
    const options = [{ uuid: 'a' }, { uuid: 'b' }, { uuid: 'c' }];
    expect(relatedChoices(options, 'a', ['c', null]).map((o) => o.uuid)).toEqual(['b']);
  });
});
