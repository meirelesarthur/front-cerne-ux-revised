// src/validations/schemas/RequestPurchases/request-purchase-schema.test.ts
// -----------------------------------------------------------------------------
// 29/12/2026 (front oficial): o tipo da Solicitação virou a OPERAÇÃO. Os casos da
// matriz pelos 11 tipos antigos (valor em F/E, descrição do serviço em B/C, os cinco
// campos da Diária e anexo obrigatório em F/E/U) saíram porque a regra deixou de
// existir; entraram os da Operação, por item, com o produto obrigatório ao salvar.
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import { ITEM_OBSERVATION_MAX, requestPurchaseSchema } from './request-purchase-schema';

const languageGB = languagePtBr.BR;
const messages = languageGB.requestPurchases.requestPurchase.form.validation;
const schema = requestPurchaseSchema(languageGB);

const PRODUTO = { label: 'Compra de insumos', value: 'op-produto', item_kind: 'produto' as const };
const SERVICO = { label: 'Serviço de terceiros', value: 'op-servico', item_kind: 'servico' as const };
const AMBOS = { label: 'Uso e consumo', value: 'op-ambos', item_kind: 'ambos' as const };
const product = { label: 'Ureia', value: 'uuid-produto' };

const form = (overrides: Record<string, unknown> = {}) => ({
  operation: SERVICO,
  request_date: '2026-08-06',
  justification: 'Justificativa de teste',
  description: 'Descrição de teste',
  items: [{ quantity: 1, description: 'Serviço' }],
  attachments: [],
  ...overrides,
});

const passes = (payload: unknown, target = schema) =>
  expect(target.validate(payload, { abortEarly: false })).resolves.toBeTruthy();
const rejects = (payload: unknown, path: string, message?: string, target = schema) =>
  expect(target.validate(payload, { abortEarly: false })).rejects.toMatchObject({
    inner: expect.arrayContaining([expect.objectContaining(message ? { path, message } : { path })]),
  });

describe('requestPurchaseSchema — itens pela Operação (29/12/2026, front oficial)', () => {
  it('Operação de Dados Gerais é obrigatória', async () => {
    await rejects(form({ operation: null }), 'operation', messages.operationRequired);
  });

  it('Operação de produto exige o produto ao salvar', async () => {
    const items = [{ quantity: 3, description: 'Ureia' }];
    await rejects(form({ operation: PRODUTO, items }), 'items[0].product_uuid', messages.itemProductRequired);
    await passes(form({ operation: PRODUTO, items: [{ ...items[0], product_uuid: product }] }));
  });

  it('em "produto ou serviço" e em serviço o produto é opcional', async () => {
    await passes(form({ operation: AMBOS }));
    await passes(form({ operation: SERVICO }));
  });

  it('a Operação do item vence a da solicitação, nos dois sentidos', async () => {
    const items = [{ quantity: 1, description: 'Linha' }];
    await rejects(form({ items: [{ ...items[0], operation: PRODUTO }] }), 'items[0].product_uuid');
    await passes(form({ operation: PRODUTO, items: [{ ...items[0], operation: SERVICO }] }));
  });

  it('quantidade e descrição são obrigatórias em qualquer Operação', async () => {
    const items = [{ quantity: null, description: '' }];
    for (const operation of [PRODUTO, SERVICO, AMBOS]) {
      await rejects(form({ operation, items }), 'items[0].quantity', messages.itemQuantityRequired);
      await rejects(form({ operation, items }), 'items[0].description', messages.itemDescriptionRequired);
    }
  });

  it('quantidade zero e acima do limite têm mensagem própria', async () => {
    const withQuantity = (quantity: number) => form({ items: [{ quantity, description: 'Serviço' }] });
    await rejects(withQuantity(0), 'items[0].quantity', messages.itemQuantityPositive);
    await rejects(withQuantity(100000000), 'items[0].quantity', messages.itemQuantityMax);
    await passes(withQuantity(0.0001));
  });

  it('descrição com mais de 60 caracteres reprova só no formato de produto', async () => {
    const items = [{ quantity: 1, description: 'x'.repeat(61), product_uuid: product }];
    await rejects(form({ operation: PRODUTO, items }), 'items[0].description', messages.itemDescriptionMaxLength);
    await passes(form({ operation: SERVICO, items }));
  });

  it('observação do item respeita o limite da API', async () => {
    const items = [{ quantity: 1, description: 'Serviço', observation: 'x'.repeat(ITEM_OBSERVATION_MAX + 1) }];
    await rejects(form({ items }), 'items[0].observation', messages.itemObservationMaxLength);
  });

  it('sem nenhum item reprova', async () => {
    await rejects(form({ items: [] }), 'items', messages.itemsMinOne);
  });
});

describe('requestPurchaseSchema — anexos, encarregado e cabeçalho', () => {
  it('anexo é opcional; com arquivo novo, a descrição é obrigatória', async () => {
    const file = new File(['x'], 'a.pdf');
    await passes(form({ operation: AMBOS, attachments: [{ attachment_uuid: null, name: '', file: null }] }));
    await rejects(
      form({ attachments: [{ attachment_uuid: null, name: '', file }] }),
      'attachments[0].name',
      messages.attachmentNameRequiredWithFile
    );
  });

  it('observação do cabeçalho com mais de 800 caracteres reprova', async () => {
    await rejects(form({ observation: 'x'.repeat(801) }), 'observation');
  });

  it('Encarregado: obrigatório só quando a API informa requires_authorizer', async () => {
    const strict = requestPurchaseSchema(languageGB, { requiresAuthorizer: true });
    await passes(form({ authorizer_uuid: null }));
    await rejects(form({ authorizer_uuid: null }), 'authorizer_uuid', messages.authorizerRequired, strict);
    await passes(form({ authorizer_uuid: { label: 'Chefe', value: 'uuid-chefe' } }), strict);
  });

  // A safra voltou ao formulário (29/12/2026, front oficial); parent_uuid e nfe seguem fora (UT-000743).
  it('safra é opcional; o esquema não declara parent_uuid nem nfe', async () => {
    await passes(form({ harvest_uuid: null }));
    await passes(form({ harvest_uuid: 'safra-1' }));
    const fields = Object.keys(schema.fields);
    expect(fields).toContain('harvest_uuid');
    expect(fields).not.toContain('parent_uuid');
    expect(fields).not.toContain('nfe');
  });
});
