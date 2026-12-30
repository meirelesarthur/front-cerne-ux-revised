import { describe, expect, it } from 'vitest';

import {
  buildDirectQuotationPayload,
  canCancelQuotation,
  canFinishQuotation,
  countQuotationFilters,
  countQuotationViews,
  type DirectQuotationForm,
  filterQuotations,
  legacyRequestStatusOf,
  type QuotationListRow,
  quotationRowActions,
  quotationStatusColor,
  quotationStatusOf,
  validateDirectQuotation,
} from './quotationEntityRules';

// Decisão do dono (02/12/2026, objeto único): a lista é da etapa Cotação, com o código do objeto (o mesmo
// da Solicitação); a finalizada já andou para a Ordem. ~~COT-0001…COT-0009~~.
const base: QuotationListRow = {
  code: '0013',
  status: 'em_analise',
  description: 'Semente de soja — talhões 4 a 9',
  origin: { code: '0013' },
  farm: { description: 'Fazenda Santa Rita' },
  operation: { name: 'Compra de sementes' },
  buyer: { name: 'Carlos Menezes' },
};

const rows: QuotationListRow[] = [
  base,
  {
    ...base,
    code: '0023',
    status: 'aberta',
    description: 'Lubrificantes e graxa',
    origin: null,
    farm: { description: 'Fazenda Boa Vista' },
    operation: { name: 'Compra de combustíveis e lubrificantes' },
  },
  { ...base, code: '0014', status: 'cancelada', description: 'Diesel S10', origin: { code: '0014' } },
];

