import { describe, expect, it } from 'vitest';

import {
  buildInstallments,
  buildStandaloneOrderPayload,
  editInstallment,
  emptyStandaloneOrder,
  isBonusItem,
  itemOperation,
  newStandaloneItem,
  nextStandaloneOrderStatus,
  STANDALONE_ORDER_STATUS,
  standaloneApprovalValue,
  type StandaloneOrderForm,
  standaloneInstallments,
  standaloneInstallmentsCheck,
  standaloneOrderBonusTotal,
  standaloneOrderTotal,
  validateStandaloneOrder,
} from './standaloneOrder';

const valid = (): StandaloneOrderForm => ({
  ...emptyStandaloneOrder(),
  provider_uuid: 'p1',
  farm_uuid: 'f1',
  operation_uuid: 'op1',
  delivery_forecast: '2026-12-01',
  items: [
    { ...newStandaloneItem(), description: 'Diesel S10 (L)', quantity: 1000, unit_price: 6.2 },
    newStandaloneItem(),
  ],
});

describe('ordem de compra avulsa', () => {
  it('pede fornecedor, fazenda, operação e ao menos um item, nessa ordem', () => {
    expect(validateStandaloneOrder(emptyStandaloneOrder())).toBe('provider');
    expect(validateStandaloneOrder({ ...valid(), farm_uuid: null })).toBe('farm');
    expect(validateStandaloneOrder({ ...valid(), operation_uuid: null })).toBe('operation');
    expect(validateStandaloneOrder({ ...valid(), items: [newStandaloneItem()] })).toBe('items');
  });

  it('item começado e incompleto bloqueia; linha em branco é ignorada', () => {
    const form = valid();
    expect(validateStandaloneOrder(form)).toBeNull();
    form.items[1] = { ...form.items[1], description: 'Óleo 15W40' };
    expect(validateStandaloneOrder(form)).toBe('itemIncomplete');
  });

  it('total e envio só com as linhas completas; previsão opcional; sem marcação (01/12)', () => {
    const form = valid();
    expect(standaloneOrderTotal(form)).toBeCloseTo(6200);
    expect(buildStandaloneOrderPayload(form)).toEqual({
      provider_uuid: 'p1',
      farm_uuid: 'f1',
      operation_uuid: 'op1',
      delivery_forecast: '2026-12-01',
      // Onda 5: cada item leva a sua Operação (sem a dele, a da Ordem).
      items: [{ description: 'Diesel S10 (L)', quantity: 1000, unit_price: 6.2, operation_uuid: 'op1' }],
      delivery: null,
      payment: null,
    });
    expect(buildStandaloneOrderPayload({ ...valid(), delivery_forecast: '' }).delivery_forecast).toBeNull();
  });

  it('sem local de entrega e sem condição, entrega e pagamento vão vazios', () => {
    const payload = buildStandaloneOrderPayload(valid());
    expect(payload.delivery).toBeNull();
    expect(payload.payment).toBeNull();
  });

  it('entrega vai quando tem o local', () => {
    const form = valid();
    form.delivery = { freight_type: 'FOB', place: ' Retirada no balcão ', carrier: '', needs_unloading: true, note: '' };
    expect(buildStandaloneOrderPayload(form).delivery).toEqual({
      freight_type: 'FOB',
      place: 'Retirada no balcão',
      carrier: null,
      needs_unloading: true,
      note: null,
    });
  });

  it('condição de pagamento pede nº de parcelas e 1º vencimento', () => {
    const form = valid();
    form.payment = { ...form.payment, condition: '30/60', installments: 2, first_due: '' };
    expect(validateStandaloneOrder(form)).toBe('paymentIncomplete');
  });

  it('parcelas iguais sobre itens + despesas; a última absorve o arredondamento', () => {
    const form = valid();
    form.payment = { condition: '30/60/90', installments: 3, first_due: '2026-12-26', interval_days: 30, freight: 100, insurance: null, other: null };
    const payment = buildStandaloneOrderPayload(form).payment!;
    expect(payment.expenses).toEqual({ freight: 100, insurance: 0, other: 0 });
    expect(payment.installments.map((p) => p.due_date)).toEqual(['2026-12-26', '2027-01-25', '2027-02-24']);
    expect(payment.installments.map((p) => p.value)).toEqual([2100, 2100, 2100]);
    expect(buildInstallments(100, 3, '2026-12-01', 30).map((p) => p.value)).toEqual([33.33, 33.33, 33.34]);
  });

  it('não monta envio de formulário inválido', () => {
    expect(() => buildStandaloneOrderPayload(emptyStandaloneOrder())).toThrow();
  });
});

