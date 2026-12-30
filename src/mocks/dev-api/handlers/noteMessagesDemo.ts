// -----------------------------------------------------------------------------
// DEV MOCKS — MENSAGENS DA NOTA de demonstração (T-08, ESP-09, ESP-13 e ESP-04 na mensagem; onda F5 da fila fiscal,
// 03/12/2026; não portar). No protótipo, substitui as "Informações Complementares".
//
// Em memória (recarregar a página volta ao início):
//   - catálogo com título, texto com variáveis da lista fechada, para onde vai no XML (Contribuinte ou Fisco), produtos
//     (nenhum = todos) e situação; a mensagem nova parte de um modelo ou nasce em branco (regra 1);
//   - 29/12/2026 (front oficial): onde a mensagem sai é a LINHA da Operação (UF do emissor, fazenda, tipo, mensagem e
//     mensagem ST), guardada uma vez só (`lines`). A mensagem mostra as mesmas linhas com as UFs agrupadas; a Operação
//     lê e troca as dela por `demoMessageLinesOf` e `setDemoMessageLines` (regra 4; aceite 6);
//   - mensagens-modelo SEM fundamento legal, com "validado por" fictício (ESP-13, regra 7 e aceite 5); "Usar modelos"
//     cria só o que ainda não existe, inativo, e não grava histórico de criação (ESP-13, regra 6);
//   - vigência (ESP-04): "Texto vale a partir de" no futuro deixa o texto novo agendado (`scheduled`); a nota usa o
//     texto da data em que é emitida; o histórico guarda antes, depois, autor, vigência e motivo;
//   - excluir tira a mensagem do catálogo e das Operações; nota emitida não muda;
//   - pré-visualização: as mensagens que saem e as que não saem na nota do exemplo, com o motivo; acima de 500
//     caracteres por item vira pendência, nada é cortado (premissa PF5-20);
//   - recusa o mesmo que a tela, com a mesma frase (`noteMessageFormCheck.ts`; critério geral 11).
//
// Caminhos (só com `FISCAL_PROTOTYPE`):
//   GET  /prototype/note-messages?search=&status=&page=&per_page=
//   GET  /prototype/note-messages/options            GET  /prototype/note-messages/templates
//   POST /prototype/note-messages/templates/apply    POST /prototype/note-messages/preview
//   POST /prototype/note-messages                    GET|PUT|DELETE /prototype/note-messages/:uuid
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
  NoteMessageMiss,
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
  emptyMessageLine,
  linksOfMessage,
  NOTE_MESSAGE_LINK_ROLES,
  NOTE_MESSAGE_LINK_SCOPES,
  type NoteMessageLink,
  type NoteMessageLinkScope,
  type OperationMessageLine,
  replaceMessageLinks,
  type StoredMessageLine,
} from '@/utils/noteMessageLinks';
import {
  linksForNote,
  messageTextOn,
  NOTE_MESSAGE_ITEM_LIMIT,
  type NoteMessageContext,
  noteMessageMiss,
  type NoteMessageRule,
  type NoteMessageValues,
  type NoteMessageVersion,
  type NoteMessageXmlTarget,
  resolveMessageText,
} from '@/utils/noteMessages';

import { DEMO_CHANGE_AUTHOR, recordDemoChange, seedDemoChanges } from './changeLogDemo';
import { demoTenantTag, inCurrentDemoTenant } from './demoTenant';
import { demoOperations } from './fiscalOperationsDemo';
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
  /** Tipo da linha quando o pacote liga a mensagem às Operações. */
  scope: NoteMessageLinkScope;
  usage: string;
  validated_by: NoteMessageValidation | null;
}

