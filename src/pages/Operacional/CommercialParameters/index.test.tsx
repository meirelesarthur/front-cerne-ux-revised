// @vitest-environment jsdom
// "Parâmetros comerciais": a Operação padrão aparece na seção "Orçamento"; salvar envia SÓ
// `budget_default_operation_uuid` e invalida os padrões do orçamento; 422 no campo; sem fazenda, estado informativo.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { AxiosError } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { navigationPermissions } from '@/config/v2/navigationPermissions';
import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

const state = vi.hoisted(() => ({
  hasFarm: true,
  permissions: new Set<string>(['tenant-parameters_edit']),
  request: null as null | {
    asyncFunction: (data: any) => Promise<unknown>;
    actionSuccess: (data: any) => void;
    isHandledError?: (error: unknown) => boolean;
  },
  data: {
    calc_icms_desonerado: true,
    budget_default_operation: { uuid: 'op-venda', code: 12, description: 'Venda de produção' },
  } as Record<string, unknown>,
}));
const service = vi.hoisted(() => ({ update: vi.fn(), get: vi.fn() }));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ languageGB: getLanguageRouter(languageContextTypes.BR) }),
}));
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ hasFarm: state.hasFarm, can: (p: string) => state.permissions.has(p) }),
}));
vi.mock('@/hooks/useRequest', () => ({
  useRequest: (options: any) => {
    state.request = options;
    return { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false };
  },
}));
vi.mock('@/services/v2/BaseRegistrations/tenantParameters-service', () => ({
  getTenantParameters: (...args: unknown[]) => service.get(...args),
  updateTenantParameters: service.update,
}));
vi.mock('@/services/v2/Operations/operation-options-service', () => ({
  listOperationOptionsPaginated: vi.fn(async () => ({
    success: true,
    message: '',
    data: {
      items: [],
      pagination: { total: 0, count: 0, per_page: 0, current_page: 1, total_pages: 1 },
    },
  })),
}));

import CommercialParameters, { BUDGET_DEFAULTS_QUERY_KEY, commercialParametersPayload } from './index';

const base = getLanguageRouter(languageContextTypes.BR).baseRegistrations.tenantParameters;
const text = base.commercial;

function renderScreen(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/operacional/parametros-comerciais']}>
          <CommercialParameters />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

beforeEach(() => {
  state.hasFarm = true;
  state.permissions = new Set(['tenant-parameters_edit']);
  state.request = null;
  service.update.mockReset();
  service.get.mockReset();
  service.get.mockImplementation(async () => ({ data: state.data }));
});

afterEach(cleanup);

describe('Parâmetros comerciais', () => {
  it('seção "Orçamento" com a Operação gravada ("{code} - {name}")', async () => {
    renderScreen();
    expect(screen.getByText(text.title)).toBeTruthy();
    const section = screen.getByTestId('commercial-parameters-budget');
    expect(section.textContent).toContain(text.sections.budget);
    expect(section.textContent).toContain(base.form.fields.budgetDefaultOperation);
    await waitFor(() => expect(section.textContent).toContain('12 - Venda de produção'));
  });

  it('salvar envia SÓ `budget_default_operation_uuid`; vazio envia null (limpa)', async () => {
    renderScreen();
    await waitFor(() => expect(state.request).not.toBeNull());
    await state.request!.asyncFunction({
      budget_default_operation: { value: 'op-venda', label: '12 - Venda de produção' },
    });
    expect(service.update).toHaveBeenLastCalledWith({ budget_default_operation_uuid: 'op-venda' });
    await state.request!.asyncFunction({ budget_default_operation: null });
    expect(service.update).toHaveBeenLastCalledWith({ budget_default_operation_uuid: null });
    expect(commercialParametersPayload({ budget_default_operation: null })).not.toHaveProperty(
      'calc_icms_desonerado'
    );
  });

  it('após salvar, invalida os padrões do orçamento (`GET /budgets/defaults`)', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    renderScreen(client);
    await waitFor(() => expect(state.request).not.toBeNull());
    act(() => state.request!.actionSuccess(state.data));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: BUDGET_DEFAULTS_QUERY_KEY });
  });

  it('a recusa 422 em `budget_default_operation_uuid` aparece no campo, sem toast', async () => {
    renderScreen();
    await waitFor(() =>
      expect(screen.getByTestId('commercial-parameters-budget').textContent).toContain('12 - Venda de produção')
    );
    const refusal = 'A Operação padrão do orçamento deve ser uma Operação de saída ativa.';
    const error = new AxiosError('erro', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 422,
      data: { message: refusal, errors: { budget_default_operation_uuid: [refusal] } },
      statusText: '',
      headers: {},
      config: {} as never,
    });
    let handled = false;
    act(() => {
      handled = state.request!.isHandledError!(error);
    });
    expect(handled).toBe(true);
    await waitFor(() =>
      expect(screen.getByTestId('commercial-parameters-budget').textContent).toContain(refusal)
    );
  });

  it('sem fazenda ativa: estado informativo, sem chamar o GET', () => {
    state.hasFarm = false;
    renderScreen();
    expect(screen.getByTestId('commercial-parameters-no-farm').textContent).toContain(text.noFarmDescription);
    expect(service.get).not.toHaveBeenCalled();
  });

  it('sem `tenant-parameters_edit`: sem botão salvar; menu guardado pela mesma permissão', () => {
    state.permissions = new Set();
    renderScreen();
    expect(
      screen.queryByRole('button', { name: getLanguageRouter(languageContextTypes.BR).defaltStrings.save })
    ).toBeNull();
    expect(navigationPermissions['ope-ven-par']).toEqual({ permission: 'tenant-parameters_edit' });
  });

  it('textos nos três idiomas', () => {
    for (const lang of [languageContextTypes.BR, languageContextTypes.US, languageContextTypes.ES]) {
      const { commercial, form } = getLanguageRouter(lang).baseRegistrations.tenantParameters;
      expect(commercial.title, String(lang)).toBeTruthy();
      expect(commercial.sections.budget, String(lang)).toBeTruthy();
      expect(commercial.savedToast, String(lang)).toBeTruthy();
      expect(form.fields.budgetDefaultOperation, String(lang)).toBeTruthy();
    }
  });
});
