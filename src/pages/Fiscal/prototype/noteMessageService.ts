// src/pages/Fiscal/prototype/noteMessageService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — Mensagens da nota (T-08,
// ESP-09, ESP-13): catálogo com título, texto com variáveis de lista fechada, UF de emissão, dentro/fora/ambos,
// produto, escopo (cliente, fazenda ou emissor), vínculos com Operações (dos dois lados) e situação; criar a partir
// de um modelo, "Usar modelos", pré-visualizar como sai na nota (a mesma montagem por item da emissão), gravar com
// motivo e vigência (versão agendada). Só existe no simulador (`mocks/dev-api/handlers/noteMessagesDemo.ts`), com
// `FISCAL_PROTOTYPE`. Substitui, no protótipo, as "Informações Complementares".
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { NoteMessageDestination, NoteMessageScopeKind, NoteMessageVersion } from '@/utils/noteMessages';

import type { Response, ResponsePagination } from '@/@types/response-api';

export const NOTE_MESSAGES_ROUTE = '/cadastros-base/mensagens-da-nota';
/** Rota de produção ("Informações Complementares"): com a flag, redireciona para as Mensagens da nota. */
export const LEGACY_ADDITIONAL_INFO_ROUTE = '/cadastros-base/info-complementares';
const BASE = '/prototype/note-messages';

export const noteMessageQueryKey = {
  list: 'prototype-note-messages',
  detail: 'prototype-note-message',
  options: 'prototype-note-message-options',
  templates: 'prototype-note-message-templates',
  preview: 'prototype-note-message-preview',
} as const;

export interface NoteMessageRef {
  uuid: string;
  name: string;
}

export interface NoteMessageValidation {
  name: string;
  /** AAAA-MM-DD */
  at: string;
}

/** Linha da lista (T-08: título, trecho, Operações, escopo, situação). */
export interface NoteMessageRow {
  uuid: string;
  title: string;
  excerpt: string;
  uf: string | null;
  destination: NoteMessageDestination;
  product: NoteMessageRef | null;
  operations: NoteMessageRef[];
  scope_kind: NoteMessageScopeKind;
  scope_name: string | null;
  is_enabled: boolean;
  /** Data em que um texto novo passa a valer. */
  scheduled_from: string | null;
}

export interface NoteMessageFilter {
  search?: string;
  status?: 'active' | 'inactive' | null;
  operation_uuid?: string | null;
}

/** O que a tela edita (o simulador confere e recusa com a mesma frase). */
export interface NoteMessageEditable {
  title: string;
  text: string;
  uf: string | null;
  destination: NoteMessageDestination;
  product_uuid: string | null;
  operation_uuids: string[];
  scope_kind: NoteMessageScopeKind;
  scope_uuid: string | null;
  is_enabled: boolean;
}

export interface NoteMessageDetail extends NoteMessageEditable {
  uuid: string;
  /** Texto novo agendado (vale a partir da data). */
  scheduled: NoteMessageVersion | null;
  /** Modelo de origem (somente leitura). */
  template: (NoteMessageRef & { validated_by: NoteMessageValidation | null }) | null;
  operations: NoteMessageRef[];
  product: NoteMessageRef | null;
  scope_name: string | null;
  /** Notas em digitação que usam a mensagem (impacto, C-03). */
  draft_invoices: number;
  /** Origem do texto (C-01): igual ao texto-base do modelo ou alterado pela empresa. */
  text_origin: 'package' | 'changed';
  /** Quem alterou o texto por último e quando (dica da etiqueta de origem). */
  text_changed_by: { name: string; at: string } | null;
}

export interface NoteMessageTemplate {
  uuid: string;
  title: string;
  text: string;
  destination: NoteMessageDestination;
  /** Para que serve, em uma frase. */
  usage: string;
  validated_by: NoteMessageValidation | null;
  /** Já existe mensagem deste modelo: "Usar modelos" não cria de novo. */
  in_use: boolean;
}

export interface NoteMessageOptions {
  /** Todas as Operações (as inativas só aparecem quando já estão ligadas); notas em digitação para o impacto. */
  operations: (NoteMessageRef & { direction: 'entrada' | 'saida' | null; is_enabled: boolean; draft_invoices: number })[];
  products: NoteMessageRef[];
  farms: NoteMessageRef[];
  /** Emissores do cliente, com a fazenda de cada um (a prévia abre num emissor dentro do escopo da mensagem). */
  issuers: (NoteMessageRef & { uf: string; farm_uuid?: string | null })[];
  /** UFs dos emissores do cliente. */
  ufs: string[];
}

