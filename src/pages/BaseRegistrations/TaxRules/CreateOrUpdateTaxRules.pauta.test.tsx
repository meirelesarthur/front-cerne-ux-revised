// @vitest-environment jsdom
// Regra fiscal igual à do front oficial (29/12/2026): a modalidade Pauta (1) fica à vista, desabilitada e com o motivo; o
// cadastro antigo que já a usa mostra o aviso; CEST, cClassTrib e CST do IS só aceitam o tamanho certo.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languagePtBr } from '@/constants/languages/languagePtBr';
import { taxRulesDemoRoutes } from '@/mocks/dev-api/handlers/taxRulesDemo';
import { taxRuleSchema } from '@/validations/schemas/BaseRegistrations/tax-rule-schema';

import type { MockRequest } from '@/mocks/dev-api';
import type { TaxRuleData, TaxRuleListItem } from '@/@types/v2/TaxRules';

// O formulário inteiro monta devagar no jsdom (até 9 s com a máquina ocupada): prazo maior, mesmas conferências.
vi.setConfig({ testTimeout: 30000 });

const update = vi.hoisted(() => vi.fn());

function call(method: string, path: string, input: { params?: Record<string, unknown>; body?: unknown } = {}) {
  for (const route of taxRulesDemoRoutes) {
    const match = path.match(route.pattern);
    if (route.method === method && match) {
      return route.handler({ method, path, params: input.params ?? {}, body: input.body, match, header: () => undefined } as MockRequest);
    }
  }
  throw new Error(`sem rota: ${method} ${path}`);
}
const rows = (params: Record<string, unknown> = {}) => call('get', '/tax-rules', { params }).body as TaxRuleListItem[];
const uuidOf = (name: string) => rows().find((row) => row.name === name)?.uuid as string;

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: languagePtBr.BR }) }));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ hasFarm: true, can: () => true }) }));
vi.mock('@/hooks/useRequest', () => ({
  useRequest: (options: { asyncFunction: (data: unknown) => Promise<unknown> }) => ({
    mutateAsync: (data: unknown) => options.asyncFunction(data).catch(() => undefined),
    isPending: false,
  }),
}));
vi.mock('@/services/v2/TaxRules/tax-rule-service', () => ({
  createTaxRule: vi.fn(),
  updateTaxRule: update,
  getTaxRuleByUuid: async (uuid: string) => ({ data: call('get', `/tax-rules/${uuid}`).body }),
  getTaxRuleOptions: async () => ({ data: call('get', '/tax-rules/options').body }),
}));

import CreateOrUpdateTaxRules from './CreateOrUpdateTaxRules';

const text = languagePtBr.BR.taxRules.taxRule.form;

function renderEdit(name: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[`/cadastros-base/regras-fiscais/modelos/${uuidOf(name)}`]}>
          <Routes>
            <Route path="/cadastros-base/regras-fiscais/modelos/:taxRuleId" element={<CreateOrUpdateTaxRules />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

function openModality() {
  const label = Array.from(document.body.querySelectorAll('label')).find((node) => (node.textContent ?? '').startsWith(text.fields.modalityBc));
  const trigger = label?.closest('[data-scope="field"]')?.querySelector('[data-scope="select"][data-part="trigger"]');
  if (!trigger) throw new Error('seletor da modalidade não encontrado');
  fireEvent.pointerDown(trigger, { button: 0, pointerType: 'mouse' });
  fireEvent.click(trigger);
}

afterEach(() => {
  cleanup();
  update.mockReset();
});

describe('Regra fiscal: Pauta e códigos de tamanho fixo', () => {
  it('a Pauta aparece desabilitada, com o motivo; as outras modalidades seguem livres', async () => {
    renderEdit('Milho em grão — venda interna');
    await waitFor(() => expect(screen.getByDisplayValue('Milho em grão — venda interna')).toBeTruthy());
    openModality();
    const pauta = await screen.findByRole('option', { name: /Pauta/ });
    expect(pauta.textContent).toContain(text.fields.modalityBcPautaDisabled);
    expect(pauta.hasAttribute('data-disabled') || pauta.getAttribute('aria-disabled') === 'true').toBe(true);
    expect((await screen.findByRole('option', { name: /3 - Valor da opera/ })).hasAttribute('data-disabled')).toBe(false);
    expect(screen.queryByText(text.fields.modalityBcPautaWarning)).toBeNull();
  });

  it('o cadastro antigo com Pauta mostra o valor e o aviso para trocar', async () => {
    renderEdit('Venda de grãos (pauta antiga)');
    expect((await screen.findAllByText(text.fields.modalityBcPautaWarning)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/1 - Pauta \(Valor\)/).length).toBeGreaterThan(0);
  });

  it('CEST 7, cClassTrib 6 e CST do IS 3 dígitos: incompleto não passa, vazio passa', async () => {
    const schema = taxRuleSchema(languagePtBr.BR);
    const messageOf = async (field: string, value: string | null) => {
      try {
        await schema.validateAt(field, { [field]: value });
        return null;
      } catch (error) {
        return (error as Error).message;
      }
    };
    expect(await messageOf('cest', '01')).toBe(text.validation.cestDigits);
    expect(await messageOf('cest', '1700100')).toBeNull();
    expect(await messageOf('cest', null)).toBeNull();
    expect(await messageOf('c_class_trib', '2000')).toBe(text.validation.cClassTribDigits);
    expect(await messageOf('c_class_trib', '200038')).toBeNull();
    expect(await messageOf('cst_is', '1234')).toBe(text.validation.cstIsDigits);
    expect(await messageOf('cst_is', '')).toBeNull();
  });
});

describe('simulador das Regras fiscais', () => {
  it('lista só Nome e Status, com busca sem acento e paginação', () => {
    expect(Object.keys(rows()[0]).sort()).toEqual(['is_enabled', 'name', 'uuid']);
    expect(rows({ search: 'graos' }).map((row) => row.name)).toEqual(['Venda de grãos (pauta antiga)']);
    expect(call('get', '/tax-rules', { params: { per_page: 2, page: 2 } }).meta).toMatchObject({ current_page: 2, per_page: 2, total: rows().length });
  });

  it('recusa a Pauta e o código incompleto com a frase da tela; grava o resto', () => {
    const uuid = uuidOf('Milho em grão — venda interna');
    const current = call('get', `/tax-rules/${uuid}`).body as TaxRuleData;
    expect(call('put', `/tax-rules/${uuid}`, { body: { ...current, modality_bc: 1 } })).toMatchObject({
      status: 422,
      errors: { modality_bc: [text.fields.modalityBcPautaDisabled] },
    });
    expect(call('put', `/tax-rules/${uuid}`, { body: { ...current, cest: '12' } }).errors).toEqual({ cest: [text.validation.cestDigits] });
    expect((call('put', `/tax-rules/${uuid}`, { body: { ...current, is_enabled: false } }).body as TaxRuleData).is_enabled).toBe(false);
  });
});
