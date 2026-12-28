// -----------------------------------------------------------------------------
// DEV MOCKS — Tipos de ocorrência de DEMONSTRAÇÃO (protótipo, 28/12/2026; não portar). Só com
// `PURCHASE_ORDER_PROTOTYPE`. Caminho `/prototype/occurrence-types` (lista, /options, detalhe, criar, editar,
// excluir). Tudo em memória; recarregar a página volta ao início.
// -----------------------------------------------------------------------------

import type { AppropriationOccurrenceTypeRef } from '@/@types/v2/Appropriations';

import {
  DEFAULT_OCCURRENCE_TYPE_PARAMS,
  normalizeOccurrenceTypeParams,
  OCCURRENCE_TYPE_LIMITS,
  type OccurrenceTypeParams,
} from '@/pages/CadastrosBase/TiposOcorrencia/occurrenceTypeRules';

import type { MockResult, MockRoute } from '../index';

interface DemoOccurrenceType extends OccurrenceTypeParams {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
}

export const DEMO_OCCURRENCE_TYPE = {
  material: 'demo-ot-001',
  machine: 'demo-ot-002',
  pest: 'demo-ot-003',
  other: 'demo-ot-004',
} as const;

const seed = (uuid: string, name: string, description: string, params: Partial<OccurrenceTypeParams>): DemoOccurrenceType => ({
  ...DEFAULT_OCCURRENCE_TYPE_PARAMS,
  ...params,
  uuid,
  name,
  description,
  is_enabled: true,
});

let types: DemoOccurrenceType[] = [
  seed(DEMO_OCCURRENCE_TYPE.material, 'Falta de material', 'Insumo ou peça que acabou no meio do serviço', {
    interrupts_execution: true,
    asks_items: true,
    allows_purchase_request: true,
  }),
  seed(DEMO_OCCURRENCE_TYPE.machine, 'Quebra de máquina', 'Máquina ou implemento parado', { interrupts_execution: true }),
  seed(DEMO_OCCURRENCE_TYPE.pest, 'Praga ou doença', 'Diagnóstico e recomendação', { requires_diagnosis: true }),
  seed(DEMO_OCCURRENCE_TYPE.other, 'Outro', 'O que não cabe nos demais', {}),
];
let counter = 100;

/** Tipo resumido, como vai dentro da ocorrência do Apontamento. */
export function demoOccurrenceTypeRef(uuid: string): AppropriationOccurrenceTypeRef | null {
  const found = types.find((t) => t.uuid === uuid);
  if (!found) return null;
  return {
    uuid: found.uuid,
    name: found.name,
    interrupts_execution: found.interrupts_execution,
    asks_items: found.asks_items,
    allows_purchase_request: found.allows_purchase_request,
    requires_diagnosis: found.requires_diagnosis,
  };
}

const MISSING: MockResult = { status: 404, body: null, asError: true, message: 'Registro não encontrado.' };

const refused = (field: string, message: string): MockResult => ({
  status: 422,
  body: null,
  asError: true,
  message,
  errors: { [field]: [message] },
});

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body !== 'string') return (body ?? {}) as Record<string, any>;
  try {
    return JSON.parse(body);
  } catch {
    return {};
  }
};

const norm = (value: unknown) => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

function save(rawBody: unknown, current: DemoOccurrenceType | null): MockResult {
  const input = parseBody(rawBody);
  const name = String(input.name ?? current?.name ?? '').trim();
  if (!name) return refused('name', 'O nome é obrigatório.');
  if (name.length > OCCURRENCE_TYPE_LIMITS.name) return refused('name', 'O nome deve ter no máximo 30 caracteres.');
  if (types.some((t) => t.uuid !== current?.uuid && norm(t.name) === norm(name))) {
    return refused('name', 'Já existe um tipo de ocorrência com este nome.');
  }
  const base = current ?? DEFAULT_OCCURRENCE_TYPE_PARAMS;
  const saved: DemoOccurrenceType = {
    ...normalizeOccurrenceTypeParams({
      interrupts_execution: input.interrupts_execution ?? base.interrupts_execution,
      asks_items: input.asks_items ?? base.asks_items,
      allows_purchase_request: input.allows_purchase_request ?? base.allows_purchase_request,
      requires_diagnosis: input.requires_diagnosis ?? base.requires_diagnosis,
    }),
    uuid: current?.uuid ?? `demo-ot-new-${++counter}`,
    name,
    description: input.description ?? null,
    is_enabled: input.is_enabled !== false,
  };
  types = current ? types.map((t) => (t.uuid === saved.uuid ? saved : t)) : [...types, saved];
  return { status: current ? 200 : 201, body: saved };
}

/** `isUsed`: o tipo já está em alguma ocorrência (não pode ser excluído). */
export const occurrenceTypesDemoRoutes = (isUsed: (uuid: string) => boolean): MockRoute[] => [
  {
    method: 'get',
    pattern: /^\/prototype\/occurrence-types\/options$/,
    handler: () => ({ body: types.filter((t) => t.is_enabled) }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/occurrence-types$/,
    handler: ({ params }) => {
      const rows = types.filter((t) => norm(t.name).includes(norm(params.search)));
      const perPage = Number(params.per_page) || 10;
      const page = Number(params.page) || 1;
      return {
        body: rows.slice((page - 1) * perPage, page * perPage),
        meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/occurrence-types\/([^/]+)$/,
    handler: ({ match }) => {
      const found = types.find((t) => t.uuid === match[1]);
      return found ? { body: found } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/occurrence-types$/,
    handler: ({ body }) => save(body, null),
  },
  {
    method: 'put',
    pattern: /^\/prototype\/occurrence-types\/([^/]+)$/,
    handler: ({ match, body }) => {
      const current = types.find((t) => t.uuid === match[1]);
      return current ? save(body, current) : MISSING;
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/occurrence-types\/([^/]+)$/,
    handler: ({ match }) => {
      if (!types.some((t) => t.uuid === match[1])) return MISSING;
      if (isUsed(match[1])) {
        return refused('uuid', 'Este tipo já foi usado em ocorrências e não pode ser excluído. Desative-o para não aparecer mais.');
      }
      types = types.filter((t) => t.uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];
