// -----------------------------------------------------------------------------
// DEV MOCKS — Registro de alterações de DEMONSTRAÇÃO (base da ESP-04; onda F1 da fila fiscal, 02/12/2026; não
// portar).
//
// Em memória (recarregar a página volta ao início): cada gravação de configuração guarda área, registro, campo,
// antes, depois, autor, data e hora, vigência e motivo (ESP-04, regra 1). Só acrescenta: não há rota de editar
// nem de apagar (regra 6). Recusa o mesmo que a tela, com a mesma mensagem (critério geral 11): motivo vazio em
// parâmetro fiscal (regra 2), vigência no passado (regra 3) e gravação sem mudança (`validateChange`).
//
// As telas que gravam configuração passam a registrar aqui nas próximas ondas (F2: categorias e centros; F4:
// produto e emissor; F5: Operação, mensagem e exceção; F10: histórico geral). Os outros mocks gravam por
// `recordDemoChange`.
//
// Caminhos:
//   GET  /prototype/change-log?area=&record_uuid=&author=&from=&to=   (mais novo primeiro)
//   POST /prototype/change-log  { area, record_uuid, record_label, before, after, fields?, reason,
//                                 effective_from, author? }
// Só com `FISCAL_PROTOTYPE`. Pessoas fictícias (as mesmas dos usuários de demonstração por perfil).
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import {
  type ChangeArea,
  type ChangeAuthor,
  type ChangeLogEntry,
  changeProblemMessage,
  type ChangeValue,
  diffFields,
  filterChangeLog,
  validateChange,
} from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';

/** Quem grava quando a tela não diz (o usuário de demonstração Responsável fiscal). */
export const DEMO_CHANGE_AUTHOR: ChangeAuthor = { uuid: 'demo-user-fiscal', name: 'Helena Prado' };

const PT = languageFiscalKit;
const PROBLEM_TEXTS = {
  none: PT.changeLog.errors.none,
  reason: PT.changeLog.errors.reason,
  past: PT.effectiveDate.errors.past,
  invalid: PT.effectiveDate.errors.invalid,
};

let counter = 0;
const nextUuid = () => `demo-cl-${String((counter += 1)).padStart(3, '0')}`;

const seed = (
  over: Omit<ChangeLogEntry, 'uuid'>
): ChangeLogEntry => ({ uuid: nextUuid(), ...over });

/**
 * Histórico inicial de demonstração: a Operação "Compra de defensivos" (duas gravações), a "Venda de soja" com
 * uma mudança que só vale no futuro (vigência) e uma alçada (motivo opcional fora do fiscal).
 */
let entries: ChangeLogEntry[] = [
  seed({
    area: 'operation',
    record_uuid: 'demo-op-002',
    record_label: 'Compra de defensivos',
    changes: [{ field: 'requires_purchase_order', before: false, after: true }],
    author: DEMO_CHANGE_AUTHOR,
    at: '2026-11-18T13:20:00.000Z',
    effective_from: '2026-11-18',
    reason: 'Defensivos só entram com ordem de compra aprovada (decisão da diretoria).',
  }),
  seed({
    area: 'operation',
    record_uuid: 'demo-op-002',
    record_label: 'Compra de defensivos',
    changes: [
      { field: 'description', before: null, after: 'Herbicidas, inseticidas e fungicidas.' },
      { field: 'financial_category', before: 'Material de consumo', after: 'Insumos agrícolas' },
    ],
    author: DEMO_CHANGE_AUTHOR,
    at: '2026-11-25T17:05:00.000Z',
    effective_from: '2026-11-25',
    reason: 'Categoria corrigida a pedido do contador.',
  }),
  seed({
    area: 'operation',
    record_uuid: 'demo-op-009',
    record_label: 'Venda de soja',
    changes: [{ field: 'description', before: null, after: 'Soja em grão da safra 26/27.' }],
    author: DEMO_CHANGE_AUTHOR,
    at: '2026-12-01T11:40:00.000Z',
    effective_from: '2026-12-15',
    reason: 'Texto da safra nova, a partir do início do embarque.',
  }),
  seed({
    area: 'approval_tier',
    record_uuid: 'demo-al-002',
    record_label: 'Alçada — Compra de insumos',
    changes: [{ field: 'required_approvals', before: 1, after: 2 }],
    author: { uuid: 'demo-user-buyer', name: 'Marcos Teles' },
    at: '2026-11-28T09:15:00.000Z',
    effective_from: '2026-11-28',
    reason: null,
  }),
];

export interface DemoChangeInput {
  area: ChangeArea;
  record_uuid: string;
  record_label: string;
  before: Record<string, ChangeValue | undefined>;
  after: Record<string, ChangeValue | undefined>;
  fields?: string[];
  reason?: string | null;
  effective_from?: string | null;
  author?: ChangeAuthor;
}

/**
 * Grava uma alteração (outros mocks e a rota POST). Devolve a entrada gravada ou a mensagem da recusa, a mesma
 * da tela.
 */
export function recordDemoChange(input: DemoChangeInput): { entry: ChangeLogEntry } | { error: string } {
  const changes = diffFields(input.before, input.after, input.fields);
  const today = todayYmd();
  const effectiveFrom = input.effective_from ?? today;
  const error = changeProblemMessage(
    validateChange({ area: input.area, changes, reason: input.reason, effective_from: effectiveFrom }, today),
    PROBLEM_TEXTS
  );
  if (error) return { error };
  const entry: ChangeLogEntry = {
    uuid: nextUuid(),
    area: input.area,
    record_uuid: input.record_uuid,
    record_label: input.record_label,
    changes,
    author: input.author ?? DEMO_CHANGE_AUTHOR,
    at: new Date().toISOString(),
    effective_from: effectiveFrom,
    reason: input.reason?.trim() || null,
  };
  entries = [...entries, entry];
  return { entry };
}

/**
 * Onda F2 (02/12/2026): histórico inicial vindo de outro mock (gravações passadas, com data e autor
 * próprios), sem passar pela conferência de vigência. Só para a semente de demonstração.
 */
export function seedDemoChanges(seeds: Omit<ChangeLogEntry, 'uuid'>[]): void {
  entries = [...entries, ...seeds.map(seed)];
}

/** O histórico de um registro (mais novo primeiro). */
export function demoChangesOf(area: ChangeArea, recordUuid: string): ChangeLogEntry[] {
  return filterChangeLog(entries, { area, record_uuid: recordUuid });
}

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

export const changeLogDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/change-log$/,
    handler: ({ params }) => ({
      body: filterChangeLog(entries, {
        area: params.area ?? null,
        record_uuid: params.record_uuid ?? null,
        author: params.author ?? null,
        from: params.from ?? null,
        to: params.to ?? null,
      }),
    }),
  },
  {
    method: 'post',
    pattern: /^\/prototype\/change-log$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const result = recordDemoChange({
        area: input.area,
        record_uuid: String(input.record_uuid ?? ''),
        record_label: String(input.record_label ?? ''),
        before: input.before ?? {},
        after: input.after ?? {},
        fields: Array.isArray(input.fields) ? input.fields : undefined,
        reason: input.reason ?? null,
        effective_from: input.effective_from ?? null,
        author: input.author,
      });
      return 'error' in result
        ? { status: 422, body: null, asError: true, message: result.error }
        : { status: 201, body: result.entry };
    },
  },
];
