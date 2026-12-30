// src/pages/Fiscal/prototype/noteMessageService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — Mensagens da nota (T-08,
// ESP-09, ESP-13): catálogo com título, texto com variáveis de lista fechada, para onde vai no XML (Contribuinte ou
// Fisco), produtos (vários), "Onde esta mensagem sai" (as linhas da aba Mensagens da Operação) e situação; criar de um
// modelo ou em branco, "Usar modelos", pré-visualizar como sai na nota, gravar com motivo, agendar o texto novo e
// excluir. Só existe no simulador (`mocks/dev-api/handlers/noteMessagesDemo.ts`), com `FISCAL_PROTOTYPE`. Substitui,
// no protótipo, as "Informações Complementares".
// 29/12/2026: contrato do front oficial (UF, destino, produto único e escopo saíram da mensagem).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { MessageLinkMiss, NoteMessageLink } from '@/utils/noteMessageLinks';
import type { NoteMessageVersion, NoteMessageXmlTarget } from '@/utils/noteMessages';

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

/** Linha da lista: título, trecho, Operações, para onde vai, produtos e situação. */
export interface NoteMessageRow {
  uuid: string;
  title: string;
  excerpt: string;
  xml_target: NoteMessageXmlTarget;
  /** Vazio = todos. */
  products: NoteMessageRef[];
  operations: NoteMessageRef[];
  is_enabled: boolean;
  /** Data em que um texto novo passa a valer. */
  scheduled_from: string | null;
}

export interface NoteMessageFilter {
  search?: string;
  status?: 'active' | 'inactive' | null;
}

/** O que a tela edita (o simulador confere e recusa com a mesma frase). */
export interface NoteMessageEditable {
  title: string;
  text: string;
  xml_target: NoteMessageXmlTarget;
  /** Vazio = todos os produtos. */
  product_uuids: string[];
  /** Onde a mensagem sai; `[]` tira a mensagem de todas as Operações. */
  links: NoteMessageLink[];
  is_enabled: boolean;
  /** Edição: data em que o texto passa a valer (AAAA-MM-DD); `null` = já. */
  text_valid_from: string | null;
}

export interface NoteMessageDetail extends NoteMessageEditable {
  uuid: string;
  /** Texto novo agendado (vale a partir da data). */
  scheduled: NoteMessageVersion | null;
  /** Modelo de origem (somente leitura); `null` = "Em branco". */
  template: (NoteMessageRef & { code: string; validated_by: NoteMessageValidation | null }) | null;
  operations: NoteMessageRef[];
  products: NoteMessageRef[];
  /** Notas em digitação que usam a mensagem (impacto, C-03). */
  draft_invoices: number;
}

export interface NoteMessageTemplate {
  uuid: string;
  /** Código do modelo ("M01"), como no Padrão Cerne. */
  code: string;
  title: string;
  text: string;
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
  issuers: (NoteMessageRef & { uf: string; farm_uuid?: string | null })[];
}

export interface NoteMessagePreviewInput {
  message_uuid: string;
  issuer_uuid: string;
  operation_uuid: string;
  /** UF do destinatário; `null` = a mesma do emissor. */
  destination_uf: string | null;
  /** `null` = a fazenda do emissor. */
  farm_uuid: string | null;
  /** AAAA-MM-DD */
  on: string;
}

export type NoteMessageMiss = MessageLinkMiss | 'inactive' | 'st';

export interface NoteMessagePreview {
  issuer_uf: string;
  destination_uf: string;
  /** As mensagens que saem na nota do exemplo, com as variáveis resolvidas. */
  messages: { uuid: string; title: string; text: string; xml_target: NoteMessageXmlTarget }[];
  /** As que não saem e por quê. */
  excluded: { uuid: string; title: string; reason: NoteMessageMiss }[];
  over_limit: boolean;
}

// ---- chamadas --------------------------------------------------------------------------------------------------

type ListEnvelope<T> = { success: boolean; message: string; data: T[]; meta?: { total: number; per_page: number; current_page: number; last_page: number } };

/** A lista no formato paginado da tabela (`useCustomGridQuery`). */
export async function listNoteMessageRows(params: { page?: number; per_page?: number } & NoteMessageFilter): Promise<ResponsePagination<NoteMessageRow[]>> {
  const { data } = await api.V2.get<ListEnvelope<NoteMessageRow>>(BASE, {
    page: params.page,
    per_page: params.per_page,
    search: params.search || undefined,
    status: params.status || undefined,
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

/** Mensagem nova a partir de um modelo ou em branco (ESP-09, regra 1), com motivo. */
export async function createNoteMessage(payload: { template_uuid: string; message: NoteMessageEditable; reason: string | null }): Promise<NoteMessageDetail> {
  const { data } = await api.V2.post<Response<NoteMessageDetail>>(BASE, payload);
  return data.data;
}

export async function saveNoteMessage(uuid: string, payload: { message: NoteMessageEditable; reason: string | null }): Promise<NoteMessageDetail> {
  const { data } = await api.V2.put<Response<NoteMessageDetail>>(`${BASE}/${uuid}`, payload);
  return data.data;
}

/** Exclui a mensagem e tira as linhas dela das Operações (nota emitida não muda). */
export async function deleteNoteMessage(uuid: string): Promise<void> {
  await api.V2.delete(`${BASE}/${uuid}`);
}

/** "Usar modelos": cria só as mensagens de modelos que ainda não existem. */
export async function applyNoteMessageTemplates(templateUuids: string[]): Promise<{ created: NoteMessageRef[]; skipped: number }> {
  const { data } = await api.V2.post<Response<{ created: NoteMessageRef[]; skipped: number }>>(`${BASE}/templates/apply`, {
    template_uuids: templateUuids,
  });
  return data.data;
}

/** Pré-visualização: as mensagens que saem e as que não saem na nota do exemplo. */
export async function previewNoteMessage(input: NoteMessagePreviewInput): Promise<NoteMessagePreview> {
  const { data } = await api.V2.post<Response<NoteMessagePreview>>(`${BASE}/preview`, input);
  return data.data;
}
