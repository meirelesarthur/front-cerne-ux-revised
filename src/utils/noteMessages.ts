// src/utils/noteMessages.ts
// -----------------------------------------------------------------------------
// Regras PURAS das Mensagens da nota (ESP-09, regras 2, 3, 5 a 7 e aceites 1, 2 e 4; T-08; ESP-13, regra 7 e
// aceite 5). Onda F5 da fila fiscal (03/12/2026). Portável.
//   - o texto aceita só variáveis da lista fechada; variável fora da lista é destacada e impede salvar;
//   - a mensagem vale para uma UF de emissão (ou todas), para nota dentro do estado, para fora ou para ambos, e
//     pode valer só para um produto; o escopo é o cliente, uma fazenda ou um emissor;
//   - na emissão, as mensagens de cada item são montadas pela Operação, pela UF e pelo produto, sem repetir texto
//     igual; acima de 500 caracteres por item vira pendência (nada é cortado; premissa PF5-20);
//   - vigência: o texto novo pode valer a partir de uma data (versão agendada); a nota usa o texto da data em que
//     é emitida, e a nota emitida guarda o texto (ESP-09, regra 6).
// -----------------------------------------------------------------------------

import type { FiscalScope } from './fiscalCodeRules';

/** Variáveis da lista fechada (premissa PF5-21; validar com o especialista). */
export const NOTE_MESSAGE_VARIABLES = [
  'produto',
  'ncm',
  'quantidade',
  'unidade',
  'emissor',
  'uf_emissor',
  'destinatario',
  'uf_destino',
  'fazenda',
] as const;

export type NoteMessageVariable = (typeof NOTE_MESSAGE_VARIABLES)[number];

/** Tamanho máximo do texto de uma mensagem (premissa PF5-22). */
export const NOTE_MESSAGE_TEXT_MAX = 500;

/** Limite das mensagens montadas por item na nota (TF3 ~52:00; premissa PF5-20). */
export const NOTE_MESSAGE_ITEM_LIMIT = 500;

/** Para que nota a mensagem vale: dentro do estado, para fora ou ambos. */
export type NoteMessageDestination = 'dentro' | 'fora' | 'ambos';

/** Escopo da mensagem: o cliente inteiro, uma fazenda ou um emissor. */
export type NoteMessageScopeKind = 'cliente' | 'fazenda' | 'emissor';

export interface MessageVariableToken {
  /** O nome dentro das chaves, como foi escrito. */
  name: string;
  /** Posição da chave de abertura e logo depois da de fechamento. */
  start: number;
  end: number;
  valid: boolean;
}

const TOKEN = /\{([^{}]*)\}/g;

export const isNoteMessageVariable = (name: string): name is NoteMessageVariable =>
  (NOTE_MESSAGE_VARIABLES as readonly string[]).includes(name);

/** As variáveis do texto, na ordem, com a posição (para destacar as inválidas). */
export function messageTokens(text: string): MessageVariableToken[] {
  const tokens: MessageVariableToken[] = [];
  for (const match of (text ?? '').matchAll(TOKEN)) {
    const start = match.index ?? 0;
    tokens.push({ name: match[1], start, end: start + match[0].length, valid: isNoteMessageVariable(match[1]) });
  }
  return tokens;
}

/** As variáveis fora da lista (sem repetir), na ordem em que aparecem. */
export function invalidVariables(text: string): string[] {
  return [...new Set(messageTokens(text).filter((t) => !t.valid).map((t) => t.name))];
}

export interface MessageTextProblems {
  required?: true;
  too_long?: true;
  invalid_variables?: string[];
}

/** O que impede gravar o texto (vazio = pode). */
export function messageTextProblems(text: string | null | undefined): MessageTextProblems {
  const value = text ?? '';
  const problems: MessageTextProblems = {};
  if (!value.trim()) problems.required = true;
  if (value.length > NOTE_MESSAGE_TEXT_MAX) problems.too_long = true;
  const invalid = invalidVariables(value);
  if (invalid.length) problems.invalid_variables = invalid;
  return problems;
}

/** Uma versão agendada do texto (vale a partir da data). */
export interface NoteMessageVersion {
  text: string;
  /** AAAA-MM-DD */
  effective_from: string;
}