export interface NoteMessagePreviewInput {
  /** O rascunho da tela (texto e regras ainda não gravados). */
  message: NoteMessageEditable;
  /** Mensagem que o rascunho substitui na montagem (edição); ausente = mensagem nova. */
  message_uuid?: string | null;
  issuer_uuid: string;
  operation_uuid: string;
  /** UF do destinatário (`EX` = exterior). */
  destination_uf: string;
  /** AAAA-MM-DD */
  on: string;
}

export interface NoteMessagePreviewItem {
  key: string;
  product: string;
  text: string;
  length: number;
  over_limit: boolean;
  /** A mensagem do rascunho entrou no item? */
  includes_message: boolean;
}

export interface NoteMessagePreview {
  items: NoteMessagePreviewItem[];
  /** Por que a mensagem não entra na nota do exemplo (Operação, UF, destino, escopo); `null` = entra. */
  not_applied: 'operation' | 'uf' | 'destination' | 'scope' | 'inactive' | null;
}

// ---- chamadas --------------------------------------------------------------------------------------------------

export async function listNoteMessages(filter: NoteMessageFilter): Promise<NoteMessageRow[]> {
  const { data } = await api.V2.get<Response<NoteMessageRow[]>>(BASE, {
    search: filter.search || undefined,
    status: filter.status || undefined,
    operation_uuid: filter.operation_uuid || undefined,
  });
  return data.data ?? [];
}

type ListEnvelope<T> = { success: boolean; message: string; data: T[]; meta?: { total: number; per_page: number; current_page: number; last_page: number } };

/** A lista no formato paginado da tabela (`useCustomGridQuery`). */
export async function listNoteMessageRows(params: { page?: number; per_page?: number } & NoteMessageFilter): Promise<ResponsePagination<NoteMessageRow[]>> {
  const { data } = await api.V2.get<ListEnvelope<NoteMessageRow>>(BASE, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    status: params.status || undefined,
    operation_uuid: params.operation_uuid || undefined,
  });
  return {
    success: data.success,
    message: data.message,
    data: {
      items: data.data,
      pagination: {
        total: data.meta?.total ?? data.data.length,
        count: data.data.length,
        per_page: data.meta?.per_page ?? data.data.length,
        current_page: data.meta?.current_page ?? 1,
        total_pages: data.meta?.last_page ?? 1,
      },
    },
  };
}

export async function getNoteMessage(uuid: string): Promise<NoteMessageDetail> {
  const { data } = await api.V2.get<Response<NoteMessageDetail>>(`${BASE}/${uuid}`);
  return data.data;
}

export async function getNoteMessageOptions(): Promise<NoteMessageOptions> {
  const { data } = await api.V2.get<Response<NoteMessageOptions>>(`${BASE}/options`);
  return data.data;
}

export async function listNoteMessageTemplates(): Promise<NoteMessageTemplate[]> {
  const { data } = await api.V2.get<Response<NoteMessageTemplate[]>>(`${BASE}/templates`);
  return data.data ?? [];
}

/** Mensagem nova a partir de um modelo (ESP-09, regra 1), com motivo e vigência. */
export async function createNoteMessage(payload: {
  template_uuid: string;
  message: NoteMessageEditable;
  reason: string | null;
  effective_from: string;
}): Promise<NoteMessageDetail> {
  const { data } = await api.V2.post<Response<NoteMessageDetail>>(BASE, payload);
  return data.data;
}

export async function saveNoteMessage(
  uuid: string,
  payload: { message: NoteMessageEditable; reason: string | null; effective_from: string }
): Promise<NoteMessageDetail> {
  const { data } = await api.V2.put<Response<NoteMessageDetail>>(`${BASE}/${uuid}`, payload);
  return data.data;
}

/** "Usar modelos": cria só as mensagens de modelos que ainda não existem. */
export async function applyNoteMessageTemplates(templateUuids: string[]): Promise<{ created: NoteMessageRef[]; skipped: number }> {
  const { data } = await api.V2.post<Response<{ created: NoteMessageRef[]; skipped: number }>>(`${BASE}/templates/apply`, {
    template_uuids: templateUuids,
  });
  return data.data;
}

/** Pré-visualização: a mesma montagem por item da emissão, com o rascunho no lugar da mensagem gravada. */
export async function previewNoteMessage(input: NoteMessagePreviewInput): Promise<NoteMessagePreview> {
  const { data } = await api.V2.post<Response<NoteMessagePreview>>(`${BASE}/preview`, input);
  return data.data;
}
