import { describe, expect, it } from 'vitest';

import {
  itemKindOfType,
  LEGACY_TYPE_OF_KIND,
  legacyTypeOfOperationKind,
  operationMatchesType,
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

  // ~~Filtro de Tipo das listas com só Produto (P) e Serviço (S) — Onda 4~~: desde 02/12/2026 o filtro é
  // pela Operação.

  it('decisão do dono (02/12/2026): a Operação dá o tipo legado — produto → P, serviço → S, ambos → P', () => {
    expect(legacyTypeOfOperationKind('produto')).toBe('P');
    expect(legacyTypeOfOperationKind('servico')).toBe('S');
    expect(legacyTypeOfOperationKind('ambos')).toBe('P');
    expect(legacyTypeOfOperationKind(null)).toBeNull();
    expect(legacyTypeOfOperationKind(undefined)).toBeNull();
  });

  it('atalho legado `?tipo=`: restringe as Operações ao mesmo produto ou serviço', () => {
    // Sem atalho: todas.
    for (const kind of ['produto', 'servico', 'ambos'] as const) expect(operationMatchesType(kind, null)).toBe(true);
    // ?tipo=S (e os tipos legados de serviço): só as de serviço.
    expect(operationMatchesType('servico', 'S')).toBe(true);
    expect(operationMatchesType('servico', 'M')).toBe(true);
    expect(operationMatchesType('produto', 'S')).toBe(false);
    expect(operationMatchesType('ambos', 'S')).toBe(false);
    // ?tipo=P: as de produto e as "ambos" (que gravam P).
    expect(operationMatchesType('produto', 'P')).toBe(true);
    expect(operationMatchesType('ambos', 'U')).toBe(true);
    expect(operationMatchesType('servico', 'P')).toBe(false);
    // Tipo fora de produto/serviço (R, A, B): ignorado, como o atalho.
    expect(operationMatchesType('servico', 'R')).toBe(true);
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
