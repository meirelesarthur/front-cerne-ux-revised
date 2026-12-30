// @vitest-environment jsdom
// Criação da Operação com `FISCAL_PROTOTYPE`. 29/12/2026: a regra mudou — "Nova Operação" abre a ficha em branco, como no
// front oficial (~~seletor por intenção com `?modelo=`~~; os modelos ficaram em "Usar modelos", na lista). Cobre: só as
// seis abas de preenchimento, obrigatórios, sugestões do Tipo e da direção, nome repetido, criar com motivo e abrir a
// ficha criada, recusa do servidor no campo certo.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languagePtBr } from '@/constants/languages/languagePtBr';
import { DEMO_FISCAL_CATALOGS } from '@/mocks/dev-api/handlers/fiscalCatalogsDemo';

// A ficha inteira monta devagar no jsdom (3 a 9 s com a máquina ocupada): prazo maior, mesmas conferências.
vi.setConfig({ testTimeout: 30000 });

const mocks = vi.hoisted(() => ({ create: vi.fn(), toastSuccess: vi.fn(), toastError: vi.fn() }));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ languageInUse: 'BR', languageGB: languagePtBr.BR }),
}));
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: (p: string) => p === 'natop_create' || p === 'natop_view', canAny: () => true }),
}));
vi.mock('@/components/ui/toaster', () => ({ toaster: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock('@/pages/Fiscal/prototype/operationFiscalService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/pages/Fiscal/prototype/operationFiscalService')>()),
  getOperationFiscalOptions: async () => ({ issuers: [], products: [], ufs: ['TO'], messages: [], farms: [] }),
  listOperationsByIntent: async () => [{ uuid: 'op-13', name: 'VENDA DE PRODUCAO', operation_type: null, direction: 'saida', cfop: '5101', is_enabled: false }],
  createOperationFiscal: mocks.create,
}));
vi.mock('../operationService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../operationService')>()),
  listOperationTypeOptions: async () => [
    { uuid: 'ot-dev', name: 'Devolução de compra', number: 7, purchase_use: null, moves_stock: true, nature_direction: 'saida', characteristics: { is_return: true } },
  ],
}));
vi.mock('../financialCategories', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../financialCategories')>()),
  listFinancialCategoryOptions: async () => [],
}));
vi.mock('@/pages/Fiscal/prototype/productFiscalService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/pages/Fiscal/prototype/productFiscalService')>()),
  useFiscalCatalogs: () => ({ entries: Object.values(DEMO_FISCAL_CATALOGS).flat(), loading: false }),
}));

// Seletores simples: o combobox do kit não sincroniza no jsdom; aqui importa o que a ficha faz com a escolha.
interface FakeOption {
  value: unknown;
  label: string;
}
vi.mock('@/components/Form/Select', () => ({
  Select: ({ name, label, options, value, onChange, error }: { name: string; label?: string; options?: FakeOption[]; value?: FakeOption | null; onChange: (o: FakeOption | null) => void; error?: string }) => (
    <div>
      <select
        aria-label={label ?? name}
        data-testid={`select-${name}`}
        value={value && !Array.isArray(value) ? String(value.value) : ''}
        onChange={(event) => onChange((options ?? []).find((o) => String(o.value) === event.target.value) ?? null)}
      >
        <option value="" />
        {(options ?? []).map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p>{error}</p>}
    </div>
  ),
}));
vi.mock('@/components/ui/FiscalCodeSelect', () => ({
  FiscalCodeSelect: ({ name, label, value, onChange, error }: { name: string; label?: string; value: string | null; onChange: (c: string | null) => void; error?: string }) => (
    <div>
      <input aria-label={label ?? name} data-testid={`code-${name}`} value={value ?? ''} onChange={(event) => onChange(event.target.value || null)} />
      {error && <p>{error}</p>}
    </div>
  ),
}));

import OperacaoDetail from './OperacaoDetail';

const T = languagePtBr.BR.operationRecord;
const NAME_TAKEN = languagePtBr.BR.operationFiscal.errors.nameTaken;

beforeEach(() => {
  mocks.create.mockReset().mockResolvedValue({ uuid: 'op-90', name: 'Devolução de sementes' });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.localStorage.clear();
});

function renderCreate() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/cadastros-base/operacoes/novo']}>
          <Routes>
            <Route path="/cadastros-base/operacoes/novo" element={<OperacaoDetail />} />
            <Route path="/cadastros-base/operacoes/:uuid" element={<p>ficha aberta</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

const nameInput = () => document.querySelector('input[name="name"]') as HTMLInputElement;
const choose = (field: string, value: string) => fireEvent.change(screen.getByLabelText(field), { target: { value } });
const openTab = (name: string) => fireEvent.click(screen.getByRole('tab', { name: new RegExp(`^${name}`) }));

async function fillRequired(name: string) {
  await screen.findByText('7 - Devolução de compra');
  fireEvent.change(nameInput(), { target: { value: name } });
  choose(T.fields.operationType, 'ot-dev');
  choose(T.fields.direction, 'saida');
  choose(T.fields.finality, '4');
  openTab('CFOP');
  choose(T.cfop.fields.inside, '5201');
  choose(T.cfop.fields.outside, '6201');
}

describe('Nova Operação: a ficha em branco', () => {
  it('mostra só as seis abas de preenchimento e aponta os obrigatórios', async () => {
    renderCreate();
    expect(await screen.findByText('Identificação')).toBeTruthy();
    expect(screen.getAllByRole('tab').slice(0, 6).map((tab) => tab.textContent)).toEqual([
      'Configurações',
      'Financeiro/Impostos',
      'CFOP',
      'PIS/COFINS',
      'Mensagens',
      'Tributações',
    ]);
    expect(screen.queryByRole('tab', { name: 'Histórico' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText(languagePtBr.BR.operationFiscal.errors.nameRequired)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('nome repetido (sem acento e sem caixa) é recusado na tela, mesmo de Operação inativa', async () => {
    renderCreate();
    await fillRequired('Venda de produção');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText(NAME_TAKEN)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('o Tipo e a direção sugerem os valores; salvar pede o motivo, cria e abre a ficha criada', async () => {
    renderCreate();
    await fillRequired('Devolução de sementes');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Criar a Operação')).toBeTruthy();
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Safra nova' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    const [input] = mocks.create.mock.calls[0];
    expect(input.reason).toBe('Safra nova');
    expect(input.operation).toMatchObject({
      name: 'Devolução de sementes',
      operation_type_uuid: 'ot-dev',
      direction: 'saida',
      settings: { stock_movement_code: 3, stock_control_code: 0, requires_invoice_link: true },
      financial_tax: { generates_receivable: true, generates_payable: false, apportions_source: true, tax_direction: 'S' },
      cfops: { inside: '5201', outside: '6201' },
    });
    expect(await screen.findByText('ficha aberta')).toBeTruthy();
    expect(mocks.toastSuccess).toHaveBeenCalledWith({ title: 'Operação criada' });
  });

  it('recusa do servidor vai para o campo e não sai da tela', async () => {
    mocks.create.mockReset().mockRejectedValue(
      Object.assign(new Error('422'), { isAxiosError: true, response: { status: 422, data: { message: NAME_TAKEN, errors: { name: [NAME_TAKEN] } } } })
    );
    renderCreate();
    await fillRequired('Devolução de sementes');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Safra nova' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.getAllByText(NAME_TAKEN).length).toBeGreaterThan(1));
    expect(screen.queryByText('ficha aberta')).toBeNull();
  });
});
