// 29/12/2026 (front oficial): as linhas seguem a Operação. Saíram os casos dos 11 tipos antigos, do CPF da Diária e do
// anexo obrigatório em F/E/U, porque essas regras deixaram de existir.
import { describe, expect, it } from 'vitest';

import type { RequestItemFormRow } from '@/@types/v2/RequestPurchases';

import {
  canRemoveItem,
  countAttachmentsWithFile,
  dropEmptyAttachmentRows,
  emptyItemRow,
  followOperation,
  isAttachmentRowIncomplete,
  isItemRowFilled,
  isItemRowIncomplete,
  rowActionFor,
  withInitialAttachmentRow,
} from './itemRowGuards';

const line = (overrides: Partial<RequestItemFormRow> = {}): RequestItemFormRow => ({
  ...emptyItemRow('produto'),
  ...overrides,
});

describe('itemRowGuards: itens pela Operação', () => {
  it('serviço nasce com quantidade 1; produto e "ambos", sem quantidade', () => {
    expect(emptyItemRow('servico').quantity).toBe(1);
    expect(emptyItemRow('produto').quantity).toBeNull();
    expect(emptyItemRow('ambos').quantity).toBeNull();
    expect(emptyItemRow(null).quantity).toBeNull();
  });

  it('linha incompleta: faltam quantidade ou descrição; o produto não conta', () => {
    expect(isItemRowIncomplete('produto', { quantity: 2, description: 'Parafuso' })).toBe(false);
    expect(isItemRowIncomplete('servico', { quantity: 2, description: '' })).toBe(true);
    expect(isItemRowIncomplete('ambos', { quantity: null, description: 'x' })).toBe(true);
  });

  it('sem Operação, a linha é considerada incompleta (bloqueia adicionar)', () => {
    expect(isItemRowIncomplete(null, { quantity: 1, description: 'x' })).toBe(true);
  });

  it('o último item nunca some: vira "Limpar" quando preenchido', () => {
    expect(canRemoveItem(1)).toBe(false);
    expect(canRemoveItem(2)).toBe(true);
    expect(rowActionFor(1, false)).toBe('none');
    expect(rowActionFor(1, true)).toBe('clear');
    expect(rowActionFor(2, false)).toBe('remove');
  });

  it('a quantidade 1 do serviço não conta como linha preenchida', () => {
    expect(isItemRowFilled('servico', emptyItemRow('servico'))).toBe(false);
    expect(isItemRowFilled('servico', line({ quantity: 2 }))).toBe(true);
    expect(isItemRowFilled('produto', line({ observation: 'Entregar no galpão' }))).toBe(true);
  });
});

describe('followOperation: trocar a Operação de Dados Gerais', () => {
  it('linha vazia recomeça no formato novo', () => {
    expect(followOperation([emptyItemRow('produto')], 'servico')[0].quantity).toBe(1);
    expect(followOperation([emptyItemRow('servico')], 'produto')[0].quantity).toBeNull();
    expect(followOperation([], 'servico')).toHaveLength(1);
  });

  it('o que foi digitado fica; sem quantidade, o serviço ganha 1', () => {
    const [row] = followOperation([line({ description: 'Roço' })], 'servico');
    expect(row).toMatchObject({ description: 'Roço', quantity: 1 });
  });

  it('linha com Operação própria não muda', () => {
    const own = line({ operation: { label: 'Frete', value: 'op-frete', item_kind: 'servico' }, quantity: null });
    expect(followOperation([own], 'servico')[0]).toBe(own);
  });
});

describe('itemRowGuards: anexos (opcionais)', () => {
  it('anexo incompleto: sem descrição ou sem arquivo (gravado dispensa arquivo novo)', () => {
    const file = new File(['x'], 'a.pdf');
    expect(isAttachmentRowIncomplete({ name: 'Nota', file })).toBe(false);
    expect(isAttachmentRowIncomplete({ name: 'Nota', attachment_uuid: 'u-1' })).toBe(false);
    expect(isAttachmentRowIncomplete({ name: '', file })).toBe(true);
    expect(isAttachmentRowIncomplete({ name: 'Nota' })).toBe(true);
  });

  it('a aba abre com uma linha vazia, que não conta nem vai no envio', () => {
    const rows = withInitialAttachmentRow([]);
    expect(rows).toHaveLength(1);
    expect(countAttachmentsWithFile(rows)).toBe(0);
    expect(dropEmptyAttachmentRows(rows)).toEqual([]);
  });

  it('descarta só as linhas de anexo totalmente vazias', () => {
    const rows = [
      { attachment_uuid: null, name: '', file: null },
      { attachment_uuid: 'u-1', name: 'Nota', file: null },
      { attachment_uuid: null, name: 'Sem arquivo', file: null },
    ];
    expect(dropEmptyAttachmentRows(rows)).toHaveLength(2);
  });
});
