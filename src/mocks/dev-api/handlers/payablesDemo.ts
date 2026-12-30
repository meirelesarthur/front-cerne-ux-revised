// -----------------------------------------------------------------------------
// DEV MOCKS — Contas a pagar do protótipo fiscal (onda F7b da fila fiscal, 03/12/2026; não portar). Só com
// `FISCAL_PROTOTYPE`. Os títulos nascem:
//   - da nota de entrada confirmada (`receivedDocumentsDemo.ts`): lançada ou vinculada na hora; na alçada, só quando
//     a alçada aprova (recusada, não nasce);
//   - do "Gerar financeiro" da Ordem recebida sem nota (`purchaseOrdersDemo.ts`, `POST …/:uuid/financial`);
//   - do lançamento direto (só as sementes; o formulário de produção segue como está).
// Um título só por documento: a MESMA regra pura da tela (`payableFromPurchase`), com a mesma frase (critério geral
// 11). Este arquivo não importa a Ordem nem os documentos recebidos (eles importam este, sem ciclo).
//
// Sementes (dados fictícios):
//   CP-0001 CT-e/NF 482117 da ordem 0017 (frete, Boa Vista), pago;
//   CP-0002 NF-e 48213 da ordem 0029 (filtros, Boa Vista), em aberto;
//   CP-0003 NF-e 77310 da ordem 0012 (NPK, Santa Rita; documento `demo-rd-007`), só itens de estoque, 3 parcelas;
//   CP-0004 honorários contábeis (lançamento direto, centros de Administração das duas fazendas);
//   CP-0005 assistência técnica agronômica (lançamento direto), paga.
//
// Caminhos: GET /prototype/payables (view open|paid|all, search, page, per_page) · GET /prototype/payables/:uuid
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languagePayables as PT } from '@/constants/languages/languagePtBr/languagePayables';
import { languageReceivedDocuments as RD } from '@/constants/languages/languagePtBr/languageReceivedDocuments';

import type { PayableHistoryKind } from '@/@types/language/module-payables';
// Só tipos do serviço: o serviço importa o cliente HTTP, que importa este simulador.
import type {
  PayableDetail,
  PayableInstallment,
  PayableRef,
  PayableRow,
  PayableStatus,
  PayableView,
} from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';
import { type ApportionmentLine, round2 } from '@/utils/apportionmentRules';
import type { EntryInstallment } from '@/utils/entryInvoiceFinance';
import {
  type PayableDraft,
  payableFromPurchase,
  type PayableKey,
  type PayableOrigin,
  type PayableProblemTexts,
  payableProblemText,
} from '@/utils/payableFromPurchase';

import { DEMO_FINANCIAL_CATEGORY } from './fiscalOperationsDemo';
import { demoApportionmentCategory, demoManagementCenterOfFarm, demoManagementFarmDefaultCenter } from './managementStructureDemo';
import { DEMO_FARMS } from './purchaseParametersDemo';

const PROBLEM_TEXTS: PayableProblemTexts = { ...PT.problems, apportionment: KIT.apportionment.errors };

interface DemoPayable {
  uuid: string;
  code: string;
  origin: PayableOrigin;
  document: { uuid: string | null; label: string } | null;
  order: { uuid: string; code: string } | null;
  provider: { uuid: string; name: string };
  farm: { uuid: string; name: string } | null;
  description: string;
  created_at: string;
  created_by: string;
  value: number;
  stock: number;
  installments: PayableInstallment[];
  apportionment: ApportionmentLine[];
  adjusted: { name: string; at: string } | null;
  history: { kind: PayableHistoryKind; at: string; by: string; params: Record<string, string> }[];
}

const SANTA_RITA = { uuid: DEMO_FARMS.SANTA_RITA.uuid, name: DEMO_FARMS.SANTA_RITA.description };
const BOA_VISTA = { uuid: DEMO_FARMS.BOA_VISTA.uuid, name: DEMO_FARMS.BOA_VISTA.description };
/** O uuid da Ordem no simulador da Ordem (`purchaseOrdersDemo.ts`, `uuidOf`). */
const orderUuidOf = (n: number) => `0000d3e0-0000-4000-8000-${String(n).padStart(12, '0')}`;
const fill = (template: string, params: Record<string, string | number>) =>
  Object.entries(params).reduce((text, [key, value]) => text.split(`{${key}}`).join(String(value)), template);