describe('cotação (entidade própria)', () => {
  it('situação: Em análise quando alguém responde; Finalizada e Cancelada ficam', () => {
    expect(quotationStatusOf('aberta', 0)).toBe('aberta');
    expect(quotationStatusOf('aberta', 2)).toBe('em_analise');
    expect(quotationStatusOf('finalizada', 0)).toBe('finalizada');
    expect(quotationStatusOf('cancelada', 3)).toBe('cancelada');
  });

  it('finaliza só aberta e com resposta', () => {
    expect(canFinishQuotation({ status: 'em_analise', answered: 1 })).toBe(true);
    expect(canFinishQuotation({ status: 'aberta', answered: 0 })).toBe(false);
    expect(canFinishQuotation({ status: 'finalizada', answered: 4 })).toBe(false);
    expect(canFinishQuotation({ status: 'cancelada', answered: 4 })).toBe(false);
  });

  it('situação no formato da Solicitação, para a aba de cotações', () => {
    expect(legacyRequestStatusOf('aberta')).toBe(2);
    expect(legacyRequestStatusOf('em_analise')).toBe(2);
    expect(legacyRequestStatusOf('finalizada')).toBe(9);
    expect(legacyRequestStatusOf('cancelada')).toBe(10);
  });

  it('cor por situação (tokens, nunca hex)', () => {
    expect(quotationStatusColor('finalizada')).toBe('green.700');
    expect(quotationStatusColor('aberta')).toBe('orange.600');
    expect(quotationStatusColor('em_analise')).toBe('blue.600');
  });

  // 29/12/2026 (front oficial): "Para eu aprovar" e a finalizada que ainda tem item sem fornecedor.
  it('"Para eu aprovar" mostra só o que a pessoa logada pode decidir agora', () => {
    const waiting: QuotationListRow = { ...base, code: '0024', status: 'aguardando_aprovacao', deciders: ['u1'] };
    const codes = (userUuid?: string) =>
      filterQuotations([...rows, waiting], { view: 'aprovar', origin: 'todas', search: '', userUuid }).map((r) => r.code);
    expect(codes('u1')).toEqual(['0024']);
    expect(codes('u2')).toEqual([]);
    expect(codes()).toEqual([]);
  });

  it('a finalizada com item pendente (ou proposta dele em aprovação) conta como em andamento', () => {
    const done: QuotationListRow = { ...base, code: '0025', status: 'finalizada' };
    const inProgress = (row: QuotationListRow) => countQuotationViews([row]).andamento;
    expect(inProgress(done)).toBe(0);
    expect(inProgress({ ...done, uncovered_items_count: 2 })).toBe(1);
    expect(inProgress({ ...done, open_approval_rounds_count: 1 })).toBe(1);
  });

  it('ações da linha: finalizar com resposta, pendentes só quando dá, cancelar só a não finalizada', () => {
    const can = { requote: true, close_pending_items: true };
    expect(quotationRowActions({ status: 'aberta', answered: 0 })).toEqual(['view', 'cancel']);
    expect(quotationRowActions({ status: 'em_analise', answered: 2 })).toEqual(['view', 'finish', 'cancel']);
    expect(quotationRowActions({ status: 'aguardando_aprovacao', answered: 2 })).toEqual(['view', 'cancel']);
    expect(quotationRowActions({ status: 'finalizada', answered: 2, can })).toEqual(['view', 'requote', 'closePending']);
    expect(quotationRowActions({ status: 'cancelada', answered: 2 })).toEqual(['view']);
  });

  it('filtra por fazenda, operação, comprador e período', () => {
    const list: QuotationListRow[] = [
      { ...base, farm: { uuid: 'f1', description: 'A' }, operation: { uuid: 'o1', name: 'X' }, buyer: { uuid: 'b1', name: 'C' }, date: '2026-12-01' },
      { ...base, code: '0023', farm: { uuid: 'f2', description: 'B' }, operation: null, buyer: null, date: '2026-12-10' },
    ];
    const codes = (filters: Parameters<typeof filterQuotations>[1]['filters']) =>
      filterQuotations(list, { view: 'todas', origin: 'todas', search: '', filters }).map((r) => r.code);
    expect(codes({ farm: 'f2' })).toEqual(['0023']);
    expect(codes({ operation: 'o1' })).toEqual(['0013']);
    expect(codes({ buyer: 'b1' })).toEqual(['0013']);
    expect(codes({ from: '2026-12-02' })).toEqual(['0023']);
    expect(codes({ to: '2026-12-02' })).toEqual(['0013']);
    expect(countQuotationFilters({ farm: 'f1', from: '', to: undefined })).toBe(1);
  });

  it('filtra por visão e origem (02/12/2026: Em andamento, Canceladas e Todas)', () => {
    const codes = (view: 'andamento' | 'canceladas' | 'todas', origin: 'todas' | 'solicitacao' | 'direta') =>
      filterQuotations(rows, { view, origin, search: '' }).map((r) => r.code);
    expect(codes('andamento', 'todas')).toEqual(['0013', '0023']);
    expect(codes('canceladas', 'todas')).toEqual(['0014']);
    expect(codes('todas', 'direta')).toEqual(['0023']);
    expect(codes('todas', 'solicitacao')).toEqual(['0013', '0014']);
  });

  it('busca por código, descrição, solicitação, fazenda, operação ou comprador', () => {
    const find = (search: string) => filterQuotations(rows, { view: 'todas', origin: 'todas', search }).map((r) => r.code);
    expect(find('0013')).toEqual(['0013']);
    expect(find('lubrificantes')).toEqual(['0023']);
    expect(find('boa vista')).toEqual(['0023']);
    expect(find('carlos')).toHaveLength(3);
  });

  it('conta as visões', () => {
    expect(countQuotationViews(rows)).toEqual({ todas: 3, andamento: 2, aprovar: 0, canceladas: 1 });
  });
});

