// @vitest-environment jsdom
// Detalhe do Pedido (29/12/2026): valores nulos da API não quebram a tela; Operação, grupo, "Detalhar impostos" e
// tributos informativos aparecem, e o total não muda.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import { getOrder } from '@/services/v2/Orders/order-service';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    languageInUse: 'BR',
    languageGB: languagePtBr.BR,
    updateLanguageGB: vi.fn(),
  }),
}));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ can: () => false }) }));
vi.mock('@/services/v2/Orders/order-service', () => ({
  getOrder: vi.fn(),
  getOrderReportBlob: vi.fn(),
}));

import OrderDetalhe from './OrderDetalhe';

const ORDER_UUID = '11111111-1111-4111-8111-111111111111';
const OPERATION = { uuid: 'op1', code: 510201, description: 'VENDA' };

const order = (over: object = {}) => ({
  uuid: ORDER_UUID,
  code: 'PED-000827',
  date: '2026-10-01',
  due_date: null,
  status: { value: 1, label: 'Em aberto', color: 'gray' },
  client: { uuid: 'c1', name: 'Cliente' },
  user: { uuid: 'u1', name: 'Pessoa de teste' },
  budget: { uuid: 'b1' },
  subtotal: 100,
  freight: 0,
  discount: 0,
  total: 100,
  amount: 0,
  installments: 1,
  items: [
    {
      uuid: 'i1',
      product: { description: 'Produto', measurement: 'UN' },
      quantity: null,
      price: 100,
      discount: null,
      total: 100,
    },
  ],
  installment_details: {
    has_input: true,
    input_date: null,
    input_value: null,
    qtt_installments: 1,
    first_installment: null,
    installment_interval: null,
    fiscal_document: false,
    installments: [
      { date_installment: null, value_installment: null },
      { date_installment: '2026-11-01', value_installment: 50 },
    ],
  },
  created_at: '2026-10-01T10:00:00Z',
  updated_at: null,
  ...over,
});

function renderDetail(data: object) {
  vi.mocked(getOrder).mockResolvedValue({ data } as never);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ChakraProvider value={system}>
        <MemoryRouter initialEntries={[`/operacional/pedidos/${ORDER_UUID}/detalhe`]}>
          <Routes>
            <Route path="/operacional/pedidos/:uuid/detalhe" element={<OrderDetalhe />} />
          </Routes>
        </MemoryRouter>
      </ChakraProvider>
    </QueryClientProvider>
  );
}

describe('OrderDetalhe', () => {
  afterEach(() => cleanup());

  it('abre com quantidade, data e valor de parcela nulos', async () => {
    renderDetail(order());
    expect((await screen.findAllByText('Produto')).length).toBeGreaterThan(0);
    expect(screen.queryByTestId('order-detail-taxes-total')).toBeNull();
  });

  it('mostra Operação, grupo, "Detalhar impostos" e os tributos informativos', async () => {
    renderDetail(
      order({
        operation: OPERATION,
        items_group: { value: 'produto', label: 'Produtos' },
        taxes_total: 10.5,
        taxes_calculated_at: '2026-10-01T10:00:00Z',
      })
    );
    expect((await screen.findByTestId('order-detail-items-group')).textContent).toBe('Produtos');
    expect(screen.getByText('510201 - VENDA')).toBeTruthy();
    expect(screen.getByTestId('order-detail-taxes-section')).toBeTruthy();
    expect(screen.getByTestId('order-detail-taxes-total').textContent).toMatch(/10,50/);
  });

  it('tributos nunca calculados mostram "Não calculado"', async () => {
    renderDetail(order({ taxes_total: 0, taxes_calculated_at: null }));
    expect((await screen.findByTestId('order-detail-taxes-total')).textContent).toContain(
      languagePtBr.BR.orders.order.fiscal.taxesNotCalculated
    );
  });
});