const nfeLabel = (number: string, series = '1') => fill(RD.numberSeries, { kind: RD.kinds.nfe, number, series });

/** Linha do rateio com a categoria completa (classificação e conta) e o centro da fazenda. */
function line(categoryUuid: string, centerUuid: string | null, farmUuid: string, value: number, percent: number): ApportionmentLine {
  const center = centerUuid ? demoManagementCenterOfFarm(centerUuid, farmUuid) : demoManagementFarmDefaultCenter(farmUuid);
  return { category: demoApportionmentCategory(categoryUuid), cost_center: center, value, percent, origin: 'document' };
}

const installment = (seq: number, due: string, value: number, paidAt: string | null = null): PayableInstallment => ({
  seq,
  due_date: due,
  value,
  status: paidAt ? 'paid' : 'open',
  paid_at: paidAt,
});

const codeOf = (n: number) => `CP-${String(n).padStart(4, '0')}`;

function initialPayables(): DemoPayable[] {
  const helena = 'Helena Prado';
  const list: DemoPayable[] = [
    {
      uuid: 'demo-cp-001',
      code: codeOf(1),
      origin: 'document',
      document: { uuid: null, label: nfeLabel('482117') },
      order: { uuid: orderUuidOf(17), code: '0017' },
      provider: { uuid: 'demo-prov-riogrande', name: 'Transportes Rio Grande' },
      farm: BOA_VISTA,
      description: 'Frete de milho — armazém Uberlândia',
      created_at: '2026-10-17T09:30:00',
      created_by: helena,
      value: 42000,
      stock: 0,
      installments: [installment(1, '2026-10-17', 42000, '2026-10-17')],
      apportionment: [line(DEMO_FINANCIAL_CATEGORY.fretes, null, BOA_VISTA.uuid, 42000, 100)],
      adjusted: null,
      history: [],
    },
    {
      uuid: 'demo-cp-002',
      code: codeOf(2),
      origin: 'document',
      document: { uuid: null, label: nfeLabel('48213') },
      order: { uuid: orderUuidOf(29), code: '0029' },
      provider: { uuid: 'demo-prov-tratormaq', name: 'TratorMaq Peças Agrícolas' },
      farm: BOA_VISTA,
      description: 'Filtros de óleo e de combustível — tratores JD',
      created_at: '2026-11-21T08:40:00',
      created_by: helena,
      value: 1300,
      stock: 0,
      installments: [installment(1, '2026-12-20', 1300)],
      apportionment: [line(DEMO_FINANCIAL_CATEGORY.manutencaoMaquinas, null, BOA_VISTA.uuid, 1300, 100)],
      adjusted: null,
      history: [],
    },
    {
      uuid: 'demo-cp-003',
      code: codeOf(3),
      origin: 'document',
      document: { uuid: 'demo-rd-007', label: nfeLabel('77310') },
      order: { uuid: orderUuidOf(12), code: '0012' },
      provider: { uuid: 'demo-prov-agronutri', name: 'AgroNutri Insumos Ltda' },
      farm: SANTA_RITA,
      description: 'Adubação de plantio — soja safra 26/27',
      created_at: '2026-11-25T10:12:00',
      created_by: helena,
      value: 69600,
      stock: 69600,
      installments: [installment(1, '2026-12-15', 23200), installment(2, '2027-01-14', 23200), installment(3, '2027-02-13', 23200)],
      apportionment: [],
      adjusted: null,
      history: [],
    },
    {
      uuid: 'demo-cp-004',
      code: codeOf(4),
      origin: 'manual',
      document: null,
      order: null,
      provider: { uuid: 'demo-prov-horizonte', name: 'Horizonte Contabilidade Rural' },
      farm: null,
      description: 'Honorários contábeis — dezembro/2026',
      created_at: '2026-12-01T09:00:00',
      created_by: 'Marina Duarte',
      value: 3800,
      stock: 0,
      installments: [installment(1, '2026-12-10', 3800)],
      apportionment: [
        line('demo-fc-014', 'demo-cc-005', SANTA_RITA.uuid, 2280, 60),
        line('demo-fc-014', 'demo-cc-009', BOA_VISTA.uuid, 1520, 40),
      ],
      adjusted: null,
      history: [],
    },
    {
      uuid: 'demo-cp-005',
      code: codeOf(5),
      origin: 'manual',
      document: null,
      order: null,
      provider: { uuid: 'demo-prov-agroconsult', name: 'AgroConsult Assistência Técnica' },
      farm: SANTA_RITA,
      description: 'Assistência técnica agronômica — novembro/2026',
      created_at: '2026-11-03T10:00:00',
      created_by: 'Marina Duarte',
      value: 2400,
      stock: 0,
      installments: [installment(1, '2026-11-28', 2400, '2026-11-28')],
      apportionment: [line(DEMO_FINANCIAL_CATEGORY.servicosTerceiros, 'demo-cc-002', SANTA_RITA.uuid, 2400, 100)],
      adjusted: null,
      history: [],
    },
  ];
  list.forEach((item) => {
    const kind: PayableHistoryKind = item.origin === 'document' ? 'created_document' : item.origin === 'order' ? 'created_order' : 'created_manual';
    item.history.push({ kind, at: item.created_at, by: item.created_by, params: { document: item.document?.label ?? '', code: item.order?.code ?? '' } });
    item.installments
      .filter((row) => row.paid_at)
      .forEach((row) => item.history.push({ kind: 'paid', at: `${row.paid_at}T17:00:00`, by: 'Marina Duarte', params: { seq: String(row.seq) } }));
  });
  return list;
}

