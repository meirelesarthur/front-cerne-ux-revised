// Simulador dos Tipos de operação com modelos do Padrão Cerne (decisão do dono de 04/12/2026; não portar): a história
// de demonstração (Padrão Cerne, Personalizado com modelo atualizado, cópia e Próprio), criar, editar, usar o modelo
// e excluir, com as recusas na mesma frase da tela (critério geral 11).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageFiscalOperations as PT } from '@/constants/languages/languagePtBr/languageFiscalOperations';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { fiscalOperationsDemoRoutes, resetFiscalOperationsDemo } from './fiscalOperationsDemo';

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = fiscalOperationsDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

interface TypeRow {
  uuid: string;
  name: string;
  origin: string;
  model_update_pending: boolean;
  can_delete: boolean;
  template: { uuid: string; version: number; name: string } | null;
  template_version: number | null;
  characteristics: Record<string, boolean>;
  purchase_use: string | null;
  description: string | null;
  number: number;
}

const list = (params: Record<string, unknown> = {}) =>
  call('get', '/prototype/operation-types', null, { per_page: 100, ...params }).body as TypeRow[];
const byName = (name: string) => list().find((t) => t.name === name) as TypeRow;
const SAVE = { reason: 'Ajuste da Santa Rita.', effective_from: undefined };

beforeEach(() => resetFiscalOperationsDemo());

describe('história de demonstração', () => {
  it('Padrão Cerne, Personalizado com modelo atualizado, cópia e Próprio', () => {
    expect(byName('Compra de insumos').origin).toBe('standard');
    const received = byName('Transferência recebida');
    expect(received.origin).toBe('customized');
    expect(received.model_update_pending).toBe(true);
    expect(received.template_version).toBe(1);
    expect(received.template?.version).toBe(2);
    expect(byName('Bonificação de sementes').origin).toBe('customized');
    expect(byName('Amostra grátis recebida').origin).toBe('own');
    expect(byName('Amostra grátis recebida').template).toBeNull();
  });

  it('o Padrão Cerne seguiu a versão nova sozinho e ficou no histórico', () => {
    const sent = byName('Transferência enviada');
    expect(sent.origin).toBe('standard');
    expect(sent.template_version).toBe(2);
    expect(sent.characteristics.is_goods_transfer).toBe(true);
    expect(demoChangesOf('operation_type', sent.uuid)[0]?.reason).toBe(PT.operationType.history.modelReason.replace('{version}', '2'));
  });

  it('filtra pela origem e pelos modelos atualizados', () => {
    expect(list({ origin: 'own' }).map((t) => t.name)).toEqual(['Amostra grátis recebida']);
    expect(list({ updates: '1' }).map((t) => t.name)).toEqual(['Transferência recebida']);
  });

  it('os modelos saem na versão atual', () => {
    const models = call('get', '/prototype/operation-types/models').body as { name: string; version: number }[];
    expect(models.find((m) => m.name === 'Transferência recebida')?.version).toBe(2);
  });
});

