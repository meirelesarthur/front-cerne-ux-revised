// @vitest-environment jsdom
// Onda F5 (03/12/2026; protótipo, não portar) — ficha da Operação. 29/12/2026: a ficha passou a ser a do front oficial,
// então estes testes mudaram com a regra — as abas são as oito do oficial (~~Dados, CFOP do cenário, Tributação…~~), as
// Exceções fiscais saíram da ficha e a tributação é por regime com linhas por UF (~~"Usar a regra da Operação em GO"~~).

import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languagePtBr } from '@/constants/languages/languagePtBr';
import { DEMO_FISCAL_CATALOGS } from '@/mocks/dev-api/handlers/fiscalCatalogsDemo';
import type { OperationFiscalDetail } from '@/pages/Fiscal/prototype/operationFiscalService';

import OperacaoDetail from './OperacaoDetail';
import { blankOperationDraft } from './operationFiscalForm';

// A ficha inteira monta devagar no jsdom (3 a 9 s com a máquina ocupada): prazo maior, mesmas conferências.
vi.setConfig({ testTimeout: 30000 });

const getMock = vi.fn();
const impactMock = vi.fn();
const saveMock = vi.fn();
let permissions = new Set<string>();

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ languageInUse: 'BR', languageGB: languagePtBr.BR }),
}));
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: (p: string) => permissions.has(p), canAny: () => true }),
}));
vi.mock('@/pages/Fiscal/prototype/operationFiscalService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/pages/Fiscal/prototype/operationFiscalService')>()),
  getOperationFiscal: (...a: unknown[]) => getMock(...a),
  getOperationFiscalOptions: async () => ({ issuers: [], products: [], ufs: ['TO', 'GO'], messages: [], farms: [] }),
  getOperationImpact: (...a: unknown[]) => impactMock(...a),
  listOperationsByIntent: async () => [],
  saveOperationFiscal: (...a: unknown[]) => saveMock(...a),
}));
vi.mock('../operationService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../operationService')>()),
  listOperationTypeOptions: async () => [],
}));
vi.mock('../financialCategories', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../financialCategories')>()),
  listFinancialCategoryOptions: async () => [],
}));
vi.mock('@/pages/Fiscal/prototype/productFiscalService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/pages/Fiscal/prototype/productFiscalService')>()),
  useFiscalCatalogs: () => ({ entries: Object.values(DEMO_FISCAL_CATALOGS).flat(), loading: false }),
}));
vi.mock('@/pages/Fiscal/prototype/RecordHistory', () => ({ RecordHistory: () => <div data-testid="history" /> }));
vi.mock('@/components/Form/Select', () => ({
  Select: ({ name, label }: { name: string; label?: string }) => <div data-testid={`select-${name}`}>{label}</div>,
}));

const RECORD = blankOperationDraft();

const DETAIL = {
  uuid: 'op-1',
  code: '14',
  name: 'Venda de soja',
  is_enabled: true,
  document_situation_code: '00',
  template: {
    uuid: 'tpl-1',
    name: 'Venda de produção',
    usage: 'Venda da própria produção.',
    example: 'Soja em grão para uma trading.',
    validated_by: { name: 'Helena Prado', at: '2026-12-01' },
  },
  origin_kind: 'renamed',
  operation_type: { uuid: 'type-1', name: 'Venda', purchase_use: null, moves_stock: true, nature_direction: 'saida' },
  type_description: null,
  type_links: [],
  intent_group: 'vender',
  direction: 'saida',
  generates_financial: true,
  finality: '1',
  settings: RECORD.settings,
  financial_tax: { ...RECORD.financial_tax, generates_receivable: true, tax_direction: 'S' },
  pis_cofins: RECORD.pis_cofins,
  cfops: { inside: '5101', inside_non_contributor: null, outside: '6101', outside_non_contributor: null },
  special_cfops: [],
  taxation: [{ regime: 'normal', uf: null, values: { icms_cst: '00', icms_rate: 12, pis_cst: '01', cofins_cst: '01' } }],
  message_lines: [],
  cfop: { inside: '5101', outside: '6101', export: null, export_enabled: false },
  financial_category: null,
  requires_purchase_order: false,
  usage_90d: 12,
  usage_by_kind: { nfe: 10, cte: 0, transfer_nfe: 1, return: 1, total: 12 },
  draft_invoices: 2,
  missing: [],
  similar: [],
  unsupported: null,
} as unknown as OperationFiscalDetail;

function Address() {
  return <output data-testid="address">{useLocation().search}</output>;
}

