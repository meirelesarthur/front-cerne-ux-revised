// Simulador das Mensagens da nota (onda F5 da fila fiscal, 03/12/2026; não portar): ESP-09 aceites 2, 4 e 6,
// ESP-13 aceites 3 e 5 (mensagens-modelo), ESP-04 aceites 2 a 4 na mensagem e as recusas com a mesma frase da tela.
import { beforeEach, describe, expect, it } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageNoteMessages as PT } from '@/constants/languages/languagePtBr/languageNoteMessages';

import type {
  NoteMessageDetail,
  NoteMessageEditable,
  NoteMessageOptions,
  NoteMessagePreview,
  NoteMessageRow,
  NoteMessageTemplate,
} from '@/pages/Fiscal/prototype/noteMessageService';
import { addDaysYmd } from '@/utils/issuerActivation';
import { todayYmd } from '@/utils/fiscalCodeRules';
import { citesLegalBasis, NOTE_MESSAGE_ITEM_LIMIT } from '@/utils/noteMessages';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { demoMessagesOfOperation, demoNoteMessageRules, noteMessagesDemoRoutes, resetNoteMessagesDemo, setDemoOperationMessages } from './noteMessagesDemo';

const SOJA = '0f4d0000-0000-4000-8000-000000000001';
const ISSUER_TO = '0f4e0000-0000-4000-8000-000000000001';
const ISSUER_GO = '0f4e0000-0000-4000-8000-000000000002';
const REASON = 'Texto conferido com o contador.';

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = noteMessagesDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

const list = (params: Record<string, unknown> = {}) => call('get', '/prototype/note-messages', null, params).body as NoteMessageRow[];
const detail = (uuid: string) => call('get', `/prototype/note-messages/${uuid}`).body as NoteMessageDetail;
const options = () => call('get', '/prototype/note-messages/options').body as NoteMessageOptions;
const templates = () => call('get', '/prototype/note-messages/templates').body as NoteMessageTemplate[];

/** Uma Operação ativa que sempre existe (com ou sem a flag fiscal). */
const someOperation = () => options().operations.find((o) => o.is_enabled) as NoteMessageOptions['operations'][number];

function draft(over: Partial<NoteMessageEditable> = {}): NoteMessageEditable {
  return {
    title: 'Mensagem de teste',
    text: 'Produto: {produto}, da {fazenda}.',
    uf: null,
    destination: 'ambos',
    product_uuid: null,
    operation_uuids: [],
    scope_kind: 'cliente',
    scope_uuid: null,
    is_enabled: true,
    ...over,
  };
}

const create = (message: NoteMessageEditable, reason: string | null = REASON, template_uuid: string | null = 'demo-nmt-001') =>
  call('post', '/prototype/note-messages', { template_uuid, message, reason, effective_from: todayYmd() });

const editableOf = (d: NoteMessageDetail): NoteMessageEditable => ({
  title: d.title,
  text: d.text,
  uf: d.uf,
  destination: d.destination,
  product_uuid: d.product_uuid,
  operation_uuids: [...d.operation_uuids],
  scope_kind: d.scope_kind,
  scope_uuid: d.scope_uuid,
  is_enabled: d.is_enabled,
});

const save = (uuid: string, change: Partial<NoteMessageEditable>, effective_from = todayYmd(), reason: string | null = REASON) =>
  call('put', `/prototype/note-messages/${uuid}`, { message: { ...editableOf(detail(uuid)), ...change }, reason, effective_from });

const previewOf = (input: Record<string, unknown>) => call('post', '/prototype/note-messages/preview', input).body as NoteMessagePreview;

beforeEach(() => resetNoteMessagesDemo());

describe('lista (T-08)', () => {
  it('traz as mensagens semeadas em ordem de título, com uma inativa e uma com texto agendado', () => {
    const rows = list();
    expect(rows.map((r) => r.title)).toEqual([...rows.map((r) => r.title)].sort((a, b) => a.localeCompare(b, 'pt-BR')));
    expect(rows.length).toBe(5);
    expect(list({ status: 'inactive' }).map((r) => r.title)).toEqual(['Frete por conta do destinatário']);
    const stored = list({ search: 'armazem' });
    expect(stored).toHaveLength(1);
    expect(stored[0].scheduled_from && stored[0].scheduled_from > todayYmd()).toBe(true);
    expect(stored[0]).toMatchObject({ scope_kind: 'fazenda', scope_name: 'Fazenda Santa Rita' });
  });

  it('a mensagem só para GO fica com a UF e o emissor do escopo', () => {
    const go = list({ search: 'goias' })[0];
    expect(go).toMatchObject({ uf: 'GO', scope_kind: 'emissor', scope_name: 'Boa Vista Grãos' });
  });
});

