// -----------------------------------------------------------------------------
// DEV MOCKS — Saldo de entrega futura (T-27, ESP-20); onda F8 da fila fiscal (03/12/2026; não portar). Só com
// `FISCAL_PROTOTYPE`. Nenhum dado real: as entregas futuras nascem das notas fictícias de `receivedDocumentsDemo.ts`.
//
// Fonte única:
//   - a nota de ENTREGA FUTURA confirmada na nota de entrada abre o saldo aqui (`demoOpenFutureDelivery`); a SIMPLES
//     REMESSA confirmada baixa o saldo (`demoReceiveShipment`), sempre pela regra pura da tela
//     (`utils/futureDeliveryBalance.ts`; critério geral 11: mesma recusa, mesma frase). O saldo nunca fica negativo;
//     saldo zero conclui;
//   - a semente (FD da AgroVale, NF-e 8801, com a remessa 8834; FD da Campo Forte, NF-e 30090) é lançada pela
//     própria nota de entrada na carga de `receivedDocumentsDemo.ts`, para os dois lados contarem a mesma história;
//     a 30090 traz também uma remessa estornada (NF-e 30117; 29/12/2026), que não conta no recebido;
//   - as remessas sem entrega futura vêm de `receivedDocumentsDemo.ts` por `registerPendingShipments` (sem importar
//     aquele arquivo daqui, para não fechar o ciclo).
//
// Caminhos (todos sob /prototype/future-deliveries):
//   GET  /                lista (view, supplier, product, harvest) com o resumo por fornecedor e as remessas pendentes
//   POST /:uuid/close     encerra o saldo com motivo (permissão no corpo só no protótipo; a API lê da sessão)
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { languageFutureDelivery as PT } from '@/constants/languages/languagePtBr/languageFutureDelivery';

// Só tipos do serviço: o serviço importa o cliente HTTP, que importa este simulador.
import type {
  FutureDeliveryDetail,
  FutureDeliveryFilterView,
  FutureDeliveryList,
  FutureDeliveryShipment,
  FutureDeliverySupplierSummary,
  PendingShipment,
} from '@/pages/Fiscal/prototype/futureDeliveryService';
import type { EntryFutureDelivery } from '@/pages/Fiscal/prototype/receivedDocumentsService';
import {
  applyShipment,
  closeDeliveryProblem,
  closeDeliveryProblemText,
  deliveryItemBalance,
  futureDeliveryHarvestProblem,
  type FutureDeliveryProblemTexts,
  harvestRequiredText,
  type ShipmentReceive,
  shipmentProblemText,
} from '@/utils/futureDeliveryBalance';

const BASE = '\\/prototype\\/future-deliveries';
const route = (suffix: string) => new RegExp(`^${BASE}${suffix}$`);

const refuse = (message: string): MockResult => ({ status: 422, body: null, asError: true, message, errors: null });
const notFound = (): MockResult => ({ status: 404, body: null, asError: true, message: PT.errors.notFound, errors: null });

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, any>) ?? {};
};

const pad = (n: number) => String(n).padStart(2, '0');
const nowIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const round3 = (value: number) => Math.round((Number(value) || 0) * 1000) / 1000;
const quantityText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** As frases da recusa (as mesmas da tela). */
export const FUTURE_DELIVERY_TEXTS: FutureDeliveryProblemTexts = { ...PT.blocks, close: PT.close.errors };

// ---- estado ---------------------------------------------------------------------------------------------------

type StoredDelivery = FutureDeliveryDetail;

let deliveries: StoredDelivery[] = [];
let counter = 0;
let pendingSource: () => PendingShipment[] = () => [];

const clone = (delivery: StoredDelivery): FutureDeliveryDetail => ({
  ...delivery,
  supplier: { ...delivery.supplier },
  farm: delivery.farm ? { ...delivery.farm } : null,
  items: delivery.items.map((item) => ({ ...item })),
  shipments: delivery.shipments.map((shipment) => ({ ...shipment, lines: shipment.lines.map((line) => ({ ...line })) })),
  closed: delivery.closed ? { ...delivery.closed } : null,
});

/** Liga a fonte das remessas sem entrega futura (a nota de entrada). */
export function registerPendingShipments(source: () => PendingShipment[]): void {
  pendingSource = source;
}