let payables: DemoPayable[] = initialPayables();
let counter = payables.length;

// ---- leitura -----------------------------------------------------------------------------------------------------

const balanceOf = (item: DemoPayable) => round2(item.installments.filter((row) => row.status === 'open').reduce((sum, row) => sum + row.value, 0));

function statusOf(item: DemoPayable): PayableStatus {
  const paid = item.installments.filter((row) => row.status === 'paid').length;
  if (paid === 0) return 'open';
  return paid === item.installments.length ? 'paid' : 'partial';
}

function rowOf(item: DemoPayable): PayableRow {
  const open = item.installments.filter((row) => row.status === 'open').sort((a, b) => a.due_date.localeCompare(b.due_date));
  return {
    uuid: item.uuid,
    code: item.code,
    origin: item.origin,
    document: item.document ? { ...item.document } : null,
    order: item.order ? { ...item.order } : null,
    provider: { ...item.provider },
    farm: item.farm ? { ...item.farm } : null,
    value: item.value,
    balance: balanceOf(item),
    next_due: open[0]?.due_date ?? null,
    installments_count: item.installments.length,
    status: statusOf(item),
  };
}

function detailOf(item: DemoPayable): PayableDetail {
  return {
    ...rowOf(item),
    description: item.description,
    created_at: item.created_at,
    created_by: item.created_by,
    stock: item.stock,
    installments: item.installments.map((row) => ({ ...row })),
    apportionment: item.apportionment.map((row) => ({ ...row })),
    adjusted: item.adjusted ? { ...item.adjusted } : null,
    history: item.history.map((entry) => ({ ...entry, params: { ...entry.params } })),
  };
}

const refOf = (item: DemoPayable): PayableRef => ({ uuid: item.uuid, code: item.code, origin: item.origin });

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const inView = (item: DemoPayable, view: PayableView) => view === 'all' || (view === 'paid' ? statusOf(item) === 'paid' : statusOf(item) !== 'paid');

// ---- para os outros simuladores ----------------------------------------------------------------------------------

/** Os títulos que já existem (a regra `payableFromPurchase` não deixa nascer outro do mesmo documento). */
export function demoPayableKeys(): PayableKey[] {
  return payables.map((item) => ({ origin: item.origin, document_uuid: item.document?.uuid ?? null, order_uuid: item.order?.uuid ?? null }));
}

/** O título da nota de entrada (documento recebido). */
export function demoPayableOfDocument(documentUuid: string): PayableRef | null {
  const found = payables.find((item) => item.document?.uuid === documentUuid);
  return found ? refOf(found) : null;
}

/** O título da nota de entrada com o que falta pagar de cada parcela (29/12/2026: a devolução compensa o saldo). */
export function demoPayableTitleOfDocument(
  documentUuid: string
): { number: string; installments: { label: string; balance: number }[] } | null {
  const found = payables.find((item) => item.document?.uuid === documentUuid);
  if (!found) return null;
  return {
    number: found.code,
    installments: found.installments.map((row) => ({
      label: `${row.seq}/${found.installments.length}`,
      balance: row.status === 'paid' ? 0 : row.value,
    })),
  };
}

/**
 * Os títulos da ordem: o do "Gerar financeiro" e os das notas vinculadas a ela. 29/12/2026 (front oficial): com as
 * parcelas e o que falta pagar de cada uma, para a "Situação do pagamento" da Ordem.
 */
