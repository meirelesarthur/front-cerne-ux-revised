// @vitest-environment jsdom
// O modal de produto vive dentro do formulário do Pedido: salvar o produto não pode enviar o Pedido, e clicar em um
// toast não pode fechar o modal (front oficial UT-000937; 29/12/2026).
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { ignoreToastInteraction } from '@/components/ui/ignoreToastInteraction';

import { languagePtBr } from '@/constants/languages/languagePtBr';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    languageInUse: 'BR',
    languageGB: languagePtBr.BR,
    updateLanguageGB: vi.fn(),
  }),
}));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }));

import { InlineProductModal } from './InlineProductModal';

afterEach(() => cleanup());

describe('InlineProductModal', () => {
  it('salvar o produto não envia o formulário do Pedido', () => {
    const onOrderSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <ChakraProvider value={system}>
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <form id="order-form" onSubmit={onOrderSubmit}>
            <InlineProductModal isOpen onClose={vi.fn()} onSaved={vi.fn()} />
          </form>
        </QueryClientProvider>
      </ChakraProvider>
    );
    fireEvent.submit(document.getElementById('product-modal-form') as HTMLFormElement);
    expect(onOrderSubmit).not.toHaveBeenCalled();
  });

  it('clicar em um toast não conta como clique fora do modal', () => {
    const toast = document.createElement('div');
    toast.setAttribute('data-scope', 'toast');
    const closeButton = document.createElement('button');
    toast.appendChild(closeButton);
    document.body.appendChild(toast);
    const prevented = vi.fn();
    ignoreToastInteraction({ target: closeButton, preventDefault: prevented });
    expect(prevented).toHaveBeenCalled();
    const outside = vi.fn();
    ignoreToastInteraction({ target: document.body, preventDefault: outside });
    expect(outside).not.toHaveBeenCalled();
    toast.remove();
  });
});