/** Onda F10 (03/12/2026): as remessas sem entrega futura agora (aviso do sino; ligada, a remessa sai da lista). */
export function demoPendingShipments(): PendingShipment[] {
  return pendingSource().map((row) => ({ ...row, supplier: { ...row.supplier } }));
}

export interface OpenFutureDeliveryInput {
  document_uuid: string;
  label: string;
  supplier: { uuid: string | null; name: string; document: string };
  farm: { uuid: string; name: string } | null;
  issued_at: string;
  /**
   * A safra escolhida na nota de entrega futura (presunção 16, 04/12/2026). Obrigatória quando há item de insumo
   * (decisão do dono, 07/12/2026; `demoFutureDeliveryHarvestRefusal`); opcional nos demais.
   */
  harvest: string | null;
  value: number;
  /** `product_type`: o tipo de produto fiscal do item (só `insumo` pede a safra). */
  items: { key: string; product: string; unit: string; purchased: number; product_type?: string | null }[];
}

/**
 * A recusa da entrega futura de INSUMO sem safra (decisão do dono, 07/12/2026), com a mesma frase da tela; `null` =
 * nada impede. Quem confirma a nota de entrada chama antes de `demoOpenFutureDelivery` (a regra é a pura,
 * `futureDeliveryHarvestProblem`). Sem ordem de compra continua permitido.
 */
export function demoFutureDeliveryHarvestRefusal(input: Pick<OpenFutureDeliveryInput, 'harvest' | 'items'>): string | null {
  const missing = futureDeliveryHarvestProblem(input.items, input.harvest);
  if (!missing.length) return null;
  return harvestRequiredText(
    missing.map((item) => item.product),
    PT.blocks.harvestRequired
  ).reason;
}

/** A nota de entrega futura confirmada abre o saldo (ESP-20, regra 1). Uma por documento. */
export function demoOpenFutureDelivery(input: OpenFutureDeliveryInput): FutureDeliveryDetail {
  const existing = deliveries.find((delivery) => delivery.document_uuid === input.document_uuid);
  if (existing) return clone(existing);
  counter += 1;
  const delivery: StoredDelivery = {
    uuid: `demo-fd-${String(counter).padStart(3, '0')}`,
    label: input.label,
    document_uuid: input.document_uuid,
    supplier: { ...input.supplier },
    farm: input.farm ? { ...input.farm } : null,
    issued_at: input.issued_at,
    harvest: input.harvest?.trim() || null,
    value: input.value,
    status: 'open',
    items: input.items.map((item) => ({
      key: item.key,
      product: item.product,
      unit: item.unit,
      purchased: round3(item.purchased),
      received: 0,
    })),
    shipments: [],
    concluded_at: null,
    closed: null,
  };
  deliveries.push(delivery);
  return clone(delivery);
}

export interface ReceiveShipmentInput {
  document_uuid: string;
  label: string;
  issued_at: string;
  at: string;
  by: string;
  receive: (ShipmentReceive & { product: string; unit: string })[];
}

/**
 * A remessa confirmada baixa o saldo (ESP-20, regras 2, 5 e 7). Confere tudo antes de gravar: acima do saldo ou com a
 * entrega futura fora de "aberta", nada muda e volta a frase da tela.
 */
