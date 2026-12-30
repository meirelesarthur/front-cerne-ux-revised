// @vitest-environment jsdom
// Formulário do Pedido (front oficial UT-001229 e DEC-534; 29/12/2026):
//   - Operação do cabeçalho e do item no payload (`null` no item = a do cabeçalho);
//   - 422 em `items`: aviso na seção de itens, sem navegar; o título da mistura só quando é produto e serviço;
//   - pedido com foto fiscal e mudança fiscal pede o motivo; pedido antigo sem foto edita como antes;
//   - rodapé com "Tributos (informativo)" sem mudar o total.
// Schema e `useRequest` reais; os editores são trocados por botões.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languagePtBr } from '@/constants/languages/languagePtBr';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    languageInUse: 'BR',
    languageGB: languagePtBr.BR,
    updateLanguageGB: vi.fn(),
  }),
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { username: 'dev' } }) }));
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, canAny: () => true, canAll: () => true }),
}));
const toasterMock = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
  create: vi.fn(),
}));
vi.mock('@/components/ui/toaster', () => ({ toaster: toasterMock }));

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

const services = vi.hoisted(() => ({
  getOrder: vi.fn(),
  updateOrder: vi.fn(),
  createOrder: vi.fn(),
  getNextOrderCode: vi.fn(),
  listOrderClientOptions: vi.fn(),
}));
vi.mock('@/services/v2/Orders/order-service', () => services);
const budgetServices = vi.hoisted(() => ({ getBudgetDefaults: vi.fn() }));
vi.mock('@/services/v2/Budgets/budget-service', () => budgetServices);

vi.mock('@/components/Form/SelectAsyncPaginate', () => ({ SelectAsyncPaginate: () => null }));
vi.mock('@/components/DateInput', () => ({ DateInput: () => null }));
vi.mock('@/components/Form/MoneyInput', () => ({ MoneyInput: () => null }));
vi.mock('./dialogs/InlineClientModal', () => ({ InlineClientModal: () => null }));
vi.mock('./OrderPaymentsEditor', () => ({ OrderPaymentsEditor: () => null }));
vi.mock('@/components/Sales/SalesOperationSelect', () => ({
  SalesOperationSelect: (props: any) => (
    <span data-testid={`op-${props.name}`}>{props.value?.label ?? ''}</span>
  ),
}));
vi.mock('./OrderItemsEditor', async () => {
  const rhf = await vi.importActual<typeof import('react-hook-form')>('react-hook-form');
  return {
    OrderItemsEditor: (props: any) => {
      const { field: op } = rhf.useController({
        control: props.control,
        name: 'items.0.operation',
      });
      const { field: qty } = rhf.useController({
        control: props.control,
        name: 'items.0.quantity',
      });
      return (
        <div>
          <button
            type="button"
            data-testid="item-op"
            onClick={() => op.onChange({ label: '590901 - SERVIÇO', value: SERVICE_OP.uuid })}
          >
            op
          </button>
          <button type="button" data-testid="item-qty" onClick={() => qty.onChange(3)}>
            qty
          </button>
          {props.mixedItemsError && (
            <p data-testid="mixed" data-mixed-groups={String(!!props.mixedGroups)}>
              {props.mixedItemsError}
            </p>
          )}
        </div>
      );
    },
  };
});
vi.mock('./OrderItemRow', () => ({ createEmptyOrderItem: () => ({}) }));
vi.mock('@/components/ButtonSaveAndNext', () => ({
  ButtonSaveAndNext: (props: any) => (
    <button
      type="button"
      data-testid="save"
      onClick={(e) => {
        Promise.resolve(props.onClick?.(e)).catch(() => undefined);
      }}
    >
      save
    </button>
  ),
}));

const HEADER_OP = vi.hoisted(() => ({
  uuid: '019f62a6-aaaa-7023-8abc-0123456789ab',
  code: 510201,
  description: 'VENDA',
}));
const SERVICE_OP = vi.hoisted(() => ({ uuid: '019f62a6-bbbb-7023-8abc-0123456789ab' }));