// Onda 5 (reunião de 01/12/2026): operação por item, compra + bonificação e parcelas em tabela.
describe('ordem avulsa — compra e bonificação no mesmo produto', () => {
  const BONUS = 'op-bonus';
  const generatesFinancial = (uuid: string | null) => uuid !== BONUS;
  const withBonus = (): StandaloneOrderForm => ({
    ...valid(),
    items: [
      { ...newStandaloneItem(), description: 'Adjuvante (galão 5 L)', quantity: 10, unit_price: 89 },
      newStandaloneItem({ description: 'Adjuvante (galão 5 L)', quantity: 2, unit_price: null, operation_uuid: BONUS }),
    ],
  });

  it('a linha sem operação usa a da Ordem; a bonificação não pede valor unitário', () => {
    const form = withBonus();
    expect(itemOperation(form, form.items[0])).toBe('op1');
    expect(isBonusItem(form, form.items[1], generatesFinancial)).toBe(true);
    expect(validateStandaloneOrder(form, generatesFinancial)).toBeNull();
    // Sem saber que é bonificação, a linha sem valor fica incompleta.
    expect(validateStandaloneOrder(form)).toBe('itemIncomplete');
  });

  it('total financeiro e parcelas só com a compra; bonificação fica informativa', () => {
    const form = withBonus();
    form.items[1] = { ...form.items[1], unit_price: 89 };
    expect(standaloneOrderTotal(form, generatesFinancial)).toBe(890);
    expect(standaloneOrderBonusTotal(form, generatesFinancial)).toBe(178);
    form.payment = { ...form.payment, condition: '30/60', installments: 2, first_due: '2026-12-30', interval_days: 30 };
    const payload = buildStandaloneOrderPayload(form, generatesFinancial);
    expect(payload.items.map((i) => i.operation_uuid)).toEqual(['op1', BONUS]);
    expect(payload.payment!.installments.map((p) => p.value)).toEqual([445, 445]);
  });

  it('decisão do dono (02/12/2026): a alçada olha o total financeiro, sem bonificação nem despesas', () => {
    const form = withBonus();
    form.items[1] = { ...form.items[1], unit_price: 89 };
    form.payment = { ...form.payment, condition: '30 dias', freight: 120, insurance: 30, other: 10 };
    expect(standaloneApprovalValue(form, generatesFinancial)).toBe(890);
  });
});

// Decisão do dono (02/12/2026): avulsa acima da aprovação automática passa pela alçada.
describe('ordem avulsa — situação na aprovação pela alçada', () => {
  const { awaitingApproval, rejected, active } = STANDALONE_ORDER_STATUS;

  it('ao criar: direto (Simples ou aprovação automática) nasce ativa; acima, aguardando aprovação', () => {
    expect(nextStandaloneOrderStatus(null, { type: 'create', route: 'direct' })).toBe(active);
    expect(nextStandaloneOrderStatus(null, { type: 'create', route: 'auto' })).toBe(active);
    expect(nextStandaloneOrderStatus(null, { type: 'create', route: 'approval' })).toBe(awaitingApproval);
  });

  it('sem alçada para o tipo ou sem aprovador que possa começar na fazenda, não cria', () => {
    expect(nextStandaloneOrderStatus(null, { type: 'create', route: 'noRule' })).toBeNull();
    expect(nextStandaloneOrderStatus(null, { type: 'create', route: 'noApprover' })).toBeNull();
    // Criar só vale para a Ordem que ainda não existe.
    expect(nextStandaloneOrderStatus(active, { type: 'create', route: 'auto' })).toBeNull();
  });

  it('aprovar: fica aguardando até o número necessário; completa, vira ativa (aguardando a compra)', () => {
    expect(nextStandaloneOrderStatus(awaitingApproval, { type: 'approve', complete: false })).toBe(awaitingApproval);
    expect(nextStandaloneOrderStatus(awaitingApproval, { type: 'approve', complete: true })).toBe(active);
  });

  it('recusar encerra (recusada, não volta); fora da aprovação, aprovar e recusar não valem', () => {
    expect(nextStandaloneOrderStatus(awaitingApproval, { type: 'reject' })).toBe(rejected);
    expect(nextStandaloneOrderStatus(active, { type: 'approve', complete: true })).toBeNull();
    expect(nextStandaloneOrderStatus(active, { type: 'reject' })).toBeNull();
    expect(nextStandaloneOrderStatus(rejected, { type: 'approve', complete: true })).toBeNull();
  });

  it('os números são os da Solicitação por baixo: 3, 5 e 6', () => {
    expect(STANDALONE_ORDER_STATUS).toEqual({ awaitingApproval: 3, rejected: 5, active: 6 });
  });
});

describe('ordem avulsa — parcelas em tabela (Onda 5)', () => {
  const withPayment = (): StandaloneOrderForm => ({
    ...valid(),
    payment: { condition: '30/60/90', installments: 3, first_due: '2026-12-26', interval_days: 30, freight: null, insurance: null, other: null, rows: null },
  });

  it('nascem iguais e acompanham o total enquanto não forem ajustadas', () => {
    const form = withPayment();
    expect(standaloneInstallments(form).map((p) => p.value)).toEqual([2066.66, 2066.66, 2066.68]);
    expect(standaloneInstallmentsCheck(form).diff).toBe(0);
  });

  it('ajuste que mantém a soma confere e vai no envio', () => {
    const form = withPayment();
    let rows = editInstallment(standaloneInstallments(form), 1, { value: 3000, due_date: '2026-12-20' });
    rows = editInstallment(rows, 2, { value: 1600 });
    rows = editInstallment(rows, 3, { value: 1600 });
    form.payment = { ...form.payment, rows };
    expect(validateStandaloneOrder(form)).toBeNull();
    expect(buildStandaloneOrderPayload(form).payment!.installments.map((p) => [p.due_date, p.value])).toEqual([
      ['2026-12-20', 3000],
      ['2027-01-25', 1600],
      ['2027-02-24', 1600],
    ]);
  });

  it('soma diferente do total ou parcela sem vencimento/valor bloqueia', () => {
    const form = withPayment();
    form.payment = { ...form.payment, rows: editInstallment(standaloneInstallments(form), 1, { value: 100 }) };
    expect(standaloneInstallmentsCheck(form).diff).toBeGreaterThan(0);
    expect(validateStandaloneOrder(form)).toBe('installmentsMismatch');
    form.payment = { ...form.payment, rows: editInstallment(standaloneInstallments(form), 2, { due_date: '' }) };
    expect(validateStandaloneOrder(form)).toBe('installmentIncomplete');
  });
});
