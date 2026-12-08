// @vitest-environment jsdom
// "O que está sendo aprovado" (08/12/2026): na ciência e na aprovação, as propostas escolhidas com os valores;
// nas demais situações, nada.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { system } from '@/theme';

import { QuotationAwardedSection } from './QuotationApprovalPanel';

import type { QuotationEntity } from './quotationEntity';

const award = {
  provider: { uuid: 'p1', name: 'AgroVale Distribuidora' },
  items: [
    {
      item_uuid: 'i1',
      product: 'Inseticida percevejo',
      description: '',
      quantity: 200,
      unit_price: 112.5,
      total: 22500,
    },
    {
      item_uuid: 'i2',
      product: null,
      description: 'Óleo mineral',
      quantity: 10,
      unit_price: 15,
      total: 150,
    },
  ],
  items_total: 22650,
  freight: 350,
  discount: 100,
  total: 22900,
  payment: '30 dias',
  delivery_days: 5,
  accepts_partial: true,
};

function renderSection(status: string, awarded = [award]) {
  const quotation = { status, awarded } as unknown as QuotationEntity;
  const client = new QueryClient();
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <QuotationAwardedSection quotation={quotation} />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

afterEach(cleanup);

describe('QuotationAwardedSection', () => {
  it('na aprovação mostra cada proposta com itens, frete, desconto, total e o total a aprovar', () => {
    renderSection('aguardando_aprovacao');
    const section = screen.getByTestId('quotation-awarded');
    expect(within(section).getByText('AgroVale Distribuidora')).toBeTruthy();
    expect(within(section).getByText('Inseticida percevejo')).toBeTruthy();
    // sem produto, vale a descrição
    expect(within(section).getByText('Óleo mineral')).toBeTruthy();
    expect(section.textContent).toContain('Pagamento: 30 dias');
    expect(section.textContent).toContain('Entrega em 5 dia(s)');
    expect(section.textContent).toContain('Aceita fornecimento parcial');
    expect(section.textContent).toContain('Frete');
    expect(section.textContent).toContain('Desconto');
    expect(screen.getByTestId('quotation-awarded-total').textContent).toContain('22.900,00');
  });

  it('fora da ciência e da aprovação não aparece', () => {
    renderSection('em_analise');
    expect(screen.queryByTestId('quotation-awarded')).toBeNull();
  });
});
