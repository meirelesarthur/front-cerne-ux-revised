// FB-01 (D-13, ESP-21 alt. A) — regra pura dos 3 tipos de entrada de estoque.
import { describe, expect, it } from 'vitest';

import {
  STOCK_ENTRY_TYPES,
  creatableTypes,
  getTypeDef,
  openPathForRow,
  paramFromType,
  typeFromParam,
  visibleTypes,
} from './stockEntryTypes';

describe('openPathForRow (open: {kind, uuid} da API)', () => {
  it('o kind decide a rota e o open.uuid a chave', () => {
    expect(
      openPathForRow({
        type: 'with_invoice',
        uuid: 'linha',
        open: { kind: 'invoice', uuid: 'nota' },
      })
    ).toBe('/administrativo/doc-fiscal/nota/visualizar');
    expect(
      openPathForRow({
        type: 'without_invoice',
        uuid: 'linha',
        open: { kind: 'input_entry', uuid: 'insumo' },
      })
    ).toBe('/administrativo/entrada-insumos/insumo/detalhe');
    expect(
      openPathForRow({
        type: 'internal_return',
        uuid: 'linha',
        open: { kind: 'devolution', uuid: 'grupo' },
      })
    ).toBe('/administrativo/devolucao/grupo');
  });

  it('sem open, recua para o tipo e o uuid da linha', () => {
    expect(openPathForRow({ type: 'internal_return', uuid: 'linha', open: null })).toBe(
      '/administrativo/devolucao/linha'
    );
    expect(openPathForRow({ type: 'with_invoice', uuid: 'linha' })).toBe(
      '/administrativo/doc-fiscal/linha/visualizar'
    );
  });

  it('o kind vence o type quando divergem', () => {
    expect(
      openPathForRow({
        type: 'with_invoice',
        uuid: 'linha',
        open: { kind: 'devolution', uuid: 'x' },
      })
    ).toBe('/administrativo/devolucao/x');
  });
});

describe('stockEntryTypes', () => {
  it('mantém a ordem fixa: com nota, sem nota, devolução interna', () => {
    expect(STOCK_ENTRY_TYPES.map((def) => def.type)).toEqual([
      'with_invoice',
      'without_invoice',
      'internal_return',
    ]);
  });

  it('faz a ida e volta do parâmetro da URL', () => {
    expect(typeFromParam('com-nota')).toBe('with_invoice');
    expect(typeFromParam('sem-nota')).toBe('without_invoice');
    expect(typeFromParam('devolucao-interna')).toBe('internal_return');
    STOCK_ENTRY_TYPES.forEach((def) => {
      expect(typeFromParam(paramFromType(def.type))).toBe(def.type);
    });
  });

  it('parâmetro desconhecido, vazio ou ausente não escolhe nenhum tipo', () => {
    expect(typeFromParam('qualquer-coisa')).toBeNull();
    expect(typeFromParam('')).toBeNull();
    expect(typeFromParam(null)).toBeNull();
    expect(typeFromParam(undefined)).toBeNull();
  });

  it('filtra os tipos visíveis pela permissão de ver', () => {
    const can = (permission: string) => permission === 'input_entries_view';
    expect(visibleTypes(can).map((def) => def.type)).toEqual(['without_invoice']);
    expect(visibleTypes(() => false)).toEqual([]);
    expect(visibleTypes(() => true)).toHaveLength(3);
  });

  it('filtra os tipos criáveis pela permissão de criar (ver não basta)', () => {
    const can = (permission: string) =>
      permission === 'invoices_view' || permission === 'devolution_create';
    expect(creatableTypes(can).map((def) => def.type)).toEqual(['internal_return']);
  });

  it('usa as permissões de cada tipo', () => {
    expect(getTypeDef('with_invoice')).toMatchObject({
      viewPermission: 'invoices_view',
      createPermission: 'invoices_create',
    });
    expect(getTypeDef('without_invoice')).toMatchObject({
      viewPermission: 'input_entries_view',
      createPermission: 'input_entries_create',
    });
    expect(getTypeDef('internal_return')).toMatchObject({
      viewPermission: 'devolution_view',
      createPermission: 'devolution_create',
    });
  });

  it('mantém os caminhos das telas de lançamento', () => {
    expect(getTypeDef('with_invoice').createPath).toBe('/administrativo/doc-fiscal/novo');
    expect(getTypeDef('without_invoice').createPath).toBe('/administrativo/entrada-insumos/novo');
    expect(getTypeDef('internal_return').createPath).toBe('/administrativo/devolucao/novo');
    expect(getTypeDef('with_invoice').openPath('u1')).toBe(
      '/administrativo/doc-fiscal/u1/visualizar'
    );
    expect(getTypeDef('without_invoice').openPath('u2')).toBe(
      '/administrativo/entrada-insumos/u2/detalhe'
    );
    expect(getTypeDef('internal_return').openPath('u3')).toBe('/administrativo/devolucao/u3');
  });
});
