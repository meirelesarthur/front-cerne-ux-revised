// Simulador das Mensagens da nota (onda F5 da fila fiscal, 03/12/2026; não portar): ESP-09 aceites 2, 4 e 6,
// ESP-13 aceites 3 e 5 (mensagens-modelo), ESP-04 aceites 2 a 4 na mensagem e as recusas com a mesma frase da tela.
// 29/12/2026 (front oficial): UF, destino e fazenda são da linha da Operação, o escopo por emissor saiu, a mensagem
// aceita vários produtos e pode ser excluída, e a data do texto novo é um campo da edição. Os testes seguem a regra nova.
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
import { emptyMessageLine, emptyMessageLink } from '@/utils/noteMessageLinks';
import { citesLegalBasis } from '@/utils/noteMessages';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { demoMessageLinesOf, demoNoteMessageRules, noteMessagesDemoRoutes, resetNoteMessagesDemo, setDemoMessageLines } from './noteMessagesDemo';
import { DEMO_FARMS } from './purchaseParametersDemo';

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
    xml_target: 'taxpayer',
    product_uuids: [],
    links: [],
    is_enabled: true,
    text_valid_from: null,
    ...over,
  };
}

const create = (message: NoteMessageEditable, reason: string | null = REASON, template_uuid: string | null = 'demo-nmt-001') =>
  call('post', '/prototype/note-messages', { template_uuid, message, reason });

/** O que a tela de edição manda: com texto agendado, ele e a data dele. */
const editableOf = (d: NoteMessageDetail): NoteMessageEditable => ({
  title: d.title,
  text: d.scheduled?.text ?? d.text,
  xml_target: d.xml_target,
  product_uuids: d.product_uuids,
  links: d.links,
  is_enabled: d.is_enabled,
  text_valid_from: d.scheduled?.effective_from ?? null,
});

const save = (uuid: string, change: Partial<NoteMessageEditable>, reason: string | null = REASON) =>
  call('put', `/prototype/note-messages/${uuid}`, { message: { ...editableOf(detail(uuid)), ...change }, reason });

const previewOf = (input: Record<string, unknown>) => call('post', '/prototype/note-messages/preview', { on: todayYmd(), ...input }).body as NoteMessagePreview;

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
  });

  it('mostra para onde a mensagem vai e os produtos; a UF e a fazenda ficam nas ligações', () => {
    const go = list({ search: 'goias' })[0];
    expect(go).toMatchObject({ xml_target: 'tax_authority', products: [{ uuid: SOJA, name: 'Soja em grão' }] });
    for (const link of detail(go.uuid).links) expect(link).toMatchObject({ ufs: ['GO'], farm_uuid: DEMO_FARMS.BOA_VISTA.uuid });
  });
});

