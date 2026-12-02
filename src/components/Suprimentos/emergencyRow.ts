// src/components/Suprimentos/emergencyRow.ts
// -----------------------------------------------------------------------------
// Destaque da linha do tipo U (Emergencial) — execução 081, T-081-FE-01.
// Legado: `background-color: #EE6D8F` na linha (request-purchase/index.blade.php:86,
// request-buy/index.blade.php:106, request-receipts/index.blade.php:124).
// Devolve o NOME do token semântico (`supplyEmergencyRowBg`, light e dark em
// `styles/theme/semantic`), nunca hex — para passar a `Table.getRowHighlight`.
// Protótipo de Suprimentos (reunião de 01/12/2026, Onda 4, sobra da Onda 2): o
// "emergencial" saiu de tudo (quem tem pressa abre a Ordem avulsa); com
// `PURCHASE_ORDER_PROTOTYPE` a linha deixa de ser destacada em todas as listas
// (fonte única aqui). Sem o protótipo, nada muda.
// -----------------------------------------------------------------------------

import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';
import { requestPurchaseType } from '@/constants/RequestPurchases/request-purchase-type';

export const SUPPLY_EMERGENCY_ROW_TOKEN = 'supplyEmergencyRowBg';

export function emergencyRowHighlight(
  row: { type?: string | null },
  prototype: boolean = PURCHASE_ORDER_PROTOTYPE
): string | undefined {
  if (prototype) return undefined;
  return row.type === requestPurchaseType.emergencial ? SUPPLY_EMERGENCY_ROW_TOKEN : undefined;
}