export function demoPayablesOfOrder(orderUuid: string): (PayableRef & {
  label: string;
  installments: { seq: number; due_date: string; value: number; balance: number }[];
})[] {
  return payables
    .filter((item) => item.order?.uuid === orderUuid)
    .map((item) => ({
      ...refOf(item),
      label: item.document?.label ?? fill(PT.originLabels.order, { code: item.order?.code ?? '' }),
      installments: item.installments.map((row) => ({
        seq: row.seq,
        due_date: row.due_date,
        value: row.value,
        balance: row.status === 'paid' ? 0 : row.value,
      })),
    }));
}

/** A recusa da regra (a mesma frase da tela), sem criar nada; `null` = o título pode nascer. */
export function demoPayableProblem(draft: PayableDraft): string | null {
  const problem = payableFromPurchase(draft, demoPayableKeys());
  return problem ? payableProblemText(problem, PROBLEM_TEXTS) : null;
}

export interface DemoPayableInput {
  draft: PayableDraft;
  provider_name: string;
  farm: { uuid: string; name: string } | null;
  description: string;
  /** O rateio com a categoria completa (o `draft.apportionment` é o mesmo, para a conferência). */
  apportionment: ApportionmentLine[];
  installments: EntryInstallment[];
  adjusted: boolean;
  by: string;
  at: string;
}

/** Cria o título se a regra deixar; devolve a frase da recusa, igual à da tela. */
export function demoCreatePayable(input: DemoPayableInput): { payable: PayableDetail } | { error: string } {
  const error = demoPayableProblem(input.draft);
  if (error) return { error };
  counter += 1;
  const { draft } = input;
  const item: DemoPayable = {
    uuid: `demo-cp-${String(counter).padStart(3, '0')}`,
    code: codeOf(counter),
    origin: draft.origin,
    document: draft.document ? { uuid: draft.document.uuid, label: draft.document.label } : null,
    order: draft.order ? { uuid: draft.order.uuid, code: draft.order.code } : null,
    provider: { uuid: draft.provider_uuid ?? '', name: input.provider_name },
    farm: input.farm,
    description: input.description,
    created_at: input.at,
    created_by: input.by,
    value: round2(draft.value),
    stock: round2(draft.stock),
    installments: input.installments.map((row, index) => ({ seq: index + 1, due_date: row.due_date, value: round2(row.value), status: 'open', paid_at: null })),
    apportionment: input.apportionment.map((row) => ({ ...row })),
    adjusted: input.adjusted ? { name: input.by, at: input.at } : null,
    history: [],
  };
  item.history.push({
    kind: draft.origin === 'document' ? 'created_document' : 'created_order',
    at: input.at,
    by: input.by,
    params: { document: item.document?.label ?? '', code: item.order?.code ?? '' },
  });
  if (input.adjusted) item.history.push({ kind: 'adjusted', at: input.at, by: input.by, params: {} });
  payables.push(item);
  return { payable: detailOf(item) };
}

// ---- rotas -------------------------------------------------------------------------------------------------------

const notFound = (): MockResult => ({ status: 404, body: null, asError: true, message: PT.detail.notFound, errors: null });

export const payablesDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/payables$/,
    handler: ({ params }) => {
      const view: PayableView = ['open', 'paid', 'all'].includes(params.view) ? params.view : 'open';
      const search = plain(String(params.search ?? '').trim());
      const rows = payables
        .filter((item) => inView(item, view))
        .filter(
          (item) =>
            !search ||
            plain(`${item.code} ${item.provider.name} ${item.document?.label ?? ''} ${item.order?.code ?? ''} ${item.description}`).includes(search)
        )
        .map(rowOf)
        .sort((a, b) => (a.next_due ?? '9999').localeCompare(b.next_due ?? '9999') || b.code.localeCompare(a.code));
      const perPage = Number(params.per_page) || 50;
      const page = Number(params.page) || 1;
      return {
        body: rows.slice((page - 1) * perPage, page * perPage),
        meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/payables\/([^/]+)$/,
    handler: ({ match }) => {
      const found = payables.find((item) => item.uuid === match[1]);
      return found ? { body: detailOf(found) } : notFound();
    },
  },
];

/** Volta ao começo (testes). */
export function resetPayablesDemo(): void {
  payables = initialPayables();
  counter = payables.length;
}
