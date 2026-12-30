// @vitest-environment jsdom
// Tabelas da reforma (alinhamento ao front oficial, 29/12/2026): aba Histórico com "Restaurar" e motivo, histórico só
// de leitura para quem consulta, detalhe da linha da CST x Classe e do Crédito presumido, alcance por CFOP e empate na
// confirmação. O selo "Dado da lei" não existe mais.
import type { ReactElement } from 'react';

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import type { TaxReformHistoryEntry } from '@/@types/v2/TaxReform';

import { CfopReachPanel, TieDetail } from '../choice/ConfirmExtras';
import TaxReformCredits from '../credits';
import TaxReformCsts from '../csts';
import TaxReformRules from '../rules';
import { listResult, makeRow, renderWithProviders } from './taxReformTestUtils';

const T = languagePtBr.BR.taxReform;
const C = T.common;

const state = vi.hoisted(() => ({ canEdit: true, service: {} as Record<string, ReturnType<typeof vi.fn>> }));

vi.mock('@/services/v2/TaxReform/tax-reform-service', () => {
  const names = [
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
    'unlinkTaxReformClassCst',
    'getTaxReformSummary',
    'listTaxReformHistory',
    'listTaxReformRowHistory',
    'restoreTaxReformChange',
    'getTaxReformChoice',
    'getTaxReformCfopReach',
  ];
  names.forEach((name) => {
    state.service[name] = vi.fn();
  });
  return state.service;
});
vi.mock('@/hooks/useLanguage', async () => {
  const { languagePtBr: language } = await import('@/constants/languages/languagePtBr');
  return { useLanguage: () => ({ languageGB: language.BR, languageInUse: 'BR' }) };
});
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: (permission: string) => permission === 'tax-reform_view' || state.canEdit }),
}));

const entry = (over: Partial<TaxReformHistoryEntry> = {}): TaxReformHistoryEntry => ({
  uuid: 'chg-1',
  resource: 'csts',
  event: 'updated',
  eventLabel: null,
  changes: [
    { field: 'description', before: 'Suspensão', after: 'Suspensão total' },
    { field: 'status', before: 'active', after: 'inactive' },
  ],
  author: 'Helena Prado',
  reason: 'Conferido.',
  createdAt: '2026-12-20T10:00:00',
  restorable: true,
  isDefaultUpdate: false,
  ...over,
});

const show = (ui: ReactElement) => renderWithProviders(<MemoryRouter>{ui}</MemoryRouter>);

// O jsdom não tem `CSS.escape`, usado pelo foco dos diálogos do Chakra.
if (!globalThis.CSS?.escape) vi.stubGlobal('CSS', { escape: (value: string) => value });

afterEach(cleanup);

beforeEach(() => {
  state.canEdit = true;
  Object.values(state.service).forEach((fn) => fn.mockReset());
  state.service.getTaxReformSummary.mockResolvedValue({ copy: null, standard_version: null, tables: [] });
  state.service.listTaxReformRows.mockResolvedValue(listResult([]));
  state.service.listTaxReformHistory.mockResolvedValue({ items: [entry()], total: 1, lastPage: 1 });
});

describe('aba Histórico', () => {
  it('mostra o antes e o depois com os rótulos da tela e restaura com motivo', async () => {
    state.service.restoreTaxReformChange.mockResolvedValue(undefined);
    show(<TaxReformCsts />);
    fireEvent.click(screen.getByRole('tab', { name: C.tabs.history }));

    const history = await screen.findByTestId('tax-reform-history');
    expect(await within(history).findByText(C.history.events.updated)).toBeTruthy();
    expect(history.textContent).toContain('Suspensão → Suspensão total');
    expect(history.textContent).toContain(`${C.columns.status}: ${C.status.active} → ${C.status.inactive}`);
    expect(history.textContent).toContain('Motivo: Conferido.');

    fireEvent.click(screen.getByTestId('tax-reform-history-restore-chg-1'));
    fireEvent.click(await screen.findByTestId('tax-reform-restore-confirm'));
    expect(state.service.restoreTaxReformChange).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Alterado por engano.' } });
    fireEvent.click(screen.getByTestId('tax-reform-restore-confirm'));
    await waitFor(() => expect(state.service.restoreTaxReformChange).toHaveBeenCalledWith('chg-1', 'Alterado por engano.'));
  });

  it('quem só consulta vê o histórico sem Restaurar; a atualização da GB também não se restaura', async () => {
    state.canEdit = false;
    state.service.listTaxReformHistory.mockResolvedValue({
      items: [entry(), entry({ uuid: 'chg-2', isDefaultUpdate: true, author: null })],
      total: 2,
      lastPage: 1,
    });
    show(<TaxReformCsts />);
    fireEvent.click(screen.getByRole('tab', { name: C.tabs.history }));
    expect(await screen.findByText(C.history.defaultUpdate)).toBeTruthy();
    expect(screen.getByText(C.history.unknownAuthor)).toBeTruthy();
    expect(screen.queryByText(C.history.restore)).toBeNull();
  });
});

