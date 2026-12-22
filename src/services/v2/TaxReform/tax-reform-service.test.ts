// Fatia 05-G — o serviço das tabelas da reforma fala exatamente os nomes do FORMATO-05 (seção 6): prefixo
// `/tax-reform/{recurso}`, parâmetros de lista, corpo com `reason`, `check` com `uuid`, adotar o padrão (uma e todas),
// ligar CST à classe, resumo e histórico. Lê `meta` (paginação, cópia, contagens, campos "não usados" e "da lei",
// avisos) e normaliza o livro de alterações (`before/after` e `old/new`). Escrito sem execução (regra da esteira 116).
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }));
vi.mock('@/services/api', () => ({ default: { V2: api } }));

import {
  adoptAllTaxReformDefaults,
  adoptTaxReformDefault,
  checkTaxReformRow,
  createTaxReformRow,
  getTaxReformDiff,
  getTaxReformSummary,
  linkTaxReformClassCst,
  listTaxReformHistory,
  listTaxReformRowHistory,
  listTaxReformRows,
  normalizeHistoryEntry,
  readWarnings,
  setTaxReformRowStatus,
  unlinkTaxReformClassCst,
  updateTaxReformRow,
} from './tax-reform-service';

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset());
});

describe('lista', () => {
  it('GET /tax-reform/{recurso} com os parâmetros e lê meta (paginação, cópia, contagens, marcas)', async () => {
    api.get.mockResolvedValue({
      data: {
        data: [{ uuid: 'a' }],
        meta: {
          pagination: { total: 60, last_page: 3, current_page: 2, per_page: 25 },
          copy: { status: 'ready', version: 'padrao-v1' },
          counts: { total: 60, standard: 50, customized: 5, created: 3, default_changed: 2 },
          unused_fields: ['is_rate'],
          law_fields: ['cbs_rate'],
        },
      },
    });
    const result = await listTaxReformRows('rates', {
      page: 2,
      per_page: 25,
      row_state: 'changed',
    });
    expect(api.get).toHaveBeenCalledWith('/tax-reform/rates', {
      page: 2,
      per_page: 25,
      row_state: 'changed',
    });
    expect(result).toMatchObject({
      total: 60,
      lastPage: 3,
      page: 2,
      perPage: 25,
      copy: { status: 'ready' },
      counts: { default_changed: 2, customized: 5 },
      unusedFields: ['is_rate'],
      lawFields: ['cbs_rate'],
    });
    expect(result.items).toHaveLength(1);
  });

  it('sem meta: página única e marcas `null` (valem as de reserva da tela)', async () => {
    api.get.mockResolvedValue({ data: { data: [{ uuid: 'a' }, { uuid: 'b' }], meta: null } });
    const result = await listTaxReformRows('csts');
    expect(result).toMatchObject({
      total: 2,
      lastPage: 1,
      copy: null,
      counts: null,
      unusedFields: null,
      lawFields: null,
    });
  });

  it('aceita a paginação achatada do `ApiResponse::paginated`', async () => {
    api.get.mockResolvedValue({
      data: { data: [], meta: { total: 7, last_page: 1, current_page: 1, per_page: 25 } },
    });
    expect((await listTaxReformRows('classes')).total).toBe(7);
  });
});

describe('gravação', () => {
  it('POST cria, PUT altera, status e adotar vão para as rotas do formato, sempre com o motivo no corpo', async () => {
    api.post.mockResolvedValue({
      data: { data: { uuid: 'n' }, meta: { warnings: [{ code: 'tax_reform.tie', message: 'm' }] } },
    });
    api.put.mockResolvedValue({ data: { data: { uuid: 'n' }, meta: {} } });

    const created = await createTaxReformRow('product-groups', {
      description: 'NOVO',
      reason: 'motivo',
    });
    expect(api.post).toHaveBeenCalledWith('/tax-reform/product-groups', {
      description: 'NOVO',
      reason: 'motivo',
    });
    expect(created.warnings).toEqual([{ code: 'tax_reform.tie', message: 'm' }]);

    await updateTaxReformRow('product-groups', 'u1', { description: 'X', reason: 'r' });
    expect(api.put).toHaveBeenCalledWith('/tax-reform/product-groups/u1', {
      description: 'X',
      reason: 'r',
    });

    await setTaxReformRowStatus('csts', 'u2', { status: 'inactive', reason: 'r' });
    expect(api.post).toHaveBeenLastCalledWith('/tax-reform/csts/u2/status', {
      status: 'inactive',
      reason: 'r',
    });
  });

  it('`check` vai para /check com o uuid da linha no corpo e devolve só os avisos', async () => {
    api.post.mockResolvedValue({
      data: {
        data: null,
        meta: {
          warnings: [
            { code: 'tax_reform.law_value', message: 'm', source: 'Lei', fields: ['cbs_rate'] },
            { invalido: true },
          ],
        },
      },
    });
    const warnings = await checkTaxReformRow('rates', { cbs_rate: 10.4 }, 'u3');
    expect(api.post).toHaveBeenCalledWith('/tax-reform/rates/check', {
      cbs_rate: 10.4,
      uuid: 'u3',
    });
    expect(warnings).toEqual([
      { code: 'tax_reform.law_value', message: 'm', source: 'Lei', fields: ['cbs_rate'] },
    ]);
    await checkTaxReformRow('rates', { year: 2027 });
    expect(api.post).toHaveBeenLastCalledWith('/tax-reform/rates/check', { year: 2027 });
  });

  it('liga um CST à classe: POST /tax-reform/classes/{uuid}/csts', async () => {
    api.post.mockResolvedValue({ data: { data: { uuid: 'k' }, meta: {} } });
    await linkTaxReformClassCst('k1', { cst_code: '000', valid_from: '2027-01-01', reason: 'r' });
    expect(api.post).toHaveBeenCalledWith('/tax-reform/classes/k1/csts', {
      cst_code: '000',
      valid_from: '2027-01-01',
      reason: 'r',
    });
  });

  // Decisão do dono 19/12 ("A"): desligar exclui o par (só se não estiver em uso), com o motivo no corpo.
  it('desliga um CST da classe: DELETE /tax-reform/classes/{uuid}/csts/{cst_code} com { reason }', async () => {
    api.delete.mockResolvedValue({
      data: {
        success: true,
        message: 'CST desligado da classe.',
        data: {
          cst_code: '000',
          classification_code: '000001',
          deleted_rules: 2,
          inactivated_rules: 1,
        },
      },
    });
    const result = await unlinkTaxReformClassCst('k1', '000', 'Não se aplica');
    expect(api.delete).toHaveBeenCalledWith('/tax-reform/classes/k1/csts/000', {
      data: { reason: 'Não se aplica' },
    });
    // DEC-507: as regras do padrão da GB são inativadas (não excluídas) e a contagem volta à tela.
    expect(result).toEqual({
      cst_code: '000',
      classification_code: '000001',
      deleted_rules: 2,
      inactivated_rules: 1,
    });
  });
});

