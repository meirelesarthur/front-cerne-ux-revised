// src/pages/BaseRegistrations/AdditionalInfo/prototype/noteMessageFormCheck.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — conferência da mensagem da nota
// antes de gravar (T-08, ESP-09, regras 1 a 3 e aceite 4). A tela e o simulador (`mocks/dev-api/handlers/
// noteMessagesDemo.ts`) usam esta mesma função, então recusam o mesmo com a mesma frase (critério geral 11):
//   - na criação, a pessoa escolhe um modelo ou "Em branco" (`BLANK_TEMPLATE`): sem escolha, recusa;
//   - título obrigatório e sem repetir na empresa (sem diferença de maiúscula ou acento; PF5-24);
//   - texto obrigatório, até 500 caracteres e só com variáveis da lista fechada (regra 2; PF5-21 e PF5-22);
//   - 29/12/2026 (front oficial): ligação sem Operação e ligação repetida são recusadas na linha; a data do texto novo
//     não pode ser no passado.
// Sem chamada à API (o simulador importa este arquivo).
// -----------------------------------------------------------------------------

import { duplicateLinkIndexes } from '@/utils/noteMessageLinks';
import { messageTextProblems, NOTE_MESSAGE_TEXT_MAX } from '@/utils/noteMessages';

import type { ModuleNoteMessages } from '@/@types/language/module-note-messages';

import type { NoteMessageEditable } from '@/pages/Fiscal/prototype/noteMessageService';

/** "Em branco" na escolha do modelo (07/12/2026): a mensagem nasce sem texto-base e sem modelo de origem. */
export const BLANK_TEMPLATE = 'blank';

export interface NoteMessageFormErrors {
  template?: string;
  title?: string;
  text?: string;
  textValidFrom?: string;
  /** Por linha de "Onde esta mensagem sai". */
  links?: Record<number, { operation?: string; ufs?: string }>;
}

export interface NoteMessageFormContext {
  /** Títulos das OUTRAS mensagens da empresa (para o título repetido). */
  otherTitles: readonly string[];
  /** AAAA-MM-DD */
  today: string;
  /** Na criação, o modelo escolhido ou `BLANK_TEMPLATE` (um dos dois é obrigatório). Ausente na edição. */
  creating?: { template_uuid: string | null };
}

/** Título comparável: sem acento, sem diferença de maiúscula e sem espaço repetido. */
export function normalizeMessageTitle(title: string | null | undefined): string {
  return String(title ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function noteMessageFormErrors(
  draft: NoteMessageEditable,
  ctx: NoteMessageFormContext,
  texts: ModuleNoteMessages['errors']
): NoteMessageFormErrors {
  const errors: NoteMessageFormErrors = {};
  if (ctx.creating && !ctx.creating.template_uuid) errors.template = texts.templateRequired;

  const title = normalizeMessageTitle(draft.title);
  if (!title) errors.title = texts.titleRequired;
  else if (ctx.otherTitles.some((other) => normalizeMessageTitle(other) === title)) errors.title = texts.titleDuplicate;

  const problems = messageTextProblems(draft.text);
  if (problems.required) errors.text = texts.textRequired;
  else if (problems.invalid_variables?.length)
    errors.text = texts.invalidVariables.replace('{names}', problems.invalid_variables.map((name) => `{${name}}`).join(', '));
  else if (problems.too_long) errors.text = texts.textTooLong.replace('{max}', String(NOTE_MESSAGE_TEXT_MAX));

  if (draft.text_valid_from && draft.text_valid_from < ctx.today) errors.textValidFrom = texts.pastTextDate;

  const links: NonNullable<NoteMessageFormErrors['links']> = {};
  draft.links.forEach((link, index) => {
    if (!link.operation_uuid) links[index] = { operation: texts.operationRequired };
  });
  for (const index of duplicateLinkIndexes(draft.links)) links[index] = { ...links[index], ufs: texts.linkDuplicated };
  if (Object.keys(links).length) errors.links = links;
  return errors;
}

export const hasNoteMessageFormErrors = (errors: NoteMessageFormErrors) => Object.keys(errors).length > 0;

/** Quantos campos estão com erro (contador da aba). */
export const countNoteMessageErrors = (errors: NoteMessageFormErrors): number =>
  [errors.template, errors.title, errors.text, errors.textValidFrom].filter(Boolean).length + Object.keys(errors.links ?? {}).length;

/** A primeira recusa, na ordem da tela (origem, título, texto, data, ligações). */
export function firstNoteMessageError(errors: NoteMessageFormErrors): string | null {
  const line = Object.values(errors.links ?? {})[0];
  return errors.template ?? errors.title ?? errors.text ?? errors.textValidFrom ?? line?.operation ?? line?.ufs ?? null;
}