const TEMPLATES: readonly DemoTemplate[] = [
  {
    uuid: templateUuid(1),
    title: 'Produto da safra',
    text: 'Produto: {produto} (NCM {ncm}), produzido na {fazenda}.',
    scope: 'both',
    usage: 'Identifica o produto e a fazenda de origem.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(2),
    title: 'Entrega em armazém geral',
    text: 'Grãos da {fazenda} entregues no armazém indicado por {destinatario}.',
    scope: 'both',
    usage: 'Remessa da produção para guarda em armazém de terceiros.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(3),
    title: 'Remessa para conserto',
    text: 'Bem enviado para conserto; retorna à {fazenda} ao fim do serviço.',
    scope: 'both',
    usage: 'Máquina ou peça que sai para conserto e volta.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(4),
    title: 'Frete por conta do destinatário',
    text: 'Frete por conta de {destinatario}. Quantidade: {quantidade} {unidade}.',
    scope: 'both',
    usage: 'Quando o comprador contrata e paga o transporte.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(5),
    title: 'Venda para outro estado',
    text: 'Venda de {produto} da {fazenda} ({uf_emissor}) para {uf_destino}.',
    scope: 'interstate',
    usage: 'Identifica a origem e o destino na venda para outro estado.',
    validated_by: PACKAGE_VALIDATOR,
  },
  {
    uuid: templateUuid(6),
    title: 'Entrega futura',
    text: 'Entrega de venda para entrega futura. Quantidade desta entrega: {quantidade} {unidade}.',
    scope: 'both',
    usage: 'Cada entrega de uma venda para entrega futura.',
    validated_by: PACKAGE_VALIDATOR,
  },
];

const template = (uuid: string | null | undefined) => TEMPLATES.find((t) => t.uuid === uuid) ?? null;
/** Código do modelo na tela ("M01"), como no Padrão Cerne do front oficial. */
const templateCode = (uuid: string) => `M${uuid.slice(-2)}`;

// ---- Mensagens ------------------------------------------------------------------------------------------------

interface DemoMessage {
  uuid: string;
  title: string;
  /** O texto que vale hoje. */
  text: string;
  scheduled: NoteMessageVersion | null;
  xml_target: NoteMessageXmlTarget;
  product_uuids: string[];
  is_enabled: boolean;
  template_uuid: string | null;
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
      xml_target: 'taxpayer',
      product_uuids: [],
      is_enabled: true,
      template_uuid: templateUuid(1),
    },
    {
      uuid: messageUuid(2),
      title: 'Venda de soja para outro estado',
      text: 'Venda de {produto} da {fazenda} ({uf_emissor}) com destino a {uf_destino}.',
      scheduled: null,
      xml_target: 'taxpayer',
      product_uuids: [SOJA],
      is_enabled: true,
      template_uuid: templateUuid(5),
    },
    {
      uuid: messageUuid(3),
      title: 'Soja — Goiás',
      text: 'Soja em grão produzida na {fazenda}, safra 2026/2027. Quantidade: {quantidade} {unidade}.',
      scheduled: null,
      xml_target: 'tax_authority',
      product_uuids: [SOJA],
      is_enabled: true,
      template_uuid: templateUuid(1),
    },
    {
      uuid: messageUuid(4),
      title: 'Frete por conta do destinatário',
      text: TEMPLATES[3].text,
      scheduled: null,
      xml_target: 'taxpayer',
      product_uuids: [],
      is_enabled: false,
      template_uuid: templateUuid(4),
    },
    {
      uuid: messageUuid(5),
      title: 'Entrega em armazém geral',
      text: TEMPLATES[1].text,
      scheduled: {
        text: 'Grãos da {fazenda} entregues no armazém indicado por {destinatario}. Quantidade: {quantidade} {unidade}.',
        effective_from: scheduledDemoDate(),
      },
      xml_target: 'taxpayer',
      product_uuids: [],
      is_enabled: true,
      template_uuid: templateUuid(2),
    },
  ];
}

/** As linhas da aba Mensagens das Operações (fonte única de onde cada mensagem sai). */
const initialLines = (): StoredMessageLine[] => {
  const line = (operation: number, message: number, over: Partial<OperationMessageLine> = {}): StoredMessageLine => ({
    operation_uuid: operationUuid(operation),
    ...emptyMessageLine({ message_uuid: messageUuid(message), ...over }),
  });
  return [
    line(15, 1),
    line(17, 1),
    line(18, 1),
    line(17, 2, { uf: 'TO', scope: 'interstate' }),
    line(18, 3, { uf: 'GO', farm_uuid: DEMO_FARMS.BOA_VISTA.uuid }),
    line(15, 4),
    line(19, 5, { farm_uuid: DEMO_FARMS.SANTA_RITA.uuid }),
  ];
};

