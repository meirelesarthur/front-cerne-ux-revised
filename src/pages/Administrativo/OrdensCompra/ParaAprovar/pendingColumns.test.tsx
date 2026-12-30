// @vitest-environment jsdom
// 29/12/2026 (front oficial): lista "Para eu aprovar", uma linha por proposta em decisão.
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { stagePath } from '../prototype/purchaseStage';

import type { PendingMyApprovalRow } from '@/@types/v2/RequestPurchases';

import { buildPendingCells, buildPendingColumns, type PendingColumnsText, showsRoundPhase } from './pendingColumns';
import { pendingRowKey, pendingRowPath } from './PendingMyApprovalList';

const text: PendingColumnsText = {
  table: {
    status: 'Situação',
    code: 'Código',
    requestDate: 'Dt. Pedido',
    justification: 'Descrição/Chamado',
    duration: 'Duração',
    requester: 'Solicitante',
    farm: 'Fazenda',
    responsible: 'Responsável Atual',
    actions: { view: 'Visualizar' },
  },
  proposal: 'Proposta',
  phases: { science: 'Ciência', approval: 'Aprovação' },
};

const row = (overrides: Record<string, unknown> = {}) =>
  ({
    uuid: 'o1',
    code: '0014',
    description: 'Diesel S10',
    stage: 'cotacao',
    kind: 'quotation',
    phase: 'approval',
    value: 1500,
    status: 3,
    status_label: 'Aguardando autorização',
    request_date: '2026-12-10',
    proposal: { uuid: 'p1', provider: { uuid: 'f1', name: 'Posto Modelo' } },
    ...overrides,
  }) as unknown as PendingMyApprovalRow;

const show = (value: PendingMyApprovalRow) => {
  const cells = buildPendingCells(value, text, vi.fn());
  render(
    <ChakraProvider value={system}>
      {cells.status}
      {cells.proposal}
    </ChakraProvider>
  );
};

afterEach(cleanup);

describe('Para eu aprovar', () => {
  it('colunas na ordem do oficial', () => {
    expect(buildPendingColumns(text).map((column) => column.header)).toEqual([
      'Situação',
      'Código',
      'Dt. Pedido',
      'Descrição/Chamado',
      'Proposta',
      'Duração',
      'Solicitante',
      'Fazenda',
      'Responsável Atual',
      '',
    ]);
  });

  it('mostra a situação do pedido, o fornecedor e o valor da proposta', () => {
    show(row());
    expect(screen.getByText('Aguardando autorização')).toBeTruthy();
    expect(screen.getByText('Posto Modelo')).toBeTruthy();
    expect(screen.getByText(/1\.500,00/)).toBeTruthy();
  });

  it('com o pedido já em outra etapa, vale a fase da proposta', () => {
    expect(showsRoundPhase(row({ stage: 'ordem' }))).toBe(true);
    expect(showsRoundPhase(row({ stage: 'ordem', kind: 'standalone' }))).toBe(false);
    show(row({ stage: 'ordem', phase: 'science' }));
    expect(screen.getByText('Ciência')).toBeTruthy();
    expect(screen.queryByText('Aguardando autorização')).toBeNull();
  });

  it('abre o pedido na etapa dele; o mesmo pedido tem uma chave por proposta', () => {
    expect(pendingRowPath(row())).toBe(stagePath('cotacao', 'o1'));
    expect(pendingRowPath(row({ stage: null, kind: 'standalone' }))).toBe(stagePath('ordem', 'o1'));
    expect(pendingRowKey(row())).toBe('o1:p1');
    expect(pendingRowKey(row({ proposal: null }))).toBe('o1');
  });
});
