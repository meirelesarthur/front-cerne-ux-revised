// -----------------------------------------------------------------------------
// DEV MOCKS — MENSAGENS DA NOTA de demonstração (T-08, ESP-09, ESP-13 e ESP-04 na mensagem; onda F5 da fila fiscal,
// 03/12/2026; não portar). No protótipo, substitui as "Informações Complementares".
//
// Em memória (recarregar a página volta ao início):
//   - catálogo com título, texto com variáveis da lista fechada, UF de emissão, dentro/fora/ambos, produto, escopo
//     (empresa, fazenda ou emissor), Operações ligadas e situação; a mensagem nova parte de um modelo (regra 1);
//   - vínculo dos dois lados (regra 4; aceite 6): a mensagem guarda as Operações; a Operação lê e troca as mesmas
//     ligações por `demoMessagesOfOperation` e `setDemoOperationMessages` (sem ligar opção nenhuma na Operação);
//   - mensagens-modelo SEM fundamento legal, com "validado por" fictício (ESP-13, regra 7 e aceite 5); "Usar
//     modelos" cria só o que ainda não existe e não grava histórico de criação (ESP-13, regra 6);
//   - vigência (ESP-04): texto novo com data futura fica agendado (`scheduled`) e passa a valer na data; a nota
//     usa o texto da data em que é emitida; o histórico guarda antes, depois, autor, vigência e motivo;
//   - pré-visualização: a mesma montagem por item da emissão (`assembleItemMessages`), com o rascunho no lugar da
//     mensagem gravada; acima de 500 caracteres por item vira pendência, nada é cortado (premissa PF5-20);
//   - recusa o mesmo que a tela, com a mesma frase (`noteMessageFormCheck.ts`; critério geral 11).
//
// Caminhos (só com `FISCAL_PROTOTYPE`):
//   GET  /prototype/note-messages?search=&status=&operation_uuid=&page=&per_page=
//   GET  /prototype/note-messages/options            GET  /prototype/note-messages/templates
//   POST /prototype/note-messages/templates/apply    POST /prototype/note-messages/preview
//   POST /prototype/note-messages                    GET|PUT /prototype/note-messages/:uuid
// Dados fictícios (pessoas e empresas inventadas).
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageNoteMessages } from '@/constants/languages/languagePtBr/languageNoteMessages';

import {
  BLANK_TEMPLATE,
  firstNoteMessageError,
  type NoteMessageFormErrors,
  noteMessageFormErrors,
} from '@/pages/BaseRegistrations/AdditionalInfo/prototype/noteMessageFormCheck';
import type {
  NoteMessageDetail,
  NoteMessageEditable,
  NoteMessageOptions,
  NoteMessagePreview,
  NoteMessageRef,
  NoteMessageRow,
  NoteMessageTemplate,
  NoteMessageValidation,
} from '@/pages/Fiscal/prototype/noteMessageService';
import type { ChangeValue } from '@/utils/changeLogRules';
import { type FiscalScope, todayYmd } from '@/utils/fiscalCodeRules';
import { addDaysYmd } from '@/utils/issuerActivation';
import {
  assembleItemMessages,
  messageAppliesToItem,
  messageAppliesToNote,
  messageTextOn,
  type NoteItemInput,
  type NoteMessageContext,
  type NoteMessageDestination,
  type NoteMessageRule,
  type NoteMessageScopeKind,
  type NoteMessageValues,
  type NoteMessageVersion,
  resolveMessageText,
} from '@/utils/noteMessages';

import { DEMO_CHANGE_AUTHOR, recordDemoChange, seedDemoChanges } from './changeLogDemo';
import { demoTenantTag, inCurrentDemoTenant } from './demoTenant';
import { demoOperations, demoOperationTypeByUuid } from './fiscalOperationsDemo';
import { demoFiscalIssuers } from './issuersDemo';
import { OPERATION_FISCAL_SEED, PACKAGE_VALIDATOR } from './operationPackageData';
import { demoFiscalProducts } from './productFiscalDemo';
import { DEMO_FARMS } from './purchaseParametersDemo';

const PT = languageNoteMessages;

const pad = (n: number) => String(n).padStart(3, '0');
const messageUuid = (n: number) => `demo-nm-${pad(n)}`;
const templateUuid = (n: number) => `demo-nmt-${pad(n)}`;
const operationUuid = (n: number) => `demo-op-${pad(n)}`;
const SOJA = '0f4d0000-0000-4000-8000-000000000001';
const ISSUER_GO = '0f4e0000-0000-4000-8000-000000000002';

