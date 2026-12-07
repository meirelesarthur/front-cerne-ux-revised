// @vitest-environment jsdom
// Checklist da configuração fiscal em leitura fácil (07/12/2026): o que falta vem primeiro, na ordem sugerida
// (obrigatórios antes), com o próximo passo destacado; o feito e o "não se aplica" ficam recolhidos embaixo.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';
import type { ChecklistFacts, ChecklistItem } from '@/utils/fiscalSetupChecklist';

const svc = vi.hoisted(() => ({
  getFiscalChecklist: vi.fn(),
  navigate: vi.fn(),
  can: vi.fn(() => true),
  hasRole: vi.fn(() => true),
}));

vi.mock('@/pages/Fiscal/prototype/fiscalSetupService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getFiscalChecklist: svc.getFiscalChecklist,
  markChecklistNotApplicable: vi.fn(),
  clearChecklistNotApplicable: vi.fn(),
}));
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useNavigate: () => svc.navigate,
}));
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: svc.can, hasRole: svc.hasRole }),
}));
vi.mock('@/components/ui/toaster', () => ({ toaster: { success: vi.fn(), error: vi.fn() } }));

import { FiscalSetupChecklist } from './FiscalSetupChecklist';

const item = (partial: Partial<ChecklistItem> & Pick<ChecklistItem, 'key' | 'area' | 'status'>): ChecklistItem => ({
  required: true,
  manual: null,
  automatic_not_applicable: false,
  pending_issuers: [],
  pending_count: 0,
  target: { kind: 'screen', screen: 'products' },
  ...partial,
});

const ITEMS: ChecklistItem[] = [
  item({ key: 'issuer', area: 'issuer', status: 'done' }),
  item({
    key: 'test_invoice',
    area: 'issuer',
    status: 'pending',
    pending_issuers: ['Boa Vista Grãos'],
    target: { kind: 'wizard', step: 'test_invoice', issuer_uuid: 'iss-1' },
  }),
  item({ key: 'products', area: 'products', status: 'pending', required: false, pending_count: 2 }),
  item({ key: 'certificate', area: 'certificate', status: 'pending' }),
  item({
    key: 'categories',
    area: 'management',
    status: 'not_applicable',
    required: false,
    manual: { reason: 'Não usa o resultado.', by: 'Ana Souza', at: '2026-12-07T10:00:00Z' },
  }),
];

const view = (items: ChecklistItem[], complete = false) => {
  const done = items.filter((i) => i.status === 'done').length;
  const applicable = items.filter((i) => i.status !== 'not_applicable').length;
  return {
    result: { items, done, applicable, percent: Math.round((done / applicable) * 100), complete },
    facts: {} as ChecklistFacts,
  };
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <FiscalSetupChecklist />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

beforeEach(() => {
  svc.getFiscalChecklist.mockResolvedValue(view(ITEMS));
  svc.can.mockReturnValue(true);
  svc.hasRole.mockReturnValue(true);
  svc.navigate.mockReset();
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('Checklist da configuração fiscal — leitura fácil', () => {
  it('resumo diz quantos faltam; obrigatórios vêm antes, numerados, e o primeiro é o próximo passo', async () => {
    renderPage();
    expect(await screen.findByText('Faltam 3 itens')).toBeTruthy();
    expect(screen.getByTestId('checklist-progress').textContent).toBe('1 de 4 itens feitos');

    const rows = [...document.querySelectorAll('article[data-checklist-item]')].map(
      (row) => row.getAttribute('data-checklist-item')
    );
    expect(rows).toEqual(['test_invoice', 'certificate', 'products']);

    const first = document.querySelector('article[data-checklist-item="test_invoice"]') as HTMLElement;
    expect(within(first).getByText('Próximo passo')).toBeTruthy();
    expect(within(first).getByText('Falta em: Boa Vista Grãos')).toBeTruthy();
    const second = document.querySelector('article[data-checklist-item="certificate"]') as HTMLElement;
    expect(within(second).queryByText('Próximo passo')).toBeNull();

    expect(screen.getByRole('heading', { name: /Obrigatórios para emitir nota/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Recomendados/ })).toBeTruthy();
    expect(screen.getByText('2 produtos sem dados fiscais')).toBeTruthy();
  });

  it('"Resolver" leva ao passo do assistente com o emissor que falta', async () => {
    renderPage();
    const first = (await screen.findByText('Nota de teste autorizada')).closest('article') as HTMLElement;
    fireEvent.click(within(first).getByRole('button', { name: 'Resolver' }));
    expect(svc.navigate).toHaveBeenCalledWith(
      '/cadastros-base/emissores/implantacao?emissor=iss-1&passo=test_invoice'
    );
  });

  it('feito e "não se aplica" ficam em grupos próprios, com o motivo e quem marcou', async () => {
    renderPage();
    expect(await screen.findByText('Já feito (1)')).toBeTruthy();
    expect(screen.getByText('Não se aplica (1)')).toBeTruthy();
    expect(screen.getByText('Motivo: Não usa o resultado. · marcado por Ana Souza em 07/12/2026')).toBeTruthy();
    // Recolhido por padrão: a ação aparece ao abrir o grupo.
    expect(screen.queryByRole('button', { name: 'Voltar a valer' })).toBeNull();
    fireEvent.click(screen.getByText('Não se aplica (1)'));
    expect(screen.getByRole('button', { name: 'Voltar a valer' })).toBeTruthy();
  });

  it('quem só lê não vê "Resolver" nem "Não se aplica"', async () => {
    svc.can.mockReturnValue(false);
    svc.hasRole.mockReturnValue(false);
    renderPage();
    await screen.findByText('Faltam 3 itens');
    expect(screen.queryByRole('button', { name: 'Resolver' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Não se aplica' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Voltar a valer' })).toBeNull();
  });

  it('só o administrador vê "Não se aplica" nos itens a fazer', async () => {
    svc.hasRole.mockReturnValue(false);
    renderPage();
    await screen.findByText('Faltam 3 itens');
    expect(screen.getAllByRole('button', { name: 'Resolver' })).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Não se aplica' })).toBeNull();
  });

  it('completo: sem itens a fazer e com a mensagem de configuração completa', async () => {
    svc.getFiscalChecklist.mockResolvedValue(
      view([item({ key: 'issuer', area: 'issuer', status: 'done' })], true)
    );
    renderPage();
    expect(await screen.findByText('Configuração completa')).toBeTruthy();
    expect(document.querySelector('article[data-checklist-item]')).toBeNull();
    expect(screen.getByText('Já feito (1)')).toBeTruthy();
  });
});
