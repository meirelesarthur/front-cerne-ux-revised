// src/pages/Fiscal/prototype/fiscalCatalogService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F1, 02/12/2026; não portar enquanto a API não existir) — leitura da fonte única de
// catálogos fiscais oficiais (ESP-02) e do catálogo de produtos com tipo fiscal (busca de itens da Ordem e da
// Cotação; ESP-03, regra 3). Só existem no simulador (`mocks/dev-api/handlers/fiscalCatalogsDemo.ts`), com
// `FISCAL_PROTOTYPE`. O cliente só consulta: não há gravação de lista (ESP-02, aceite 5).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { FiscalCodeEntry, FiscalCodeKind } from '@/utils/fiscalCodeRules';

import type { Response } from '@/@types/response-api';

export const FISCAL_CATALOGS_PATH = '/prototype/fiscal-catalogs';
export const PURCHASE_PRODUCTS_PATH = '/prototype/purchase-products';

export const fiscalCatalogQueryKey = {
  catalog: 'prototype-fiscal-catalog',
  purchaseProducts: 'prototype-purchase-products',
} as const;

/** Uma lista oficial inteira, com vigência; quem filtra pelo contexto é o seletor (C-02). */
export async function listFiscalCatalog(kind: FiscalCodeKind): Promise<FiscalCodeEntry[]> {
  const { data } = await api.V2.get<Response<FiscalCodeEntry[]>>(`${FISCAL_CATALOGS_PATH}/${kind}`);
  return data.data ?? [];
}

/** Produto do catálogo para a busca de itens, com o tipo de produto fiscal. */
export interface PurchaseProduct {
  uuid: string;
  name: string;
  product_type: FiscalProductType;
}

export async function listPurchaseProducts(): Promise<PurchaseProduct[]> {
  const { data } = await api.V2.get<Response<PurchaseProduct[]>>(PURCHASE_PRODUCTS_PATH);
  return data.data ?? [];
}
