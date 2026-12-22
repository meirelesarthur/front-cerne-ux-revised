// @vitest-environment jsdom
// Criação da Operação pelo seletor por intenção (C-11), com `FISCAL_PROTOTYPE` (onda F5 da fila fiscal, 03/12/2026):
// modelo vindo de `?modelo=`, nome repetido recusado na tela, parecidas pelo cenário, modelo indisponível com a
// mensagem de bloqueio, criar e abrir o detalhe, recusa do servidor no campo certo.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import type { OperationIntentRow, OperationPackageItem } from '@/pages/Fiscal/prototype/operationFiscalService';

import type { OperationTemplate } from '../operationService';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  pkg: vi.fn(),
  templates: vi.fn(),
  create: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: (p: string) => p === 'natop_create' || p === 'natop_view', canAny: () => false, canAll: () => false }),
}));
vi.mock('@/components/ui/toaster', () => ({ toaster: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock('../OperationTypeFacts', () => ({ OperationTypeFacts: () => <p>fatos do tipo</p>, OperationLink: () => null }));
vi.mock('../financialCategories', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../financialCategories')>()),
  listFinancialCategoryOptions: async () => [],
}));
vi.mock('../operationService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../operationService')>()),
  listOperationTemplates: mocks.templates,
  createOperation: mocks.create,
}));
vi.mock('@/pages/Fiscal/prototype/operationFiscalService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/pages/Fiscal/prototype/operationFiscalService')>()),
  listOperationsByIntent: mocks.list,
  getOperationPackage: mocks.pkg,
}));

import CreateOrUpdateOperacao from '../CreateOrUpdateOperacao';

const cfop = (inside: string | null, outside: string | null) => ({ inside, outside, export: null, export_enabled: false });

const item = (over: Partial<OperationPackageItem> & Pick<OperationPackageItem, 'uuid' | 'name'>): OperationPackageItem => ({
  intent_group: 'comprar',
  operation_type: { uuid: 'ot-compra', name: 'Compra' },
  direction: 'entrada',
  usage: 'Uso do modelo.',
  example: 'Ex.: exemplo.',
  cfop: cfop('1101', '2101'),
  validated_by: null,
  unsupported: null,
  readiness: [{ regime: 'normal', status: 'ready' }],
  in_use: false,
  ...over,
});

const PACKAGE: OperationPackageItem[] = [
  item({ uuid: 'm-1', name: 'Venda de produção própria', intent_group: 'vender', direction: 'saida', operation_type: { uuid: 'ot-venda', name: 'Venda' }, cfop: cfop('5101', '6101') }),
  item({ uuid: 'm-2', name: 'Compra de sementes' }),
  item({ uuid: 'm-36', name: 'Compra de insumos importados', operation_type: { uuid: 'ot-import', name: 'Importação' }, cfop: cfop('3101', null), unsupported: 'import' }),
];

// 19/12/2026: a direção e o "gera financeiro" com que a Operação nasce vêm do modelo (são da Operação); o Tipo só tem a
// natureza (direção normal).
const TEMPLATES = PACKAGE.map((p) => ({
  uuid: p.uuid,
  name: p.name,
  direction: p.direction,
  generates_financial: true,
  operation_type: { uuid: p.operation_type.uuid, name: p.operation_type.name, nature_direction: p.direction, purchase_use: null, moves_stock: false },
  financial_category_uuid: null,
  requires_purchase_order: false,
})) as unknown as OperationTemplate[];

const row = (over: Partial<OperationIntentRow> & Pick<OperationIntentRow, 'uuid' | 'name'>): OperationIntentRow => ({
  description: null,
  template_name: null,
  origin_kind: 'own',
  intent_group: 'comprar',
  direction: 'entrada',
  operation_type: { uuid: 'ot-compra', name: 'Compra' },
  cfop: '1101',
  usage_90d: 1,
  is_enabled: true,
  missing: [],
  similar_key: null,
  unsupported: null,
  ...over,
});

const ROWS: OperationIntentRow[] = [
  row({ uuid: 'op-13', name: 'Compra de adubo' }),
  row({ uuid: 'op-15', name: 'VENDA DE PRODUCAO PROPRIA', intent_group: 'vender', direction: 'saida', operation_type: { uuid: 'ot-venda', name: 'Venda' }, cfop: '5101', is_enabled: false }),
];