/** Destinatário fictício do exemplo da pré-visualização. */
const EXAMPLE_RECIPIENT = 'Cerealista Horizonte Ltda';
/** Fazenda do emissor no exemplo (a mesma das notas de demonstração). */
const FARM_OF_ISSUER_UF: Record<string, { uuid: string; description: string }> = {
  TO: DEMO_FARMS.SANTA_RITA,
  GO: DEMO_FARMS.BOA_VISTA,
};

// ---- Modelos (ESP-13: só texto-base e variáveis; nenhum fundamento legal) ---------------------------------------

interface DemoTemplate {
  uuid: string;
  title: string;
  text: string;
  destination: NoteMessageDestination;
  usage: string;
  validated_by: NoteMessageValidation | null;
}

const TEMPLATES: readonly DemoTemplate[] = [
  {
    uuid: templateUuid(1),
    title: 'Produto da safra',
    text: 'Produto: {produto} (NCM {ncm}), produzido na {fazenda}.',
    destination: 'ambos',
    usage: 'Identifica o produto e a fazenda de origem.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(2),
    title: 'Entrega em armazém geral',
    text: 'Grãos da {fazenda} entregues no armazém indicado por {destinatario}.',
    destination: 'ambos',
    usage: 'Remessa da produção para guarda em armazém de terceiros.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(3),
    title: 'Remessa para conserto',
    text: 'Bem enviado para conserto; retorna à {fazenda} ao fim do serviço.',
    destination: 'ambos',
    usage: 'Máquina ou peça que sai para conserto e volta.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(4),
    title: 'Frete por conta do destinatário',
    text: 'Frete por conta de {destinatario}. Quantidade: {quantidade} {unidade}.',
    destination: 'ambos',
    usage: 'Quando o comprador contrata e paga o transporte.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(5),
    title: 'Venda para outro estado',
    text: 'Venda de {produto} da {fazenda} ({uf_emissor}) para {uf_destino}.',
    destination: 'fora',
    usage: 'Identifica a origem e o destino na venda para outro estado.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(6),
    title: 'Entrega futura',
    text: 'Entrega de venda para entrega futura. Quantidade desta entrega: {quantidade} {unidade}.',
    destination: 'ambos',
    usage: 'Cada entrega de uma venda para entrega futura.',
    validated_by: PACKAGE_VALIDATOR,
  },
];

const template = (uuid: string | null | undefined) => TEMPLATES.find((t) => t.uuid === uuid) ?? null;

// ---- Mensagens ------------------------------------------------------------------------------------------------

interface DemoMessage {
  uuid: string;
  title: string;
  /** O texto que vale hoje. */
  text: string;
  scheduled: NoteMessageVersion | null;
  uf: string | null;
  destination: NoteMessageDestination;
  product_uuid: string | null;
  operation_uuids: string[];
  scope_kind: NoteMessageScopeKind;
  scope_uuid: string | null;
  is_enabled: boolean;
  template_uuid: string | null;
  text_changed_by: { name: string; at: string } | null;
  /** Onda F9: o contratante (sem marca = Santa Rita; `demoTenant.ts`). */
  tenant?: string;
}

/** Data do texto agendado de demonstração: duas semanas à frente (continua futura em qualquer dia). */
const scheduledDemoDate = () => addDaysYmd(todayYmd(), 14);

