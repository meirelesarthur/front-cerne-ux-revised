// src/pages/BaseRegistrations/AdditionalInfo/prototype/noteMessageFormCheck.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — conferência da mensagem da nota
// antes de gravar (T-08, ESP-09, regras 1 a 3 e aceite 4). A tela e o simulador (`mocks/dev-api/handlers/
// noteMessagesDemo.ts`) usam esta mesma função, então recusam o mesmo com a mesma frase (critério geral 11):
//   - na criação, a pessoa escolhe um modelo ou "Em branco" (`BLANK_TEMPLATE`; decisão do dono de 07/12/2026, que
//     substitui a PF5-23 "sempre parte de modelo"): sem escolha, recusa;
//   - título obrigatório e sem repetir na empresa (sem diferença de maiúscula ou acento; PF5-24);
//   - texto obrigatório, até 500 caracteres e só com variáveis da lista fechada (regra 2; PF5-21 e PF5-22);
//   - escopo por fazenda ou emissor pede a fazenda ou o emissor; o emissor tem de ser da UF da mensagem (PF5-25).
// Sem chamada à API (o simulador importa este arquivo).
// -----------------------------------------------------------------------------

import { messageTextProblems, NOTE_MESSAGE_TEXT_MAX } from '@/utils/noteMessages';

import type { ModuleNoteMessages } from '@/@types/language/module-note-messages';

import type { NoteMessageEditable } from '@/pages/Fiscal/prototype/noteMessageService';

/** "Em branco" na escolha do modelo (07/12/2026): a mensagem nasce sem texto-base e sem modelo de origem. */
export const BLANK_TEMPLATE = 'blank';

export interface NoteMessageFormErrors {
  template?: string;
  title?: string;
  text?: string;
  scope?: string;
}

export interface NoteMessageFormContext {
  /** Títulos das OUTRAS mensagens da empresa (para o título repetido). */
  otherTitles: readonly string[];
  /** UF do emissor (para o escopo por emissor); `null` quando não conhece. */
  issuerUf: (uuid: string) => string | null;
  /** Na criação, o modelo escolhido ou `BLANK_TEMPLATE` (um dos dois é obrigatório). Ausente na edição. */
  creating?: { template_uuid: string | null };
}

/** Título comparável: sem acento, sem diferença de maiúscula e sem espaço repetido. */
export function normalizeMessageTitle(title: string | null | undefined): string {
  return String(title ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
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

  if (draft.scope_kind === 'fazenda' && !draft.scope_uuid) errors.scope = texts.farmRequired;
  if (draft.scope_kind === 'emissor') {
    if (!draft.scope_uuid) errors.scope = texts.issuerRequired;
    else {
      const issuerUf = ctx.issuerUf(draft.scope_uuid);
      if (draft.uf && issuerUf && issuerUf !== draft.uf) {
        errors.scope = texts.issuerUf.replace('{issuerUf}', issuerUf).replace('{uf}', draft.uf);
      }
    }
  }
  return errors;
}

export const hasNoteMessageFormErrors = (errors: NoteMessageFormErrors) => Object.keys(errors).length > 0;

/** A primeira recusa, na ordem da tela (modelo, título, texto, escopo). */
export function firstNoteMessageError(errors: NoteMessageFormErrors): string | null {
  return errors.template ?? errors.title ?? errors.text ?? errors.scope ?? null;
}
