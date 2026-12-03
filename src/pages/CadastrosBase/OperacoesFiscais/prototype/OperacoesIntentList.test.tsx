// @vitest-environment jsdom
// Lista de Operações por intenção (T-05; ESP-08, aceites 8 e 10; ESP-13, aceites 3 e 4) — onda F5 da fila fiscal,
// 03/12/2026. Serviço simulado; textos em PT-BR.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import type { OperationIntentRow, OperationPackageItem } from '@/pages/Fiscal/prototype/operationFiscalService';

const mocks = vi.hoisted(() => ({
  permissions: new Set<string>(),
  list: vi.fn(),
  pkg: vi.fn(),
  apply: vi.fn(),
  deactivate: vi.fn(),
  impact: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({
    can: (p: string) => mocks.permissions.has(p),
    canAny: () => false,
    canAll: () => false,
  }),
}));
vi.mock('@/components/ui/toaster', () => ({ toaster: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock('@/pages/Fiscal/prototype/productFiscalService', () => ({
  useFiscalCatalogs: () => ({
    entries: [{ kind: 'cfop', code: '5101', description: 'Venda de produção do estabelecimento', valid_from: '2000-01-01' }],
    loading: false,
  }),
}));
vi.mock('@/pages/Fiscal/prototype/operationFiscalService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/pages/Fiscal/prototype/operationFiscalService')>()),
  listOperationsByIntent: mocks.list,
  getOperationPackage: mocks.pkg,
  applyOperationPackage: mocks.apply,
  deactivateOperationCopies: mocks.deactivate,
  getOperationImpact: mocks.impact,
}));

import OperacoesIntentList from './OperacoesIntentList';

const row = (over: Partial<OperationIntentRow> & Pick<OperationIntentRow, 'uuid' | 'name'>): OperationIntentRow => ({
  description: null,
  template_name: null,
  origin_kind: 'own',
  intent_group: 'vender',
  direction: 'saida',
  operation_type: { uuid: 'ot-venda', name: 'Venda de produção' },
  cfop: '5101',
  usage_90d: 4,
  is_enabled: true,
  missing: [],
  similar_key: null,
  unsupported: null,
  ...over,
});

const ROWS: OperationIntentRow[] = [
  row({ uuid: 'op-15', name: 'Venda de milho', template_name: 'Venda de milho', origin_kind: 'template', usage_90d: 12 }),
  row({ uuid: 'op-17', name: 'Venda de soja — Tocantins', template_name: 'Venda de produção própria', origin_kind: 'renamed', usage_90d: 0 }),
  row({
    uuid: 'op-13',
    name: 'Compra de adubo',
    intent_group: 'comprar',
    direction: 'entrada',
    operation_type: { uuid: 'ot-compra', name: 'Compra' },
    cfop: '1101',
    missing: [{ kind: 'uf_rule', uf: 'GO' }],
  }),
  row({
    uuid: 'op-36',
    name: 'Compra de insumos importados',
    intent_group: 'comprar',
    direction: 'entrada',
    operation_type: { uuid: 'ot-import', name: 'Importação' },
    cfop: '3101',
    unsupported: 'import',
  }),
];

const PACKAGE: OperationPackageItem[] = [
  {
    uuid: 'm-1',
    name: 'Venda de produção própria',
    intent_group: 'vender',
    operation_type: { uuid: 'ot-venda', name: 'Venda de produção' },
    direction: 'saida',
    usage: 'Venda de grãos colhidos na fazenda.',
    example: 'Ex.: soja para a trading.',
    cfop: { inside: '5101', outside: '6101', export: null, export_enabled: false },
    validated_by: { name: 'Equipe fiscal Cerne', at: '2026-11-28' },
    unsupported: null,
    readiness: [
      { regime: 'normal', status: 'ready' },
      { regime: 'simples', status: 'incomplete' },
    ],
    in_use: true,
  },
  {
    uuid: 'm-2',
    name: 'Compra de sementes',
    intent_group: 'comprar',
    operation_type: { uuid: 'ot-compra', name: 'Compra' },
    direction: 'entrada',
    usage: 'Compra de sementes para o plantio.',
    example: 'Ex.: semente de soja certificada.',
    cfop: { inside: '1101', outside: '2101', export: null, export_enabled: false },
    validated_by: null,
    unsupported: null,
    readiness: [{ regime: 'normal', status: 'ready' }],
    in_use: false,
  },
  {
    uuid: 'm-36',
    name: 'Compra de insumos importados',
    intent_group: 'comprar',
    operation_type: { uuid: 'ot-import', name: 'Importação' },
    direction: 'entrada',
    usage: 'Entrada de mercadoria do exterior.',
    example: 'Ex.: defensivo importado.',
    cfop: { inside: '3101', outside: null, export: null, export_enabled: false },
    validated_by: null,
    unsupported: 'import',
    readiness: [],
    in_use: false,
  },
];

beforeAll(() => {
  if (!HTMLElement.prototype.scrollTo) HTMLElement.prototype.scrollTo = () => undefined;
});

beforeEach(() => {
  mocks.permissions.clear();
  mocks.list.mockResolvedValue(ROWS);
  mocks.pkg.mockResolvedValue(PACKAGE);
  mocks.apply.mockResolvedValue({ created: [{ uuid: 'op-90', name: 'Compra de sementes' }], skipped: 0 });
  mocks.deactivate.mockResolvedValue({ deactivated: 1 });
  mocks.impact.mockResolvedValue({ drafts: 2, exceptions: 0, messages: 0, draft_link: null });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.localStorage.clear();
});

