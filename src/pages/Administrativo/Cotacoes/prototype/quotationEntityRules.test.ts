import { describe, expect, it } from 'vitest';

import {
  buildDirectQuotationPayload,
  canCancelQuotation,
  canFinishQuotation,
  countQuotationViews,
  type DirectQuotationForm,
  filterQuotations,
  legacyRequestStatusOf,
  type QuotationListRow,
  quotationStatusColor,
  quotationStatusOf,
  validateDirectQuotation,
} from './quotationEntityRules';

const base: QuotationListRow = {
  code: 'COT-0002',
  status: 'em_analise',
  description: 'Semente de soja — talhões 4 a 9',
  origin: { code: '0013' },
  farm: { description: 'Fazenda Santa Rita' },
  operation: { name: 'Compra de sementes' },
  buyer: { name: 'Carlos Menezes' },
};

const rows: QuotationListRow[] = [
  base,
  { ...base, code: 'COT-0001', status: 'finalizada', origin: { code: '0012' } },
  {
    ...base,
    code: 'COT-0004',
    status: 'aberta',
    description: 'Lubrificantes e graxa',
    origin: null,
    farm: { description: 'Fazenda Boa Vista' },
    operation: { name: 'Compra de combustíveis e lubrificantes' },
  },
  { ...base, code: 'COT-0009', status: 'cancelada' },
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

  it('filtra por visão e origem', () => {
    const codes = (view: 'andamento' | 'finalizadas' | 'todas', origin: 'todas' | 'solicitacao' | 'direta') =>
      filterQuotations(rows, { view, origin, search: '' }).map((r) => r.code);
    expect(codes('andamento', 'todas')).toEqual(['COT-0002', 'COT-0004']);
    expect(codes('finalizadas', 'todas')).toEqual(['COT-0001']);
    expect(codes('todas', 'direta')).toEqual(['COT-0004']);
    expect(codes('todas', 'solicitacao')).toEqual(['COT-0002', 'COT-0001', 'COT-0009']);
  });

  it('busca por código, descrição, solicitação, fazenda, operação ou comprador', () => {
    const find = (search: string) => filterQuotations(rows, { view: 'todas', origin: 'todas', search }).map((r) => r.code);
    expect(find('0012')).toEqual(['COT-0001']);
    expect(find('lubrificantes')).toEqual(['COT-0004']);
    expect(find('boa vista')).toEqual(['COT-0004']);
    expect(find('carlos')).toHaveLength(4);
  });

  it('conta as visões', () => {
    expect(countQuotationViews(rows)).toEqual({ andamento: 2, finalizadas: 1, todas: 4 });
  });
});

describe('cotação direta (sem solicitação)', () => {
  const form: DirectQuotationForm = {
    description: '  Lubrificantes  ',
    farm_uuid: 'f1',
    operation_uuid: 'op1',
    deadline: '',
    provider_uuids: ['p1', 'p2'],
    items: [
      { key: 'a', description: 'Óleo 15W-40', quantity: 12 },
      { key: 'b', description: '', quantity: null },
    ],
  };

  it('pede fazenda, operação, fornecedor e um item completo, nessa ordem', () => {
    expect(validateDirectQuotation({ ...form, farm_uuid: null })).toBe('farm');
    expect(validateDirectQuotation({ ...form, operation_uuid: null })).toBe('operation');
    expect(validateDirectQuotation({ ...form, provider_uuids: [] })).toBe('suppliers');
    expect(validateDirectQuotation({ ...form, items: [{ key: 'b', description: 'x', quantity: 0 }] })).toBe('items');
    expect(validateDirectQuotation(form)).toBeNull();
  });

  it('envia só os itens completos e o prazo vazio como null', () => {
    expect(buildDirectQuotationPayload(form)).toEqual({
      description: 'Lubrificantes',
      farm_uuid: 'f1',
      operation_uuid: 'op1',
      deadline: null,
      provider_uuids: ['p1', 'p2'],
      items: [{ description: 'Óleo 15W-40', quantity: 12 }],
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
