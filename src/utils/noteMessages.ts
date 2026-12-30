// src/utils/noteMessages.ts
// -----------------------------------------------------------------------------
// Regras PURAS das Mensagens da nota (ESP-09, regras 2, 3, 5 a 7 e aceites 1, 2 e 4; T-08; ESP-13, regra 7 e
// aceite 5). Onda F5 da fila fiscal (03/12/2026). Portável.
//   - o texto aceita só variáveis da lista fechada; variável fora da lista é destacada e impede salvar;
//   - 29/12/2026 (front oficial): onde a mensagem sai é a LINHA da Operação (UF do emissor, fazenda, tipo e papel;
//     `noteMessageLinks.ts`); a mensagem guarda só para onde vai no XML (Contribuinte ou Fisco) e os produtos (nenhum =
//     todos). UF, destino, produto único e escopo saíram da mensagem;
//   - na emissão, as mensagens de cada item são montadas pela Operação, pela UF e pelo produto, sem repetir texto
//     igual; acima de 500 caracteres por item vira pendência (nada é cortado; premissa PF5-20);
//   - vigência: o texto novo pode valer a partir de uma data (versão agendada); a nota usa o texto da data em que
//     é emitida, e a nota emitida guarda o texto (ESP-09, regra 6).
// -----------------------------------------------------------------------------

import type { FiscalScope } from './fiscalCodeRules';
import { messageLinkMiss, type MessageLinkMiss, type NoteMessageLink } from './noteMessageLinks';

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

/** Para onde a mensagem vai no XML: Contribuinte (infCpl) ou Fisco (infAdFisco). */
export type NoteMessageXmlTarget = 'taxpayer' | 'tax_authority';

export const NOTE_MESSAGE_XML_TARGETS: readonly NoteMessageXmlTarget[] = ['taxpayer', 'tax_authority'];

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
  xml_target: NoteMessageXmlTarget;
  /** Só para estes produtos; vazio = todos os itens. */
  product_uuids: string[];
  /** Onde a mensagem sai: as linhas das Operações, com as UFs agrupadas. */
  links: NoteMessageLink[];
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

/** O que falta na ligação, do mais longe ao mais perto de valer (o motivo mostrado é o da ligação que chegou mais perto). */
const MISS_ORDER: readonly MessageLinkMiss[] = ['operation', 'uf', 'farm', 'destination'];

const linkContext = (ctx: NoteMessageContext) => ({
  operation_uuid: ctx.operation_uuid,
  issuer_uf: ctx.issuer_uf,
  farm_uuid: ctx.farm_uuid,
  inside: ctx.scope === 'dentro',
});

/** As ligações da mensagem que valem para a nota (o exterior conta como interestadual). */
export function linksForNote(message: NoteMessageRule, ctx: NoteMessageContext): NoteMessageLink[] {
  if (!message.is_enabled) return [];
  return message.links.filter((link) => messageLinkMiss(link, linkContext(ctx)) === null);
}

/** A mensagem vale para a nota (Operação, UF do emissor, fazenda e tipo)? */
export const messageAppliesToNote = (message: NoteMessageRule, ctx: NoteMessageContext): boolean => linksForNote(message, ctx).length > 0;

/** Por que a mensagem não sai na nota (`null` = sai). */
export function noteMessageMiss(message: NoteMessageRule, ctx: NoteMessageContext): MessageLinkMiss | 'inactive' | null {
  if (!message.is_enabled) return 'inactive';
  const misses = message.links.map((link) => messageLinkMiss(link, linkContext(ctx)));
  if (misses.includes(null)) return null;
  return [...MISS_ORDER].reverse().find((miss) => misses.includes(miss)) ?? 'operation';
}

/** A mensagem vale para o item (sem produto escolhido = todos)? */
export function messageAppliesToItem(message: Pick<NoteMessageRule, 'product_uuids'>, productUuid: string | null): boolean {
  return message.product_uuids.length === 0 || (!!productUuid && message.product_uuids.includes(productUuid));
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
  /** Item com ICMS por substituição tributária: só nele sai a mensagem ligada como "Mensagem ST". */
  has_st?: boolean;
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
    .map((message) => ({ message, links: linksForNote(message, ctx) }))
    .filter((entry) => entry.links.length > 0)
    .sort((a, b) => a.message.title.localeCompare(b.message.title, 'pt-BR'));
  return items.map((item) => {
    const texts: string[] = [];
    for (const { message, links } of forNote) {
      if (!messageAppliesToItem(message, item.product_uuid)) continue;
      if (!item.has_st && links.every((link) => link.used_as === 'st')) continue;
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
