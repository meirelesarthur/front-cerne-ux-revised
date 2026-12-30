// @vitest-environment jsdom
// "Mapa de propostas" (08/12/2026; ~~"Propostas recebidas"~~ até 29/12/2026): cotando, as propostas lado a lado e o preço por item, com o menor marcado.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

const fetchQuotationMap = vi.hoisted(() => vi.fn());
vi.mock('../../Solicitacao/prototype/QuotationMapDialog', () => ({ fetchQuotationMap }));
vi.mock('../../Solicitacao/prototype/quotationMap', () => ({
  buildQuotationMap: (raw: unknown) => raw,
}));
vi.mock('./quotationAward', () => ({
  proposalsFromMap: (map: { proposals: unknown[] }) => map.proposals,
  mapItemUuids: (map: { items: { uuid: string }[] }) => map.items.map((i) => i.uuid),
}));

import { QuotationProposalsOverview } from './QuotationProposalsOverview';

import type { QuotationEntity } from './quotationEntity';

const map = {
  items: [
    { uuid: 'i1', product: 'Adubo NPK', description: '' },
    { uuid: 'i2', product: 'Semente de soja', description: '' },
  ],
  suppliers: [
    { uuid: 'a', delivery_days: 5, payment_condition: '30 dias', valid_until: null },
    { uuid: 'b', delivery_days: 8, payment_condition: '28 dias', valid_until: null },
  ],
  proposals: [
    {
      uuid: 'a',
      supplier: 'AgroVale',
      acceptsPartial: true,
      freight: 100,
      discount: 0,
      items: [
        { itemUuid: 'i1', quantity: 10, unitPrice: 50 },
        { itemUuid: 'i2', quantity: 5, unitPrice: 30 },
      ],
    },
    {
      uuid: 'b',
      supplier: 'Cerrado',
      acceptsPartial: false,
      freight: 0,
      discount: 20,
      items: [{ itemUuid: 'i1', quantity: 10, unitPrice: 45 }],
    },
  ],
};

function renderOverview(status: string) {
  fetchQuotationMap.mockReset();
  fetchQuotationMap.mockResolvedValue(map);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <QuotationProposalsOverview
          quotation={{ uuid: 'q1', status } as unknown as QuotationEntity}
        />
      </QueryClientProvider>
    </ChakraProvider>
  );
}

afterEach(cleanup);

describe('QuotationProposalsOverview', () => {
  it('cotando: propostas lado a lado e o menor preço de cada item marcado', async () => {
    renderOverview('em_analise');
    expect(await screen.findAllByText('AgroVale')).toHaveLength(2);
    const section = screen.getByTestId('quotation-proposals-overview');
    expect(section.textContent).toContain('2 de 2');
    expect(section.textContent).toContain('1 de 2');
    // i1: Cerrado (45) é o menor; i2: só a AgroVale cotou (sem marca, a outra "Não cotou").
    // 29/12/2026: só os nomes mudaram, como no front oficial (~~"menor preço"~~, ~~"não cotou"~~).
    expect(screen.getAllByText('Melhor preço')).toHaveLength(1);
    expect(screen.getByText('Não cotou')).toBeTruthy();
    expect(section.textContent).not.toContain('menor total');
  });

  it('fora da cotação (aprovação) não aparece', () => {
    renderOverview('aguardando_aprovacao');
    expect(screen.queryByTestId('quotation-proposals-overview')).toBeNull();
    expect(fetchQuotationMap).not.toHaveBeenCalled();
  });
});
