// src/components/Suprimentos/productByOperation.ts
// -----------------------------------------------------------------------------
// Produto × Operação do item (29/12/2026, front oficial). A API é a dona da regra
// (`GET /products/options?fiscal_operation_uuid=`). Trocar a Operação mantém o
// produto, a não ser que a nova não o aceite.
// -----------------------------------------------------------------------------

import { listProductOptions, type ListProductOptionsParams } from '@/services/v2/Products/product-service';

import type { Option } from '@/@types/option';

type ProductListResult = ReturnType<typeof listProductOptions>;

export interface ProductCheck {
  operationUuid: string;
  product: Option<string>;
}

/** Busca de produtos do seletor: filtrada pela Operação do item; sem Operação, todos. */
export function productServiceFor(operationUuid: string | null | undefined) {
  return (params: ListProductOptionsParams): ProductListResult =>
    listProductOptions(operationUuid ? { ...params, fiscal_operation_uuid: operationUuid } : params);
}

/** Texto de busca do produto escolhido: a descrição (o rótulo é "código — descrição" ou só a descrição). */
function searchTextOf(product: Option<string>): string {
  const label = String(product.label ?? '');
  const separator = label.indexOf(' — ');
  return (separator >= 0 ? label.slice(separator + 3) : label).slice(0, 100).trim();
}

async function isListed(
  list: (params: ListProductOptionsParams) => ProductListResult,
  product: Option<string>
): Promise<boolean> {
  const search = searchTextOf(product);
  for (let page = 1; ; page += 1) {
    const { data } = await list({ search, page, per_page: 100 });
    if (data.items.some((option) => option.uuid === product.value)) return true;
    if (page >= data.pagination.total_pages) return false;
  }
}

/**
 * `true` só quando a Operação comprovadamente não aceita o produto: ele aparece na busca geral e não na
 * filtrada. Produto fora das duas buscas ou falha de rede não tiram nada da linha.
 */
export async function isProductRejected({ operationUuid, product }: ProductCheck): Promise<boolean> {
  try {
    if (await isListed(productServiceFor(operationUuid), product)) return false;
    return await isListed(listProductOptions, product);
  } catch {
    return false;
  }
}

const sameCheck = (a: ProductCheck, b: ProductCheck) =>
  a.operationUuid === b.operationUuid && a.product.value === b.product.value;

/** Dos pares informados (repetidos contam uma vez), os que a Operação não aceita. */
export async function findRejectedProducts(checks: ProductCheck[]): Promise<ProductCheck[]> {
  const unique = checks.filter((check, index) => checks.findIndex((other) => sameCheck(other, check)) === index);
  const rejected = await Promise.all(unique.map(isProductRejected));
  return unique.filter((_, index) => rejected.at(index));
}

/** O par (Operação efetiva, produto) da linha está entre os recusados? */
export function isRejectedPair(
  rejected: ProductCheck[],
  operationUuid: string | null | undefined,
  product: Option<string> | null | undefined
): boolean {
  if (!operationUuid || !product) return false;
  return rejected.some((check) => sameCheck(check, { operationUuid, product }));
}
