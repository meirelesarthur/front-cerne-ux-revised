// src/pages/BaseRegistrations/TaxReform/shared/taxReformTestUtils.tsx
// -----------------------------------------------------------------------------
// Fatia 05-G — apoio dos TESTES das tabelas da reforma (não é código de tela, ninguém importa fora de `*.test.*`):
// fixtures no formato do FORMATO-05 (linha, lista, aviso), erro do axios e a casca com Chakra + TanStack Query.
// Escrito sem execução (regra da esteira 116).
// -----------------------------------------------------------------------------

import type { ReactElement } from 'react';

import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { AxiosError } from 'axios';

import { system } from '@/theme';

import type {
  TaxReformCopyInfo,
  TaxReformCounts,
  TaxReformListResult,
  TaxReformRow,
} from '@/@types/v2/TaxReform';

export function axiosError(status: number, data: Record<string, unknown>) {
  return new AxiosError('erro', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config: {} as never,
  });
}

export function makeRow(over: Partial<TaxReformRow> & { uuid: string }): TaxReformRow {
  return {
    row_state: 'standard',
    status: 'active',
    standard_uuid: `std-${over.uuid}`,
    customized_at: null,
    default_changed_at: null,
    default_version: { code: 'padrao-v1' },
    updated_by: null,
    updated_at: null,
    ...over,
  };
}

export function listResult(
  items: TaxReformRow[],
  over: Partial<TaxReformListResult> = {}
): TaxReformListResult {
  const counts: TaxReformCounts = {
    total: items.length,
    standard: items.filter((row) => row.row_state === 'standard').length,
    customized: items.filter((row) => row.row_state === 'customized').length,
    created: items.filter((row) => row.row_state === 'created').length,
    default_changed: items.filter((row) => row.row_state === 'default_changed').length,
  };
  const copy: TaxReformCopyInfo = { status: 'ready', version: 'padrao-v1' };
  return {
    items,
    total: items.length,
    lastPage: 1,
    page: 1,
    perPage: 25,
    copy,
    counts,
    unusedFields: null,
    lawFields: null,
    ...over,
  };
}

export function renderWithProviders(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </ChakraProvider>
  );
  return { client, ...view };
}

/** Todas as funções do serviço como `vi.fn` (use dentro de `vi.hoisted`). */
export const SERVICE_FUNCTIONS = [
  'listTaxReformRows',
  'getTaxReformRow',
  'createTaxReformRow',
  'updateTaxReformRow',
  'setTaxReformRowStatus',
  'checkTaxReformRow',
  'getTaxReformDiff',
  'adoptTaxReformDefault',
  'adoptAllTaxReformDefaults',
  'linkTaxReformClassCst',
  'getTaxReformSummary',
  'listTaxReformHistory',
  'listTaxReformRowHistory',
] as const;
