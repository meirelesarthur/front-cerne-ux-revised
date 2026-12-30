// @vitest-environment jsdom
// Saldo de entrega futura (29/12/2026, como no front oficial): 10 notas por página, a busca volta à primeira página, e
// a remessa estornada aparece riscada com a data.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languageFutureDelivery as T } from '@/constants/languages/languagePtBr/languageFutureDelivery';

import type { FutureDeliveryDetail, FutureDeliveryList } from '@/pages/Fiscal/prototype/futureDeliveryService';

import FutureDeliveryPage from './FutureDeliveryPage';

const { listMock } = vi.hoisted(() => ({ listMock: vi.fn() }));

vi.mock('@/hooks/useLanguage', async () => {
  const { languages } = await import('@/constants/languages');
  return { useLanguage: () => ({ languageGB: languages.BR }) };
});
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock('@/services/api', () => ({ default: { V2: { get: vi.fn(), post: vi.fn() } } }));
vi.mock('@/pages/Fiscal/NfeEmitidas/prototype/nfeView', async (original) => ({
  ...(await original<typeof import('@/pages/Fiscal/NfeEmitidas/prototype/nfeView')>()),
  useNfeAuthor: () => ({ name: 'Helena Prado' }),
}));
vi.mock('@/pages/Fiscal/prototype/futureDeliveryService', async (original) => ({
  ...(await original<typeof import('@/pages/Fiscal/prototype/futureDeliveryService')>()),
  listFutureDeliveries: listMock,
}));

const delivery = (n: number, patch: Partial<FutureDeliveryDetail> = {}): FutureDeliveryDetail => ({
  uuid: `fd-${n}`,
  label: `NF-e ${1000 + n}`,
  document_uuid: `doc-${n}`,
  supplier: { uuid: 's1', name: 'AgroVale', document: '00.000.000/0001-01' },
  farm: null,
  issued_at: '2026-10-05',
  harvest: 'Safra 2026/2027',
  value: 100,
  status: 'open',
  items: [{ key: 'i1', product: 'Soja', unit: 'SC', purchased: 100, received: 0 }],
  shipments: [],
  concluded_at: null,
  closed: null,
  ...patch,
});

const listOf = (deliveries: FutureDeliveryDetail[]): FutureDeliveryList => ({
  deliveries,
  suppliers: [],
  pending: [],
  counts: { open: deliveries.length, concluded: 0, closed: 0, all: deliveries.length },
  filters: { suppliers: [], products: [], harvests: [] },
});

const show = () =>
  render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <FutureDeliveryPage />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );

const cards = () => screen.queryAllByText(/^NF-e 10\d\d · AgroVale$/).length;
const pageText = (page: number, pages: number) => T.pagination.page.replace('{page}', String(page)).replace('{pages}', String(pages));

describe('FutureDeliveryPage', () => {
  beforeEach(() => listMock.mockReset());
  afterEach(cleanup);

  it('mostra 10 notas por página; a busca volta à primeira', async () => {
    listMock.mockResolvedValue(listOf(Array.from({ length: 12 }, (_, index) => delivery(index + 1))));
    show();
    await screen.findByText(pageText(1, 2));
    expect(cards()).toBe(10);
    expect((screen.getByRole('button', { name: T.pagination.previous }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: T.pagination.next }));
    await screen.findByText(pageText(2, 2));
    expect(cards()).toBe(2);
    expect((screen.getByRole('button', { name: T.pagination.next }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByPlaceholderText(T.searchPlaceholder), { target: { value: 'NF-e 10' } });
    await screen.findByText(pageText(1, 2));
    // Dez fichas completas em jsdom passam dos 5 s padrão com a máquina ocupada.
  }, 30000);

  it('até 10 notas não mostra a paginação; a remessa estornada fica riscada com a data', async () => {
    const lines = [{ item_key: 'i1', product: 'Soja', unit: 'SC', quantity: 15 }];
    const shipment = { issued_at: '2026-11-03', at: '2026-11-04T10:00:00', by: 'Helena Prado', lines };
    listMock.mockResolvedValue(
      listOf([
        delivery(1, {
          shipments: [
            { ...shipment, document_uuid: 'r1', label: 'NF-e 2001', reversed_at: null },
            { ...shipment, document_uuid: 'r2', label: 'NF-e 2002', reversed_at: '2026-11-06T16:05:00' },
          ],
        }),
      ])
    );
    show();
    const reversed = await screen.findByText(/^NF-e 2002 · /);
    const valid = screen.getByText(/^NF-e 2001 · /);
    await waitFor(() => expect(getComputedStyle(reversed).textDecoration).toContain('line-through'));
    expect(getComputedStyle(valid).textDecoration).not.toContain('line-through');
    expect(screen.getAllByText(/estornada em 06\/11\/2026/)).toHaveLength(1);
    expect(screen.queryByRole('button', { name: T.pagination.next })).toBeNull();
  });
});