describe('comparar e adotar o padrão', () => {
  it('diff lê { standard, mine, fields }', async () => {
    api.get.mockResolvedValue({
      data: {
        data: {
          standard: { uuid: 's' },
          mine: { uuid: 'm' },
          fields: [{ field: 'cbs_rate', standard: 0.9, mine: 1, changed: true, law: true }],
        },
      },
    });
    const diff = await getTaxReformDiff('rates', 'u1');
    expect(api.get).toHaveBeenCalledWith('/tax-reform/rates/u1/diff');
    expect(diff.fields[0]).toMatchObject({ field: 'cbs_rate', changed: true, law: true });
  });

  it('adotar numa linha e em todas; sem `uuids` o corpo leva só o motivo', async () => {
    api.post.mockResolvedValue({ data: { data: { row: { uuid: 'u1' }, before: {}, after: {} } } });
    const one = await adoptTaxReformDefault('csts', 'u1', 'r');
    expect(api.post).toHaveBeenCalledWith('/tax-reform/csts/u1/adopt-default', { reason: 'r' });
    expect(one.row).toEqual({ uuid: 'u1' });

    api.post.mockResolvedValue({ data: { data: { adopted: 4 } } });
    const all = await adoptAllTaxReformDefaults('csts', 'r');
    expect(api.post).toHaveBeenLastCalledWith('/tax-reform/csts/adopt-default', { reason: 'r' });
    expect(all.adopted).toBe(4);
    await adoptAllTaxReformDefaults('csts', 'r', ['a', 'b']);
    expect(api.post).toHaveBeenLastCalledWith('/tax-reform/csts/adopt-default', {
      reason: 'r',
      uuids: ['a', 'b'],
    });
  });
});

describe('resumo e histórico', () => {
  it('GET /tax-reform/summary', async () => {
    api.get.mockResolvedValue({
      data: {
        data: {
          copy: { status: 'ready', version: 'padrao-v1' },
          standard_version: { code: 'padrao-v1', title: 'T' },
          tables: [],
        },
      },
    });
    expect((await getTaxReformSummary()).standard_version?.code).toBe('padrao-v1');
    expect(api.get).toHaveBeenCalledWith('/tax-reform/summary');
  });

  it('histórico da tabela e da linha; aceita `before/after` e `old/new` e marca a atualização da GB', async () => {
    api.get.mockResolvedValue({
      data: {
        data: [
          {
            uuid: 'h1',
            event: 'updated',
            changes: [
              { field: 'cbs_rate', before: 0.9, after: 1 },
              { field: 'is_rate', old: 0, new: 2 },
            ],
            author: { name: 'Ana' },
            reason: 'ajuste',
            created_at: '2026-12-16T10:00:00Z',
            restorable: true,
          },
          { uuid: 'h2', area: 'tax_reform_default_update', changes: [], by: 'Sistema' },
        ],
        meta: { total: 2, last_page: 4 },
      },
    });
    const page = await listTaxReformHistory({ resource: 'rates', page: 1 });
    expect(api.get).toHaveBeenCalledWith('/tax-reform/history', { resource: 'rates', page: 1 });
    expect(page.lastPage).toBe(4);
    expect(page.items[0]).toMatchObject({
      uuid: 'h1',
      author: 'Ana',
      reason: 'ajuste',
      restorable: true,
      isDefaultUpdate: false,
    });
    expect(page.items[0].changes).toEqual([
      { field: 'cbs_rate', before: 0.9, after: 1 },
      { field: 'is_rate', before: 0, after: 2 },
    ]);
    expect(page.items[1]).toMatchObject({ isDefaultUpdate: true, restorable: false });

    await listTaxReformRowHistory('rates', 'u1', 2);
    expect(api.get).toHaveBeenLastCalledWith('/tax-reform/rates/u1/history', { page: 2 });
  });

  it('funções puras: avisos inválidos são ignorados e entrada sem campos vira lista vazia', () => {
    expect(readWarnings({ warnings: 'x' })).toEqual([]);
    expect(readWarnings(null)).toEqual([]);
    expect(normalizeHistoryEntry({}).changes).toEqual([]);
  });
});
