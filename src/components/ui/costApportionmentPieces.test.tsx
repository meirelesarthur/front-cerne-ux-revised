// @vitest-environment jsdom
// Estados da peça de rateio (C-18) e do diálogo de gravação (impacto, vigência e motivo). Onda F2 da fila
// fiscal (02/12/2026): sem galeria na tela, os estados ficam provados aqui.
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import type { ApportionmentLine } from '@/utils/apportionmentRules';

import { ChangeSaveDialog } from './ChangeSaveDialog';
import { CostApportionment } from './CostApportionment';

afterEach(() => cleanup());

const wrap = (ui: ReactNode) =>
  render(
    <ChakraProvider value={system}>
      <MemoryRouter>{ui}</MemoryRouter>
    </ChakraProvider>
  );

const insumos = {
  uuid: 'c1',
  name: 'Insumos agrícolas',
  classification: 'custeio' as const,
  account: { code: '4.1.1.01.004', name: 'Outros insumos agrícolas' },
  cost_center_uuids: ['cc2'],
};
const material = { uuid: 'c7', name: 'Material de consumo', classification: 'custeio' as const, account: null };
const soja = { uuid: 'cc2', name: 'Soja — Santa Rita' };
const milho = { uuid: 'cc3', name: 'Milho — Santa Rita' };

const line = (over: Partial<ApportionmentLine>): ApportionmentLine => ({
  category: insumos,
  cost_center: soja,
  value: 600,
  percent: 60,
  origin: 'category',
  ...over,
});

describe('C-18 CostApportionment', () => {
  it('em leitura: categoria com a classificação, conta da categoria, "Sem conta contábil", origem e total', () => {
    wrap(
      <CostApportionment
        readOnly
        total={1000}
        lines={[line({}), line({ category: material, cost_center: milho, value: 400, percent: 40, origin: 'product' })]}
        categories={[insumos, material]}
        centers={[soja, milho]}
      />
    );
    expect(screen.getByText('Insumos agrícolas')).toBeTruthy();
    expect(screen.getByText('4.1.1.01.004 · Outros insumos agrícolas')).toBeTruthy();
    expect(screen.getByText('Sem conta contábil')).toBeTruthy();
    expect(screen.getByText('Rateio padrão da categoria')).toBeTruthy();
    expect(screen.getByText('Do produto')).toBeTruthy();
    expect(screen.getByText('Total: R$ 1.000,00')).toBeTruthy();
    // Leitura: nenhum campo editável.
    expect(document.querySelector('input')).toBeNull();
  });

  it('em edição: a soma que não fecha aparece com a diferença, sem ajustar nada', () => {
    const onChange = vi.fn();
    wrap(
      <CostApportionment
        total={1000}
        lines={[line({}), line({ cost_center: milho, value: 300, percent: 30 })]}
        onChange={onChange}
        categories={[insumos]}
        centers={[soja, milho]}
      />
    );
    expect(screen.getByRole('alert').textContent).toBe('O rateio soma 90% (diferença de 10%).');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('aponta a linha sem centro; rateio intocado não acusa erro', () => {
    const { unmount } = wrap(
      <CostApportionment total={100} lines={[line({ cost_center: null, value: 100, percent: 100 })]} onChange={() => undefined} categories={[insumos]} centers={[soja]} />
    );
    expect(screen.getByRole('alert').textContent).toBe('Linha 1: escolha o centro de custo.');
    expect(document.querySelector('[data-row-error]')).toBeTruthy();
    unmount();
    wrap(
      <CostApportionment
        total={100}
        lines={[{ category: null, cost_center: null, value: 100, percent: 100, origin: null }]}
        onChange={() => undefined}
        categories={[insumos]}
        centers={[soja]}
      />
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('"Adicionar linha" traz o que falta para fechar', () => {
    const onChange = vi.fn();
    wrap(
      <CostApportionment total={1000} lines={[line({ value: 700, percent: 70 })]} onChange={onChange} categories={[insumos]} centers={[soja, milho]} />
    );
    fireEvent.click(screen.getByText('Adicionar linha'));
    const next = onChange.mock.calls[0][0] as ApportionmentLine[];
    expect(next).toHaveLength(2);
    expect(next[1]).toMatchObject({ category: insumos, cost_center: null, percent: 30, value: 300, origin: 'adjusted' });
  });
});

describe('Gravação de configuração (C-03 + C-15 + motivo)', () => {
  it('parâmetro fiscal sem motivo é impedido, com o erro no campo', async () => {
    const onConfirm = vi.fn().mockResolvedValue(null);
    wrap(
      <ChangeSaveDialog
        isOpen
        onClose={() => undefined}
        area="operation"
        title="Salvar alterações"
        confirmLabel="Salvar"
        cancelLabel="Cancelar"
        impact={[{ key: 'ops', label: '2 Operações', count: 2 }]}
        onConfirm={onConfirm}
      />
    );
    expect(await screen.findByText('2 Operações')).toBeTruthy();
    fireEvent.click(screen.getByText('Salvar'));
    expect(await screen.findByText('Informe o motivo da alteração.')).toBeTruthy();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('fora do fiscal o motivo é opcional e a vigência padrão é hoje', async () => {
    const onConfirm = vi.fn().mockResolvedValue(null);
    wrap(
      <ChangeSaveDialog
        isOpen
        onClose={() => undefined}
        area="financial_category"
        title="Salvar alterações"
        confirmLabel="Salvar"
        cancelLabel="Cancelar"
        impact={[]}
        onConfirm={onConfirm}
      />
    );
    expect(await screen.findByText('Sem documentos afetados')).toBeTruthy();
    fireEvent.click(screen.getByText('Salvar'));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    const today = new Date();
    const ymd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    expect(onConfirm.mock.calls[0][0]).toEqual({ reason: null, effective_from: ymd });
  });

  it('sem vigência (perfis de acesso, F10), não mostra "Vale a partir de" e grava para hoje', async () => {
    const onConfirm = vi.fn().mockResolvedValue(null);
    wrap(
      <ChangeSaveDialog
        isOpen
        onClose={() => undefined}
        area="profile"
        title="Salvar o perfil"
        confirmLabel="Salvar"
        cancelLabel="Cancelar"
        impact={[]}
        effectiveDate={false}
        onConfirm={onConfirm}
      />
    );
    expect(await screen.findByText('Sem documentos afetados')).toBeTruthy();
    expect(screen.queryByText('Vale a partir de')).toBeNull();
    fireEvent.click(screen.getByText('Salvar'));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    expect(onConfirm.mock.calls[0][0].reason).toBeNull();
  });

  it('faixas e alçadas de compra (F10): a dica da vigência e a linha final do impacto não falam de notas', async () => {
    wrap(
      <ChangeSaveDialog
        isOpen
        onClose={() => undefined}
        area="approval_tier"
        title="Salvar as alçadas"
        confirmLabel="Salvar"
        cancelLabel="Cancelar"
        impact={[{ key: 'awaiting', label: '1 compra aguardando aprovação', count: 1 }]}
        effectiveHint="Vale para as compras enviadas a partir desta data."
        impactFootnote={null}
        onConfirm={vi.fn().mockResolvedValue(null)}
      />
    );
    expect(await screen.findByText('1 compra aguardando aprovação')).toBeTruthy();
    expect(screen.queryByText('Notas já emitidas não mudam.')).toBeNull();
    expect(screen.getByLabelText('Vale para as compras enviadas a partir desta data.')).toBeTruthy();
  });
});
