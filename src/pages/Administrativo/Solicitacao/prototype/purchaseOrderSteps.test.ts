import { describe, expect, it } from 'vitest';

import { orderSteps, profilePath, purchaseOrderSteps, quotationSteps } from './purchaseOrderSteps';

type Profile = 'simples' | 'padrao' | 'completo';
/** Só as etapas que o perfil tem (as puladas não aparecem na tela). */
const shown = (steps: { key: string; state: string }[]) =>
  steps.filter((s) => s.state !== 'skipped').map((s) => `${s.key}:${s.state}`);
const states = (status: number, profile?: Profile, at?: 'compra' | 'cotacao' | 'recebimento') =>
  shown(purchaseOrderSteps(status, profile, at));

describe('etapas do processo de compra', () => {
  it('cada perfil tem um caminho; todos têm Cotação e terminam na Ordem de compra (Onda 4)', () => {
    expect(profilePath('simples')).toEqual(['pedido', 'cotacao', 'compra']);
    expect(profilePath('padrao')).toEqual(['pedido', 'cotacao', 'aprovacao', 'compra']);
    expect(profilePath('completo')).toEqual(['pedido', 'cotacao', 'ciencia', 'aprovacao', 'compra']);
  });

  it('pedido novo: só a primeira etapa ativa', () => {
    expect(states(1)).toEqual(['pedido:current', 'cotacao:todo', 'aprovacao:todo', 'compra:todo']);
  });

  it('Completo: a ciência vem depois da cotação (dupla ciência)', () => {
    expect(states(4, 'completo').slice(0, 3)).toEqual(['pedido:done', 'cotacao:done', 'ciencia:current']);
  });

  it('sem Ciência no perfil, aguardando ciência conta como Aprovação', () => {
    expect(states(4, 'padrao')).toEqual(['pedido:done', 'cotacao:done', 'aprovacao:current', 'compra:todo']);
  });

  it('aguardando a compra: a Ordem de compra está em andamento', () => {
    expect(states(6).at(-1)).toBe('compra:current');
  });

  it('compra efetuada, recebida ou encerrada: a Solicitação concluiu', () => {
    expect(states(7).every((s) => s.endsWith(':done'))).toBe(true);
    expect(states(8).every((s) => s.endsWith(':done'))).toBe(true);
    expect(states(9).every((s) => s.endsWith(':done'))).toBe(true);
  });

  it('recusada para na aprovação', () => {
    expect(states(5).slice(2)).toEqual(['aprovacao:stopped', 'compra:todo']);
  });

  it('cancelada para na etapa informada; etapa da Ordem conta como Ordem de compra', () => {
    expect(states(10, 'padrao', 'cotacao').at(1)).toBe('cotacao:stopped');
    expect(states(10).at(-1)).toBe('compra:stopped');
    expect(states(10, 'padrao', 'recebimento').at(-1)).toBe('compra:stopped');
  });

  it('perfil Simples passa pela cotação automática', () => {
    expect(states(6, 'simples')).toEqual(['pedido:done', 'cotacao:done', 'compra:current']);
  });
});

describe('etapas da Cotação e da Ordem (Onda 4)', () => {
  it('cotação aberta ou em análise fica na Cotação', () => {
    expect(shown(quotationSteps('aberta'))).toEqual(['pedido:done', 'cotacao:current', 'aprovacao:todo', 'compra:todo']);
    expect(shown(quotationSteps('em_analise', 'completo'))[1]).toBe('cotacao:current');
  });

  it('cotação finalizada: as ordens saíram', () => {
    expect(shown(quotationSteps('finalizada', 'simples'))).toEqual(['pedido:done', 'cotacao:done', 'compra:done']);
  });

  it('cotação cancelada para na Cotação', () => {
    expect(shown(quotationSteps('cancelada'))[1]).toBe('cotacao:stopped');
  });

  it('aguardando aprovação fica na Aprovação (Onda 6)', () => {
    expect(shown(quotationSteps('aguardando_aprovacao'))).toEqual([
      'pedido:done',
      'cotacao:done',
      'aprovacao:current',
      'compra:todo',
    ]);
  });

  it('Completo: a Ciência é a etapa entre Cotação e Aprovação (fusão com Autorizadores, 02/12)', () => {
    expect(shown(quotationSteps('aguardando_ciencia', 'completo'))).toEqual([
      'pedido:done',
      'cotacao:done',
      'ciencia:current',
      'aprovacao:todo',
      'compra:todo',
    ]);
    // Depois da ciência: aprovação, com a ciência feita (não depende mais de quantos aprovaram).
    expect(shown(quotationSteps('aguardando_aprovacao', 'completo')).slice(2, 4)).toEqual([
      'ciencia:done',
      'aprovacao:current',
    ]);
  });

  it('Completo sem encarregado do solicitante: a Ciência some da linha', () => {
    expect(shown(quotationSteps('aguardando_aprovacao', 'completo', { scienceSkipped: true }))).toEqual([
      'pedido:done',
      'cotacao:done',
      'aprovacao:current',
      'compra:todo',
    ]);
    expect(shown(quotationSteps('finalizada', 'completo', { scienceSkipped: true }))).not.toContain('ciencia:done');
  });

  it('ordem: em andamento até receber; recebida conclui; cancelada para', () => {
    expect(shown(orderSteps(6)).at(-1)).toBe('compra:current');
    expect(shown(orderSteps(7)).at(-1)).toBe('compra:current');
    expect(shown(orderSteps(8)).at(-1)).toBe('compra:done');
    expect(shown(orderSteps(10)).at(-1)).toBe('compra:stopped');
  });
});