let messages: DemoMessage[] = initial();
let lines: StoredMessageLine[] = initialLines();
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

/** As ligações da mensagem, só com Operações que existem. */
const linksOf = (message: string): NoteMessageLink[] => {
  const index = operationIndex();
  return linksOfMessage(lines, message).filter((link) => index.has(link.operation_uuid));
};
const linkedOperations = (links: readonly NoteMessageLink[]) => [...new Set(links.map((link) => link.operation_uuid))];

const operationDrafts = (uuid: string): number => {
  const match = /^demo-op-(\d+)$/.exec(uuid);
  return match ? (OPERATION_FISCAL_SEED[Number(match[1])]?.draft_invoices ?? 0) : 0;
};

const products = () => demoFiscalProducts().filter((p) => p.issues_invoice);
const productRefs = (uuids: readonly string[]): NoteMessageRef[] =>
  demoFiscalProducts()
    .filter((p) => uuids.includes(p.uuid))
    .map((p) => ({ uuid: p.uuid, name: p.name }));

const farms = (): NoteMessageRef[] => Object.values(DEMO_FARMS).map((f) => ({ uuid: f.uuid, name: f.description }));
const issuers = () => demoFiscalIssuers();

const excerpt = (text: string) => (text.length > 90 ? `${text.slice(0, 89).trimEnd()}…` : text);

// ---- Visões ---------------------------------------------------------------------------------------------------

function toRow(message: DemoMessage): NoteMessageRow {
  return {
    uuid: message.uuid,
    title: message.title,
    excerpt: excerpt(message.text),
    xml_target: message.xml_target,
    products: productRefs(message.product_uuids),
    operations: operationRefs(linkedOperations(linksOf(message.uuid))),
    is_enabled: message.is_enabled,
    scheduled_from: message.scheduled?.effective_from ?? null,
  };
}

/** O que a edição abre: com texto agendado, é ele (e a data dele) que a pessoa está mudando. */
const editableOf = (message: DemoMessage): NoteMessageEditable => ({
  title: message.title,
  text: message.scheduled?.text ?? message.text,
  xml_target: message.xml_target,
  product_uuids: [...message.product_uuids],
  links: linksOf(message.uuid),
  is_enabled: message.is_enabled,
  text_valid_from: message.scheduled?.effective_from ?? null,
});

function toDetail(message: DemoMessage): NoteMessageDetail {
  const base = template(message.template_uuid);
  const operations = operationRefs(linkedOperations(linksOf(message.uuid)));
  return {
    uuid: message.uuid,
    ...editableOf(message),
    text: message.text,
    scheduled: message.scheduled ? { ...message.scheduled } : null,
    template: base ? { uuid: base.uuid, code: templateCode(base.uuid), name: base.title, validated_by: base.validated_by } : null,
    operations,
    products: productRefs(message.product_uuids),
    draft_invoices: operations.reduce((sum, o) => sum + operationDrafts(o.uuid), 0),
  };
}

function toRule(message: DemoMessage): NoteMessageRule {
  return {
    uuid: message.uuid,
    title: message.title,
    is_enabled: message.is_enabled,
    text: message.text,
    scheduled: message.scheduled,
    xml_target: message.xml_target,
    product_uuids: [...message.product_uuids],
    links: linksOf(message.uuid),
  };
}

// ---- Histórico (C-04): valores legíveis --------------------------------------------------------------------------

const HISTORY_FIELDS = ['title', 'text', 'text_valid_from', 'xml_target', 'products', 'links', 'is_enabled'];

const brDate = (ymd: string) => ymd.split('-').reverse().join('/');

/** "Venda de grãos: TO, GO · Fazenda Santa Rita · Interestadual · Mensagem". */
function readableLink(link: NoteMessageLink): string {
  const name = operationIndex().get(link.operation_uuid)?.name ?? link.operation_uuid;
  const farm = farms().find((f) => f.uuid === link.farm_uuid)?.name ?? PT.links.allFarms;
  return `${name}: ${[link.ufs.join(', ') || PT.links.allUfs, farm, PT.links.scopes[link.scope], PT.links.usedAs[link.used_as]].join(' · ')}`;
}