function initial(): DemoMessage[] {
  return [
    {
      uuid: messageUuid(1),
      title: 'Produto da safra',
      text: TEMPLATES[0].text,
      scheduled: null,
      uf: null,
      destination: 'ambos',
      product_uuid: null,
      operation_uuids: [operationUuid(15), operationUuid(17), operationUuid(18)],
      scope_kind: 'cliente',
      scope_uuid: null,
      is_enabled: true,
      template_uuid: templateUuid(1),
      text_changed_by: null,
    },
    {
      uuid: messageUuid(2),
      title: 'Venda de soja para outro estado',
      text: 'Venda de {produto} da {fazenda} ({uf_emissor}) com destino a {uf_destino}.',
      scheduled: null,
      uf: 'TO',
      destination: 'fora',
      product_uuid: SOJA,
      operation_uuids: [operationUuid(17)],
      scope_kind: 'cliente',
      scope_uuid: null,
      is_enabled: true,
      template_uuid: templateUuid(5),
      text_changed_by: { name: DEMO_CHANGE_AUTHOR.name, at: '2026-11-20T13:10:00.000Z' },
    },
    {
      uuid: messageUuid(3),
      title: 'Soja — Goiás',
      text: 'Soja em grão produzida na {fazenda}, safra 2026/2027. Quantidade: {quantidade} {unidade}.',
      scheduled: null,
      uf: 'GO',
      destination: 'ambos',
      product_uuid: SOJA,
      operation_uuids: [operationUuid(18)],
      scope_kind: 'emissor',
      scope_uuid: ISSUER_GO,
      is_enabled: true,
      template_uuid: templateUuid(1),
      text_changed_by: { name: DEMO_CHANGE_AUTHOR.name, at: '2026-11-24T10:45:00.000Z' },
    },
    {
      uuid: messageUuid(4),
      title: 'Frete por conta do destinatário',
      text: TEMPLATES[3].text,
      scheduled: null,
      uf: null,
      destination: 'ambos',
      product_uuid: null,
      operation_uuids: [operationUuid(15)],
      scope_kind: 'cliente',
      scope_uuid: null,
      is_enabled: false,
      template_uuid: templateUuid(4),
      text_changed_by: null,
    },
    {
      uuid: messageUuid(5),
      title: 'Entrega em armazém geral',
      text: TEMPLATES[1].text,
      scheduled: {
        text: 'Grãos da {fazenda} entregues no armazém indicado por {destinatario}. Quantidade: {quantidade} {unidade}.',
        effective_from: scheduledDemoDate(),
      },
      uf: null,
      destination: 'ambos',
      product_uuid: null,
      operation_uuids: [operationUuid(19)],
      scope_kind: 'fazenda',
      scope_uuid: DEMO_FARMS.SANTA_RITA.uuid,
      is_enabled: true,
      template_uuid: templateUuid(2),
      text_changed_by: null,
    },
  ];
}

let messages: DemoMessage[] = initial();
let counter = messages.length;

/** Onda F9: as mensagens do contratante de quem entra (a busca por uuid continua valendo para todos). */
const visibleMessages = () => messages.filter(inCurrentDemoTenant);

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title, 'pt-BR');
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt-BR');

/** O texto agendado que chegou na data passa a ser o texto de hoje. */
function promoteDue(): void {
  const today = todayYmd();
  for (const message of messages) {
    if (message.scheduled && message.scheduled.effective_from <= today) {
      message.text = message.scheduled.text;
      message.scheduled = null;
    }
  }
}

const find = (uuid: string) => messages.find((m) => m.uuid === uuid);

// ---- Leitura dos outros cadastros (fonte única) ---------------------------------------------------------------

const operationIndex = () => new Map(demoOperations().map((o) => [o.uuid, o]));

function operationRefs(uuids: readonly string[]): NoteMessageRef[] {
  const index = operationIndex();
  return uuids.flatMap((uuid) => {
    const operation = index.get(uuid);
    return operation ? [{ uuid, name: operation.name }] : [];
  }).sort(byName);
}

/** As ligações só com Operações que existem (sem repetir). */
const existingOperations = (uuids: readonly unknown[]): string[] => {
  const index = operationIndex();
  return [...new Set(uuids.map((uuid) => String(uuid ?? '')).filter((uuid) => index.has(uuid)))];
};

const operationDrafts = (uuid: string): number => {
  const match = /^demo-op-(\d+)$/.exec(uuid);
  return match ? (OPERATION_FISCAL_SEED[Number(match[1])]?.draft_invoices ?? 0) : 0;
};

const products = () => demoFiscalProducts().filter((p) => p.issues_invoice);
const productRef = (uuid: string | null): NoteMessageRef | null => {
  if (!uuid) return null;
  const product = demoFiscalProducts().find((p) => p.uuid === uuid);
  return product ? { uuid: product.uuid, name: product.name } : null;
};

const farms = (): NoteMessageRef[] => Object.values(DEMO_FARMS).map((f) => ({ uuid: f.uuid, name: f.description }));
const issuers = () => demoFiscalIssuers();
const issuerUf = (uuid: string) => issuers().find((i) => i.uuid === uuid)?.uf ?? null;

function scopeName(kind: NoteMessageScopeKind, uuid: string | null): string | null {
  if (kind === 'fazenda') return farms().find((f) => f.uuid === uuid)?.name ?? null;
  if (kind === 'emissor') return issuers().find((i) => i.uuid === uuid)?.name ?? null;
  return null;
}

