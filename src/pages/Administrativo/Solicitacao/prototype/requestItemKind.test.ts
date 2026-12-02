import { describe, expect, it } from 'vitest';

import { itemKindOfType, itemKindTypeOptions, LEGACY_TYPE_OF_KIND, REQUEST_ITEM_KINDS } from './requestItemKind';

describe('produto ou serviço da Solicitação (01/12/2026)', () => {
  it('são duas escolhas e cada uma grava um tipo legado', () => {
    expect(REQUEST_ITEM_KINDS).toEqual(['produto', 'servico']);
    expect(LEGACY_TYPE_OF_KIND).toEqual({ produto: 'P', servico: 'S' });
  });

  it('tipos legados de produto', () => {
    for (const type of ['P', 'U', 'F']) expect(itemKindOfType(type)).toBe('produto');
  });

  it('tipos legados de serviço', () => {
    for (const type of ['S', 'D', 'C', 'E', 'M']) expect(itemKindOfType(type)).toBe('servico');
  });

  it('Reembolso, Adiantamento, Despesa fixa, vazio e desconhecido não são nenhum dos dois', () => {
    for (const type of ['R', 'A', 'B', 'Z', '', null, undefined]) expect(itemKindOfType(type)).toBeNull();
  });

  it('a escolha volta a mesma pela leitura', () => {
    for (const kind of REQUEST_ITEM_KINDS) expect(itemKindOfType(LEGACY_TYPE_OF_KIND[kind])).toBe(kind);
  });

  it('filtro de Tipo das listas: só Produto (P) e Serviço (S) — Onda 4', () => {
    expect(itemKindTypeOptions({ produto: 'Produto', servico: 'Serviço' })).toEqual([
      { label: 'Produto', value: 'P' },
      { label: 'Serviço', value: 'S' },
    ]);
  });
});
