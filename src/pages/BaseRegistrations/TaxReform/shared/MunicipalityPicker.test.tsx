// @vitest-environment jsdom
// Esteira 116, decisão 11 (18/12) — município do IBS municipal (5060): o campo monta a opção "Nome — UF" (sem o código IBGE) e
// envia `ibge_code` numérico; a recusa 422 `errors.ibge_code` cai no campo. Serviço substituído.
// Escrito sem execução (regra da esteira 116).
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import { buildCityRatesConfig } from '../rates/ratesConfig';
import { MunicipalityPicker } from './MunicipalityPicker';
import { readTaxReformError } from './taxReformErrors';
import { buildFormValues, buildPayload, municipalityLabel } from './taxReformFields';
import { axiosError, renderWithProviders } from './taxReformTestUtils';

const mocks = vi.hoisted(() => ({ list: vi.fn() }));

vi.mock('@/components/ui/toaster', () => ({
  toaster: { success: vi.fn(), error: vi.fn(), create: vi.fn() },
}));
vi.mock('@/services/v2/TaxReform/tax-reform-service', () => ({
  listTaxReformMunicipalities: mocks.list,
}));

const T = languagePtBr.BR.taxReform;
const config = buildCityRatesConfig(T.rates);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('município do IBS municipal', () => {
  it('monta o texto "Nome — UF", sem o código IBGE', () => {
    expect(municipalityLabel({ ibge_code: 5103403, name: 'Cuiabá', uf: 'MT' })).toBe('Cuiabá — MT');
    expect(municipalityLabel({ ibge_code: 5103403 })).toBe('5103403');
  });

  it('busca por nome, mostra "Nome — UF" (sem código) e entrega o código IBGE', async () => {
    mocks.list.mockResolvedValue({
      success: true,
      data: { items: [{ ibge_code: 5103403, name: 'Cuiabá', uf: 'MT' }] },
    });
    const onChange = vi.fn();
    renderWithProviders(
      <MunicipalityPicker
        id="tax-reform-field-ibge_code"
        label="Código IBGE"
        value=""
        placeholder={T.common.form.municipalityPlaceholder}
        onChange={onChange}
      />
    );

    const input = document.getElementById('tax-reform-field-ibge_code') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Cuiab' } });
    const option = await screen.findByText('Cuiabá — MT', {}, { timeout: 3000 });
    expect(screen.queryByText(/5103403/)).toBeNull();
    expect(mocks.list).toHaveBeenCalledWith(expect.objectContaining({ search: 'Cuiab', page: 1 }));

    fireEvent.click(option);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('5103403'));
  });

  it('na alteração da linha mostra o município já gravado', () => {
    renderWithProviders(
      <MunicipalityPicker
        id="tax-reform-field-ibge_code"
        label="Código IBGE"
        value="5103403"
        saved={{ ibge_code: 5103403, name: 'Cuiabá', uf: 'MT' }}
        placeholder={T.common.form.municipalityPlaceholder}
        onChange={vi.fn()}
        disabled
      />
    );
    expect(screen.getByText('Cuiabá — MT')).toBeTruthy();
  });

  it('o corpo da gravação manda `ibge_code` numérico', () => {
    const values = {
      ...buildFormValues(config.fields, null),
      ibge_code: '5103403',
      valid_from: '2029',
      rate: '0,1',
    };
    expect(buildPayload(config.fields, values, 'create')).toEqual({
      ibge_code: 5103403,
      valid_from: '2029-01-01',
      rate: 0.1,
    });
  });

  it('a recusa 422 de município não cadastrado vai para o campo do código IBGE', () => {
    const message = 'O código IBGE 1234567 não é de um município cadastrado.';
    const problem = readTaxReformError(
      axiosError(422, { errors: { ibge_code: [message] } }),
      config.fields,
      T.common.errors
    );
    expect(problem.fields.ibge_code).toBe(message);
  });
});
