// @vitest-environment jsdom
// 29/12/2026 (front oficial): "Requisição de origem" só com produto na linha e só quando a API tem a rota.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

const optionsMock = vi.fn();
vi.mock('@/services/v2/Devolutions/devolution-service', () => ({
  listDevolutionRequisitionOptions: (...args: unknown[]) => optionsMock(...args),
}));

import { OriginRequisitionField } from './OriginRequisitionField';

const LABEL = 'Requisição de origem (opcional)';
const SAVED = '0042 · 01/12/2026 · Centro X';

function Harness({ productUuid }: { productUuid: string | null }) {
  const { control } = useForm({
    defaultValues: { items: [{ origin_requisition: { label: SAVED, value: 'linha-42' } }] },
  });
  return (
    <OriginRequisitionField
      control={control}
      name="items.0.origin_requisition"
      label={LABEL}
      hint="Dica"
      availableTemplate="saldo a devolver: {available}"
      productUuid={productUuid}
    />
  );
}

const renderField = (productUuid: string | null) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ChakraProvider value={system}>
        <Harness productUuid={productUuid} />
      </ChakraProvider>
    </QueryClientProvider>
  );

afterEach(() => {
  cleanup();
  optionsMock.mockReset();
});

describe('OriginRequisitionField', () => {
  it('com produto, consulta as requisições dele e mostra o valor gravado', async () => {
    optionsMock.mockResolvedValue([]);
    renderField('prod-1');
    await waitFor(() => expect(screen.getByText(LABEL)).toBeTruthy());
    expect(optionsMock).toHaveBeenCalledWith('prod-1');
    expect(screen.getByText(SAVED)).toBeTruthy();
  });

  it('sem produto na linha, não aparece nem consulta', () => {
    renderField(null);
    expect(screen.queryByText(LABEL)).toBeNull();
    expect(optionsMock).not.toHaveBeenCalled();
  });

  it('com 404 nas opções, não aparece', async () => {
    optionsMock.mockRejectedValue({ response: { status: 404 } });
    renderField('prod-1');
    await waitFor(() => expect(optionsMock).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText(LABEL)).toBeNull());
  });
});