import CreateOrUpdateOrder, { readOrderMixedItemsError } from './CreateOrUpdateOrder';

const F = languagePtBr.BR.orders.order.fiscal;
const UUID = '019f62a6-1111-7023-8abc-0123456789ab';
const TAX_SHEET = {
  version: 1,
  reason: null,
  calculated_at: '2027-02-01T10:00:00Z',
  origin: null,
};

function buildOrder(over: Record<string, unknown> = {}) {
  return {
    uuid: UUID,
    code: 'PED-1',
    date: '2027-02-01',
    status: { value: 1, label: 'Em aberto', color: 'gray' },
    client: { uuid: '019f62a6-2222-7023-8abc-0123456789ab', info: 'Cliente' },
    user: { uuid: 'u', name: 'Pessoa de teste' },
    budget: null,
    subtotal: 1000,
    freight: 0,
    discount: 0,
    total: 1000,
    amount: 0,
    note: 'nota antiga',
    payment_method: { value: '01', label: 'Dinheiro' },
    installments: 1,
    interval: 0,
    due_date: '2027-02-10',
    installment_details: null,
    operation: HEADER_OP,
    taxes_total: 105,
    taxes_calculated_at: '2027-02-01T10:00:00Z',
    items_group: { value: 'produto', label: 'Produtos' },
    items: [
      {
        uuid: '019f62a6-3333-7023-8abc-0123456789ab',
        product: {
          uuid: '019f62a6-4444-7023-8abc-0123456789ab',
          description: 'Produto',
          measurement: 'UN',
        },
        quantity: 1,
        price: 1000,
        discount: 0,
        total: 1000,
        operation: HEADER_OP,
        taxes: null,
        tax_sheet: null,
      },
    ],
    created_at: '2027-02-01T10:00:00Z',
    updated_at: '2027-02-01T10:00:00Z',
    ...over,
  };
}

function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ChakraProvider value={system}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/operacional/pedidos/novo" element={<CreateOrUpdateOrder />} />
            <Route path="/operacional/pedidos/:uuid" element={<CreateOrUpdateOrder />} />
          </Routes>
        </MemoryRouter>
      </ChakraProvider>
    </QueryClientProvider>
  );
}
const renderEdit = () => renderAt(`/operacional/pedidos/${UUID}`);

const refuse = (items: string[]) =>
  Object.assign(new Error('x'), {
    isAxiosError: true,
    response: { status: 422, data: { message: 'Dados inválidos.', errors: { items } } },
  });

async function saveChangingNote() {
  const note = await screen.findByDisplayValue('nota antiga');
  fireEvent.change(note, { target: { value: 'nota nova' } });
  fireEvent.click(screen.getByTestId('save'));
}

beforeEach(() => {
  vi.clearAllMocks();
  services.getNextOrderCode.mockResolvedValue({ success: true, data: { code: 'PED-9' } });
  budgetServices.getBudgetDefaults.mockResolvedValue({ success: true, data: { operation: null } });
});
afterEach(() => cleanup());

