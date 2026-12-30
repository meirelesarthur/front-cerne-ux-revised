// src/mocks/dev-api/handlers/purchaseOrderFlowDemo.ts
// -----------------------------------------------------------------------------
// Dados de DEMONSTRAÇÃO da Ordem de compra (só desenvolvimento, não portar) —
// 29/12/2026, novidades do front oficial: safras, CT-e recebidos, tipo da linha
// (produto, serviço, frete), impostos estimados e forma de pagamento. Tudo
// FICTÍCIO. As rotas ficam em `purchaseOrdersDemo.ts`; o imposto é o mesmo
// cálculo de demonstração do Orçamento (`demoBudgetItemTaxes`).
// -----------------------------------------------------------------------------

import { lineGroupOf, type OrderLineGroup } from '@/pages/Administrativo/OrdensCompra/prototype/orderGroups';
import type { PurchaseHarvest } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseHarvest';
import type { OrderCteOption, OrderTaxLine } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';

import { demoBudgetItemTaxes, demoOperationOptions } from './budgetsDemo';

/** Safras cadastradas: o campo mostra só as ativas cujo período inclui a data da compra. */
export const DEMO_PURCHASE_HARVESTS: PurchaseHarvest[] = [
  { uuid: 'demo-harvest-2627', description: 'Safra 26/27', start_date: '2026-07-01', end_date: '2027-06-30', is_enabled: true },
  { uuid: 'demo-harvest-safrinha-27', description: 'Safrinha 2027', start_date: '2026-12-01', end_date: '2027-08-31', is_enabled: true },
  { uuid: 'demo-harvest-2526', description: 'Safra 25/26', start_date: '2025-07-01', end_date: '2026-06-30', is_enabled: true },
  { uuid: 'demo-harvest-inverno-26', description: 'Inverno 2026 (encerrada)', start_date: '2026-04-01', end_date: '2027-03-31', is_enabled: false },
];

export const demoHarvestRef = (uuid: string | null | undefined): { uuid: string; description: string } | null => {
  const found = DEMO_PURCHASE_HARVESTS.find((harvest) => harvest.uuid === uuid);
  return found ? { uuid: found.uuid, description: found.description } : null;
};

/** CT-e recebidos de demonstração (o que já baixou uma ordem não aparece na busca). */
export const DEMO_ORDER_CTES: OrderCteOption[] = [
  {
    uuid: 'demo-cte-001',
    key: '31261200000000000191570010000184211000000018',
    number: '18421',
    series: '1',
    carrier: 'Transportes Rio Grande',
    carrier_document: '00.000.000/0001-91',
    issued_at: '2026-12-10',
    value: 1500,
  },
  {
    uuid: 'demo-cte-002',
    key: '31261200000000000272570010000009071000000025',
    number: '907',
    series: '1',
    carrier: 'Cargas do Cerrado Ltda',
    carrier_document: '00.000.000/0002-72',
    issued_at: '2026-12-14',
    value: 900,
  },
  {
    uuid: 'demo-cte-003',
    key: '35261200000000000353570020000031551000000032',
    number: '3155',
    series: '2',
    carrier: 'Rodolink Transportes',
    carrier_document: '00.000.000/0003-53',
    issued_at: '2026-12-18',
    value: 3400,
  },
];

const digits = (value: string) => value.replace(/\D/g, '');
const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Busca por chave, número, transportadora ou CNPJ. */
export function searchDemoCtes(search: string, used: Set<string>): OrderCteOption[] {
  const term = plain(search.trim());
  const code = digits(search);
  return DEMO_ORDER_CTES.filter((cte) => !used.has(cte.uuid)).filter(
    (cte) =>
      !term ||
      plain(cte.carrier).includes(term) ||
      (!!code && (cte.key.includes(code) || cte.number.includes(code) || digits(cte.carrier_document).includes(code)))
  );
}

/** O tipo da linha (produto, serviço ou frete) pelas características do Tipo da operação dela. */
export function demoLineGroup(operationUuid: string | null | undefined): OrderLineGroup {
  return lineGroupOf(demoOperationOptions().find((operation) => operation.uuid === operationUuid)?.operation_type);
}

export interface DemoTaxedLine {
  item_uuid: string;
  name: string;
  /** Produto do cadastro; `null` = texto livre (sem estimativa). */
  product_uuid: string | null;
  operation_uuid: string | null;
  total: number;
  bonus: boolean;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** IBS e CBS estimados de cada linha, pelo cálculo de demonstração. Sem produto ou sem Operação, sem estimativa. */
export function demoOrderTaxLines(lines: DemoTaxedLine[]): OrderTaxLine[] {
  return lines.map((line) => {
    const base = { item_uuid: line.item_uuid, name: line.name, bonus: line.bonus };
    if (!line.product_uuid) return { ...base, status: 'no_product', ibs: null, cbs: null, total: null, pendencies: [] };
    const taxes = demoBudgetItemTaxes({
      productUuid: line.product_uuid,
      total: line.total,
      operationUuid: line.operation_uuid,
      clientUuid: null,
    });
    if (taxes.status !== 'calculated') return { ...base, status: 'no_estimate', ibs: null, cbs: null, total: null, pendencies: [] };
    return {
      ...base,
      status: 'calculated',
      ibs: round2((taxes.ibs_state?.value ?? 0) + (taxes.ibs_municipal?.value ?? 0)),
      cbs: taxes.cbs?.value ?? 0,
      total: taxes.total,
      pendencies: taxes.pendencies.map((pendency) => pendency.message),
    };
  });
}

/**
 * Forma de pagamento (0 à vista, 1 boleto, 2 cartão, 3 pix, 4 cheque) a partir da condição escrita na proposta.
 * Premissa da demonstração: condição só com prazo ("30/60 dias") é boleto.
 */
export function paymentMethodOfText(text: string | null | undefined): number | null {
  const value = plain(text ?? '');
  if (!value.trim()) return null;
  if (value.includes('pix')) return 3;
  if (value.includes('cart')) return 2;
  if (value.includes('cheque')) return 4;
  return value.includes('vista') ? 0 : 1;
}