export function demoReceiveShipment(
  input: ReceiveShipmentInput
): { error: string } | { deliveries: { uuid: string; label: string; concluded: boolean }[] } {
  const byDelivery = new Map<string, ReceiveShipmentInput['receive']>();
  input.receive.forEach((line) => byDelivery.set(line.delivery_uuid, [...(byDelivery.get(line.delivery_uuid) ?? []), line]));
  const results: {
    stored: StoredDelivery;
    next: Pick<StoredDelivery, 'items' | 'status'>;
    concluded: boolean;
    lines: ReceiveShipmentInput['receive'];
  }[] = [];
  for (const [uuid, lines] of byDelivery) {
    const stored = deliveries.find((delivery) => delivery.uuid === uuid);
    const first = lines[0];
    if (!stored || stored.status !== 'open')
      return { error: shipmentProblemText({ code: 'noDelivery', key: first.key, product: first.product }, FUTURE_DELIVERY_TEXTS, quantityText).reason };
    const facts = {
      uuid: stored.uuid,
      label: stored.label,
      supplier_uuid: stored.supplier.uuid,
      issued_at: stored.issued_at,
      status: stored.status,
      items: stored.items,
    };
    const applied = applyShipment(facts, lines.map((line) => ({ item_key: line.item_key, quantity: line.quantity })));
    if ('error' in applied) {
      const item = stored.items.find((candidate) => candidate.key === first.item_key);
      const balance = item ? deliveryItemBalance(item) : 0;
      const quantity = round3(lines.filter((line) => line.item_key === first.item_key).reduce((sum, line) => sum + line.quantity, 0));
      return {
        error: shipmentProblemText(
          { code: 'overBalance', key: first.key, product: first.product, quantity, balance, unit: item?.unit ?? first.unit, delivery: stored.label },
          FUTURE_DELIVERY_TEXTS,
          quantityText
        ).reason,
      };
    }
    results.push({ stored, next: applied.delivery, concluded: applied.concluded, lines });
  }
  results.forEach(({ stored, next, concluded, lines }) => {
    stored.items = next.items;
    stored.status = next.status;
    if (concluded) stored.concluded_at = input.at;
    const shipment: FutureDeliveryShipment = {
      document_uuid: input.document_uuid,
      label: input.label,
      issued_at: input.issued_at,
      at: input.at,
      by: input.by,
      lines: lines.map((line) => ({ item_key: line.item_key, product: line.product, unit: line.unit, quantity: round3(line.quantity) })),
      reversed_at: null,
    };
    stored.shipments.push(shipment);
  });
  return { deliveries: results.map(({ stored, concluded }) => ({ uuid: stored.uuid, label: stored.label, concluded })) };
}

/**
 * Semente (29/12/2026, front oficial): a remessa que entrou e foi estornada fica no histórico da entrega futura do
 * documento, sem mudar o recebido (o estorno já devolveu o saldo).
 */
export function demoSeedReversedShipment(
  documentUuid: string,
  shipment: Pick<FutureDeliveryShipment, 'document_uuid' | 'label' | 'issued_at' | 'at' | 'by'> & { quantity: number; reversed_at: string }
): void {
  const stored = deliveries.find((delivery) => delivery.document_uuid === documentUuid);
  const item = stored?.items[0];
  if (!stored || !item) return;
  const { quantity, ...head } = shipment;
  stored.shipments.push({ ...head, lines: [{ item_key: item.key, product: item.product, unit: item.unit, quantity: round3(quantity) }] });
}

/**
 * As entregas futuras que a nota de entrada lê: as do fornecedor (a conferência usa só as que servem) e as que este
 * documento abriu ou baixou.
 */
export function demoFutureDeliveriesOf(supplierUuid: string | null, documentUuid: string): EntryFutureDelivery[] {
  return deliveries
    .filter(
      (delivery) =>
        (!!supplierUuid && delivery.supplier.uuid === supplierUuid) ||
        delivery.document_uuid === documentUuid ||
        delivery.shipments.some((shipment) => shipment.document_uuid === documentUuid)
    )
    .map((delivery) => ({
      uuid: delivery.uuid,
      label: delivery.label,
      document_uuid: delivery.document_uuid,
      supplier_uuid: delivery.supplier.uuid,
      issued_at: delivery.issued_at,
      status: delivery.status,
      items: delivery.items.map((item) => ({ ...item })),
    }));
}

/** A entrega futura pelo uuid (testes e a nota de entrada). */
export function demoFutureDelivery(uuid: string): FutureDeliveryDetail | null {
  const found = deliveries.find((delivery) => delivery.uuid === uuid);
  return found ? clone(found) : null;
}

// ---- lista --------------------------------------------------------------------------------------------------

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();

const VIEWS: FutureDeliveryFilterView[] = ['open', 'concluded', 'closed', 'all'];