beforeAll(() => {
  if (!HTMLElement.prototype.scrollTo) HTMLElement.prototype.scrollTo = () => undefined;
});

beforeEach(() => {
  mocks.list.mockResolvedValue(ROWS);
  mocks.pkg.mockResolvedValue(PACKAGE);
  mocks.templates.mockResolvedValue(TEMPLATES);
  mocks.create.mockResolvedValue({ success: true, data: { uuid: 'op-90', name: 'Compra de sementes da safra' } });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.localStorage.clear();
});

function renderCreate(query = '') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[`/cadastros-base/operacoes/novo${query}`]}>
          <Routes>
            <Route path="/cadastros-base/operacoes/novo" element={<CreateOrUpdateOperacao />} />
            <Route path="/cadastros-base/operacoes/:uuid" element={<p>detalhe aberto</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

const nameInput = () => {
  const input = document.querySelector('input[name="name"]');
  if (!input) throw new Error('campo do nome não encontrado');
  return input as HTMLInputElement;
};

describe('criação pelo seletor por intenção (flag ligada)', () => {
  it('o modelo de ?modelo= já vem escolhido, com o nome sugerido e o aviso de parecida pelo cenário', async () => {
    // (O texto do seletor depende do motor do combobox, que não sincroniza no jsdom; o nome sugerido e o aviso
    // provam o modelo escolhido.)
    renderCreate('?modelo=m-2');
    await waitFor(() => expect(nameInput().value).toBe('Compra de sementes'));
    expect(await screen.findByText('Já existe Operação ativa com o mesmo tipo, direção e CFOP: Compra de adubo.')).toBeTruthy();
    expect(screen.getByText('Abrir Compra de adubo').closest('a')?.getAttribute('href')).toBe('/cadastros-base/operacoes/op-13');
  });

  it('nome repetido (sem acento e sem caixa) é recusado na tela, mesmo de Operação inativa', async () => {
    renderCreate('?modelo=m-1');
    await waitFor(() => expect(nameInput().value).toBe('Venda de produção própria'));
    expect(await screen.findByText('Já existe uma Operação com este nome. Use outro nome ou abra a existente.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(mocks.create).not.toHaveBeenCalled());
  });

  it('modelo indisponível mostra o motivo e o próximo passo e não cria', async () => {
    renderCreate('?modelo=m-36');
    expect(await screen.findByText('Notas de importação não são emitidas pelo Cerne.')).toBeTruthy();
    expect(screen.getByText('Emita esta nota no sistema do seu contador e escolha outra situação ou outro modelo aqui.')).toBeTruthy();
    expect(await screen.findByText('O Cerne ainda não emite este cenário. Escolha outro modelo.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(mocks.create).not.toHaveBeenCalled());
  });

  it('cria e abre o detalhe da Operação criada', async () => {
    renderCreate('?modelo=m-2');
    await waitFor(() => expect(nameInput().value).toBe('Compra de sementes'));
    fireEvent.change(nameInput(), { target: { value: 'Compra de sementes da safra' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith(
        // 19/12/2026: Entrada/Saída obrigatória, sugerida pelo modelo.
        expect.objectContaining({ template_uuid: 'm-2', name: 'Compra de sementes da safra', operation_type_uuid: 'ot-compra', direction: 'entrada' })
      )
    );
    expect(await screen.findByText('detalhe aberto')).toBeTruthy();
    expect(mocks.toastSuccess).toHaveBeenCalledWith({ title: 'Operação criada.' });
  });

  it('recusa do servidor vai para o campo certo', async () => {
    mocks.create.mockRejectedValue({
      response: { data: { message: 'Já existe uma Operação com este nome. Use outro nome ou abra a existente.', errors: { name: ['Já existe uma Operação com este nome. Use outro nome ou abra a existente.'] } } },
    });
    renderCreate('?modelo=m-2');
    await waitFor(() => expect(nameInput().value).toBe('Compra de sementes'));
    fireEvent.change(nameInput(), { target: { value: 'Compra de sementes nova' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Já existe uma Operação com este nome. Use outro nome ou abra a existente.')).toBeTruthy();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(screen.queryByText('detalhe aberto')).toBeNull();
  });
});
