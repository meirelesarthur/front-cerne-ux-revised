// src/utils/noteMessageLinks.ts
// -----------------------------------------------------------------------------
// Regras PURAS de "Onde esta mensagem sai" (29/12/2026, igual ao front oficial: `utils/noteMessageLinks.ts` e
// `CadastrosBase/Operacoes/operation-messages.ts`). Portável.
//   - a fonte única são as LINHAS da aba Mensagens da Operação: UF do emissor, fazenda, tipo (Ambos, Estadual,
//     Interestadual), mensagem e mensagem ST; UF ou fazenda vazia = "Todas";
//   - o cadastro da mensagem mostra e edita as mesmas linhas, com as UFs agrupadas (uma ligação por Operação, fazenda,
//     tipo e papel);
//   - linha repetida (mesma Operação, UF, fazenda, tipo e papel) é recusada nos dois lados.
// -----------------------------------------------------------------------------

/** Tipo da linha: nota dentro do estado, para outro estado (e exterior) ou as duas. */
export type NoteMessageLinkScope = 'both' | 'state' | 'interstate';

/** Papel da mensagem na linha: mensagem comum ou a de ICMS por substituição tributária. */
export type NoteMessageLinkRole = 'message' | 'st';

export const NOTE_MESSAGE_LINK_SCOPES: readonly NoteMessageLinkScope[] = ['both', 'state', 'interstate'];
export const NOTE_MESSAGE_LINK_ROLES: readonly NoteMessageLinkRole[] = ['message', 'st'];

/** Uma linha da aba Mensagens da Operação. */
export interface OperationMessageLine {
  /** UF do emissor; `null` = todas. */
  uf: string | null;
  /** `null` = todas as fazendas. */
  farm_uuid: string | null;
  scope: NoteMessageLinkScope;
  message_uuid: string | null;
  st_message_uuid: string | null;
}

/** A linha com a Operação dela (como fica guardada). */
export interface StoredMessageLine extends OperationMessageLine {
  operation_uuid: string;
}

/** Uma ligação do cadastro da mensagem: as UFs agrupadas (`[]` = todas). */
export interface NoteMessageLink {
  operation_uuid: string;
  ufs: string[];
  farm_uuid: string | null;
  scope: NoteMessageLinkScope;
  used_as: NoteMessageLinkRole;
}

export const emptyMessageLink = (over: Partial<NoteMessageLink> = {}): NoteMessageLink => ({
  operation_uuid: '',
  ufs: [],
  farm_uuid: null,
  scope: 'both',
  used_as: 'message',
  ...over,
});

export const emptyMessageLine = (over: Partial<OperationMessageLine> = {}): OperationMessageLine => ({
  uf: null,
  farm_uuid: null,
  scope: 'both',
  message_uuid: null,
  st_message_uuid: null,
  ...over,
});

const slotOf = (line: OperationMessageLine, role: NoteMessageLinkRole) => (role === 'st' ? line.st_message_uuid : line.message_uuid);

/** As linhas das Operações que usam a mensagem, agrupadas por Operação, fazenda, tipo e papel. */
export function linksOfMessage(lines: readonly StoredMessageLine[], messageUuid: string): NoteMessageLink[] {
  const groups = new Map<string, NoteMessageLink>();
  for (const line of lines) {
    for (const role of NOTE_MESSAGE_LINK_ROLES) {
      if (slotOf(line, role) !== messageUuid) continue;
      // A linha sem UF ("Todas") não se mistura com as que têm UF.
      const key = [line.operation_uuid, line.farm_uuid ?? '', line.scope, role, line.uf ? 'uf' : 'all'].join('|');
      const group =
        groups.get(key) ??
        emptyMessageLink({ operation_uuid: line.operation_uuid, farm_uuid: line.farm_uuid, scope: line.scope, used_as: role });
      if (line.uf && !group.ufs.includes(line.uf)) group.ufs = [...group.ufs, line.uf].sort();
      groups.set(key, group);
    }
  }
  return [...groups.values()];
}