describe('Operação e motivo no Pedido', () => {
  it('no pedido novo, a Operação do cabeçalho vem do parâmetro da empresa', async () => {
    budgetServices.getBudgetDefaults.mockResolvedValue({
      success: true,
      data: { operation: HEADER_OP },
    });
    renderAt('/operacional/pedidos/novo');
    await waitFor(() =>
      expect(screen.getByTestId('op-operation').textContent).toBe('510201 - VENDA')
    );
  });

  it('com foto fiscal, trocar a Operação do item pede o motivo e manda os dois', async () => {
    const withSheet = buildOrder({ items: [{ ...buildOrder().items[0], tax_sheet: TAX_SHEET }] });
    services.getOrder.mockResolvedValue({ success: true, data: withSheet });
    services.updateOrder.mockResolvedValue({ success: true, data: withSheet });
    renderEdit();
    await screen.findByDisplayValue('nota antiga');
    expect(screen.getByTestId('op-operation').textContent).toBe('510201 - VENDA');

    fireEvent.click(screen.getByTestId('item-op'));
    await screen.findByTestId('order-tax-reason');
    // Sem o motivo, não salva.
    fireEvent.click(screen.getByTestId('save'));
    await screen.findByText(F.taxReasonRequired);
    expect(services.updateOrder).not.toHaveBeenCalled();

    fireEvent.change(document.querySelector('textarea[name="tax_reason"]')!, {
      target: { value: 'Operação de serviço' },
    });
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(services.updateOrder).toHaveBeenCalledTimes(1));
    const [, payload] = services.updateOrder.mock.calls[0];
    expect(payload.operation_uuid).toBe(HEADER_OP.uuid);
    expect(payload.items[0].operation_uuid).toBe(SERVICE_OP.uuid);
    expect(payload.tax_reason).toBe('Operação de serviço');
  });

  it('pedido antigo sem foto fiscal: a mudança fiscal não pede motivo', async () => {
    services.getOrder.mockResolvedValue({ success: true, data: buildOrder() });
    services.updateOrder.mockResolvedValue({ success: true, data: buildOrder() });
    renderEdit();
    await screen.findByDisplayValue('nota antiga');
    fireEvent.click(screen.getByTestId('item-qty'));
    expect(screen.queryByTestId('order-tax-reason')).toBeNull();
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(services.updateOrder).toHaveBeenCalledTimes(1));
    expect('tax_reason' in services.updateOrder.mock.calls[0][1]).toBe(false);
  });

  it('sem mudança fiscal, o item com a Operação do cabeçalho vai como null', async () => {
    services.getOrder.mockResolvedValue({ success: true, data: buildOrder() });
    services.updateOrder.mockResolvedValue({ success: true, data: buildOrder() });
    renderEdit();
    await saveChangingNote();
    await waitFor(() => expect(services.updateOrder).toHaveBeenCalledTimes(1));
    expect(services.updateOrder.mock.calls[0][1].items[0].operation_uuid).toBeNull();
  });
});

describe('recusa em `items`', () => {
  it('produto e serviço juntos: aviso na seção de itens, sem navegar', async () => {
    services.getOrder.mockResolvedValue({ success: true, data: buildOrder() });
    services.updateOrder.mockRejectedValue(
      refuse(['O pedido não pode misturar produtos e serviços: faça um pedido para cada grupo.'])
    );
    renderEdit();
    await saveChangingNote();
    const mixed = await screen.findByTestId('mixed');
    expect(mixed.getAttribute('data-mixed-groups')).toBe('true');
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('reconhece a mistura pelo código ou pela frase; outro erro não é mistura', () => {
    const read = (data: unknown) =>
      readOrderMixedItemsError({ isAxiosError: true, response: { status: 422, data } });
    expect(read({ code: 'order.items_mixed_groups', errors: { items: ['Mistura.'] } })).toEqual({
      message: 'Mistura.',
      mixedGroups: true,
    });
    expect(read({ errors: { items: ['Informe ao menos um item.'] } })).toEqual({
      message: 'Informe ao menos um item.',
      mixedGroups: false,
    });
    expect(readOrderMixedItemsError(new Error('x'))).toBeNull();
  });
});

describe('tributos no rodapé', () => {
  it('mostra o total de tributos gravado', async () => {
    services.getOrder.mockResolvedValue({ success: true, data: buildOrder() });
    renderEdit();
    await screen.findByDisplayValue('nota antiga');
    const taxes = screen.getByTestId('order-footer-taxes').textContent ?? '';
    expect(taxes).toContain(F.taxesInformative);
    expect(taxes).toMatch(/105,00/);
  });

  it('nunca calculados: "Não calculado", e não R$ 0,00', async () => {
    services.getOrder.mockResolvedValue({
      success: true,
      data: buildOrder({ taxes_total: 0, taxes_calculated_at: null }),
    });
    renderEdit();
    await screen.findByDisplayValue('nota antiga');
    const taxes = screen.getByTestId('order-footer-taxes').textContent ?? '';
    expect(taxes).toContain(F.taxesNotCalculated);
    expect(taxes).not.toMatch(/0,00/);
  });
});
