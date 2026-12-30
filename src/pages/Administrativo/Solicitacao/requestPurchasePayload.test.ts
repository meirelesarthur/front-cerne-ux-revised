// UT-000743 / TF-01 — o payload de POST/PUT não carrega parent_uuid nem nfe.
// 29/12/2026 (front oficial): a safra voltou (vai sempre: uuid ou null) e o tipo passou a ser a Operação; por isso
// `harvest_uuid` saiu da lista de proibidos e os casos do tipo antigo viraram os da Operação.
import { describe, expect, it } from 'vitest';

import type { RequestPurchaseForm } from '@/@types/v2/RequestPurchases';

import { buildRequestPurchasePayload } from './requestPurchasePayload';

const FORBIDDEN = ['parent_uuid', 'nfe'] as const;
const LEGACY_ITEM_FIELDS = ['amount', 'name', 'nif', 'phone', 'daily_quantity', 'service_description'] as const;

const PRODUTO = { label: 'Insumos', value: 'op-insumos', item_kind: 'produto' as const };
const SERVICO = { label: 'Frete', value: 'op-frete', item_kind: 'servico' as const };

function makeForm(overrides: Partial<RequestPurchaseForm> = {}): RequestPurchaseForm {
  return {
    operation: PRODUTO,
    request_date: '2026-10-11',
    justification: '  Justificativa  ',
    description: '  Descrição  ',
    priority: { label: 'Alta', value: 2 },
    authorizer_uuid: { label: 'Fulano', value: 'auth-uuid' },
    observation: '   ',
    harvest_uuid: null,
    items: [
      {
        item_uuid: null,
        product_uuid: { label: 'Prod', value: 'prod-uuid' },
        operation: null,
        quantity: 3,
        description: ' desc ',
        observation: ' na caixa ',
      },
      { item_uuid: 'i-2', product_uuid: null, operation: SERVICO, quantity: 1, description: 'Frete' },
    ],
    attachments: [
      { attachment_uuid: null, name: ' Nota ', file: null },
      { attachment_uuid: null, name: '', file: null },
    ],
    ...overrides,
  };
}

describe('buildRequestPurchasePayload', () => {
  it('não contém parent_uuid nem nfe, nem se o form os carregar por cast', () => {
    const form = { ...makeForm(), parent_uuid: { label: 'Pai', value: 'p' }, nfe: '123' } as unknown as RequestPurchaseForm;
    for (const isEditing of [false, true]) {
      const payload = buildRequestPurchasePayload(form, { isEditing });
      for (const key of FORBIDDEN) expect(key in payload).toBe(false);
    }
  });

  it('a safra vai sempre: o uuid escolhido ou null, que tira a gravada', () => {
    expect(buildRequestPurchasePayload(makeForm({ harvest_uuid: 'h-1' }), { isEditing: true }).harvest_uuid).toBe('h-1');
    expect(buildRequestPurchasePayload(makeForm({ harvest_uuid: '' }), { isEditing: true }).harvest_uuid).toBeNull();
  });

  it('criar usa a Operação do form; editar usa a gravada (imutável)', () => {
    expect(buildRequestPurchasePayload(makeForm(), { isEditing: false }).operation_uuid).toBe('op-insumos');
    expect(
      buildRequestPurchasePayload(makeForm({ operation: SERVICO }), {
        isEditing: true,
        persistedType: 'F',
        persistedOperationUuid: 'op-gravada',
      })
    ).toMatchObject({ operation_uuid: 'op-gravada', type: 'F' });
  });

  it('o tipo legado sai do "Produto ou serviço" da Operação', () => {
    expect(buildRequestPurchasePayload(makeForm(), { isEditing: false }).type).toBe('P');
    expect(buildRequestPurchasePayload(makeForm({ operation: SERVICO }), { isEditing: false }).type).toBe('S');
  });

  it('cada item leva a sua Operação; null = a mesma da solicitação', () => {
    const { items } = buildRequestPurchasePayload(makeForm(), { isEditing: false });
    expect(items.map((item) => item.operation_uuid)).toEqual([null, 'op-frete']);
  });

  it('os campos legados do item não vão mais', () => {
    const [item] = buildRequestPurchasePayload(makeForm(), { isEditing: false }).items;
    for (const key of LEGACY_ITEM_FIELDS) expect(key in item).toBe(false);
  });

  it('aplica trim e converte opcionais vazios em null', () => {
    const payload = buildRequestPurchasePayload(makeForm(), { isEditing: false });
    expect(payload).toMatchObject({
      justification: 'Justificativa',
      description: 'Descrição',
      observation: null,
      priority: 2,
      authorizer_uuid: 'auth-uuid',
    });
    expect(payload.items[0]).toMatchObject({
      product_uuid: 'prod-uuid',
      quantity: 3,
      description: 'desc',
      observation: 'na caixa',
      brand: null,
    });
  });

  it('descarta linhas de anexo vazias e mantém as preenchidas', () => {
    const payload = buildRequestPurchasePayload(makeForm(), { isEditing: false });
    expect(payload.attachments).toHaveLength(1);
    expect(payload.attachments?.[0].name).toBe('Nota');
  });

  it('priority/authorizer ausentes viram null', () => {
    const payload = buildRequestPurchasePayload(makeForm({ priority: null, authorizer_uuid: null }), { isEditing: false });
    expect(payload.priority).toBeNull();
    expect(payload.authorizer_uuid).toBeNull();
  });
});
