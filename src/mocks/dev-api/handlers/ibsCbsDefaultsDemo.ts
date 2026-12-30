// -----------------------------------------------------------------------------
// DEV MOCKS — PARÂMETROS DE CÁLCULO IBS/CBS (29/12/2026; não portar). Mesmo contrato da API do front oficial:
//   GET /ibs-cbs-defaults          → estado da empresa
//   PUT /ibs-cbs-defaults          → grava o estado completo (motivo obrigatório)
//   GET /ibs-cbs-defaults/history  → alterações, da mais nova para a mais antiga
//   GET /tax-reform/options/pairs  → pares CST x classe do padrão, com uuid
// Recusas como a API: `reason_required`, `pair_not_found`, `legacy_pair_not_found`, `operation_not_found`,
// `rpa_unavailable`. Em memória (recarregar a página volta ao início).
// -----------------------------------------------------------------------------

import type {
  IbsCbsCodeRef,
  IbsCbsDefault,
  IbsCbsDefaultHistoryEntry,
  IbsCbsOperationRef,
} from '@/@types/v2/IbsCbsDefaults';

import type { MockResult, MockRoute } from '../index';
import { demoOperationOptions } from './budgetsDemo';
import { demoChangeAuthor } from './changeLogDemo';
import { demoTaxReformPairs } from './taxReformDemo';

const cstUuid = (code: string) => `demo-ibscbs-cst-${code}`;
const classUuid = (code: string) => `demo-ibscbs-class-${code}`;

interface DemoPair {
  cst: IbsCbsCodeRef;
  classification: IbsCbsCodeRef;
}

const pairs = (): DemoPair[] =>
  demoTaxReformPairs().map(({ cst, classification }) => ({
    cst: { uuid: cstUuid(cst.code), code: cst.code, description: cst.description },
    classification: { uuid: classUuid(classification.code), code: classification.code, description: classification.name },
  }));

function operationRef(uuid: unknown): IbsCbsOperationRef | null {
  const operation = demoOperationOptions().find((item) => item.uuid === uuid);
  return operation ? { uuid: operation.uuid, code: Number(operation.code), name: operation.name } : null;
}

let state: IbsCbsDefault | null = null;
let history: IbsCbsDefaultHistoryEntry[] = [];

function current(): IbsCbsDefault {
  if (state) return state;
  const list = pairs();
  const standard = list.find((pair) => pair.classification.code === '000001') ?? list[0];
  const legacy = list.find((pair) => pair.classification.code === '410014') ?? list[0];
  const active = demoOperationOptions().filter((operation) => operation.is_active);
  const outbound = active.find((operation) => operation.direction === 'saida');
  state = {
    configured: true,
    calc_nfe_out: true,
    calc_nfe_in: true,
    calc_nfe_in_own_only: false,
    calc_cte: false,
    calc_nfse: true,
    calc_rpa: false,
    calc_purchase_order: true,
    outbound_operation: operationRef(outbound?.uuid),
    inbound_operation: null,
    legacy_cst: legacy.cst,
    legacy_classification: legacy.classification,
    cst: standard.cst,
    classification: standard.classification,
    updated_by: { name: 'Equipe de implantação' },
    updated_at: '2026-12-22T14:10:00-03:00',
  };
  history = [
    {
      uuid: 'demo-ibscbs-change-1',
      changes: [{ field: 'calc_purchase_order', before: false, after: true }],
      author: { name: 'Equipe de implantação' },
      reason: 'Mostrar a previsão de IBS/CBS na ordem de compra.',
      created_at: '2026-12-22T14:10:00-03:00',
    },
  ];
  return state;
}

/** A ordem de compra calcula IBS/CBS? (resposta da empresa, usada por outros mocks). */
export const demoCalculatesPurchaseOrder = (): boolean => current().calc_purchase_order;

const parseBody = (body: unknown): Record<string, unknown> => {
  if (typeof body !== 'string') return (body as Record<string, unknown>) ?? {};
  try {
    return JSON.parse(body) as Record<string, unknown>;
  } catch {
    return {};
  }
};

const refuse = (code: string, message: string, field: string): MockResult => ({
  status: 422,
  asError: true,
  code: `ibs_cbs_default.${code}`,
  message,
  errorContext: { fields: { [field]: [message] } },
});

