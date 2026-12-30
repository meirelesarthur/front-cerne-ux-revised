// src/pages/Administrativo/OrdensCompra/prototype/purchaseHarvest.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidade do front oficial) — SAFRA da compra (opcional):
// só as ativas cujo período inclui a data da compra. Regra pura, usada pelo
// campo da Ordem avulsa e pelo simulador.
// -----------------------------------------------------------------------------

export interface PurchaseHarvest {
  uuid: string;
  description: string;
  start_date: string;
  end_date: string;
  is_enabled?: boolean;
}

/** Safras ativas com a data (yyyy-MM-dd) dentro do período; sem data, nenhuma. */
export function harvestsForDate(harvests: PurchaseHarvest[], purchaseDate: string | null): PurchaseHarvest[] {
  if (!purchaseDate) return [];
  const date = purchaseDate.slice(0, 10);
  return harvests.filter(
    (harvest) => harvest.is_enabled !== false && harvest.start_date.slice(0, 10) <= date && harvest.end_date.slice(0, 10) >= date
  );
}