describe('mensagens-modelo e "Usar modelos" (ESP-13, regras 6 e 7; aceites 3 e 5)', () => {
  it('nenhum modelo cita fundamento legal e todos têm o validador registrado', () => {
    for (const t of templates()) {
      expect(citesLegalBasis(t.text)).toBe(false);
      expect(t.validated_by?.name).toBeTruthy();
    }
  });

  it('cria só o que falta, inativo, não duplica ao reaplicar e não grava histórico de criação', () => {
    const free = templates().filter((t) => !t.in_use).map((t) => t.uuid);
    expect(free.length).toBeGreaterThan(0);
    const first = call('post', '/prototype/note-messages/templates/apply', { template_uuids: [...free, 'demo-nmt-001'] }).body as {
      created: { uuid: string }[];
      skipped: number;
    };
    expect(first.created).toHaveLength(free.length);
    expect(first.skipped).toBe(1);
    for (const created of first.created) {
      expect(demoChangesOf('note_message', created.uuid)).toHaveLength(0);
      expect(detail(created.uuid).is_enabled).toBe(false);
    }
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

  it('ligação sem Operação ou repetida é recusada na linha', () => {
    const operation = someOperation().uuid;
    const link = emptyMessageLink({ operation_uuid: operation, ufs: ['TO'] });
    const missing = create(draft({ links: [emptyMessageLink()] }));
    expect(missing.errors).toEqual({ 'links.0.operation_uuid': [PT.errors.operationRequired] });
    const repeated = create(draft({ links: [link, { ...link, ufs: ['GO', 'TO'] }] }));
    expect(repeated).toMatchObject({ status: 422, message: PT.errors.linkDuplicated });
    expect(repeated.errors).toEqual({ 'links.1.ufs': [PT.errors.linkDuplicated] });
  });

  it('data do texto novo no passado', () => {
    expect(save('demo-nm-001', { text: 'Outro', text_valid_from: addDaysYmd(todayYmd(), -1) }).message).toBe(PT.errors.pastTextDate);
  });

  it('salvar sem motivo é impedido (ESP-04, aceite 3) e salvar sem mudança também', () => {
    expect(create(draft(), null).message).toBe(KIT.changeLog.errors.reason);
    expect(save('demo-nm-001', {}).message).toBe(KIT.changeLog.errors.none);
  });
});

describe('vínculo dos dois lados (ESP-09, regra 4 e aceite 6)', () => {
  it('as UFs da ligação viram linhas da Operação; a Operação troca as linhas e a mensagem mostra o mesmo', () => {
    const operation = someOperation();
    const created = create(draft({ links: [emptyMessageLink({ operation_uuid: operation.uuid, ufs: ['TO', 'GO'], scope: 'state' })] }));
    expect(created.status).toBe(201);
    const message = created.body as NoteMessageDetail;
    const own = demoMessageLinesOf(operation.uuid).filter((line) => line.message_uuid === message.uuid);
    expect(own.map((line) => line.uf).sort()).toEqual(['GO', 'TO']);
    setDemoMessageLines(operation.uuid, []);
    expect(detail(message.uuid).operations).toEqual([]);
    setDemoMessageLines(operation.uuid, [emptyMessageLine({ uf: 'BA', st_message_uuid: message.uuid }), emptyMessageLine()]);
    expect(detail(message.uuid).links).toEqual([{ operation_uuid: operation.uuid, ufs: ['BA'], farm_uuid: null, scope: 'both', used_as: 'st' }]);
    expect(demoMessageLinesOf(operation.uuid)).toHaveLength(1);
  });

  it('a criação grava antes, depois, autor, vigência e motivo (ESP-04, aceite 2)', () => {
    const message = create(draft()).body as NoteMessageDetail;
    const [entry] = demoChangesOf('note_message', message.uuid);
    expect(entry).toMatchObject({ reason: REASON, effective_from: todayYmd() });
    expect(entry.author.name).toBeTruthy();
    expect(entry.changes.find((c) => c.field === 'title')).toMatchObject({ before: null, after: 'Mensagem de teste' });
  });

  it('excluir tira a mensagem da lista e das Operações', () => {
    const operation = detail('demo-nm-002').links[0]?.operation_uuid;
    expect(call('delete', '/prototype/note-messages/demo-nm-002').status).toBe(204);
    expect(list().map((r) => r.uuid)).not.toContain('demo-nm-002');
    if (operation) expect(demoMessageLinesOf(operation).some((line) => line.message_uuid === 'demo-nm-002')).toBe(false);
    expect(call('get', '/prototype/note-messages/demo-nm-002').status).toBe(404);
  });
});

describe('pré-visualização', () => {
  const linkedMessage = (over: Partial<NoteMessageEditable> = {}, link: Parameters<typeof emptyMessageLink>[0] = {}) => {
    const operation = someOperation();
    const message = create(draft({ links: [emptyMessageLink({ operation_uuid: operation.uuid, ...link })], ...over })).body as NoteMessageDetail;
    return { message, operation };
  };

  it('mostra o texto com as variáveis e para onde ele vai', () => {
    const { message, operation } = linkedMessage({ product_uuids: [SOJA], xml_target: 'tax_authority' }, { ufs: ['TO'], scope: 'interstate' });
    const result = previewOf({ message_uuid: message.uuid, issuer_uuid: ISSUER_TO, operation_uuid: operation.uuid, destination_uf: 'SP' });
    expect(result.messages.find((m) => m.uuid === message.uuid)).toMatchObject({
      text: 'Produto: Soja em grão, da Fazenda Santa Rita.',
      xml_target: 'tax_authority',
    });
  });

  it('diz por que a mensagem não sai na nota do exemplo (UF, destino, fazenda, ST, Operação)', () => {
    const { message, operation } = linkedMessage({}, { ufs: ['TO'], scope: 'interstate' });
    const base = { message_uuid: message.uuid, operation_uuid: operation.uuid, issuer_uuid: ISSUER_TO, destination_uf: 'SP' };
    const reason = (input: Record<string, unknown>) => previewOf({ ...base, ...input }).excluded.find((m) => m.uuid === message.uuid)?.reason ?? null;
    expect(reason({ destination_uf: null })).toBe('destination');
    expect(reason({ issuer_uuid: ISSUER_GO })).toBe('uf');
    expect(reason({ destination_uf: 'EX' })).toBeNull();
    const link = message.links[0];
    save(message.uuid, { links: [{ ...link, farm_uuid: DEMO_FARMS.BOA_VISTA.uuid }] });
    expect(reason({})).toBe('farm');
    expect(reason({ farm_uuid: DEMO_FARMS.BOA_VISTA.uuid })).toBeNull();
    save(message.uuid, { links: [{ ...link, used_as: 'st' }] });
    expect(reason({})).toBe('st');
    save(message.uuid, { links: [] });
    expect(reason({})).toBe('operation');
  });

  it('acima de 500 caracteres vira pendência e nada é cortado (premissa PF5-20)', () => {
    const operation = someOperation();
    const links = [emptyMessageLink({ operation_uuid: operation.uuid })];
    create(draft({ title: 'Outra mensagem', text: 'Mensagem complementar com o produto {produto}.', links }));
    const long = create(draft({ text: 'y'.repeat(495), links })).body as NoteMessageDetail;
    const result = previewOf({ message_uuid: long.uuid, issuer_uuid: ISSUER_TO, operation_uuid: operation.uuid });
    expect(result.over_limit).toBe(true);
    expect(result.messages.find((m) => m.uuid === long.uuid)?.text).toBe('y'.repeat(495));
  });
});

describe('vigência do texto (ESP-04, aceite 1 na pré-visualização; aceite 2)', () => {
  it('texto novo com data futura fica agendado; a nota de hoje usa o antigo e a da data, o novo', () => {
    const operation = someOperation();
    const created = create(draft({ links: [emptyMessageLink({ operation_uuid: operation.uuid })] })).body as NoteMessageDetail;
    const tomorrow = addDaysYmd(todayYmd(), 1);
    const saved = save(created.uuid, { text: 'Texto novo de {produto}.', text_valid_from: tomorrow });
    expect(saved.status).toBeUndefined();
    const after = detail(created.uuid);
    expect(after.text).toBe('Produto: {produto}, da {fazenda}.');
    expect(after.scheduled).toEqual({ text: 'Texto novo de {produto}.', effective_from: tomorrow });

    const input = { message_uuid: created.uuid, issuer_uuid: ISSUER_TO, operation_uuid: operation.uuid };
    const textOn = (on: string) => previewOf({ ...input, on }).messages.find((m) => m.uuid === created.uuid)?.text;
    expect(textOn(todayYmd())).toContain('Produto: Soja em grão');
    expect(textOn(tomorrow)).toBe('Texto novo de Soja em grão.');
    expect(demoNoteMessageRules().find((r) => r.uuid === created.uuid)?.scheduled?.effective_from).toBe(tomorrow);

    // O registro de alterações não volta ao começo entre os testes: procura a gravação desta vigência.
    const entry = demoChangesOf('note_message', created.uuid).find((e) => e.effective_from === tomorrow && e.reason === REASON);
    expect(entry?.changes).toEqual([
      { field: 'text', before: 'Produto: {produto}, da {fazenda}.', after: 'Texto novo de {produto}.' },
      { field: 'text_valid_from', before: null, after: tomorrow.split('-').reverse().join('/') },
    ]);
  });

  it('texto novo sem data vale na hora e substitui o agendado', () => {
    const saved = save('demo-nm-005', { text: 'Grãos entregues em armazém.', text_valid_from: null });
    expect(saved.status).toBeUndefined();
    expect(detail('demo-nm-005')).toMatchObject({ text: 'Grãos entregues em armazém.', scheduled: null });
  });
});
