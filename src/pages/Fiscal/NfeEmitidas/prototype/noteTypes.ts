// src/pages/Fiscal/NfeEmitidas/prototype/noteTypes.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial) — regra PURA do tipo de nota de débito ou de crédito. O tipo vem da
// Operação e pode ser trocado na nota: débito só na finalidade 6, crédito só na 5; nas outras o campo nem aparece. A
// escolha da pessoa nunca é sobrescrita pela leitura da Operação.
// -----------------------------------------------------------------------------

import { nfeTypeCreditOptions, nfeTypeDebtOptions } from '@/constants/Fiscal/nfe-fiscal-catalogs';

/** Finalidades da nota de crédito e de débito (tabela oficial da NF-e). */
export const NFE_FINALITY_CREDIT = '5';
export const NFE_FINALITY_DEBIT = '6';

export type NoteTypeKind = 'debit' | 'credit';

/** Qual tipo a finalidade pede; `null` nas finalidades sem tipo. */
export function noteTypeKind(finality: string | null | undefined): NoteTypeKind | null {
  if (finality === NFE_FINALITY_DEBIT) return 'debit';
  if (finality === NFE_FINALITY_CREDIT) return 'credit';
  return null;
}

/** Opções oficiais do tipo (01 a 08 no débito, 01 a 05 no crédito). */
export function noteTypeOptions(kind: NoteTypeKind) {
  return kind === 'debit' ? nfeTypeDebtOptions : nfeTypeCreditOptions;
}

/** Valor que a Operação traz, só se for uma opção oficial; código fora da lista não é imposto à nota. */
export function operationNoteType(
  kind: NoteTypeKind,
  operationValue: string | null | undefined
): string | null {
  const value = operationValue?.trim() ?? '';
  return noteTypeOptions(kind).some((option) => option.value === value) ? value : null;
}

/**
 * O que o campo passa a valer quando a Operação muda: preenche o vazio e acompanha a Operação enquanto o campo ainda é
 * o que ela mesma pôs; a escolha da pessoa fica como está. `undefined` = não mexer.
 */
export function nextNoteTypeValue(
  current: string | null | undefined,
  appliedFromOperation: string | null,
  operationValue: string | null
): string | null | undefined {
  const isEmpty = !current || current.trim() === '';
  const stillFromOperation = appliedFromOperation !== null && current === appliedFromOperation;
  if (!isEmpty && !stillFromOperation) return undefined;
  if ((current ?? null) === operationValue || (isEmpty && operationValue === null))
    return undefined;
  return operationValue;
}