const excerpt = (text: string) => (text.length > 90 ? `${text.slice(0, 89).trimEnd()}…` : text);

// ---- Visões ---------------------------------------------------------------------------------------------------

function toRow(message: DemoMessage): NoteMessageRow {
  return {
    uuid: message.uuid,
    title: message.title,
    excerpt: excerpt(message.text),
    uf: message.uf,
    destination: message.destination,
    product: productRef(message.product_uuid),
    operations: operationRefs(message.operation_uuids),
    scope_kind: message.scope_kind,
    scope_name: scopeName(message.scope_kind, message.scope_uuid),
    is_enabled: message.is_enabled,
    scheduled_from: message.scheduled?.effective_from ?? null,
  };
}

const editableOf = (message: DemoMessage): NoteMessageEditable => ({
  title: message.title,
  text: message.text,
  uf: message.uf,
  destination: message.destination,
  product_uuid: message.product_uuid,
  operation_uuids: existingOperations(message.operation_uuids),
  scope_kind: message.scope_kind,
  scope_uuid: message.scope_uuid,
  is_enabled: message.is_enabled,
});

function toDetail(message: DemoMessage): NoteMessageDetail {
  const base = template(message.template_uuid);
  const operations = operationRefs(message.operation_uuids);
  return {
    uuid: message.uuid,
    ...editableOf(message),
    scheduled: message.scheduled ? { ...message.scheduled } : null,
    template: base ? { uuid: base.uuid, name: base.title, validated_by: base.validated_by } : null,
    operations,
    product: productRef(message.product_uuid),
    scope_name: scopeName(message.scope_kind, message.scope_uuid),
    draft_invoices: operations.reduce((sum, o) => sum + operationDrafts(o.uuid), 0),
    text_origin: base && base.text === message.text ? 'package' : 'changed',
    text_changed_by: message.text_changed_by,
  };
}

function toRule(message: DemoMessage): NoteMessageRule {
  return {
    uuid: message.uuid,
    title: message.title,
    is_enabled: message.is_enabled,
    text: message.text,
    scheduled: message.scheduled,
    issuer_uf: message.uf,
    destination: message.destination,
    product_uuid: message.product_uuid,
    operation_uuids: existingOperations(message.operation_uuids),
    scope_kind: message.scope_kind,
    scope_uuid: message.scope_uuid,
  };
}

// ---- Histórico (C-04): valores legíveis --------------------------------------------------------------------------

const HISTORY_FIELDS = Object.keys(PT.historyFields);

function readable(message: NoteMessageEditable): Record<string, ChangeValue> {
  const scope = scopeName(message.scope_kind, message.scope_uuid);
  return {
    title: message.title,
    text: message.text,
    uf: message.uf ?? PT.allUfs,
    destination: PT.destination[message.destination],
    product: productRef(message.product_uuid)?.name ?? PT.allProducts,
    scope: scope ? PT.scopeWith.replace('{kind}', PT.scopeKind[message.scope_kind]).replace('{name}', scope) : PT.scopeKind[message.scope_kind],
    operations: operationRefs(message.operation_uuids).map((o) => o.name).join(', ') || PT.list.noOperations,
    is_enabled: message.is_enabled ? PT.status.active : PT.status.inactive,
  };
}

let seeded = false;
function seedHistory(): void {
  if (seeded) return;
  seeded = true;
  seedDemoChanges([
    {
      area: 'note_message',
      record_uuid: messageUuid(2),
      record_label: 'Venda de soja para outro estado',
      changes: [
        { field: 'text', before: TEMPLATES[4].text, after: 'Venda de {produto} da {fazenda} ({uf_emissor}) com destino a {uf_destino}.' },
        { field: 'product', before: PT.allProducts, after: 'Soja em grão' },
      ],
      author: DEMO_CHANGE_AUTHOR,
      at: '2026-11-20T13:10:00.000Z',
      effective_from: '2026-11-20',
      reason: 'Texto ajustado a pedido do comprador; vale só para a soja.',
    },
    {
      area: 'note_message',
      record_uuid: messageUuid(5),
      record_label: 'Entrega em armazém geral',
      changes: [
        {
          field: 'text',
          before: TEMPLATES[1].text,
          after: 'Grãos da {fazenda} entregues no armazém indicado por {destinatario}. Quantidade: {quantidade} {unidade}.',
        },
      ],
      author: DEMO_CHANGE_AUTHOR,
      at: '2026-12-02T15:30:00.000Z',
      effective_from: scheduledDemoDate(),
      reason: 'O armazém pediu a quantidade em cada nota a partir da nova safra.',
    },
  ]);
}

