import { describe, expect, it } from 'vitest';

import { emptyMessageLink, type NoteMessageLink } from './noteMessageLinks';
import {
  assembleItemMessages,
  citesLegalBasis,
  invalidVariables,
  messageAppliesToNote,
  messageTextOn,
  messageTextProblems,
  messageTokens,
  NOTE_MESSAGE_ITEM_LIMIT,
  type NoteMessageContext,
  noteMessageMiss,
  type NoteMessageRule,
  resolveMessageText,
} from './noteMessages';

const link = (over: Partial<NoteMessageLink> = {}): NoteMessageLink => emptyMessageLink({ operation_uuid: 'venda', ...over });

const message = (over: Partial<NoteMessageRule>): NoteMessageRule => ({
  uuid: 'm',
  title: 'Mensagem',
  is_enabled: true,
  text: 'Texto',
  scheduled: null,
  xml_target: 'taxpayer',
  product_uuids: [],
  links: [link()],
  ...over,
});

const ctx: NoteMessageContext = { operation_uuid: 'venda', issuer_uf: 'TO', scope: 'dentro', on: '2026-12-03' };

describe('noteMessages', () => {
  it('só aceita variáveis da lista fechada e aponta onde está a inválida (aceite 4)', () => {
    expect(invalidVariables('Produto {produto}, safra {safra} e {safra}.')).toEqual(['safra']);
    const tokens = messageTokens('A {produto} b {xyz}');
    expect(tokens).toEqual([
      { name: 'produto', start: 2, end: 11, valid: true },
      { name: 'xyz', start: 14, end: 19, valid: false },
    ]);
    expect(messageTextProblems('{xyz}')).toEqual({ invalid_variables: ['xyz'] });
    expect(messageTextProblems('   ')).toEqual({ required: true });
    expect(messageTextProblems('a'.repeat(501))).toEqual({ too_long: true });
  });

  it('vale só para a Operação e a UF de emissão escolhidas (aceite 1)', () => {
    const m = message({ links: [link({ ufs: ['TO'] })] });
    expect(messageAppliesToNote(m, ctx)).toBe(true);
    expect(messageAppliesToNote(m, { ...ctx, issuer_uf: 'GO' })).toBe(false);
    expect(messageAppliesToNote(m, { ...ctx, operation_uuid: 'outra' })).toBe(false);
    expect(messageAppliesToNote({ ...m, is_enabled: false }, ctx)).toBe(false);
  });

  // 29/12/2026 (front oficial): destino e fazenda são da linha da Operação; o escopo por emissor saiu.
  it('tipo Estadual, Interestadual ou Ambos; exterior conta como interestadual', () => {
    const interstate = message({ links: [link({ scope: 'interstate' })] });
    expect(messageAppliesToNote(interstate, ctx)).toBe(false);
    expect(messageAppliesToNote(interstate, { ...ctx, scope: 'exterior' })).toBe(true);
    expect(messageAppliesToNote(message({ links: [link({ scope: 'state' })] }), { ...ctx, scope: 'fora' })).toBe(false);
  });

  it('a linha de uma fazenda só vale para ela; basta uma linha valer', () => {
    const farm = link({ farm_uuid: 'f1' });
    expect(messageAppliesToNote(message({ links: [farm] }), { ...ctx, farm_uuid: 'f1' })).toBe(true);
    expect(messageAppliesToNote(message({ links: [farm] }), { ...ctx, farm_uuid: 'f2' })).toBe(false);
    expect(messageAppliesToNote(message({ links: [farm, link()] }), { ...ctx, farm_uuid: 'f2' })).toBe(true);
  });

  it('diz o motivo da linha que chegou mais perto de valer', () => {
    const lines = [link({ operation_uuid: 'outra' }), link({ ufs: ['TO'], scope: 'interstate' })];
    expect(noteMessageMiss(message({ links: lines }), ctx)).toBe('destination');
    expect(noteMessageMiss(message({ links: lines }), { ...ctx, issuer_uf: 'GO' })).toBe('uf');
    expect(noteMessageMiss(message({ links: [] }), ctx)).toBe('operation');
    expect(noteMessageMiss(message({ is_enabled: false }), ctx)).toBe('inactive');
  });

  it('"Mensagem ST" só sai no item com ICMS por substituição tributária', () => {
    const m = message({ links: [link({ used_as: 'st' })] });
    const [plain, st] = assembleItemMessages([m], ctx, [
      { key: '1', product_uuid: null, values: {} },
      { key: '2', product_uuid: null, values: {}, has_st: true },
    ]);
    expect(plain.texts).toEqual([]);
    expect(st.texts).toEqual(['Texto']);
  });

  it('monta por item, só no produto da mensagem, sem repetir texto igual (aceite 2)', () => {
    const messages = [
      message({ uuid: '1', title: 'A', text: 'Produto {produto}, NCM {ncm}.' }),
      message({ uuid: '2', title: 'B', text: 'Só soja.', product_uuids: ['soja', 'trigo'] }),
      message({ uuid: '3', title: 'C', text: 'Produto {produto}, NCM {ncm}.' }),
    ];
    const items = [
      { key: '1', product_uuid: 'soja', values: { produto: 'Soja em grão', ncm: '1201.90.00' } },
      { key: '2', product_uuid: 'milho', values: { produto: 'Milho em grão', ncm: '1005.90.10' } },
    ];
    const [first, second] = assembleItemMessages(messages, ctx, items);
    expect(first.texts).toEqual(['Produto Soja em grão, NCM 1201.90.00.', 'Só soja.']);
    expect(second.text).toBe('Produto Milho em grão, NCM 1005.90.10.');
  });

  it('acima de 500 caracteres por item vira pendência, sem cortar', () => {
    const long = 'x'.repeat(NOTE_MESSAGE_ITEM_LIMIT);
    const [item] = assembleItemMessages([message({ text: long }), message({ uuid: '2', title: 'Z', text: 'mais' })], ctx, [
      { key: '1', product_uuid: null, values: {} },
    ]);
    expect(item.length).toBe(NOTE_MESSAGE_ITEM_LIMIT + 5);
    expect(item.over_limit).toBe(true);
  });

  it('vigência: o texto agendado vale a partir da data', () => {
    const m = message({ text: 'Antigo', scheduled: { text: 'Novo', effective_from: '2026-12-04' } });
    expect(messageTextOn(m, '2026-12-03')).toBe('Antigo');
    expect(messageTextOn(m, '2026-12-04')).toBe('Novo');
  });

  it('resolve as variáveis do exemplo; sem valor, deixa como está', () => {
    expect(resolveMessageText('{produto} de {fazenda} {xyz}', { produto: 'Soja' })).toBe('Soja de {fazenda} {xyz}');
  });

  it('detecta fundamento legal (ESP-13, aceite 5)', () => {
    expect(citesLegalBasis('Diferimento conforme art. 8º do RICMS.')).toBe(true);
    expect(citesLegalBasis('Convênio ICMS 100/97')).toBe(true);
    expect(citesLegalBasis('Produto {produto} colhido na {fazenda}.')).toBe(false);
  });
});