/** Troca as ligações da mensagem nas linhas das Operações; as linhas das outras mensagens ficam como estão. */
export function replaceMessageLinks(
  lines: readonly StoredMessageLine[],
  messageUuid: string,
  links: readonly NoteMessageLink[]
): StoredMessageLine[] {
  const next: StoredMessageLine[] = lines.map((line) => ({
    ...line,
    message_uuid: line.message_uuid === messageUuid ? null : line.message_uuid,
    st_message_uuid: line.st_message_uuid === messageUuid ? null : line.st_message_uuid,
  }));
  for (const link of links) {
    if (!link.operation_uuid) continue;
    for (const uf of link.ufs.length ? link.ufs : [null]) {
      const free = next.find(
        (line) =>
          line.operation_uuid === link.operation_uuid &&
          line.uf === uf &&
          line.farm_uuid === link.farm_uuid &&
          line.scope === link.scope &&
          !slotOf(line, link.used_as)
      );
      const target = free ?? {
        operation_uuid: link.operation_uuid,
        ...emptyMessageLine({ uf, farm_uuid: link.farm_uuid, scope: link.scope }),
      };
      if (link.used_as === 'st') target.st_message_uuid = messageUuid;
      else target.message_uuid = messageUuid;
      if (!free) next.push(target);
    }
  }
  return next.filter((line) => line.message_uuid || line.st_message_uuid);
}

/** Posições das ligações que repetem outra anterior (mesma Operação, UF, fazenda, tipo e papel). */
export function duplicateLinkIndexes(links: readonly NoteMessageLink[]): number[] {
  const seen = new Set<string>();
  const repeated: number[] = [];
  links.forEach((link, index) => {
    if (!link.operation_uuid) return;
    const keys = (link.ufs.length ? link.ufs : ['']).map((uf) => [link.operation_uuid, uf, link.farm_uuid ?? '', link.scope, link.used_as].join('|'));
    if (keys.some((key) => seen.has(key))) repeated.push(index);
    keys.forEach((key) => seen.add(key));
  });
  return repeated;
}

/** Posições das linhas da Operação que repetem a mesma mensagem na mesma UF, fazenda e tipo. */
export function duplicateLineIndexes(lines: readonly OperationMessageLine[]): number[] {
  const seen = new Set<string>();
  const repeated: number[] = [];
  lines.forEach((line, index) => {
    const keys = NOTE_MESSAGE_LINK_ROLES.flatMap((role) => {
      const message = slotOf(line, role);
      return message ? [[message, line.uf ?? '', line.farm_uuid ?? '', line.scope, role].join('|')] : [];
    });
    if (keys.some((key) => seen.has(key))) repeated.push(index);
    keys.forEach((key) => seen.add(key));
  });
  return repeated;
}

export interface MessageLinkContext {
  operation_uuid: string;
  issuer_uf: string | null;
  farm_uuid?: string | null;
  /** Nota dentro do estado do emissor? O exterior conta como interestadual. */
  inside: boolean;
}

export type MessageLinkMiss = 'operation' | 'uf' | 'farm' | 'destination';

/** A ligação vale para a nota? `null` = vale; senão, o primeiro motivo. */
export function messageLinkMiss(link: NoteMessageLink, ctx: MessageLinkContext): MessageLinkMiss | null {
  if (link.operation_uuid !== ctx.operation_uuid) return 'operation';
  if (link.ufs.length && !link.ufs.includes((ctx.issuer_uf ?? '').toUpperCase())) return 'uf';
  if (link.farm_uuid && link.farm_uuid !== (ctx.farm_uuid ?? null)) return 'farm';
  if (link.scope === 'state' && !ctx.inside) return 'destination';
  if (link.scope === 'interstate' && ctx.inside) return 'destination';
  return null;
}
