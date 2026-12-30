// "Onde esta mensagem sai" (29/12/2026): as linhas da aba Mensagens da Operação e as ligações da mensagem são o mesmo
// dado, com as UFs agrupadas no cadastro da mensagem.
import { describe, expect, it } from 'vitest';

import {
  duplicateLineIndexes,
  duplicateLinkIndexes,
  emptyMessageLine,
  emptyMessageLink,
  linksOfMessage,
  replaceMessageLinks,
  type StoredMessageLine,
} from './noteMessageLinks';

const line = (over: Partial<StoredMessageLine>): StoredMessageLine => ({ operation_uuid: 'venda', ...emptyMessageLine(), ...over });

describe('noteMessageLinks', () => {
  it('agrupa as UFs da mesma Operação, fazenda, tipo e papel; "Todas" fica à parte', () => {
    const lines = [
      line({ uf: 'TO', message_uuid: 'a' }),
      line({ uf: 'GO', message_uuid: 'a' }),
      line({ message_uuid: 'a' }),
      line({ uf: 'GO', scope: 'state', message_uuid: 'b', st_message_uuid: 'a' }),
    ];
    expect(linksOfMessage(lines, 'a')).toEqual([
      { operation_uuid: 'venda', ufs: ['GO', 'TO'], farm_uuid: null, scope: 'both', used_as: 'message' },
      { operation_uuid: 'venda', ufs: [], farm_uuid: null, scope: 'both', used_as: 'message' },
      { operation_uuid: 'venda', ufs: ['GO'], farm_uuid: null, scope: 'state', used_as: 'st' },
    ]);
  });

  it('trocar as ligações de uma mensagem não mexe nas linhas das outras e não deixa linha vazia', () => {
    const lines = [line({ uf: 'TO', message_uuid: 'a' }), line({ uf: 'GO', message_uuid: 'b', st_message_uuid: 'a' })];
    expect(replaceMessageLinks(lines, 'a', [])).toEqual([line({ uf: 'GO', message_uuid: 'b' })]);
    const next = replaceMessageLinks(lines, 'a', [emptyMessageLink({ operation_uuid: 'venda', ufs: ['GO', 'SP'], used_as: 'st' })]);
    expect(next).toEqual([line({ uf: 'GO', message_uuid: 'b', st_message_uuid: 'a' }), line({ uf: 'SP', st_message_uuid: 'a' })]);
  });

  it('aponta a ligação e a linha repetidas', () => {
    const link = emptyMessageLink({ operation_uuid: 'venda', ufs: ['TO', 'GO'] });
    expect(duplicateLinkIndexes([link, { ...link, ufs: ['GO'] }, { ...link, ufs: [] }, { ...link, used_as: 'st' }])).toEqual([1]);
    expect(duplicateLineIndexes([line({ uf: 'TO', message_uuid: 'a' }), line({ uf: 'TO', message_uuid: 'b' }), line({ uf: 'TO', message_uuid: 'a' })])).toEqual([2]);
  });
});
