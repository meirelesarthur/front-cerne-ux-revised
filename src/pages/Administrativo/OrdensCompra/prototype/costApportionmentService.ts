// src/pages/Administrativo/OrdensCompra/prototype/costApportionmentService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisões do dono de 02/12/2026; não portar) — chamadas do RATEIO da
// Ordem de compra e da Cotação: os centros de custo da fazenda e o envio do
// rateio ajustado pelo ordenador de despesas na aprovação. As rotas só existem
// nos dados de demonstração (`mocks/dev-api/handlers/purchaseParametersDemo.ts`
// e `purchaseOrdersDemo.ts`). Regras em `costApportionment.ts`.
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { ApportionmentRow } from './costApportionment';

export interface CostCenterOption {
  uuid: string;
  name: string;
  /** Centro padrão da fazenda (é o que nasce no rateio). */
  is_default: boolean;
}

export const costApportionmentQueryKey = {
  costCenters: (farmUuid: string) => ['prototype-cost-centers', farmUuid] as const,
};

/** Centros de custo da fazenda (o centro do rateio é da fazenda da Ordem, nunca da Operação). */
export async function listCostCenterOptions(farmUuid: string): Promise<CostCenterOption[]> {
  const { data } = await api.V2.get<{ data: CostCenterOption[] }>('/prototype/cost-centers/options', {
    farm_uuid: farmUuid,
  });
  return data.data ?? [];
}

/** Rateio de uma linha como vai para o servidor. */
export interface ApportionmentPayloadLine {
  item_uuid: string;
  rows: { category_uuid: string; cost_center_uuid: string; percent: number }[];
}

/** Monta o envio a partir do que a tela editou (só divisões completas). */
export function apportionmentPayload(lines: { uuid: string; rows: ApportionmentRow[] }[]): ApportionmentPayloadLine[] {
  return lines.map((line) => ({
    item_uuid: line.uuid,
    rows: line.rows
      .filter((row) => row.category && row.cost_center)
      .map((row) => ({
        category_uuid: row.category!.uuid,
        cost_center_uuid: row.cost_center!.uuid,
        percent: Number(row.percent) || 0,
      })),
  }));
}

/**
 * Salva o rateio ajustado na aprovação (ESP-30, regra 7): só o ordenador de despesas que está na vez.
 * `kind` = a Ordem avulsa (ou com divergência de nota) ou a Cotação que aguarda a alçada. No protótipo,
 * quem ajusta é escolhido na tela ("Ajustar rateio" na linha dele); na API, é quem está logado.
 */
export async function saveApportionment<T>(
  kind: 'purchase-orders' | 'quotations',
  uuid: string,
  approverUuid: string,
  lines: ApportionmentPayloadLine[]
): Promise<T> {
  const { data } = await api.V2.post<{ data: T }>(`/prototype/${kind}/${uuid}/apportionment`, {
    approver_uuid: approverUuid,
    lines,
  });
  return data.data;
}