// Histórico inicial já disponível na primeira leitura (a aba "Histórico" pode chegar antes do detalhe).
seedHistory();

// ---- Contrato com a Operação (onda F5) --------------------------------------------------------------------------

/** Todas as mensagens (ativas e inativas), no formato da regra pura, para a montagem por item. */
export function demoNoteMessageRules(): NoteMessageRule[] {
  promoteDue();
  return visibleMessages().map(toRule);
}

/** As mensagens ligadas à Operação (vínculo dos dois lados), em ordem de título. */
export function demoMessagesOfOperation(
  operationUuidValue: string
): { uuid: string; title: string; excerpt: string; is_enabled: boolean; uf: string | null; product: string | null }[] {
  promoteDue();
  return messages
    .filter((m) => m.operation_uuids.includes(operationUuidValue))
    .sort(byTitle)
    .map((m) => ({
      uuid: m.uuid,
      title: m.title,
      excerpt: excerpt(m.text),
      is_enabled: m.is_enabled,
      uf: m.uf,
      product: productRef(m.product_uuid)?.name ?? null,
    }));
}

/** Troca as mensagens ligadas à Operação (a Operação edita os vínculos; a mensagem mostra o mesmo). */
export function setDemoOperationMessages(operationUuidValue: string, messageUuids: string[]): void {
  const wanted = new Set(messageUuids);
  for (const message of messages) {
    const linked = message.operation_uuids.includes(operationUuidValue);
    if (wanted.has(message.uuid) && !linked) message.operation_uuids = [...message.operation_uuids, operationUuidValue];
    if (!wanted.has(message.uuid) && linked) message.operation_uuids = message.operation_uuids.filter((uuid) => uuid !== operationUuidValue);
  }
}

/** Todas as mensagens, para o seletor de vínculos da Operação. */
export function demoNoteMessageChoices(): { uuid: string; name: string; is_enabled: boolean }[] {
  return [...visibleMessages()].sort(byTitle).map((m) => ({ uuid: m.uuid, name: m.title, is_enabled: m.is_enabled }));
}

/** Cria as mensagens dos modelos que o contratante ainda não usa (o título não repete). */
function createFromTemplates(uuids: readonly string[], links: Readonly<Record<string, readonly string[]>> = {}): { created: NoteMessageRef[]; skipped: number } {
  const used = new Map(visibleMessages().map((m) => [m.template_uuid, m]));
  const created: NoteMessageRef[] = [];
  let skipped = 0;
  for (const uuid of uuids) {
    const base = template(uuid);
    const existing = base ? used.get(base.uuid) : undefined;
    if (!base || existing) {
      // Onda F9: o modelo já usado ganha os vínculos novos (a mensagem não é criada de novo).
      if (existing) existing.operation_uuids = [...new Set([...existing.operation_uuids, ...(links[uuid] ?? [])])];
      skipped += 1;
      continue;
    }
    counter += 1;
    const message: DemoMessage = {
      uuid: messageUuid(counter),
      title: freeTitle(base.title),
      text: base.text,
      scheduled: null,
      uf: null,
      destination: base.destination,
      product_uuid: null,
      operation_uuids: [...new Set(links[uuid] ?? [])],
      scope_kind: 'cliente',
      scope_uuid: null,
      is_enabled: true,
      template_uuid: base.uuid,
      text_changed_by: null,
      ...demoTenantTag(),
    };
    messages = [...messages, message];
    used.set(base.uuid, message);
    created.push({ uuid: message.uuid, name: message.title });
  }
  return { created, skipped };
}

/**
 * Onda F9 (03/12/2026): o passo 4 do assistente aplica as mensagens-modelo sugeridas, já ligadas às Operações que o
 * pacote criou (`links`: modelo → Operações). Reaplicar não duplica: o modelo já usado só ganha os vínculos novos.
 */
export function demoApplyMessageTemplates(uuids: readonly string[], links: Readonly<Record<string, readonly string[]>>): { created: NoteMessageRef[]; skipped: number } {
  return createFromTemplates(uuids, links);
}

/** Onda F9: as mensagens ativas do contratante, para o checklist. */
export function demoActiveNoteMessagesCount(): number {
  return visibleMessages().filter((m) => m.is_enabled).length;
}