describe('mensagens-modelo e "Usar modelos" (ESP-13, regras 6 e 7; aceites 3 e 5)', () => {
  it('nenhum modelo cita fundamento legal e todos têm o validador registrado', () => {
    for (const t of templates()) {
      expect(citesLegalBasis(t.text)).toBe(false);
      expect(t.validated_by?.name).toBeTruthy();
    }
  });

  it('cria só o que falta, não duplica ao reaplicar e não grava histórico de criação', () => {
    const free = templates().filter((t) => !t.in_use).map((t) => t.uuid);
    expect(free.length).toBeGreaterThan(0);
    const first = call('post', '/prototype/note-messages/templates/apply', { template_uuids: [...free, 'demo-nmt-001'] }).body as {
      created: { uuid: string }[];
      skipped: number;
    };
    expect(first.created).toHaveLength(free.length);
    expect(first.skipped).toBe(1);
    for (const created of first.created) expect(demoChangesOf('note_message', created.uuid)).toHaveLength(0);
    const again = call('post', '/prototype/note-messages/templates/apply', { template_uuids: free }).body as { created: unknown[]; skipped: number };
    expect(again.created).toHaveLength(0);
    expect(again.skipped).toBe(free.length);
    expect(templates().every((t) => t.in_use)).toBe(true);
  });
});

describe('recusas com a mesma frase da tela', () => {
  it('pede o modelo na criação (regra 1)', () => {
    const result = create(draft(), REASON, null);
    expect(result).toMatchObject({ status: 422, message: PT.errors.templateRequired });
  });

  it('"Em branco" vale no lugar do modelo: a mensagem nasce sem modelo de origem (07/12/2026)', () => {
    const result = create(draft({ title: 'Texto exigido pela SEFAZ local', text: 'Operação amparada por regime especial.' }), REASON, 'blank');
    expect(result.status).toBe(201);
    expect((result.body as NoteMessageDetail).template).toBeNull();
  });

  it('variável fora da lista impede salvar e vai para o campo do texto (ESP-09, aceite 4)', () => {
    const result = create(draft({ text: 'Safra {safra} da {fazenda}.' }));
    const message = PT.errors.invalidVariables.replace('{names}', '{safra}');
    expect(result).toMatchObject({ status: 422, message });
    expect(result.errors).toEqual({ text: [message] });
  });

  it('título repetido (sem diferença de maiúscula ou acento) e texto longo', () => {
    expect(create(draft({ title: 'produto da SAFRA' })).message).toBe(PT.errors.titleDuplicate);
    expect(create(draft({ text: 'x'.repeat(501) })).message).toBe(PT.errors.textTooLong.replace('{max}', '500'));
  });

  it('emissor do escopo de outra UF', () => {
    const result = create(draft({ uf: 'TO', scope_kind: 'emissor', scope_uuid: ISSUER_GO }));
    expect(result.message).toBe(PT.errors.issuerUf.replace('{issuerUf}', 'GO').replace('{uf}', 'TO'));
  });

  it('salvar sem motivo é impedido (ESP-04, aceite 3) e salvar sem mudança também', () => {
    expect(create(draft(), null).message).toBe(KIT.changeLog.errors.reason);
    expect(save('demo-nm-001', {}).message).toBe(KIT.changeLog.errors.none);
  });
});

describe('vínculo dos dois lados (ESP-09, regra 4 e aceite 6)', () => {
  it('a mensagem criada com a Operação aparece na Operação; a Operação desliga e a mensagem mostra o mesmo', () => {
    const operation = someOperation();
    const created = create(draft({ operation_uuids: [operation.uuid] }));
    expect(created.status).toBe(201);
    const message = created.body as NoteMessageDetail;
    expect(demoMessagesOfOperation(operation.uuid).map((m) => m.uuid)).toContain(message.uuid);
    setDemoOperationMessages(operation.uuid, []);
    expect(detail(message.uuid).operations).toEqual([]);
    setDemoOperationMessages(operation.uuid, [message.uuid]);
    expect(detail(message.uuid).operations.map((o) => o.uuid)).toEqual([operation.uuid]);
  });

  it('a criação grava antes, depois, autor, vigência e motivo (ESP-04, aceite 2)', () => {
    const message = create(draft()).body as NoteMessageDetail;
    const [entry] = demoChangesOf('note_message', message.uuid);
    expect(entry).toMatchObject({ reason: REASON, effective_from: todayYmd() });
    expect(entry.author.name).toBeTruthy();
    expect(entry.changes.find((c) => c.field === 'title')).toMatchObject({ before: null, after: 'Mensagem de teste' });
  });
});