export interface NoteMessageRule {
  uuid: string;
  title: string;
  is_enabled: boolean;
  /** O texto que vale hoje. */
  text: string;
  /** Texto novo que passa a valer numa data futura. */
  scheduled?: NoteMessageVersion | null;
  /** UF de emissão em que vale; `null` = qualquer UF. */
  issuer_uf: string | null;
  destination: NoteMessageDestination;
  /** Só para este produto; `null` = todos os itens. */
  product_uuid: string | null;
  operation_uuids: string[];
  scope_kind: NoteMessageScopeKind;
  /** Fazenda ou emissor do escopo; `null` no escopo do cliente. */
  scope_uuid: string | null;
}

/** O texto que vale na data. */
export function messageTextOn(message: Pick<NoteMessageRule, 'text' | 'scheduled'>, on: string): string {
  return message.scheduled && on >= message.scheduled.effective_from ? message.scheduled.text : message.text;
}

export interface NoteMessageContext {
  operation_uuid: string;
  issuer_uf: string | null;
  issuer_uuid?: string | null;
  farm_uuid?: string | null;
  /** Destino da nota (dentro do estado, para outro estado ou exterior). */
  scope: FiscalScope;
  /** Data de emissão (AAAA-MM-DD). */
  on: string;
}

/** A mensagem vale para a nota (Operação, UF de emissão, destino e escopo)? O exterior conta como "fora". */
export function messageAppliesToNote(message: NoteMessageRule, ctx: NoteMessageContext): boolean {
  if (!message.is_enabled || !message.operation_uuids.includes(ctx.operation_uuid)) return false;
  if (message.issuer_uf && message.issuer_uf !== (ctx.issuer_uf ?? '').toUpperCase()) return false;
  const inside = ctx.scope === 'dentro';
  if (message.destination === 'dentro' && !inside) return false;
  if (message.destination === 'fora' && inside) return false;
  if (message.scope_kind === 'emissor' && message.scope_uuid !== (ctx.issuer_uuid ?? null)) return false;
  if (message.scope_kind === 'fazenda' && message.scope_uuid !== (ctx.farm_uuid ?? null)) return false;
  return true;
}

/** A mensagem vale para o item (sem produto = todos)? */
export function messageAppliesToItem(message: Pick<NoteMessageRule, 'product_uuid'>, productUuid: string | null): boolean {
  return !message.product_uuid || message.product_uuid === productUuid;
}

export type NoteMessageValues = Partial<Record<NoteMessageVariable, string>>;

/** Troca cada variável pelo valor do exemplo (ou da nota); sem valor, a variável fica como está. */
export function resolveMessageText(text: string, values: NoteMessageValues): string {
  return (text ?? '').replace(TOKEN, (whole, name: string) =>
    isNoteMessageVariable(name) && values[name] !== undefined && values[name] !== null ? String(values[name]) : whole
  );
}

export interface NoteItemInput {
  key: string;
  product_uuid: string | null;
  values: NoteMessageValues;
}

export interface AssembledItemMessages {
  key: string;
  /** Os textos que entram no item, sem repetir, na ordem das mensagens. */
  texts: string[];
  /** O que vai na nota para o item. */
  text: string;
  length: number;
  /** Passou do limite por item: vira pendência (nunca é cortado). */
  over_limit: boolean;
}

/**
 * Monta as mensagens de cada item (ESP-09, regra 5): as que valem para a nota e para o produto do item, com as
 * variáveis resolvidas pelos valores da nota e do item, sem repetir texto igual, em ordem de título.
 */
export function assembleItemMessages(
  messages: readonly NoteMessageRule[],
  ctx: NoteMessageContext,
  items: readonly NoteItemInput[],
  noteValues: NoteMessageValues = {}
): AssembledItemMessages[] {
  const forNote = messages
    .filter((m) => messageAppliesToNote(m, ctx))
    .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  return items.map((item) => {
    const texts: string[] = [];
    for (const message of forNote) {
      if (!messageAppliesToItem(message, item.product_uuid)) continue;
      const resolved = resolveMessageText(messageTextOn(message, ctx.on), { ...noteValues, ...item.values }).trim();
      if (resolved && !texts.includes(resolved)) texts.push(resolved);
    }
    const text = texts.join(' ');
    return { key: item.key, texts, text, length: text.length, over_limit: text.length > NOTE_MESSAGE_ITEM_LIMIT };
  });
}

/**
 * O texto cita fundamento legal (lei, decreto, artigo, convênio, protocolo, RICMS…)? Mensagem-modelo com
 * fundamento legal só entra com validação registrada (ESP-13, regra 1 e aceite 5).
 */
export function citesLegalBasis(text: string): boolean {
  return /\b(lei|decreto|art\.|artigo|ricms|conv[eê]nio|protocolo|instru[cç][aã]o normativa|lei complementar|lc\s?\d)/i.test(text ?? '');
}