function renderPage(query = '') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ChakraProvider value={system}>
        <MemoryRouter initialEntries={[`/cadastros-base/operacoes/op-1${query}`]}>
          <Routes>
            <Route
              path="/cadastros-base/operacoes/:uuid"
              element={
                <>
                  <OperacaoDetail />
                  <Address />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </ChakraProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  getMock.mockReset().mockResolvedValue(structuredClone(DETAIL));
  impactMock.mockReset().mockResolvedValue({ drafts: 2, messages: 1, draft_link: '/fiscal/nfe-emitidas' });
  saveMock.mockReset();
  permissions = new Set(['natop_view', 'natop_edit', 'natop_delete']);
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('Ficha da Operação', () => {
  it('abre em leitura com a Identificação à vista e as oito abas do oficial, na ordem', async () => {
    renderPage();
    await screen.findByText('Identificação');
    expect(screen.getByTestId('record-header')).toBeTruthy();
    expect(screen.getAllByRole('tab', { hidden: true }).map((tab) => tab.textContent)).toEqual(
      expect.arrayContaining(['Configurações', 'Financeiro/Impostos', 'CFOP', 'PIS/COFINS', 'Mensagens', 'Tributações', 'Onde é usada', 'Histórico'])
    );
    expect(screen.getAllByRole('tab').slice(0, 8).map((tab) => tab.textContent)).toEqual([
      'Configurações',
      'Financeiro/Impostos',
      'CFOP',
      'PIS/COFINS',
      'Mensagens',
      'Tributações',
      'Onde é usada',
      'Histórico',
    ]);
    // Os nomes do oficial na Identificação.
    ['Id', 'Descrição', 'Tipo de documento', 'Finalidade de emissão NF-e'].forEach((label) => expect(screen.getAllByText(label).length).toBeGreaterThan(0));
    expect(screen.getAllByText('Entrada/Saída').length).toBeGreaterThan(0);
    // As Exceções fiscais saíram do Cerne.
    expect(screen.queryByText(/[Ee]xceç/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Comparar com o modelo' })).toBeTruthy();
  });

  it('?aba=cfop abre a aba, com o CFOP e a descrição; trocar de aba atualiza o endereço', async () => {
    renderPage('?aba=cfop');
    await screen.findByText('Identificação');
    expect(screen.getByRole('tab', { name: 'CFOP' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('5101 — Venda de produção do estabelecimento')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Tributações' }));
    await waitFor(() => expect(screen.getByTestId('address').textContent).toContain('aba=tributacoes'));
  });

  it('sem natop_edit e natop_delete (Contador, Faturista): só leitura, sem ações', async () => {
    permissions = new Set(['natop_view']);
    renderPage();
    await screen.findByText('Identificação');
    ['Editar', 'Desativar', 'Excluir', 'Nova mensagem'].forEach((name) => expect(screen.queryByRole('button', { name })).toBeNull());
    expect(screen.getByRole('button', { name: 'Comparar com o modelo' })).toBeTruthy();
  });

  it('salvar abre o diálogo com o impacto e o motivo obrigatório, sem "Vale a partir de"', async () => {
    saveMock.mockResolvedValue(structuredClone(DETAIL));
    renderPage('?editar=1');
    const name = await waitFor(() => {
      const input = document.querySelector('input[name="name"]') as HTMLInputElement | null;
      if (!input) throw new Error('sem o campo');
      return input;
    });
    fireEvent.change(name, { target: { value: 'Venda de soja em grão' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Salvar a Operação');
    await within(dialog).findByText('2 notas em digitação');
    expect(within(dialog).queryByText(/Vale a partir de/)).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    await within(dialog).findByText(languagePtBr.BR.fiscalKit.changeLog.errors.reason);
    expect(saveMock).not.toHaveBeenCalled();
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Nome mais claro' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(saveMock).toHaveBeenCalledWith('op-1', expect.objectContaining({ reason: 'Nome mais claro', operation: expect.objectContaining({ name: 'Venda de soja em grão' }) }))
    );
  });

  it('erro de campo abre a aba dele e conta na aba', async () => {
    getMock.mockReset().mockResolvedValue({ ...structuredClone(DETAIL), cfops: { inside: null, inside_non_contributor: null, outside: null, outside_non_contributor: null } });
    renderPage('?editar=1');
    fireEvent.click(await screen.findByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.getByRole('tab', { name: /^CFOP/ }).getAttribute('aria-selected')).toBe('true'));
    expect(screen.getByRole('tab', { name: /^CFOP/ }).textContent).toContain('2');
    expect(screen.getAllByText('Este campo é obrigatório').length).toBe(2);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Operação com uso não é excluída: o aviso oferece Desativar', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }));
    await screen.findByText('Esta Operação não pode ser excluída');
    expect(screen.getByText(languagePtBr.BR.operationFiscal.errors.inUse)).toBeTruthy();
    expect(screen.getByRole('dialog').textContent).toContain('Desativar');
  });

  it('Operação que não existe: aviso com o caminho de volta', async () => {
    getMock.mockReset().mockRejectedValue(Object.assign(new Error('404'), { isAxiosError: true, response: { status: 404, data: {} } }));
    renderPage();
    await screen.findByText(languagePtBr.BR.operationFiscal.errors.notFound);
  });
});