/** Onda F9: título e uso dos modelos de mensagem, para o passo 4 do assistente. */
export function demoNoteMessageTemplateRefs(uuids: readonly string[]): { uuid: string; title: string; usage: string }[] {
  return uuids.flatMap((uuid) => {
    const base = template(uuid);
    return base ? [{ uuid: base.uuid, title: base.title, usage: base.usage }] : [];
  });
}

/** Volta ao começo (testes). */
export function resetNoteMessagesDemo(): void {
  messages = initial();
  // O registro de alterações não volta ao começo: mensagem nova nunca reaproveita o uuid de outra.
  counter = Math.max(counter, messages.length);
}

// ---- Leitura do corpo e recusas -------------------------------------------------------------------------------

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

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const MISSING = { status: 404, body: null };
const refuse = (message: string, errors: Record<string, string[]> | null = null) => ({ status: 422, body: null, asError: true, message, errors });

const DESTINATIONS: readonly NoteMessageDestination[] = ['dentro', 'fora', 'ambos'];
const SCOPES: readonly NoteMessageScopeKind[] = ['cliente', 'fazenda', 'emissor'];

function readEditable(raw: unknown, base?: NoteMessageEditable): NoteMessageEditable {
  const input = (raw ?? {}) as Record<string, any>;
  const pick = <K extends keyof NoteMessageEditable>(key: K, fallback: NoteMessageEditable[K]): NoteMessageEditable[K] =>
    input[key] !== undefined ? (input[key] as NoteMessageEditable[K]) : (base?.[key] ?? fallback);
  const destination = pick('destination', 'ambos');
  const scopeKind = pick('scope_kind', 'cliente');
  const uf = pick('uf', null);
  return {
    title: String(pick('title', '') ?? '').trim(),
    text: String(pick('text', '') ?? ''),
    uf: uf ? String(uf).toUpperCase() : null,
    destination: DESTINATIONS.includes(destination) ? destination : 'ambos',
    product_uuid: pick('product_uuid', null) || null,
    operation_uuids: existingOperations(Array.isArray(pick('operation_uuids', [])) ? pick('operation_uuids', []) : []),
    scope_kind: SCOPES.includes(scopeKind) ? scopeKind : 'cliente',
    scope_uuid: scopeKind === 'cliente' ? null : pick('scope_uuid', null) || null,
    is_enabled: pick('is_enabled', true) !== false,
  };
}

function fieldErrors(errors: NoteMessageFormErrors): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  if (errors.template) fields.template_uuid = [errors.template];
  if (errors.title) fields.title = [errors.title];
  if (errors.text) fields.text = [errors.text];
  if (errors.scope) fields.scope_uuid = [errors.scope];
  return fields;
}

function check(next: NoteMessageEditable, selfUuid: string | null, creating?: { template_uuid: string | null }) {
  const errors = noteMessageFormErrors(
    next,
    { otherTitles: visibleMessages().filter((m) => m.uuid !== selfUuid).map((m) => m.title), issuerUf, creating },
    PT.errors
  );
  const message = firstNoteMessageError(errors);
  return message ? refuse(message, fieldErrors(errors)) : null;
}

/** Título livre para a mensagem criada por "Usar modelos" (sem repetir o de outra mensagem). */
function freeTitle(title: string): string {
  const used = new Set(visibleMessages().map((m) => norm(m.title)));
  if (!used.has(norm(title))) return title;
  let n = 2;
  while (used.has(norm(`${title} (${n})`))) n += 1;
  return `${title} (${n})`;
}

// ---- Pré-visualização -----------------------------------------------------------------------------------------

function notAppliedReason(rule: NoteMessageRule, ctx: NoteMessageContext): NoteMessagePreview['not_applied'] {
  if (!rule.is_enabled) return 'inactive';
  if (!rule.operation_uuids.includes(ctx.operation_uuid)) return 'operation';
  if (rule.issuer_uf && rule.issuer_uf !== ctx.issuer_uf) return 'uf';
  if (!messageAppliesToNote({ ...rule, scope_kind: 'cliente', scope_uuid: null }, ctx)) return 'destination';
  if (!messageAppliesToNote(rule, ctx)) return 'scope';
  return null;
}