function renderList() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/cadastros-base/operacoes']}>
          <Routes>
            <Route path="/cadastros-base/operacoes" element={<OperacoesIntentList />} />
            <Route path="/cadastros-base/operacoes/:uuid" element={<p>detalhe aberto</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

describe('lista de Operações por intenção', () => {
  it('quem só consulta vê a lista agrupada, sem criar nem desativar cópias', async () => {
    mocks.permissions.add('natop_view');
    renderList();
    expect(await screen.findByText('Venda de soja — Tocantins')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Usar modelos' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nova operação' })).toBeNull();
    // Linhas de grupo na ordem da T-05, com a contagem.
    expect(screen.getByText('Vender · 2')).toBeTruthy();
    expect(screen.getByText('Comprar e receber · 2')).toBeTruthy();
    // Origem, modelo, uso, CFOP com a descrição e selo de indisponível.
    expect(screen.getByText('Cópia renomeada')).toBeTruthy();
    expect(screen.getByText('Modelo: Venda de produção própria')).toBeTruthy();
    expect(screen.getAllByText('Sem uso').length).toBeGreaterThan(0);
    expect(screen.getByText('12 notas')).toBeTruthy();
    expect(screen.getAllByText('Venda de produção do estabelecimento').length).toBe(2);
    expect(screen.getAllByText('Indisponível').length).toBeGreaterThan(0);
    // Parecidas: o aviso aparece, sem a ação.
    expect(screen.getByText('Há 2 Operações ativas com o mesmo tipo, direção e CFOP: Venda de milho, Venda de soja — Tocantins.')).toBeTruthy();
    expect(screen.queryByText('Desativar cópias')).toBeNull();
  });

  it('filtro rápido "Sem uso" e "Incompletas"; a linha abre o detalhe', async () => {
    mocks.permissions.add('natop_view');
    renderList();
    await screen.findByText('Venda de milho');
    fireEvent.click(screen.getByRole('tab', { name: 'Sem uso' }));
    expect(screen.queryByText('Venda de milho')).toBeNull();
    expect(screen.getByText('Venda de soja — Tocantins')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Incompletas' }));
    expect(screen.getByText('Compra de adubo')).toBeTruthy();
    expect(screen.queryByText('Venda de soja — Tocantins')).toBeNull();
    fireEvent.click(screen.getByText('Compra de adubo'));
    expect(await screen.findByText('detalhe aberto')).toBeTruthy();
  });

  it('"Usar modelos" cria só os livres e avisa quantas foram criadas', async () => {
    mocks.permissions.add('natop_view').add('natop_create');
    renderList();
    await screen.findByText('Venda de milho');
    fireEvent.click(screen.getByRole('button', { name: 'Usar modelos' }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Compra de sementes')).toBeTruthy();
    expect(within(dialog).getByText('Já criada')).toBeTruthy();
    expect(within(dialog).getAllByText('Regime normal: Pronto')).toHaveLength(2);
    expect(within(dialog).getByText('Simples Nacional: Incompleto')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Criar 1 Operação' }));
    await waitFor(() => expect(mocks.apply).toHaveBeenCalledWith(['m-2']));
    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledWith({ title: '1 Operação criada.' }));
  });

  it('"Desativar cópias": escolhe a que fica e grava com o registro de alterações', async () => {
    mocks.permissions.add('natop_view').add('natop_edit');
    renderList();
    await screen.findByText('Venda de milho');
    fireEvent.click(screen.getByText('Desativar cópias'));
    const choose = await screen.findByRole('dialog');
    // A mais usada fica marcada; a outra será desativada.
    expect(within(choose).getByText('Continua ativa')).toBeTruthy();
    expect(within(choose).getByText('Será desativada')).toBeTruthy();
    fireEvent.click(within(choose).getByRole('button', { name: 'Continuar' }));
    // Segundo passo (registro de alterações): o primeiro diálogo ainda pode estar saindo, então busca na tela toda.
    expect(await screen.findByText('2 notas em digitação')).toBeTruthy();
    expect(screen.getByText('1 Operação desativada')).toBeTruthy();
    expect(mocks.impact).toHaveBeenCalledWith('op-17');
    // Sem motivo, o registro recusa no próprio diálogo (área da Operação exige motivo).
    fireEvent.click(await screen.findByRole('button', { name: 'Desativar' }));
    expect(await screen.findByText('Informe o motivo da alteração.')).toBeTruthy();
    expect(mocks.deactivate).not.toHaveBeenCalled();
    fireEvent.change(screen.getByPlaceholderText('Ex.: ajuste pedido pelo contador'), { target: { value: 'Cópias do mesmo cenário' } });
    fireEvent.click(screen.getByRole('button', { name: 'Desativar' }));
    await waitFor(() =>
      expect(mocks.deactivate).toHaveBeenCalledWith(
        expect.objectContaining({ keep_uuid: 'op-15', deactivate_uuids: ['op-17'], reason: 'Cópias do mesmo cenário' })
      )
    );
    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledWith({ title: '1 Operação desativada.' }));
  });

  it('sem Operação nenhuma, o estado vazio guiado oferece os modelos', async () => {
    mocks.permissions.add('natop_view').add('natop_create');
    mocks.list.mockResolvedValue([]);
    renderList();
    expect(await screen.findByText('Nenhuma Operação cadastrada')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Usar modelos' }).length).toBeGreaterThan(1);
  });

  it('erro na consulta oferece tentar de novo', async () => {
    mocks.permissions.add('natop_view');
    mocks.list.mockRejectedValue(new Error('falhou'));
    renderList();
    await waitFor(() => expect(mocks.list).toHaveBeenCalled());
    const retry = await screen.findByRole('button', { name: /tentar/i });
    mocks.list.mockResolvedValue(ROWS);
    fireEvent.click(retry);
    expect(await screen.findByText('Venda de milho')).toBeTruthy();
  });
});
