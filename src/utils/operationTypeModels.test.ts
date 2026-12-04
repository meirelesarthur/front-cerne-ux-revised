// Regras puras dos Tipos de operação com modelos do Padrão Cerne (decisão do dono de 04/12/2026).
import { describe, expect, it } from 'vitest';

import {
  adoptModel,
  canDeleteOperationType,
  compareWithModel,
  followModel,
  linkAfterEdit,
  linkForCopy,
  modelUpdatePending,
  operationTypeOrigin,
  type OperationTypeModel,
  type OperationTypeModelLink,
  operationTypeProblems,
  type OperationTypeValues,
  sameRuleAsModel,
  sanitizeTypeValues,
} from './operationTypeModels';

const values = (over: Partial<OperationTypeValues> = {}): OperationTypeValues => ({
  name: 'Transferência recebida',
  description: 'Entrada vinda de outra fazenda ou filial do mesmo dono.',
  direction: 'entrada',
  item_kind: 'produto',
  purchase_use: null,
  generates_financial: false,
  moves_stock: true,
  accepted_product_types: ['insumo', 'producao_propria', 'uso_consumo', 'revenda'],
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

describe('origem do tipo', () => {
  it('Padrão Cerne, Personalizado e Próprio', () => {
    expect(operationTypeOrigin(standard)).toBe('standard');
    expect(operationTypeOrigin(customized)).toBe('customized');
    expect(operationTypeOrigin(own)).toBe('own');
  });

  it('a primeira edição de qualquer campo marca o tipo como Personalizado; sem mudança, nada muda', () => {
    const before = values();
    expect(linkAfterEdit(standard, before, values({ description: 'Outra descrição.' })).customized).toBe(true);
    expect(linkAfterEdit(standard, before, values({ accepted_product_types: ['insumo'] })).customized).toBe(true);
    expect(linkAfterEdit(standard, before, values({ name: '  Transferência recebida  ' }))).toEqual(standard);
    // A ordem dos tipos de produto não conta como mudança.
    expect(linkAfterEdit(standard, before, values({ accepted_product_types: ['revenda', 'uso_consumo', 'producao_propria', 'insumo'] }))).toEqual(standard);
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
    const v2 = model({ version: 2, accepted_product_types: ['insumo', 'producao_propria', 'uso_consumo', 'revenda', 'imobilizado'] });
    const followed = followModel(values(), standard, v2);
    expect(followed?.link.template_version).toBe(2);
    expect(followed?.values.accepted_product_types).toContain('imobilizado');
    expect(followModel(values(), customized, v2)).toBeNull();
    expect(followModel(values(), standard, model({ version: 1 }))).toBeNull();
  });

  it('"Usar o modelo" traz a regra e mantém nome e descrição; volta a Padrão Cerne quando fica igual', () => {
    const v2 = model({ version: 2, accepted_product_types: ['insumo', 'imobilizado'] });
    const custom = values({ description: 'Entrada vinda da Fazenda Boa Vista.', accepted_product_types: ['insumo'] });
    const adopted = adoptModel(custom, v2);
    expect(adopted.values.accepted_product_types).toEqual(['insumo', 'imobilizado']);
    expect(adopted.values.description).toBe('Entrada vinda da Fazenda Boa Vista.');
    expect(adopted.link).toEqual({ template_uuid: 'demo-otm-010', template_version: 2, customized: true });
    // Mesmo nome e descrição do modelo: depois de usar o modelo, volta a ser Padrão Cerne.
    expect(adoptModel(values({ accepted_product_types: ['insumo'] }), v2).link.customized).toBe(false);
  });

  it('a comparação marca só os campos diferentes', () => {
    const rows = compareWithModel(values({ description: 'Outra.' }), model());
    expect(rows.filter((r) => r.differs).map((r) => r.field)).toEqual(['description']);
    expect(sameRuleAsModel(values({ description: 'Outra.' }), model())).toBe(true);
    expect(sameRuleAsModel(values({ moves_stock: false }), model())).toBe(false);
  });
});

describe('conferência', () => {
  const others = [
    { uuid: 'a', name: 'Bonificação recebida' },
    { uuid: 'b', name: 'Amostra grátis recebida' },
  ];

  it('nome obrigatório, até 80 e sem repetir (sem acento e sem caixa); ao menos um tipo de produto', () => {
    expect(operationTypeProblems(values({ name: ' ' }), others).name).toBe('nameRequired');
    expect(operationTypeProblems(values({ name: 'x'.repeat(81) }), others).name).toBe('nameTooLong');
    expect(operationTypeProblems(values({ name: 'bonificacao RECEBIDA' }), others).name).toBe('nameDuplicate');
    expect(operationTypeProblems(values({ name: 'Bonificação recebida' }), others, 'a').name).toBeUndefined();
    expect(operationTypeProblems(values({ accepted_product_types: [] }), others).accepted_product_types).toBe('productTypesRequired');
    expect(operationTypeProblems(values(), others)).toEqual({});
  });

  it('saída não tem "Uso da compra"', () => {
    expect(sanitizeTypeValues(values({ direction: 'saida', purchase_use: 'insumo' })).purchase_use).toBeNull();
    expect(sanitizeTypeValues(values({ purchase_use: 'insumo' })).purchase_use).toBe('insumo');
  });

  it('exclui só o criado pela empresa e sem uso', () => {
    expect(canDeleteOperationType({ created_by_tenant: true, operations_count: 0 })).toBe(true);
    expect(canDeleteOperationType({ created_by_tenant: true, operations_count: 2 })).toBe(false);
    expect(canDeleteOperationType({ created_by_tenant: false, operations_count: 0 })).toBe(false);
  });
});
