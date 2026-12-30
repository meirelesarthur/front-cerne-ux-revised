// @vitest-environment jsdom
// Aba "Códigos nos fornecedores" (29/12/2026, como no front oficial): colunas, selo e resumo do padrão, marcar e
// retirar o padrão, fornecedor inativo, exclusão com aviso do último código e recusa mostrada na linha.
import { useState } from 'react';

import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languages } from '@/constants/languages';

import type { ProductRecordData, ProductSupplierLink } from '@/utils/productRecordRules';

import { EMPTY_RECORD } from './ProductRecordForm';
import type { ProductRecordOptions } from './productRecordService';
import { ProductSupplierCodesSection } from './ProductSupplierCodesSection';

vi.mock('@/hooks/useLanguage', async () => {
  const { languages: all } = await import('@/constants/languages');
  return { useLanguage: () => ({ languageGB: all.BR }) };
});

const T = languages.BR.productRecord.suppliers;

const OPTIONS = {
  suppliers: [
    { uuid: 's1', name: 'AgroNutri', document: '00.000.000/0001-01', is_enabled: true },
    { uuid: 's2', name: 'Posto Central', document: '00.000.000/0001-02', is_enabled: true },
    { uuid: 's3', name: 'Loja Fechada', document: '00.000.000/0001-03', is_enabled: false },
  ],
} as unknown as ProductRecordOptions;

const line = (key: string, supplier_uuid: string, is_default = false): ProductSupplierLink => ({
  key,
  supplier_uuid,
  supplier_code: key,
  unit: 'SC',
  conversion: 'multiply',
  factor: 50,
  is_default,
  last_operation: key === 'A-1' ? 'Compra de fertilizantes' : null,
  updated_at: null,
});

let current: ProductRecordData;

function Harness({ links, errors = {}, readOnly = false }: { links: ProductSupplierLink[]; errors?: Record<string, string>; readOnly?: boolean }) {
  const [data, setData] = useState<ProductRecordData>({ ...EMPTY_RECORD, suppliers: links });
  current = data;
  return <ProductSupplierCodesSection data={data} onChange={setData} errors={errors} options={OPTIONS} readOnly={readOnly} />;
}

const show = (props: Parameters<typeof Harness>[0]) =>
  render(
    <ChakraProvider value={system}>
      <Harness {...props} />
    </ChakraProvider>
  );

const summary = () => screen.getByTestId('default-provider-summary').textContent;
const toggleOf = (action: string, supplier: string, code: string) =>
  screen.getByRole('checkbox', { name: `${action}: ${supplier} ${code}` }) as HTMLInputElement;

describe('ProductSupplierCodesSection', () => {
  afterEach(cleanup);

  it('em leitura: colunas do oficial, selo e resumo do padrão, sem campos nem ações', () => {
    show({ links: [line('A-1', 's1', true), line('B-1', 's2')], readOnly: true });
    const table = screen.getByRole('table', { name: T.ariaLabel });
    [T.columns.provider, T.columns.code, T.columns.unit, T.columns.factor, T.columns.lastOperation, T.columns.updated].forEach(
      (header) => expect(within(table).getByText(header)).toBeTruthy()
    );
    expect(within(table).queryByText(T.columns.actions)).toBeNull();
    expect(within(screen.getByTestId('supplier-0')).getByText(T.defaultBadge)).toBeTruthy();
    expect(within(table).getByText('Compra de fertilizantes')).toBeTruthy();
    expect(summary()).toBe(T.summaryCurrent.replace('{name}', 'AgroNutri'));
    expect(screen.queryByTestId('supplier-code-entry')).toBeNull();
  });

  it('sem códigos: a frase do vazio e nenhum padrão', () => {
    show({ links: [] });
    expect(screen.getByText(T.empty)).toBeTruthy();
    expect(summary()).toBe(T.summaryNone);
  });

  it('marca outro fornecedor como padrão e depois retira; o inativo não pode ser marcado', async () => {
    show({ links: [line('A-1', 's1', true), line('B-1', 's2'), line('C-1', 's3')] });
    expect(toggleOf(T.inactiveCannotDefault, 'Loja Fechada', 'C-1').disabled).toBe(true);
    fireEvent.click(toggleOf(T.setDefault, 'Posto Central', 'B-1'));
    await waitFor(() => expect(current.suppliers.map((s) => s.is_default)).toEqual([false, true, false]));
    fireEvent.click(toggleOf(T.unsetDefault, 'Posto Central', 'B-1'));
    await waitFor(() => expect(current.suppliers.some((s) => s.is_default)).toBe(false));
    expect(summary()).toBe(T.summaryNone);
  });

  it('adicionar sem preencher acusa os campos e não grava', () => {
    show({ links: [] });
    fireEvent.click(screen.getByRole('button', { name: T.add }));
    expect(screen.getAllByText(languages.BR.productRecord.problems.required)).toHaveLength(2);
    expect(current.suppliers).toHaveLength(0);
  });

  it('excluir pergunta antes; o último código do padrão avisa e tira a marca', async () => {
    show({ links: [line('A-1', 's1', true), line('B-1', 's2')] });
    fireEvent.click(screen.getByRole('button', { name: T.removeRow.replace('{name}', 'A-1') }));
    expect(await screen.findByText(T.removeTitle.replace('{code}', 'A-1'))).toBeTruthy();
    expect(screen.getByText(T.lastCodeWarning)).toBeTruthy();
    expect(current.suppliers).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: T.removeConfirm }));
    await waitFor(() => expect(current.suppliers.map((s) => s.key)).toEqual(['B-1']));
    expect(current.suppliers[0].is_default).toBe(false);
  });

  it('a recusa do servidor aparece na linha dela', () => {
    const { code_taken } = languages.BR.productRecord.problems;
    show({ links: [line('A-1', 's1')], errors: { 'suppliers.0.supplier_code': code_taken } });
    expect(within(screen.getByTestId('supplier-0')).getByText(code_taken)).toBeTruthy();
  });
});