describe('cotação direta (sem solicitação)', () => {
  const form: DirectQuotationForm = {
    description: '  Lubrificantes  ',
    operation_uuid: 'op1',
    deadline: '2027-01-10',
    provider_uuids: ['p1', 'p2'],
    payment_method: null,
    items: [
      { key: 'a', description: 'Óleo 15W-40', quantity: 12 },
      { key: 'b', description: '', quantity: null },
    ],
  };

  // 29/12/2026 (front oficial): saiu a fazenda (vale a ativa); descrição e prazo passaram a ser obrigatórios.
  it('pede descrição, operação, prazo, fornecedor e um item completo, nessa ordem', () => {
    expect(validateDirectQuotation({ ...form, description: ' ' })).toBe('description');
    expect(validateDirectQuotation({ ...form, operation_uuid: null })).toBe('operation');
    expect(validateDirectQuotation({ ...form, deadline: '' })).toBe('deadline');
    expect(validateDirectQuotation({ ...form, provider_uuids: [] })).toBe('suppliers');
    expect(validateDirectQuotation({ ...form, items: [{ key: 'b', description: 'x', quantity: 0 }] })).toBe('items');
    expect(validateDirectQuotation(form)).toBeNull();
  });

  it('envia só os itens completos', () => {
    expect(buildDirectQuotationPayload(form)).toEqual({
      description: 'Lubrificantes',
      operation_uuid: 'op1',
      deadline: '2027-01-10',
      provider_uuids: ['p1', 'p2'],
      items: [{ description: 'Óleo 15W-40', quantity: 12 }],
    });
  });

  it('perfil Simples: sem prazo nem convidados; o item com fornecedor pede preço', () => {
    const simple: DirectQuotationForm = { ...form, deadline: '', provider_uuids: [], payment_method: 3 };
    const withItem = (patch: object): DirectQuotationForm => ({ ...simple, items: [{ ...form.items[0], ...patch }] });
    expect(validateDirectQuotation(simple, true)).toBeNull();
    expect(validateDirectQuotation(withItem({ provider_uuid: 'p1', unit_price: 0 }), true)).toBe('price');
    expect(validateDirectQuotation(withItem({ provider_uuid: 'p1', unit_price: 10 }), true)).toBeNull();
    expect(buildDirectQuotationPayload(withItem({ provider_uuid: 'p1', unit_price: 10 }), true)).toEqual({
      description: 'Lubrificantes',
      operation_uuid: 'op1',
      deadline: null,
      provider_uuids: [],
      payment_method: 3,
      items: [{ description: 'Óleo 15W-40', quantity: 12, provider_uuid: 'p1', unit_price: 10 }],
    });
  });
});

describe('cancelar cotação (Onda 5, sobra da Onda 4)', () => {
  it('só enquanto não finalizada nem cancelada', () => {
    expect(canCancelQuotation({ status: 'aberta' })).toBe(true);
    expect(canCancelQuotation({ status: 'em_analise' })).toBe(true);
    expect(canCancelQuotation({ status: 'finalizada' })).toBe(false);
    expect(canCancelQuotation({ status: 'cancelada' })).toBe(false);
  });
});

describe('aguardando aprovação e mínimo de cotações (Onda 6)', () => {
  it('a situação gravada fica e conta como em andamento', () => {
    expect(quotationStatusOf('aguardando_aprovacao', 3)).toBe('aguardando_aprovacao');
    expect(canCancelQuotation({ status: 'aguardando_aprovacao' })).toBe(true);
    expect(filterQuotations([{ ...base, status: 'aguardando_aprovacao' }], { view: 'andamento', origin: 'todas', search: '' })).toHaveLength(1);
    expect(legacyRequestStatusOf('aguardando_aprovacao')).toBe(3);
    expect(quotationStatusColor('aguardando_aprovacao')).toBe('purple.600');
  });

  it('não finaliza de novo enquanto aguarda a aprovação', () => {
    expect(canFinishQuotation({ status: 'aguardando_aprovacao', answered: 4 })).toBe(false);
  });

  it('só finaliza com o mínimo de cotações respondidas da faixa', () => {
    expect(canFinishQuotation({ status: 'em_analise', answered: 2, required_quotes: 3 })).toBe(false);
    expect(canFinishQuotation({ status: 'em_analise', answered: 3, required_quotes: 3 })).toBe(true);
    expect(canFinishQuotation({ status: 'em_analise', answered: 1, required_quotes: 0 })).toBe(true);
  });
});

describe('aguardando ciência (fusão com Autorizadores, 02/12)', () => {
  it('a situação gravada fica, conta como em andamento e pode ser cancelada', () => {
    expect(quotationStatusOf('aguardando_ciencia', 4)).toBe('aguardando_ciencia');
    expect(canCancelQuotation({ status: 'aguardando_ciencia' })).toBe(true);
    expect(filterQuotations([{ ...base, status: 'aguardando_ciencia' }], { view: 'andamento', origin: 'todas', search: '' })).toHaveLength(1);
    expect(legacyRequestStatusOf('aguardando_ciencia')).toBe(4);
    expect(quotationStatusColor('aguardando_ciencia')).toBe('teal.600');
  });

  it('não finaliza de novo enquanto aguarda a ciência', () => {
    expect(canFinishQuotation({ status: 'aguardando_ciencia', answered: 4 })).toBe(false);
  });
});
