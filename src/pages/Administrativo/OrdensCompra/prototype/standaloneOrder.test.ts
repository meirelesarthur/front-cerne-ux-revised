// Regras da Ordem avulsa. 29/12/2026 (front oficial): a condição em texto e as parcelas automáticas saíram (a forma é
// do cadastro e as parcelas são da pessoa, obrigatórias quando há valor a pagar); por isso os casos de
// `buildInstallments`, `standaloneInstallments` e "paymentIncomplete" deram lugar aos de baixo e aos de
// `orderInstallments.test.ts`.
import { describe, expect, it } from 'vitest';

import {
  buildStandaloneOrderPayload,
  completeStandaloneItems,
  emptyStandaloneOrder,
  incompleteItemPosition,
  isBonusItem,
  isItemFilled,
  itemOperation,
  newStandaloneItem,
  nextStandaloneOrderStatus,
  repeatedItemPosition,
  STANDALONE_ORDER_STATUS,
  standaloneApprovalValue,
  type StandaloneOrderForm,
  standaloneOrderBonusTotal,
  standaloneOrderPayable,
  standaloneOrderTotal,
  validateStandaloneOrder,
} from './standaloneOrder';

const TODAY = '2026-12-29';
const always = () => true;
const installment = (value: number, due_date: string | null = '2027-01-28', payment_method: number | null = null) => ({
  due_date,
  value,
  payment_method,
});

const valid = (): StandaloneOrderForm => {
  const form = emptyStandaloneOrder(TODAY, 'f1');
  return {
    ...form,
    provider_uuid: 'p1',
    operation_uuid: 'op1',
    items: [{ ...newStandaloneItem(), description: 'Diesel S10 (L)', quantity: 1000, unit_price: 6.2 }, newStandaloneItem()],
    payment: { ...form.payment, payment_method: 1, rows: [installment(6200)] },
  };
};
const check = (form: StandaloneOrderForm, taxes = 0) => validateStandaloneOrder(form, always, taxes, TODAY);

describe('ordem de compra avulsa', () => {
  it('nasce com a fazenda ativa, a previsão de hoje, sem frete combinado e com uma parcela em branco', () => {
    const form = emptyStandaloneOrder(TODAY, 'f1');
    expect(form).toMatchObject({ farm_uuid: 'f1', delivery_forecast: TODAY, harvest_uuid: null });
    expect(form.delivery.freight_type).toBeNull();
    expect(form.payment.rows).toEqual([{ due_date: null, value: null }]);
  });

  it('pede fornecedor, fazenda, operação e ao menos um item, nessa ordem', () => {
    expect(check(emptyStandaloneOrder())).toBe('provider');
    expect(check({ ...valid(), farm_uuid: null })).toBe('farm');
    expect(check({ ...valid(), operation_uuid: null })).toBe('operation');
    expect(check({ ...valid(), items: [newStandaloneItem()] })).toBe('items');
  });

  it('item começado e incompleto bloqueia e diz qual; linha em branco é ignorada', () => {
    const form = valid();
    expect(check(form)).toBeNull();
    expect(incompleteItemPosition(form, always)).toBeNull();
    form.items[1] = { ...form.items[1], description: 'Óleo 15W40' };
    expect(check(form)).toBe('itemIncomplete');
    expect(incompleteItemPosition(form, always)).toBe(2);
    // Com uma linha só, mesmo em branco ela é a que falta.
    expect(incompleteItemPosition({ ...form, items: [newStandaloneItem()] }, always)).toBe(1);
    expect(isItemFilled(newStandaloneItem())).toBe(false);
    expect(isItemFilled(newStandaloneItem({ operation_uuid: 'op2' }))).toBe(true);
  });

  it('produto repetido com a mesma Operação bloqueia; com outra Operação passa', () => {
    const form = valid();
    form.items[1] = { ...form.items[1], description: ' diesel s10 (l)', quantity: 1, unit_price: 6 };
    form.payment.rows = [installment(6206)];
    expect(check(form)).toBe('duplicateItem');
    expect(repeatedItemPosition(form.items.map((i) => ({ description: i.description, operation_uuid: itemOperation(form, i) })))).toBe(2);
    form.items[1] = { ...form.items[1], operation_uuid: 'op2' };
    expect(check(form)).toBeNull();
  });

  it('envio só com as linhas completas, a forma do topo na parcela e a safra', () => {
    const form = { ...valid(), harvest_uuid: 'h1' };
    expect(standaloneOrderTotal(form)).toBeCloseTo(6200);
    expect(completeStandaloneItems(form)).toHaveLength(1);
    expect(buildStandaloneOrderPayload(form, always, 0, TODAY)).toEqual({
      provider_uuid: 'p1',
      farm_uuid: 'f1',
      operation_uuid: 'op1',
      delivery_forecast: TODAY,
      harvest_uuid: 'h1',
      // Onda 5: cada item leva a sua Operação (sem a dele, a da Ordem).
      items: [{ description: 'Diesel S10 (L)', quantity: 1000, unit_price: 6.2, operation_uuid: 'op1' }],
      delivery: null,
      payment: {
        payment_method: 1,
        installments: [{ seq: 1, due_date: '2027-01-28', value: 6200, payment_method: 1 }],
        expenses: { freight: 0, insurance: 0, other: 0 },
      },
    });
    expect(buildStandaloneOrderPayload({ ...form, delivery_forecast: '' }, always, 0, TODAY).delivery_forecast).toBeNull();
  });

  it('entrega vai quando algo foi preenchido (não só o destino)', () => {
    const form = valid();
    form.delivery = { freight_type: 'FOB', place: ' Retirada no balcão ', carrier: '', needs_unloading: true, note: '' };
    expect(buildStandaloneOrderPayload(form, always, 0, TODAY).delivery).toEqual({
      freight_type: 'FOB',
      place: 'Retirada no balcão',
      carrier: null,
      needs_unloading: true,
      note: null,
    });
    form.delivery = { freight_type: null, place: '', carrier: 'Rodolink', needs_unloading: false, note: '' };
    expect(buildStandaloneOrderPayload(form, always, 0, TODAY).delivery).toMatchObject({ freight_type: null, carrier: 'Rodolink' });
  });

  it('total a pagar = itens + despesas + IBS e CBS; as parcelas têm de fechar com ele', () => {
    const form = valid();
    form.payment = { ...form.payment, freight: 100, insurance: 20, other: 5 };
    expect(standaloneOrderPayable(form, always, 24.8)).toBe(6349.8);
    expect(check(form, 24.8)).toBe('installments');
    form.payment.rows = [installment(3000), installment(3349.8, '2027-02-27', 3)];
    expect(check(form, 24.8)).toBeNull();
    expect(buildStandaloneOrderPayload(form, always, 24.8, TODAY).payment.installments.map((row) => row.payment_method)).toEqual([1, 3]);
  });

  it('parcela sem vencimento ou antes da data da ordem bloqueia', () => {
    const form = valid();
    form.payment.rows = [installment(6200, null)];
    expect(check(form)).toBe('installments');
    form.payment.rows = [installment(6200, '2026-12-28')];
    expect(check(form)).toBe('installments');
  });

  it('não monta envio de formulário inválido', () => {
    expect(() => buildStandaloneOrderPayload(emptyStandaloneOrder())).toThrow();
  });
});