const CALC_FIELDS = ['calc_nfe_out', 'calc_nfe_in', 'calc_nfe_in_own_only', 'calc_cte', 'calc_nfse', 'calc_purchase_order'] as const;
const PAIR_ERROR = 'Este CST e esta classe tributária não formam um par vigente. Escolha outra classe.';

const codeText = (ref: IbsCbsCodeRef | null) => (ref ? ref.code : null);
const operationText = (ref: IbsCbsOperationRef | null) => (ref ? `${ref.code} - ${ref.name}` : null);

function save(input: Record<string, unknown>): MockResult {
  const before = current();
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  if (!reason) return refuse('reason_required', 'Informe o motivo da alteração.', 'reason');
  if (input.calc_rpa === true) {
    return refuse('rpa_unavailable', 'O RPA ainda não está disponível no Cerne e não pode ser ligado.', 'calc_rpa');
  }
  const findPair = (cst: unknown, classification: unknown) =>
    pairs().find((pair) => pair.cst.uuid === cst && pair.classification.uuid === classification);
  const standard = findPair(input.cst_uuid, input.classification_uuid);
  if (!standard) return refuse('pair_not_found', PAIR_ERROR, 'classification_uuid');
  const hasLegacy = !!input.legacy_cst_uuid || !!input.legacy_classification_uuid;
  const legacy = hasLegacy ? findPair(input.legacy_cst_uuid, input.legacy_classification_uuid) : undefined;
  if (hasLegacy && !legacy) return refuse('legacy_pair_not_found', PAIR_ERROR, 'legacy_classification_uuid');
  const outbound = operationRef(input.outbound_operation_uuid);
  if (input.outbound_operation_uuid && !outbound) {
    return refuse('operation_not_found', 'Operação não encontrada.', 'outbound_operation_uuid');
  }
  const inbound = operationRef(input.inbound_operation_uuid);
  if (input.inbound_operation_uuid && !inbound) {
    return refuse('operation_not_found', 'Operação não encontrada.', 'inbound_operation_uuid');
  }

  const after: IbsCbsDefault = {
    ...before,
    configured: true,
    outbound_operation: outbound,
    inbound_operation: inbound,
    legacy_cst: legacy?.cst ?? null,
    legacy_classification: legacy?.classification ?? null,
    cst: standard.cst,
    classification: standard.classification,
    updated_by: { name: demoChangeAuthor().name },
    updated_at: new Date().toISOString(),
  };
  CALC_FIELDS.forEach((field) => {
    if (typeof input[field] === 'boolean') after[field] = input[field] as boolean;
  });

  const lines: [string, string | boolean | null, string | boolean | null][] = [
    ...CALC_FIELDS.map((field): [string, boolean, boolean] => [field, before[field], after[field]]),
    ['outbound_operation', operationText(before.outbound_operation), operationText(outbound)],
    ['inbound_operation', operationText(before.inbound_operation), operationText(inbound)],
    ['legacy_cst', codeText(before.legacy_cst), codeText(after.legacy_cst)],
    ['legacy_classification', codeText(before.legacy_classification), codeText(after.legacy_classification)],
    ['cst', codeText(before.cst), codeText(after.cst)],
    ['classification', codeText(before.classification), codeText(after.classification)],
  ];
  const changes = lines
    .filter(([, was, is]) => was !== is)
    .map(([field, was, is]) => ({ field, before: was, after: is }));
  if (changes.length > 0) {
    history = [
      { uuid: `demo-ibscbs-change-${history.length + 1}`, changes, author: after.updated_by, reason, created_at: after.updated_at },
      ...history,
    ];
  }
  state = after;
  return { body: { ...after } };
}

export const ibsCbsDefaultsDemoRoutes: MockRoute[] = [
  { method: 'get', pattern: /^\/ibs-cbs-defaults$/, handler: () => ({ body: { ...current() } }) },
  { method: 'put', pattern: /^\/ibs-cbs-defaults$/, handler: ({ body }) => save(parseBody(body)) },
  {
    method: 'get',
    pattern: /^\/ibs-cbs-defaults\/history$/,
    handler: () => {
      current();
      return { body: [...history] };
    },
  },
  {
    method: 'get',
    pattern: /^\/tax-reform\/options\/pairs$/,
    handler: () => ({
      body: pairs().map(({ cst, classification }) => ({
        cst: { uuid: cst.uuid, code: cst.code, name: cst.description },
        classification: { uuid: classification.uuid, code: classification.code, name: classification.description },
        starts_on: null,
        current: true,
      })),
      meta: { copy_ready: true },
    }),
  },
];
