// @vitest-environment jsdom
// Onda F5 (03/12/2026; protótipo, não portar) — detalhe da Operação (T-06): leitura com as seções na ordem, ações
// por permissão (Contador/Faturista só leitura), edição com a regra por UF nascendo do padrão do regime e o diálogo
// de gravação, e a exclusão de Operação com uso virando o aviso que oferece Desativar.

import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languagePtBr } from '@/constants/languages/languagePtBr';
import { DEMO_FISCAL_CATALOGS } from '@/mocks/dev-api/handlers/fiscalCatalogsDemo';
import type { OperationFiscalDetail } from '@/pages/Fiscal/prototype/operationFiscalService';

import OperacaoDetail from './OperacaoDetail';

const getMock = vi.fn();
const impactMock = vi.fn();
const saveMock = vi.fn();
let permissions = new Set<string>();

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ languageInUse: 'BR', languageGB: languagePtBr.BR }),
}));
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: (p: string) => permissions.has(p), canAny: () => true }),
}));
vi.mock('@/pages/Fiscal/prototype/operationFiscalService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/pages/Fiscal/prototype/operationFiscalService')>()),
  getOperationFiscal: (...a: unknown[]) => getMock(...a),
  getOperationFiscalOptions: async () => ({ issuers: [], products: [], ufs: ['TO', 'GO'], messages: [] }),
  getOperationImpact: (...a: unknown[]) => impactMock(...a),
  listOperationsByIntent: async () => [],
  saveOperationFiscal: (...a: unknown[]) => saveMock(...a),
}));
vi.mock('@/pages/Fiscal/prototype/productFiscalService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/pages/Fiscal/prototype/productFiscalService')>()),
  useFiscalCatalogs: () => ({ entries: Object.values(DEMO_FISCAL_CATALOGS).flat(), loading: false }),
}));
vi.mock('@/pages/Fiscal/prototype/RecordHistory', () => ({ RecordHistory: () => <div data-testid="history" /> }));
vi.mock('@/components/Form/Select', () => ({
  Select: ({ name, label }: { name: string; label?: string }) => <div data-testid={`select-${name}`}>{label}</div>,
}));