function preview(input: Record<string, any>) {
  promoteDue();
  const issuer = issuers().find((i) => i.uuid === input.issuer_uuid);
  const operation = operationIndex().get(String(input.operation_uuid ?? ''));
  if (!issuer || !operation) return refuse(PT.preview.choose);
  const saved = input.message_uuid ? find(String(input.message_uuid)) : undefined;
  const draft = readEditable(input.message, saved ? editableOf(saved) : undefined);
  const destinationUf = String(input.destination_uf ?? issuer.uf).toUpperCase();
  const scope: FiscalScope = destinationUf === 'EX' ? 'exterior' : destinationUf === issuer.uf ? 'dentro' : 'fora';
  const on = typeof input.on === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.on) ? input.on : todayYmd();
  const farm = FARM_OF_ISSUER_UF[issuer.uf] ?? DEMO_FARMS.SANTA_RITA;

  // O rascunho entra no lugar da mensagem gravada; o texto agendado continua valendo se o texto não mudou.
  const draftRule: NoteMessageRule = {
    uuid: saved?.uuid ?? 'draft',
    title: draft.title,
    is_enabled: draft.is_enabled,
    text: draft.text,
    scheduled: saved && saved.text === draft.text ? saved.scheduled : null,
    issuer_uf: draft.uf,
    destination: draft.destination,
    product_uuid: draft.product_uuid,
    operation_uuids: draft.operation_uuids,
    scope_kind: draft.scope_kind,
    scope_uuid: draft.scope_uuid,
  };
  const rules = [...visibleMessages().filter((m) => m.uuid !== saved?.uuid).map(toRule), draftRule];
  const ctx: NoteMessageContext = {
    operation_uuid: operation.uuid,
    issuer_uf: issuer.uf,
    issuer_uuid: issuer.uuid,
    farm_uuid: farm.uuid,
    scope,
    on,
  };

  // Dois itens de exemplo: o produto da mensagem (ou o primeiro) e outro, para mostrar o texto por produto.
  const all = products();
  const first = all.find((p) => p.uuid === draft.product_uuid) ?? all.find((p) => p.uuid === SOJA) ?? all[0];
  const second = all.find((p) => p.uuid !== first?.uuid);
  const exampleProducts = [first, second].filter((p): p is NonNullable<typeof p> => !!p);
  const items: NoteItemInput[] = exampleProducts.map((product, index) => ({
    key: `item-${index + 1}`,
    product_uuid: product.uuid,
    values: {
      produto: product.name,
      ncm: product.fiscal.ncm ?? '',
      quantidade: '30.000',
      unidade: product.fiscal.tax_unit ?? 'KG',
    },
  }));
  const noteValues: NoteMessageValues = {
    emissor: issuer.name,
    uf_emissor: issuer.uf,
    destinatario: EXAMPLE_RECIPIENT,
    uf_destino: scope === 'exterior' ? 'Exterior' : destinationUf,
    fazenda: farm.description,
  };
  const assembled = assembleItemMessages(rules, ctx, items, noteValues);
  const appliesToNote = messageAppliesToNote(draftRule, ctx);
  const result: NoteMessagePreview = {
    items: assembled.map((item, index) => {
      const example = items[index];
      const own =
        appliesToNote && messageAppliesToItem(draftRule, example.product_uuid)
          ? resolveMessageText(messageTextOn(draftRule, on), { ...noteValues, ...example.values }).trim()
          : '';
      return {
        key: item.key,
        product: exampleProducts[index].name,
        text: item.text,
        length: item.length,
        over_limit: item.over_limit,
        includes_message: !!own && item.texts.includes(own),
      };
    }),
    not_applied: notAppliedReason(draftRule, ctx),
  };
  return { body: result };
}

// ---- Rotas ----------------------------------------------------------------------------------------------------