describe('detalhe da linha escolhida', () => {
  it('CST x Classe: grupos, documentos e as contagens das regras de escolha', async () => {
    const row = makeRow({
      uuid: 'r1',
      cst: { code: '200', description: 'Alíquota reduzida' },
      classification: { code: '200034', name: 'Insumos' },
      valid_from: '2026-01-01',
      has_g_trib_regular: true,
      applicable_documents: ['nfe'],
      choice_counts: { ncm: 5, group: 1, recipient: 2, cfop: 3 },
    });
    state.service.listTaxReformRows.mockResolvedValue(listResult([row]));
    state.service.getTaxReformRow.mockResolvedValue(row);
    show(<TaxReformRules />);

    expect(screen.getByTestId('rule-detail-select')).toBeTruthy();
    fireEvent.click(await screen.findByTestId('cell-cst'));
    expect((await screen.findByTestId('rule-choice-counts')).textContent).toBe('NCM 5 · Grupos 1 · Destinatários 2 · CFOP 3');
    expect(screen.getByTestId('rule-flag-has_g_trib_regular').getAttribute('data-on')).toBe('yes');
    expect(screen.getByTestId('rule-doc-nfe').getAttribute('data-on')).toBe('yes');
    expect(screen.getByTestId('rule-doc-nfce').getAttribute('data-on')).toBe('no');
    expect(screen.queryByText('Dado da lei')).toBeNull();
  });

  it('Crédito presumido: lei complementar e configurações', async () => {
    const row = makeRow({ uuid: 'c1', code: 1, description: 'Crédito', lc_reference: 'LC 214/2025, art. 168', cbs_rate: 1.5, has_cbs_group: true });
    state.service.listTaxReformRows.mockResolvedValue(listResult([row]));
    state.service.getTaxReformRow.mockResolvedValue(row);
    show(<TaxReformCredits />);
    fireEvent.click(await screen.findByTestId('cell-code'));
    expect((await screen.findByTestId('credit-detail-law')).textContent).toBe('LC 214/2025, art. 168');
    expect(screen.getByTestId('credit-detail-cbs_rate').textContent).toBe('1,500');
    expect(screen.getByTestId('credit-detail-has_cbs_group').textContent).toBe(C.yes);
  });
});

describe('confirmação da 5110', () => {
  const pair = { cst: '200', classification: '200034' };

  it('alcance: Operações alcançadas, as de regra própria e o aviso que o servidor ainda não deu', async () => {
    state.service.getTaxReformCfopReach.mockResolvedValue({
      operationsReached: { total: 9, items: Array.from({ length: 9 }, (_, n) => ({ uuid: `o${n}`, code: '', name: `Operação ${n}` })) },
      operationsWithOwnRule: { total: 1, items: [{ uuid: 'x', code: '10', name: 'Própria' }] },
      isCommonSale: true,
      pairHasLists: { ncm: true, group: false, recipient: false },
    });
    show(
      <CfopReachPanel
        pair={pair}
        cfop="5101"
        warnings={[{ code: 'tax_reform.common_sale_cfop', message: 'x' }]}
        texts={T.choice.reach}
      />
    );
    const list = await screen.findByTestId('cfop-reach-reached-list');
    expect(list.textContent).toContain('e mais 1');
    expect(screen.getByTestId('cfop-reach-own-list').textContent).toBe('10 - Própria');
    expect(screen.queryByTestId('cfop-reach-common-sale')).toBeNull();
    expect(screen.getByTestId('cfop-reach-lists').textContent).toContain('NCM');
  });

  it('CFOP incompleto não consulta; o empate lista os pares', () => {
    show(
      <>
        <CfopReachPanel pair={pair} cfop="51" warnings={[]} texts={T.choice.reach} />
        <TieDetail
          warnings={[{ code: 'tax_reform.tie', message: 'x', rules: [{ uuid: 'r', cst_code: '000', classification_code: '000001' }] }]}
          texts={T.choice.tie}
        />
      </>
    );
    expect(screen.getByTestId('cfop-reach-need')).toBeTruthy();
    expect(state.service.getTaxReformCfopReach).not.toHaveBeenCalled();
    expect(screen.getByTestId('tie-detail').textContent).toContain('par 000 / 000001');
  });
});