// Onda 5 (reunião de 01/12/2026): operação por item, compra + bonificação.
describe('ordem avulsa — compra e bonificação no mesmo produto', () => {
  const BONUS = 'op-bonus';
  const generatesFinancial = (uuid: string | null) => uuid !== BONUS;
  const withBonus = (): StandaloneOrderForm => {
    const form = valid();
    return {
      ...form,
      items: [
        { ...newStandaloneItem(), description: 'Adjuvante (galão 5 L)', quantity: 10, unit_price: 89 },
        newStandaloneItem({ description: 'Adjuvante (galão 5 L)', quantity: 2, unit_price: null, operation_uuid: BONUS }),
      ],
      payment: { ...form.payment, rows: [installment(890)] },
    };
  };

  it('a linha sem operação usa a da Ordem; a bonificação não pede valor unitário nem repete a compra', () => {
    const form = withBonus();
    expect(itemOperation(form, form.items[0])).toBe('op1');
    expect(isBonusItem(form, form.items[1], generatesFinancial)).toBe(true);
    expect(validateStandaloneOrder(form, generatesFinancial, 0, TODAY)).toBeNull();
    // Sem saber que é bonificação, a linha sem valor fica incompleta.
    expect(check(form)).toBe('itemIncomplete');
  });

  it('total financeiro e parcelas só com a compra; bonificação fica informativa', () => {
    const form = withBonus();
    form.items[1] = { ...form.items[1], unit_price: 89 };
    expect(standaloneOrderTotal(form, generatesFinancial)).toBe(890);
    expect(standaloneOrderBonusTotal(form, generatesFinancial)).toBe(178);
    const payload = buildStandaloneOrderPayload(form, generatesFinancial, 0, TODAY);
    expect(payload.items.map((i) => i.operation_uuid)).toEqual(['op1', BONUS]);
    expect(payload.payment.installments.map((p) => p.value)).toEqual([890]);
  });

  it('só bonificação: sem valor a pagar, sem parcelas', () => {
    const form = withBonus();
    form.items = [form.items[1]];
    expect(standaloneOrderPayable(form, generatesFinancial)).toBe(0);
    expect(validateStandaloneOrder(form, generatesFinancial, 0, TODAY)).toBeNull();
    expect(buildStandaloneOrderPayload(form, generatesFinancial, 0, TODAY).payment.installments).toEqual([]);
  });

  it('decisão do dono (02/12/2026): a alçada olha o total financeiro, sem bonificação nem despesas', () => {
    const form = withBonus();
    form.items[1] = { ...form.items[1], unit_price: 89 };
    form.payment = { ...form.payment, freight: 120, insurance: 30, other: 10 };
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

  it('sem alçada para o tipo, acima da maior alçada ou sem aprovador que possa começar na fazenda, não cria', () => {
    expect(nextStandaloneOrderStatus(null, { type: 'create', route: 'noRule' })).toBeNull();
    expect(nextStandaloneOrderStatus(null, { type: 'create', route: 'noApprover' })).toBeNull();
    expect(nextStandaloneOrderStatus(null, { type: 'create', route: 'aboveLimit' })).toBeNull();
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