function readable(message: NoteMessageEditable): Record<string, ChangeValue> {
  return {
    title: message.title,
    text: message.text,
    text_valid_from: message.text_valid_from ? brDate(message.text_valid_from) : null,
    xml_target: PT.xmlTarget[message.xml_target],
    products: productRefs(message.product_uuids).map((p) => p.name).join(', ') || PT.allProducts,
    links: message.links.map(readableLink).sort().join('; ') || PT.list.noOperations,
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
        { field: 'products', before: PT.allProducts, after: 'Soja em grão' },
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

/** As linhas da aba Mensagens da Operação (29/12/2026: a fonte única de onde cada mensagem sai). */
export function demoMessageLinesOf(operationUuidValue: string): OperationMessageLine[] {
  return lines
    .filter((line) => line.operation_uuid === operationUuidValue)
    .map(({ uf, farm_uuid, scope, message_uuid, st_message_uuid }) => ({ uf, farm_uuid, scope, message_uuid, st_message_uuid }));
}

/** Troca as linhas da Operação; a mensagem mostra as mesmas. Linha sem mensagem ou com mensagem que não existe sai. */
export function setDemoMessageLines(operationUuidValue: string, next: readonly OperationMessageLine[]): void {
  const known = (uuid: string | null) => (uuid && find(uuid) ? uuid : null);
  lines = [
    ...lines.filter((line) => line.operation_uuid !== operationUuidValue),
    ...next
      .map((line) => ({ ...line, operation_uuid: operationUuidValue, message_uuid: known(line.message_uuid), st_message_uuid: known(line.st_message_uuid) }))
      .filter((line) => line.message_uuid || line.st_message_uuid),
  ];
}

/** Liga a mensagem à Operação para todas as UFs e fazendas, se ela ainda não sai lá. */
function linkEverywhere(message: string, operation: string, scope: NoteMessageLinkScope): void {
  const current = linksOfMessage(lines, message);
  if (current.some((link) => link.operation_uuid === operation)) return;
  lines = replaceMessageLinks(lines, message, [...current, { operation_uuid: operation, ufs: [], farm_uuid: null, scope, used_as: 'message' }]);
}

/** Todas as mensagens, para o seletor de vínculos da Operação. */
export function demoNoteMessageChoices(): { uuid: string; name: string; is_enabled: boolean }[] {
  return [...visibleMessages()].sort(byTitle).map((m) => ({ uuid: m.uuid, name: m.title, is_enabled: m.is_enabled }));
}

/**
 * Cria as mensagens dos modelos que o contratante ainda não usa (o título não repete). Pela lista elas nascem inativas,
 * para conferir antes de ligar às Operações (front oficial); pelo assistente, ativas e já ligadas.
 */
function createFromTemplates(
  uuids: readonly string[],
  links: Readonly<Record<string, readonly string[]>> = {},
  enabled = false
): { created: NoteMessageRef[]; skipped: number } {
  const used = new Map(visibleMessages().map((m) => [m.template_uuid, m]));
  const created: NoteMessageRef[] = [];
  let skipped = 0;
  for (const uuid of uuids) {
    const base = template(uuid);
    const existing = base ? used.get(base.uuid) : undefined;
    if (!base || existing) {
      // Onda F9: o modelo já usado ganha os vínculos novos (a mensagem não é criada de novo).
      if (base && existing) for (const operation of links[uuid] ?? []) linkEverywhere(existing.uuid, operation, base.scope);
      skipped += 1;
      continue;
    }
    counter += 1;
    const message: DemoMessage = {
      uuid: messageUuid(counter),
      title: freeTitle(base.title),
      text: base.text,
      scheduled: null,
      xml_target: 'taxpayer',
      product_uuids: [],
      is_enabled: enabled,
      template_uuid: base.uuid,
      ...demoTenantTag(),
    };
    messages = [...messages, message];
    for (const operation of links[uuid] ?? []) linkEverywhere(message.uuid, operation, base.scope);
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
  return createFromTemplates(uuids, links, true);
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
  lines = initialLines();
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

/** Uma ligação do corpo; Operação que não existe volta vazia e a conferência recusa na linha. */
function readLink(raw: unknown): NoteMessageLink {
  const input = (raw ?? {}) as Partial<NoteMessageLink>;
  const operation = String(input.operation_uuid ?? '');
  return {
    operation_uuid: operationIndex().has(operation) ? operation : '',
    ufs: [...new Set((Array.isArray(input.ufs) ? input.ufs : []).map((uf) => String(uf).toUpperCase()))].sort(),
    farm_uuid: farms().some((f) => f.uuid === input.farm_uuid) ? (input.farm_uuid as string) : null,
    scope: NOTE_MESSAGE_LINK_SCOPES.find((scope) => scope === input.scope) ?? 'both',
    used_as: NOTE_MESSAGE_LINK_ROLES.find((role) => role === input.used_as) ?? 'message',
  };
}

function readEditable(raw: unknown, base?: NoteMessageEditable): NoteMessageEditable {
  const input = (raw ?? {}) as Record<string, any>;
  const pick = <K extends keyof NoteMessageEditable>(key: K, fallback: NoteMessageEditable[K]): NoteMessageEditable[K] =>
    input[key] !== undefined ? (input[key] as NoteMessageEditable[K]) : (base?.[key] ?? fallback);
  const validFrom = pick('text_valid_from', null);
  return {
    title: String(pick('title', '') ?? '').trim(),
    text: String(pick('text', '') ?? ''),
    xml_target: pick('xml_target', 'taxpayer') === 'tax_authority' ? 'tax_authority' : 'taxpayer',
    product_uuids: productRefs(Array.isArray(pick('product_uuids', [])) ? pick('product_uuids', []) : []).map((p) => p.uuid),
    links: (Array.isArray(pick('links', [])) ? pick('links', []) : []).map(readLink),
    is_enabled: pick('is_enabled', true) !== false,
    text_valid_from: validFrom && /^\d{4}-\d{2}-\d{2}$/.test(validFrom) ? validFrom : null,
  };
}

function fieldErrors(errors: NoteMessageFormErrors): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  if (errors.template) fields.template_uuid = [errors.template];
  if (errors.title) fields.title = [errors.title];
  if (errors.text) fields.text = [errors.text];
  if (errors.textValidFrom) fields.text_valid_from = [errors.textValidFrom];
  for (const [index, line] of Object.entries(errors.links ?? {})) {
    if (line.operation) fields[`links.${index}.operation_uuid`] = [line.operation];
    if (line.ufs) fields[`links.${index}.ufs`] = [line.ufs];
  }
  return fields;
}

function check(next: NoteMessageEditable, selfUuid: string | null, creating?: { template_uuid: string | null }) {
  const errors = noteMessageFormErrors(
    next,
    { otherTitles: visibleMessages().filter((m) => m.uuid !== selfUuid).map((m) => m.title), today: todayYmd(), creating },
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

/** Por que a mensagem não sai (`null` = sai). O exemplo não tem item com ICMS ST: a ligada só como ST fica de fora. */
function missOf(rule: NoteMessageRule, ctx: NoteMessageContext): NoteMessageMiss | null {
  const miss = noteMessageMiss(rule, ctx);
  if (miss) return miss;
  return linksForNote(rule, ctx).every((link) => link.used_as === 'st') ? 'st' : null;
}

function preview(input: Record<string, any>) {
  promoteDue();
  const issuer = issuers().find((i) => i.uuid === input.issuer_uuid);
  const operation = operationIndex().get(String(input.operation_uuid ?? ''));
  const message = find(String(input.message_uuid ?? ''));
  if (!message) return MISSING;
  if (!issuer || !operation) return refuse(PT.preview.choose);
  const destinationUf = String(input.destination_uf ?? issuer.uf).toUpperCase();
  const scope: FiscalScope = destinationUf === 'EX' ? 'exterior' : destinationUf === issuer.uf ? 'dentro' : 'fora';
  const on = typeof input.on === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.on) ? input.on : todayYmd();
  const farm =
    Object.values(DEMO_FARMS).find((f) => f.uuid === input.farm_uuid) ?? FARM_OF_ISSUER_UF[issuer.uf] ?? DEMO_FARMS.SANTA_RITA;
  const ctx: NoteMessageContext = {
    operation_uuid: operation.uuid,
    issuer_uf: issuer.uf,
    issuer_uuid: issuer.uuid,
    farm_uuid: farm.uuid,
    scope,
    on,
  };

  // O item de exemplo é o produto da mensagem consultada (ou a soja).
  const all = products();
  const product = all.find((p) => message.product_uuids.includes(p.uuid)) ?? all.find((p) => p.uuid === SOJA) ?? all[0];
  const values: NoteMessageValues = {
    produto: product?.name ?? '',
    ncm: product?.fiscal.ncm ?? '',
    quantidade: '30.000',
    unidade: product?.fiscal.tax_unit ?? 'KG',
    emissor: issuer.name,
    uf_emissor: issuer.uf,
    destinatario: EXAMPLE_RECIPIENT,
    uf_destino: scope === 'exterior' ? 'Exterior' : destinationUf,
    fazenda: farm.description,
  };
  // Entram as mensagens com linha nesta Operação e a consultada, com ou sem linha.
  const entries = visibleMessages()
    .filter((m) => m.uuid === message.uuid || linksOf(m.uuid).some((link) => link.operation_uuid === operation.uuid))
    .sort(byTitle)
    .map((m) => ({ rule: toRule(m), miss: missOf(toRule(m), ctx) }));
  const applied = entries
    .filter((entry) => !entry.miss)
    .map(({ rule }) => ({
      uuid: rule.uuid,
      title: rule.title,
      text: resolveMessageText(messageTextOn(rule, on), values).trim(),
      xml_target: rule.xml_target,
    }));
  const result: NoteMessagePreview = {
    issuer_uf: issuer.uf,
    destination_uf: destinationUf,
    messages: applied,
    excluded: entries.flatMap(({ rule, miss }) => (miss ? [{ uuid: rule.uuid, title: rule.title, reason: miss }] : [])),
    over_limit: applied.map((m) => m.text).join(' ').length > NOTE_MESSAGE_ITEM_LIMIT,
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
      const rows = visibleMessages()
        .filter((m) => !search || norm(`${m.title} ${m.text}`).includes(search))
        .filter((m) => (status === 'active' ? m.is_enabled : status === 'inactive' ? !m.is_enabled : true))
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
            // 19/12/2026: a direção é da Operação.
            direction: o.direction ?? null,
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
        code: templateCode(t.uuid),
        title: t.title,
        text: t.text,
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
      // A criação não agenda texto (só a edição).
      const next = { ...readEditable(input.message), text_valid_from: null };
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
        effective_from: todayYmd(),
      });
      if ('error' in recorded) return refuse(recorded.error);
      counter += 1;
      const message: DemoMessage = {
        uuid,
        title: next.title,
        text: next.text,
        scheduled: null,
        xml_target: next.xml_target,
        product_uuids: next.product_uuids,
        is_enabled: next.is_enabled,
        template_uuid: base?.uuid ?? null,
        ...demoTenantTag(),
      };
      messages = [...messages, message];
      lines = replaceMessageLinks(lines, uuid, next.links);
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

      const scheduledFrom = next.text_valid_from && next.text_valid_from > todayYmd() ? next.text_valid_from : null;
      const recorded = recordDemoChange({
        area: 'note_message',
        record_uuid: message.uuid,
        record_label: next.title,
        before: readable(current),
        after: readable(next),
        fields: HISTORY_FIELDS,
        reason: input.reason ?? null,
        effective_from: scheduledFrom ?? todayYmd(),
      });
      if ('error' in recorded) return refuse(recorded.error);

      // Só o texto fica agendado (premissa PF5-26); o resto vale na hora, com a vigência no histórico.
      message.title = next.title;
      message.xml_target = next.xml_target;
      message.product_uuids = next.product_uuids;
      message.is_enabled = next.is_enabled;
      if (scheduledFrom && next.text !== message.text) message.scheduled = { text: next.text, effective_from: scheduledFrom };
      else {
        message.text = next.text;
        message.scheduled = null;
      }
      lines = replaceMessageLinks(lines, message.uuid, next.links);
      return { body: clone(toDetail(message)) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/note-messages\/(demo-nm-\d{3})$/,
    handler: ({ match }) => {
      const message = find(match[1]);
      if (!message) return MISSING;
      lines = replaceMessageLinks(lines, message.uuid, []);
      messages = messages.filter((m) => m.uuid !== message.uuid);
      return { status: 204, body: null };
    },
  },
];