describe('editar, usar o modelo, criar e excluir', () => {
  it('editar o Padrão Cerne o torna Personalizado e grava no histórico', () => {
    const base = byName('Compra de insumos');
    const result = call('put', `/prototype/operation-types/${base.uuid}`, { description: 'Defensivos, fertilizantes, sementes e corretivos.', ...SAVE });
    expect((result.body as TypeRow).origin).toBe('customized');
    expect(demoChangesOf('operation_type', base.uuid)[0]?.changes.map((c) => c.field)).toEqual(['description', 'origin']);
  });

  it('editar sem motivo é recusado com a frase da tela', () => {
    const base = byName('Compra de insumos');
    const result = call('put', `/prototype/operation-types/${base.uuid}`, { description: 'Outra.' });
    expect(result.status).toBe(422);
    expect(byName('Compra de insumos').origin).toBe('standard');
  });

  it('"Usar o modelo" traz a versão nova, mantém a descrição e tira o aviso', () => {
    const received = byName('Transferência recebida');
    const result = call('post', `/prototype/operation-types/${received.uuid}/use-model`, SAVE).body as TypeRow;
    expect(result.characteristics.is_goods_transfer).toBe(true);
    expect(result.description).toBe(received.description);
    expect(result.model_update_pending).toBe(false);
    expect(result.template_version).toBe(2);
  });

  it('cria em branco (Próprio) e por cópia (Personalizado); nome repetido é recusado', () => {
    const blank = call('post', '/prototype/operation-types', {
      name: 'Frete de grãos',
      purchase_use: 'frete',
      moves_stock: false,
      characteristics: { is_kit: false },
    });
    expect(blank.status).toBe(201);
    expect((blank.body as TypeRow).origin).toBe('own');
    // Uso "Frete" liga a característica Frete (como a API grava); o número segue o último.
    expect((blank.body as TypeRow).characteristics.is_freight).toBe(true);
    expect((blank.body as TypeRow).number).toBeGreaterThan(27);

    const models = call('get', '/prototype/operation-types/models').body as { uuid: string; name: string }[];
    const bonus = models.find((m) => m.name === 'Bonificação recebida') as { uuid: string };
    const copy = call('post', '/prototype/operation-types', { template_uuid: bonus.uuid, name: 'Bonificação de defensivos' });
    expect((copy.body as TypeRow).origin).toBe('customized');
    expect((copy.body as TypeRow).template?.uuid).toBe(bonus.uuid);

    const repeated = call('post', '/prototype/operation-types', { template_uuid: bonus.uuid, name: 'bonificacao recebida' });
    expect(repeated.status).toBe(422);
    expect(repeated.errors).toEqual({ name: [PT.operationType.errors.nameDuplicate] });
  });

  it('exclui só o criado pela empresa e sem uso', () => {
    const own = byName('Amostra grátis recebida');
    expect(own.can_delete).toBe(true);
    expect(call('delete', `/prototype/operation-types/${own.uuid}`).status).toBe(204);
    const base = byName('Compra de insumos');
    const refused = call('delete', `/prototype/operation-types/${base.uuid}`);
    expect(refused.status).toBe(409);
  });
});

describe('ajustes fiscais de 18–21/12/2026', () => {
  it('o Tipo não traz direção, produto ou serviço, tipos de produto nem gera financeiro', () => {
    const row = byName('Compra de imobilizado') as unknown as Record<string, unknown>;
    expect(row).not.toHaveProperty('direction');
    expect(row).not.toHaveProperty('item_kind');
    expect(row).not.toHaveProperty('accepted_product_types');
    expect(row).not.toHaveProperty('generates_financial');
    expect((row as unknown as TypeRow).characteristics.is_fixed_asset).toBe(true);
  });

  it('relacionados: lista, inclui com motivo de 3 caracteres, recusa repetido e o próprio, exclui com motivo e grava no histórico', () => {
    const insumos = byName('Compra de insumos');
    const path = `/prototype/operation-types/${insumos.uuid}/related-types`;
    expect((call('get', path).body as unknown[]).length).toBe(2);
    const revenda = byName('Compra para revenda');
    expect(call('post', path, { related_operation_type_uuid: revenda.uuid, reason: 'ab' }).status).toBe(422);
    expect(call('post', path, { related_operation_type_uuid: insumos.uuid, reason: 'Ele mesmo' }).errors).toEqual({
      related_operation_type_uuid: [PT.operationType.related.errors.self],
    });
    const added = call('post', path, { related_operation_type_uuid: revenda.uuid, reason: 'Mesma nota do fornecedor.' });
    expect(added.status).toBe(201);
    expect(call('post', path, { related_operation_type_uuid: revenda.uuid, reason: 'De novo.' }).errors).toEqual({
      related_operation_type_uuid: [PT.operationType.related.errors.duplicate],
    });
    const relation = added.body as { uuid: string };
    expect(call('delete', `${path}/${relation.uuid}`, { reason: 'x' }).status).toBe(422);
    expect(call('delete', `${path}/${relation.uuid}`, { reason: 'Não vale mais.' }).status).toBe(204);
    const fields = demoChangesOf('operation_type', insumos.uuid).flatMap((entry) => entry.changes.map((c) => c.field));
    expect(fields).toEqual(expect.arrayContaining(['related_added', 'related_removed']));
  });
});