describe('pré-visualização (montagem por item)', () => {
  it('a mensagem de um produto só entra no item daquele produto (ESP-09, aceite 2)', () => {
    const operation = someOperation();
    const message = draft({ uf: 'TO', destination: 'fora', product_uuid: SOJA, operation_uuids: [operation.uuid] });
    const result = previewOf({ message, issuer_uuid: ISSUER_TO, operation_uuid: operation.uuid, destination_uf: 'SP', on: todayYmd() });
    expect(result.not_applied).toBeNull();
    expect(result.items[0]).toMatchObject({ product: 'Soja em grão', includes_message: true });
    expect(result.items[0].text).toContain('Produto: Soja em grão, da Fazenda Santa Rita.');
    expect(result.items[1].includes_message).toBe(false);
  });

  it('diz por que a mensagem não sai na nota do exemplo (UF, destino, Operação)', () => {
    const operation = someOperation();
    const message = draft({ uf: 'TO', destination: 'fora', operation_uuids: [operation.uuid] });
    const base = { message, operation_uuid: operation.uuid, on: todayYmd() };
    expect(previewOf({ ...base, issuer_uuid: ISSUER_TO, destination_uf: 'TO' }).not_applied).toBe('destination');
    expect(previewOf({ ...base, issuer_uuid: ISSUER_GO, destination_uf: 'SP' }).not_applied).toBe('uf');
    expect(previewOf({ ...base, issuer_uuid: ISSUER_TO, destination_uf: 'EX' }).not_applied).toBeNull();
    expect(previewOf({ ...base, message: { ...message, operation_uuids: [] }, issuer_uuid: ISSUER_TO, destination_uf: 'SP' }).not_applied).toBe(
      'operation'
    );
  });

  it('acima de 500 caracteres no item vira pendência e nada é cortado (premissa PF5-20)', () => {
    const operation = someOperation();
    create(draft({ title: 'Outra mensagem', text: 'Mensagem complementar com o produto {produto}.', operation_uuids: [operation.uuid] }));
    const long = draft({ text: 'y'.repeat(495), operation_uuids: [operation.uuid] });
    const result = previewOf({ message: long, issuer_uuid: ISSUER_TO, operation_uuid: operation.uuid, destination_uf: 'TO', on: todayYmd() });
    expect(result.items[0].over_limit).toBe(true);
    expect(result.items[0].length).toBeGreaterThan(NOTE_MESSAGE_ITEM_LIMIT);
    expect(result.items[0].text).toContain('y'.repeat(495));
  });
});

describe('vigência do texto (ESP-04, aceite 1 na pré-visualização; aceite 2)', () => {
  it('texto novo com data futura fica agendado; a nota de hoje usa o antigo e a da data, o novo', () => {
    const operation = someOperation();
    const created = create(draft({ operation_uuids: [operation.uuid] })).body as NoteMessageDetail;
    const tomorrow = addDaysYmd(todayYmd(), 1);
    const saved = save(created.uuid, { text: 'Texto novo de {produto}.' }, tomorrow);
    expect(saved.status).toBeUndefined();
    const after = detail(created.uuid);
    expect(after.text).toBe('Produto: {produto}, da {fazenda}.');
    expect(after.scheduled).toEqual({ text: 'Texto novo de {produto}.', effective_from: tomorrow });

    const input = { message: editableOf(after), message_uuid: created.uuid, issuer_uuid: ISSUER_TO, operation_uuid: operation.uuid, destination_uf: 'TO' };
    expect(previewOf({ ...input, on: todayYmd() }).items[0].text).toContain('Produto: Soja em grão');
    expect(previewOf({ ...input, on: tomorrow }).items[0].text).toContain('Texto novo de Soja em grão.');
    expect(demoNoteMessageRules().find((r) => r.uuid === created.uuid)?.scheduled?.effective_from).toBe(tomorrow);

    // O registro de alterações não volta ao começo entre os testes: procura a gravação desta vigência.
    const entry = demoChangesOf('note_message', created.uuid).find((e) => e.effective_from === tomorrow && e.reason === REASON);
    expect(entry).toMatchObject({ effective_from: tomorrow, reason: REASON });
    expect(entry?.changes).toEqual([{ field: 'text', before: 'Produto: {produto}, da {fazenda}.', after: 'Texto novo de {produto}.' }]);
  });

  it('texto novo "agora" vale na hora e substitui o agendado', () => {
    const saved = save('demo-nm-005', { text: 'Grãos entregues em armazém.' });
    expect(saved.status).toBeUndefined();
    expect(detail('demo-nm-005')).toMatchObject({ text: 'Grãos entregues em armazém.', scheduled: null, text_origin: 'changed' });
  });
});
