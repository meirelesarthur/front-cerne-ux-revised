// 29/12/2026 (front oficial): trocar a Operação só tira o produto que ela comprovadamente não aceita.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const listMock = vi.fn();
vi.mock('@/services/v2/Products/product-service', () => ({
  listProductOptions: (params: unknown) => listMock(params),
}));

import { findRejectedProducts, isProductRejected, isRejectedPair, productServiceFor } from './productByOperation';

const page = (uuids: string[], totalPages = 1) => ({
  data: { items: uuids.map((uuid) => ({ uuid })), pagination: { total_pages: totalPages } },
});
const UREIA = { label: '000501 — Ureia 45%', value: 'p-ureia' };

/** Catálogo com a ureia; a Operação "op-servico" não a aceita. */
const catalog = (params: { fiscal_operation_uuid?: string }) =>
  Promise.resolve(page(params.fiscal_operation_uuid === 'op-servico' ? [] : ['p-ureia']));

beforeEach(() => {
  listMock.mockReset();
  listMock.mockImplementation(catalog);
});

describe('productByOperation', () => {
  it('a busca leva a Operação só quando há uma', () => {
    productServiceFor('op-1')({ search: 'u' });
    expect(listMock).toHaveBeenLastCalledWith({ search: 'u', fiscal_operation_uuid: 'op-1' });
    productServiceFor(null)({ search: 'u' });
    expect(listMock).toHaveBeenLastCalledWith({ search: 'u' });
  });

  it('recusado: está na busca geral e não na da Operação', async () => {
    expect(await isProductRejected({ operationUuid: 'op-servico', product: UREIA })).toBe(true);
    expect(await isProductRejected({ operationUuid: 'op-insumos', product: UREIA })).toBe(false);
    expect(listMock).toHaveBeenCalledWith(expect.objectContaining({ search: 'Ureia 45%' }));
  });

  it('procura nas páginas seguintes antes de concluir', async () => {
    listMock.mockImplementation((params: { page?: number }) =>
      Promise.resolve(page(params.page === 2 ? ['p-ureia'] : ['outro'], 2))
    );
    expect(await isProductRejected({ operationUuid: 'op-insumos', product: UREIA })).toBe(false);
  });

  it('produto fora das duas buscas ou falha de rede não tira nada', async () => {
    listMock.mockResolvedValue(page([]));
    expect(await isProductRejected({ operationUuid: 'op-1', product: UREIA })).toBe(false);
    listMock.mockRejectedValue(new Error('rede'));
    expect(await isProductRejected({ operationUuid: 'op-1', product: UREIA })).toBe(false);
  });

  it('pares repetidos contam uma vez; o par da linha é reconhecido', async () => {
    const check = { operationUuid: 'op-servico', product: UREIA };
    const rejected = await findRejectedProducts([check, { ...check }, { operationUuid: 'op-insumos', product: UREIA }]);
    expect(rejected).toEqual([check]);
    expect(isRejectedPair(rejected, 'op-servico', UREIA)).toBe(true);
    expect(isRejectedPair(rejected, 'op-insumos', UREIA)).toBe(false);
    expect(isRejectedPair(rejected, null, UREIA)).toBe(false);
  });
});
