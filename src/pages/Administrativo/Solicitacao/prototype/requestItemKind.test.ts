import { describe, expect, it } from 'vitest';

import {
  itemKindOfType,
  itemKindTypeOptions,
  LEGACY_TYPE_OF_KIND,
  prototypeInitialRequestType,
  REQUEST_ITEM_KINDS,
  requestTypeLabel,
} from './requestItemKind';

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

  it('coluna Tipo das listas: Produto/Serviço com o protótipo; o rótulo da API sem ele — Onda 5', () => {
    const names = { produto: 'Produto', servico: 'Serviço' };
    expect(requestTypeLabel('U', 'Emergencial', names, true)).toBe('Produto');
    expect(requestTypeLabel('M', 'Manutenção', names, true)).toBe('Serviço');
    expect(requestTypeLabel('U', 'Emergencial', names, false)).toBe('Emergencial');
    expect(requestTypeLabel('Z', null, names, true)).toBe('');
  });

  it('decisão do dono (02/12/2026): Reembolso, Adiantamento e Despesa fixa saem de vez com o protótipo', () => {
    const names = { produto: 'Produto', servico: 'Serviço' };
    // Sem leitura própria (~~mostrava "Reembolso", só leitura~~).
    for (const [type, label] of [['R', 'Reembolso'], ['A', 'Adiantamento'], ['B', 'Despesas Fixas']]) {
      expect(requestTypeLabel(type, label, names, true)).toBe('');
      // Sem o protótipo, a produção segue com o rótulo da API.
      expect(requestTypeLabel(type, label, names, false)).toBe(label);
    }
    // `?tipo=`: só produto ou serviço; R, A e B são ignorados (o formulário nasce vazio).
    for (const type of ['R', 'A', 'B']) expect(prototypeInitialRequestType(type)).toBeNull();
    for (const type of ['P', 'S', 'U', 'M']) expect(prototypeInitialRequestType(type)).toBe(type);
    expect(prototypeInitialRequestType(null)).toBeNull();
  });
});