export const noteMessagesDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/note-messages$/,
    handler: ({ params }) => {
      promoteDue();
      const search = norm(params.search);
      const status = params.status as string | undefined;
      const operation = params.operation_uuid as string | undefined;
      const rows = visibleMessages()
        .filter((m) => !search || norm(`${m.title} ${m.text}`).includes(search))
        .filter((m) => (status === 'active' ? m.is_enabled : status === 'inactive' ? !m.is_enabled : true))
        .filter((m) => !operation || m.operation_uuids.includes(operation))
        .sort(byTitle)
        .map(toRow);
      const perPage = Number(params.per_page) || 25;
      const page = Number(params.page) || 1;
      return {
        body: rows.slice((page - 1) * perPage, page * perPage),
        meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/note-messages\/options$/,
    handler: () => {
      const options: NoteMessageOptions = {
        operations: demoOperations()
          .map((o) => ({
            uuid: o.uuid,
            name: o.name,
            direction: demoOperationTypeByUuid(o.operation_type_uuid)?.direction ?? null,
            is_enabled: o.is_enabled,
            draft_invoices: operationDrafts(o.uuid),
          }))
          .sort(byName),
        products: products().map((p) => ({ uuid: p.uuid, name: p.name })),
        farms: farms(),
        issuers: issuers().map((i) => ({
          uuid: i.uuid,
          name: i.name,
          uf: i.uf,
          farm_uuid: (FARM_OF_ISSUER_UF[i.uf] ?? DEMO_FARMS.SANTA_RITA).uuid,
        })),
        ufs: [...new Set(issuers().map((i) => i.uf))].sort(),
      };
      return { body: options };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/note-messages\/templates$/,
    handler: () => {
      const used = new Set(visibleMessages().map((m) => m.template_uuid));
      const rows: NoteMessageTemplate[] = TEMPLATES.map((t) => ({
        uuid: t.uuid,
        title: t.title,
        text: t.text,
        destination: t.destination,
        usage: t.usage,
        validated_by: t.validated_by,
        in_use: used.has(t.uuid),
      }));
      return { body: rows };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/note-messages\/templates\/apply$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const wanted: string[] = Array.isArray(input.template_uuids) ? input.template_uuids.map(String) : [];
      return { body: createFromTemplates(wanted) };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/note-messages\/preview$/,
    handler: ({ body }) => preview(parseBody(body)),
  },
  {
    method: 'post',
    pattern: /^\/prototype\/note-messages$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      // 07/12/2026: "Em branco" vale no lugar do modelo (a mensagem nasce sem modelo de origem).
      const blank = input.template_uuid === BLANK_TEMPLATE;
      const base = blank ? null : template(input.template_uuid);
      const next = readEditable(input.message);
      const refused = check(next, null, { template_uuid: blank ? BLANK_TEMPLATE : (base?.uuid ?? null) });
      if (refused) return refused;
      const uuid = messageUuid(counter + 1);
      const recorded = recordDemoChange({
        area: 'note_message',
        record_uuid: uuid,
        record_label: next.title,
        before: {},
        after: readable(next),
        fields: HISTORY_FIELDS,
        reason: input.reason ?? null,
        effective_from: input.effective_from ?? todayYmd(),
      });
      if ('error' in recorded) return refuse(recorded.error);
      counter += 1;
      const message: DemoMessage = {
        uuid,
        ...next,
        scheduled: null,
        template_uuid: base?.uuid ?? null,
        text_changed_by: base && base.text !== next.text ? { name: DEMO_CHANGE_AUTHOR.name, at: new Date().toISOString() } : null,
        ...demoTenantTag(),
      };
      messages = [...messages, message];
      return { status: 201, body: toDetail(message) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/note-messages\/(demo-nm-\d{3})$/,
    handler: ({ match }) => {
      promoteDue();
      const message = find(match[1]);
      return message ? { body: clone(toDetail(message)) } : MISSING;
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/note-messages\/(demo-nm-\d{3})$/,
    handler: ({ match, body }) => {
      promoteDue();
      const message = find(match[1]);
      if (!message) return MISSING;
      const input = parseBody(body);
      const current = editableOf(message);
      const next = readEditable(input.message, current);
      const refused = check(next, message.uuid);
      if (refused) return refused;

      const today = todayYmd();
      const effectiveFrom = typeof input.effective_from === 'string' && input.effective_from ? input.effective_from : today;
      const recorded = recordDemoChange({
        area: 'note_message',
        record_uuid: message.uuid,
        record_label: next.title,
        before: readable(current),
        after: readable(next),
        fields: HISTORY_FIELDS,
        reason: input.reason ?? null,
        effective_from: effectiveFrom,
      });
      if ('error' in recorded) return refuse(recorded.error);

      // Só o texto fica agendado (premissa PF5-26); o resto vale na hora, com a vigência no histórico.
      const textChanged = next.text !== message.text;
      const { text, ...rest } = next;
      Object.assign(message, rest);
      if (textChanged) {
        if (effectiveFrom > today) message.scheduled = { text, effective_from: effectiveFrom };
        else {
          message.text = text;
          message.scheduled = null;
        }
        message.text_changed_by = { name: DEMO_CHANGE_AUTHOR.name, at: new Date().toISOString() };
      }
      return { body: clone(toDetail(message)) };
    },
  },
];
