// @vitest-environment jsdom
// Adiantamento da Venda (front oficial UT-000835 e UT-001232; 29/12/2026): "Dedutível", valor do título com o total a
// receber, valor preenchido ao reabrir ou trocar de venda, valor e percentual acompanhando a digitação e a soma do
// rateio.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languagePtBr } from '@/constants/languages/languagePtBr';

const h = vi.hoisted(() => ({
  getDraft: vi.fn(),
  create: vi.fn(),
  useFiscal: { current: true as boolean | undefined },
}));

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: languagePtBr.BR }) }));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock('@/hooks/useCurrentFarm', () => ({
  useCurrentFarm: () => ({
    data:
      h.useFiscal.current === undefined
        ? undefined
        : { tenant: { use_fiscal: h.useFiscal.current } },
  }),
}));
vi.mock('@/hooks/useUnsavedChangesGuard', () => ({
  useUnsavedChangesGuard: () => ({
    isConfirmOpen: false,
    confirmNavigation: vi.fn(),
    cancelNavigation: vi.fn(),
    guardedNavigate: vi.fn(),
  }),
}));
vi.mock('@/hooks/useRequest', () => ({
  useRequest: ({ asyncFunction }: any) => ({
    isPending: false,
    mutateAsync: (data: unknown) => asyncFunction(data),
  }),
}));
vi.mock('@/components/ui/toaster', () => ({
  toaster: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), create: vi.fn() },
}));
vi.mock('@/components/Layout/FormContainer', () => ({
  FormContainer: ({ title, footer, children }: any) => (
    <section>
      <h1>{title}</h1>
      {children}
      <footer>{footer}</footer>
    </section>
  ),
}));
vi.mock('@/components/DeleteConfirmDialog', () => ({ DeleteConfirmDialog: () => null }));
vi.mock('@/components/DateInput', () => ({
  DateInput: ({ value, onChange }: any) => (
    <input aria-label="data" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
  ),
}));
vi.mock('@/components/Form/Select', () => ({
  Select: ({ label, name, value, options, onChange, isDisabled }: any) => (
    <select
      aria-label={label}
      name={name}
      disabled={isDisabled}
      value={String(value?.value)}
      onChange={(e) =>
        onChange(options.find((o: any) => String(o.value) === e.target.value) ?? null)
      }
    >
      {options.map((o: any) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));
vi.mock('@/components/Form/SelectAsyncPaginate', () => ({
  SelectAsyncPaginate: ({ label, value, onChange }: any) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => onChange({ label: `${label} X`, value: `uuid-${label}` })}
    >
      {value?.label ?? `escolher ${label}`}
    </button>
  ),
}));
vi.mock('@/services/v2/BaseRegistrations/typeTitles-service', () => ({
  listTypeTitleOptions: vi.fn(),
}));
vi.mock('@/services/v2/CadastrosBase/Proprietary/proprietary-service', () => ({
  listProprietaryOptions: vi.fn(),
}));
vi.mock('@/services/v2/CostCenters/cost-center-service', () => ({
  getCostCenter: vi.fn(),
  listCostCenterOptions: vi.fn(),
  listCostCentersByCategory: vi.fn().mockResolvedValue({ data: [] }),
}));
vi.mock('@/services/v2/FinancialCategories/financial-category-service', () => ({
  getFinancialCategory: vi.fn(),
  listFinancialCategoryOptions: vi.fn(),
}));
vi.mock('@/services/v2/PlanAccounts/plan-account-service', () => ({
  getPlanAccountByCategory: async () => ({
    data: { uuid: 'conta-1', code: '3.1.01', description: 'Receita de vendas' },
  }),
}));
vi.mock('@/services/v2/Sales/sale-service', () => ({
  getSaleAdvanceIncome: (uuid: string) => h.getDraft(uuid),
  createSaleAdvanceIncome: (uuid: string, payload: unknown) => h.create(uuid, payload),
}));

import SaleAdvanceIncome from './SaleAdvanceIncome';

const text = languagePtBr.BR.sales.sale.advanceIncome;
const SALE_A = '11111111-1111-4111-8111-111111111111';
const SALE_B = '22222222-2222-4222-8222-222222222222';
const clean = (value: string | null | undefined) =>
  (value ?? '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');

const draftOf = (uuid: string, total: number, over: object = {}) => ({
  success: true,
  message: '',
  data: { sale: { uuid, code: 'V-1', total, client: { info: 'Cliente' }, ...over } },
});

const makeClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

function renderAt(uuid: string, client = makeClient()) {
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[`/operacional/vendas/${uuid}/adiantamento`]}>
          <Link to={`/operacional/vendas/${SALE_B}/adiantamento`}>ir-B</Link>
          <Routes>
            <Route path="/operacional/vendas/:uuid/adiantamento" element={<SaleAdvanceIncome />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

const sumBadge = () =>
  clean(screen.getByText(`${text.allocation.sumLabel}:`).parentElement?.textContent);
const input = (selector: string) => document.querySelector<HTMLInputElement>(selector)!;
const rowValue = () => input('input[name$=".value"]');
const rowPercent = () => input('input[name$=".value-percent"]');
const type = (target: HTMLElement, value: string) => fireEvent.change(target, { target: { value } });
/** O valor do título na tela e os efeitos do preenchimento já aplicados (sob carga, digitar antes disso se perdia). */
const ready = async (total = 'R$ 1.700,00') => {
  await waitFor(() => expect(sumBadge()).toContain(`/ ${total}`));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
};

async function fillAndSave() {
  type(input('input[name="number"]'), '123');
  type(input('textarea[name="note"]'), 'obs');
  for (const date of screen.getAllByLabelText('data')) type(date, '2026-10-21');
  fireEvent.click(screen.getByLabelText(text.fields.typeTitle));
  fireEvent.click(screen.getByLabelText(text.allocation.category));
  fireEvent.click(screen.getByLabelText(text.allocation.costCenter));
  type(rowValue(), '170000');
  await waitFor(() => expect(sumBadge()).toContain('R$ 1.700,00 / R$ 1.700,00'));
  fireEvent.click(screen.getByText(text.saveButton));
}

beforeEach(() => {
  h.useFiscal.current = true;
  h.create.mockResolvedValue({ data: { income: { uuid: 'inc' } } });
  h.getDraft.mockImplementation(async (uuid: string) =>
    uuid === SALE_A ? draftOf(SALE_A, 1700) : draftOf(SALE_B, 2500.5)
  );
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('valor do título', () => {
  it('reabrir a mesma venda mantém o valor, mesmo com a nova busca em andamento', async () => {
    const client = makeClient();
    const first = renderAt(SALE_A, client);
    await ready();
    first.unmount();
    h.getDraft.mockImplementation(() => new Promise(() => {}));
    renderAt(SALE_A, client);
    await ready();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(sumBadge()).toContain('/ R$ 1.700,00');
  });

  it('trocar de venda mostra o valor da outra', async () => {
    renderAt(SALE_A);
    await ready();
    fireEvent.click(screen.getByText('ir-B'));
    await ready('R$ 2.500,50');
  });

  it('usa o total a receber com os tributos e mostra a conta', async () => {
    h.getDraft.mockResolvedValue(draftOf(SALE_A, 1700, { total_payable: 1870, taxes_total: 170 }));
    renderAt(SALE_A);
    await ready('R$ 1.870,00');
    expect(clean(screen.getByTestId('sale-advance-payable').textContent)).toBe(
      'Total a receber previsto: R$ 1.870,00 (venda R$ 1.700,00 + tributos R$ 170,00)'
    );
  });

  it('sem tributos somados, a conta não aparece', async () => {
    h.getDraft.mockResolvedValue(draftOf(SALE_A, 1700, { total_payable: 1700, taxes_total: 12 }));
    renderAt(SALE_A);
    await ready();
    expect(screen.queryByTestId('sale-advance-payable')).toBeNull();
  });
});

describe('Dedutível', () => {
  it('nasce Sim e vai no payload; a conta contábil é da categoria e não vai', async () => {
    renderAt(SALE_A);
    await ready();
    const field = screen.getByLabelText('Dedutível') as HTMLSelectElement;
    expect(field.value).toBe('true');
    await fillAndSave();
    await waitFor(() => expect(h.create).toHaveBeenCalled());
    const payload = h.create.mock.calls[0][1];
    expect(payload.fiscal_document).toBe(true);
    expect(payload.categories[0].plan_account_uuid).toBeNull();
    await screen.findByDisplayValue('3.1.01 — Receita de vendas').catch(() =>
      expect(screen.getByTestId('advance-allocation-account-0').textContent).toContain('3.1.01')
    );
  });

  it('empresa que não usa fiscal: Não, só leitura', async () => {
    h.useFiscal.current = false;
    renderAt(SALE_A);
    await ready();
    const field = screen.getByLabelText('Dedutível') as HTMLSelectElement;
    await waitFor(() => expect(field.value).toBe('false'));
    expect(field.disabled).toBe(true);
  });
});

describe('rateio', () => {
  it('valor e percentual acompanham um ao outro enquanto a pessoa digita', async () => {
    renderAt(SALE_A);
    await ready();
    type(rowValue(), '85000');
    await waitFor(() => expect(rowPercent().value).toBe('50,00%'));
    type(rowPercent(), '3333');
    await waitFor(() => expect(clean(rowValue().value)).toBe('R$ 566,61'));
    expect(rowPercent().value).toBe('33,33%');
  });

  it('soma diferente do título não salva; acima, a frase é de excesso', async () => {
    renderAt(SALE_A);
    await ready();
    type(rowValue(), '100000');
    await screen.findByText(text.allocation.sumHint);
    fireEvent.click(screen.getByText(text.saveButton));
    await waitFor(() =>
      expect(screen.getAllByText(text.validation.sumMismatch).length).toBeGreaterThan(0)
    );
    expect(h.create).not.toHaveBeenCalled();
    type(rowValue(), '200000');
    await waitFor(() =>
      expect(screen.getAllByText(text.allocation.sumExceeds).length).toBeGreaterThan(0)
    );
  });
});