function listDeliveries(params: Record<string, unknown>): FutureDeliveryList {
  const view = VIEWS.includes(params.view as FutureDeliveryFilterView) ? (params.view as FutureDeliveryFilterView) : 'open';
  const supplier = typeof params.supplier === 'string' ? params.supplier : '';
  const product = typeof params.product === 'string' ? params.product : '';
  const harvest = typeof params.harvest === 'string' ? params.harvest : '';
  const scoped = deliveries
    .filter((delivery) => !supplier || delivery.supplier.uuid === supplier)
    .filter((delivery) => !product || delivery.items.some((item) => plain(item.product) === plain(product)))
    .filter((delivery) => !harvest || delivery.harvest === harvest)
    .sort((a, b) => a.issued_at.localeCompare(b.issued_at) || a.label.localeCompare(b.label));
  const counts = Object.fromEntries(
    VIEWS.map((key) => [key, key === 'all' ? scoped.length : scoped.filter((delivery) => delivery.status === key).length])
  ) as Record<FutureDeliveryFilterView, number>;

  // Resumo por fornecedor: o que falta receber das notas em aberto (dentro dos filtros).
  const suppliers = new Map<string, FutureDeliverySupplierSummary>();
  scoped
    .filter((delivery) => delivery.status === 'open')
    .forEach((delivery) => {
      const key = delivery.supplier.uuid ?? delivery.supplier.document;
      const summary = suppliers.get(key) ?? {
        uuid: delivery.supplier.uuid,
        name: delivery.supplier.name,
        document: delivery.supplier.document,
        open_count: 0,
        balances: [],
      };
      summary.open_count += 1;
      delivery.items
        .filter((item) => !product || plain(item.product) === plain(product))
        .forEach((item) => {
          const balance = deliveryItemBalance(item);
          if (balance <= 0) return;
          const row = summary.balances.find((candidate) => plain(candidate.product) === plain(item.product) && candidate.unit === item.unit);
          if (row) row.balance = round3(row.balance + balance);
          else summary.balances.push({ product: item.product, unit: item.unit, balance });
        });
      suppliers.set(key, summary);
    });

  const pending = pendingSource()
    .filter((row) => !supplier || row.supplier.uuid === supplier)
    .filter((row) => !product || plain(row.product) === plain(product))
    .sort((a, b) => a.issued_at.localeCompare(b.issued_at) || a.label.localeCompare(b.label));

  const supplierOptions = new Map<string, string>();
  deliveries.forEach((delivery) => {
    if (delivery.supplier.uuid) supplierOptions.set(delivery.supplier.uuid, delivery.supplier.name);
  });
  const products = new Set<string>();
  deliveries.forEach((delivery) => delivery.items.forEach((item) => products.add(item.product)));
  // A safra escolhida na nota (presunção 16); a entrega futura sem safra não entra no filtro.
  const harvests = new Set<string>(deliveries.flatMap((delivery) => (delivery.harvest ? [delivery.harvest] : [])));

  return {
    deliveries: scoped.filter((delivery) => view === 'all' || delivery.status === view).map(clone),
    suppliers: [...suppliers.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    pending,
    counts,
    filters: {
      suppliers: [...supplierOptions.entries()]
        .map(([uuid, name]) => ({ uuid, name }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      products: [...products].sort((a, b) => a.localeCompare(b, 'pt-BR')),
      harvests: [...harvests].sort((a, b) => b.localeCompare(a, 'pt-BR')),
    },
  };
}

// ---- rotas --------------------------------------------------------------------------------------------------

export const futureDeliveryDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: route(''),
    handler: ({ params }) => ({ body: listDeliveries(params) }),
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/close'),
    handler: ({ match, body }) => {
      const stored = deliveries.find((delivery) => delivery.uuid === match[1]);
      if (!stored) return notFound();
      const input = parseBody(body);
      const reason = String(input.reason ?? '');
      const problem = closeDeliveryProblem({ status: stored.status, allowed: input.can_close === true, reason });
      if (problem) return refuse(closeDeliveryProblemText(problem, FUTURE_DELIVERY_TEXTS));
      stored.status = 'closed';
      stored.closed = { at: nowIso(), by: String(input.author?.name ?? '').trim() || 'Usuário', reason: reason.trim() };
      return { body: clone(stored) };
    },
  },
];

/** Volta ao começo (testes). A semente é relançada pela nota de entrada (`resetReceivedDocumentsDemo`). */
export function resetFutureDeliveryDemo(): void {
  deliveries = [];
  counter = 0;
}
