// src/pages/BaseRegistrations/TaxReform/recipients/recipientsConfig.ts
// Fatia 05-I — tela 5120 (OBFI5120), "Classificação do destinatário". Decisão do dono 19/12 ("A"; Silvio, reunião de
// 19/12, 0:47:22–0:49:14): Id | Descrição | Contribuinte? | Produtor? | Simples Nacional? | Cooperativa? |
// Decl. créd. presum.?. Recurso `recipients` (FORMATO-05, 6.4): `code` (smallint, único; vazio = o servidor usa maior +
// 1), `description` (máx. 100) e cinco Sim/Não, padrão Não. A combinação das cinco marcas NÃO repete na empresa, nem
// contra linha inativa — a API recusa com 422 `tax_reform.duplicate_recipient_combination` no primeiro marcador ligado
// (ordem is_taxpayer, is_rural_producer, is_simples_national, is_cooperative, declares_presumed_credit; nenhum →
// is_taxpayer), e a mensagem aparece nesse campo. Nenhuma das cinco entra no cálculo (6.6) e a lei não as define.
import type { ModuleTaxReformRecipients } from '@/@types/language/module-tax-reform';
import type { TaxReformRow } from '@/@types/v2/TaxReform';

import type { TaxReformResourceConfig } from '../shared/taxReformFields';

/**
 * Códigos do PADRÃO presos ao motor (`IbsCbsResolutionLevels`): não se renumeram nem se inativam (CONTRATO-05, 3.7 e
 * 6.2). A recusa de verdade é do servidor (`tax_reform.protected_row`); a tela só esconde o botão.
 */
// Decisão do dono 19/12 ("A"): 1, 3 e 6 (a 6 é Simples Nacional; a 8, Cooperativa, existe e não é protegida).
export const PROTECTED_RECIPIENT_CODES: readonly number[] = [1, 3, 6];

/** As cinco marcas, na ordem da tela e da regra do 422 de combinação repetida. */
export const RECIPIENT_FLAGS = [
  'is_taxpayer',
  'is_rural_producer',
  'is_simples_national',
  'is_cooperative',
  'declares_presumed_credit',
] as const;

export type RecipientFlag = (typeof RECIPIENT_FLAGS)[number];

/**
 * Campo onde a API põe a recusa de combinação repetida: o primeiro marcador ligado; nenhum → `is_taxpayer`.
 * @param {object} values marcas da linha
 * @return {string} o campo
 */
export function duplicateCombinationField(
  values: Partial<Record<RecipientFlag, unknown>>
): RecipientFlag {
  return RECIPIENT_FLAGS.find((flag) => values[flag] === true) ?? 'is_taxpayer';
}

/**
 * A linha é uma das classificações protegidas do padrão?
 * Só vale para linha que VEIO do padrão (`row_state` diferente de `created` e `standard_uuid` presente): uma linha
 * criada pela empresa nunca é protegida, mesmo com número parecido. Na dúvida (sem `standard_uuid`) devolve `false`,
 * ou seja, não esconde nada: o servidor continua recusando.
 * @param {TaxReformRow} row linha devolvida pela API
 * @return {boolean} verdadeiro quando é a 1, a 3 ou a 6 do padrão
 */
export function isStandardProtectedRecipient(row: TaxReformRow): boolean {
  if (row.row_state === 'created') return false;
  if (!row.standard_uuid) return false;
  const code = typeof row.code === 'number' ? row.code : Number(String(row.code ?? '').trim());
  return Number.isInteger(code) && PROTECTED_RECIPIENT_CODES.includes(code);
}

/**
 * Esconde só a INATIVAÇÃO: linha protegida que já está inativa ou em edição continua podendo ser ativada.
 * @param {TaxReformRow} row linha devolvida pela API
 * @return {boolean} verdadeiro quando o botão de situação não deve aparecer
 */
export function hideRecipientStatusToggle(row: TaxReformRow): boolean {
  return isStandardProtectedRecipient(row) && row.status === 'active';
}

export function buildRecipientsConfig(t: ModuleTaxReformRecipients): TaxReformResourceConfig {
  const flag = (name: RecipientFlag) => ({
    name,
    label: t.fields[name],
    kind: 'bool' as const,
    align: 'center' as const,
    // Refino de 22/12/2026 (R3): Sim/Não cabem em 72px; o rótulo do cabeçalho quebra em duas linhas.
    minWidth: '72px',
  });

  return {
    resource: 'recipients',
    tableName: t.tableName,
    defaultOrder: 'code',
    fallbackUnused: [...RECIPIENT_FLAGS],
    fallbackLaw: [],
    rowLabel: (row) => `${String(row.code ?? '')} - ${String(row.description ?? '')}`.trim(),
    fields: [
      {
        name: 'code',
        label: t.fields.code,
        kind: 'integer',
        key: true,
        generated: true,
        maxLength: 5,
        align: 'right',
        minWidth: '56px',
        hint: t.codeHint,
      },
      {
        name: 'description',
        label: t.fields.description,
        kind: 'text',
        required: true,
        maxLength: 100,
        // Refino de 22/12/2026 (R3): 240px (o texto mais longo quebra em duas linhas) para caber mais colunas em 1280px.
        minWidth: '240px',
        wide: true,
      },
      ...RECIPIENT_FLAGS.map(flag),
    ],
  };
}
