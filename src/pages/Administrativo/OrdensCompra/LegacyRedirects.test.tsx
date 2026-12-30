// @vitest-environment jsdom
// 29/12/2026 (front oficial): rotas antigas de Autorização, Compras e Recebimentos redirecionam.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languagePtBr } from '@/constants/languages/languagePtBr';

const detailMock = vi.fn();
const warningMock = vi.fn();
vi.mock('@/services/v2/RequestPurchases/request-purchase-service', () => ({
  getRequestPurchase: (uuid: string) => detailMock(uuid),
}));
vi.mock('@/components/ui/toaster', () => ({ toaster: { warning: (options: unknown) => warningMock(options) } }));
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: languagePtBr.BR }) }));

import {
  AuthorizationDetailRedirect,
  mergeRedirectSearch,
  OrderDetailRedirect,
  orderRedirectPath,
  RECEIPT_REDIRECT_SEARCH,
  RECEIPTS_LIST_REDIRECT,
  RedirectPreservingSearch,
} from './LegacyRedirects';
import { stagePath } from './prototype/purchaseStage';

function Here() {
  const { pathname, search } = useLocation();
  return <div data-testid="here">{`${pathname}${search}`}</div>;
}

const open = (url: string) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ChakraProvider value={system}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path="/recebimentos" element={<RedirectPreservingSearch to={RECEIPTS_LIST_REDIRECT} />} />
            <Route
              path="/recebimentos/:uuid/financeiro"
              element={<OrderDetailRedirect search={RECEIPT_REDIRECT_SEARCH.financeiro} />}
            />
            <Route path="/autorizacao/:uuid" element={<AuthorizationDetailRedirect />} />
            <Route path="*" element={<Here />} />
          </Routes>
        </MemoryRouter>
      </ChakraProvider>
    </QueryClientProvider>
  );
const here = () => screen.getByTestId('here').textContent;

afterEach(() => {
  cleanup();
  detailMock.mockReset();
  warningMock.mockReset();
});

describe('destinos dos redirecionamentos', () => {
  it('soma os parâmetros antigos; os do destino valem na repetição', () => {
    expect(mergeRedirectSearch('/x?visao=abertas', '?search=0012')).toBe('/x?visao=abertas&search=0012');
    expect(mergeRedirectSearch('/x?visao=abertas', '?visao=todas')).toBe('/x?visao=abertas');
    expect(mergeRedirectSearch('/x', '')).toBe('/x');
  });

  it('sem uuid vai para a lista; "finalizar" abre a Ordem sem aba', () => {
    expect(orderRedirectPath(undefined, 'tab=invoices')).toBe(RECEIPTS_LIST_REDIRECT);
    expect(orderRedirectPath('u1', RECEIPT_REDIRECT_SEARCH.finalizar)).toBe(stagePath('ordem', 'u1'));
  });
});

describe('rotas antigas', () => {
  it('a lista de Recebimentos abre as Ordens abertas e mantém a busca', () => {
    open('/recebimentos?search=0012');
    expect(here()).toBe('/administrativo/ordens-de-compra/ordens?visao=abertas&search=0012');
  });

  it('o financeiro do recebimento abre a aba Pagamento da Ordem', () => {
    open('/recebimentos/u1/financeiro');
    expect(here()).toBe(`${stagePath('ordem', 'u1')}?tab=payment&acao=financeiro`);
  });

  it('o link de autorização abre o pedido na etapa em que ele está', async () => {
    detailMock.mockResolvedValue({ success: true, data: { uuid: 'u1', stage: 'cotacao' } });
    open('/autorizacao/u1');
    await waitFor(() => expect(here()).toBe(stagePath('cotacao', 'u1')));
    expect(warningMock).not.toHaveBeenCalled();
  });

  it('pedido excluído volta para "Para eu aprovar", com aviso', async () => {
    detailMock.mockRejectedValue(new Error('404'));
    open('/autorizacao/u1');
    await waitFor(() => expect(here()).toBe('/administrativo/ordens-de-compra?visao=aprovar'));
    expect(warningMock).toHaveBeenCalledTimes(1);
  });
});