const DETAIL: OperationFiscalDetail = {
  uuid: 'op-1',
  name: 'Venda de soja',
  description: null,
  is_enabled: true,
  template: {
    uuid: 'tpl-1',
    name: 'Venda de produção',
    usage: 'Venda da própria produção.',
    example: 'Soja em grão para uma trading.',
    validated_by: { name: 'Helena Prado', at: '2026-12-01' },
  },
  origin_kind: 'renamed',
  operation_type: {
    uuid: 'type-1',
    name: 'Venda',
    // 19/12/2026: o Tipo não tem direção nem "gera financeiro" (são da Operação); natureza de saída.
    purchase_use: null,
    moves_stock: true,
    nature_direction: 'saida',
  },
  type_description: null,
  type_links: [],
  intent_group: 'vender',
  direction: 'saida',
  generates_financial: true,
  finality: '1',
  cfop: { inside: '5101', outside: '6101', export: null, export_enabled: false },
  financial_category: null,
  requires_purchase_order: false,
  regime_defaults: {
    normal: { icms_cst: '00', icms_rate: 12, pis_cst: '01', cofins_cst: '01', ipi_cst: null },
    simples: { icms_csosn: '102', pis_cst: '49', cofins_cst: '49', ipi_cst: null },
  },
  uf_rules: [
    {
      uf: 'TO',
      regime: 'normal',
      issuers: ['Fazenda Boa Vista'],
      values: { icms_cst: '00', icms_rate: 12, pis_cst: '01', cofins_cst: '01' },
      origins: { icms_cst: 'package', icms_rate: 'package', pis_cst: 'package', cofins_cst: 'package' },
      changed_by: {},
      complete: true,
    },
    { uf: 'GO', regime: 'simples', issuers: ['Fazenda Serra Azul'], values: null, origins: {}, changed_by: {}, complete: false },
  ],
  messages: [{ uuid: 'msg-1', title: 'Diferimento do ICMS', excerpt: 'ICMS diferido conforme a legislação.', is_enabled: true, uf: 'TO', product: null }],
  exceptions: [{ uuid: 'exc-1', name: 'Soja com redução em TO', status: 'active' }],
  usage_90d: 12,
  draft_invoices: 2,
  missing: [{ kind: 'uf_rule', uf: 'GO' }],
  similar: [],
  unsupported: null,
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ChakraProvider value={system}>
        <MemoryRouter initialEntries={['/cadastros-base/operacoes/op-1']}>
          <Routes>
            <Route path="/cadastros-base/operacoes/:uuid" element={<OperacaoDetail />} />
          </Routes>
        </MemoryRouter>
      </ChakraProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  getMock.mockReset().mockResolvedValue(structuredClone(DETAIL));
  impactMock.mockReset().mockResolvedValue({ drafts: 2, exceptions: 1, messages: 1, draft_link: '/fiscal/nfe-emitidas' });
  saveMock.mockReset();
  permissions = new Set(['natop_view', 'natop_edit', 'natop_delete']);
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('Detalhe da Operação (T-06)', () => {
  it('abre em leitura com o cabeçalho e as abas na ordem (07/12/2026), o CFOP com descrição e a frase da ordem', async () => {
    renderPage();
    await screen.findByText('Identificação');
    // Ficha no padrão do kit: cabeçalho com abas; as seções da ficha continuam todas na tela, cada uma na sua aba.
    expect(screen.getByTestId('record-header')).toBeTruthy();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Dados',
      'CFOP do cenário',
      'Tributação',
      'Mensagens da nota',
      'Onde é usada',
      'Histórico',
    ]);
    const titles = ['Identificação', 'O que esta Operação faz', 'Produtos permitidos e compra', 'CFOP do cenário', 'Tributação', 'Mensagens da nota', 'Onde é usada'];
    titles.forEach((title) => expect(screen.getAllByText(title).length).toBeGreaterThan(0));
    // Na Operação a completude é indicativa ("Recomendado"), nunca "Falta para emitir".
    expect(screen.queryByText(/Falta para emitir/)).toBeNull();
    expect(screen.getByText('5101 — Venda de produção do estabelecimento')).toBeTruthy();
    expect(screen.getByText('Ao emitir, cria um título a receber.')).toBeTruthy();
    expect(screen.getByText(languagePtBr.BR.operationFiscal.precedence)).toBeTruthy();
    expect(screen.getByText('Soja com redução em TO').closest('a')?.getAttribute('href')).toBe('/cadastros-base/regras-fiscais/exc-1');
    expect(screen.getByText('Diferimento do ICMS').closest('a')?.getAttribute('href')).toBe('/cadastros-base/mensagens-da-nota/msg-1');
    expect(screen.getByText('12 notas')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Comparar com o modelo' })).toBeTruthy();
  });

  it('sem natop_edit e natop_delete (Contador, Faturista): só leitura, sem ações', async () => {
    permissions = new Set(['natop_view']);
    renderPage();
    await screen.findByText('Identificação');
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Desativar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Excluir' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nova mensagem' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Comparar com o modelo' })).toBeTruthy();
  });

  it('na edição, ligar a regra de GO nasce do padrão do Simples e salvar abre o diálogo com o impacto', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Editar' }));
    // A tributação tem aba própria (07/12/2026) e já abre aberta.
    fireEvent.click(screen.getByRole('tab', { name: /Tributação/ }));
    const toggle = (await screen.findByRole('checkbox', { name: 'Usar a regra da Operação em GO' })) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    fireEvent.click(toggle);
    await waitFor(() => expect((screen.getByRole('checkbox', { name: 'Usar a regra da Operação em GO' }) as HTMLInputElement).checked).toBe(true));
    expect(screen.getAllByText('Situação tributária do ICMS (CSOSN)').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByText('Salvar a Operação');
    await screen.findByText('2 notas em digitação');
    expect(impactMock).toHaveBeenCalledWith('op-1');
  });

  it('Operação com uso não é excluída: o aviso oferece Desativar', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }));
    await screen.findByText('Esta Operação não pode ser excluída');
    expect(screen.getByText(languagePtBr.BR.operationFiscal.errors.inUse)).toBeTruthy();
    expect(screen.getByRole('dialog').textContent).toContain('Desativar');
  });

  it('Operação que não existe: aviso com o caminho de volta', async () => {
    getMock.mockReset().mockRejectedValue(Object.assign(new Error('404'), { isAxiosError: true, response: { status: 404, data: {} } }));
    renderPage();
    await screen.findByText(languagePtBr.BR.operationFiscal.errors.notFound);
  });
});
