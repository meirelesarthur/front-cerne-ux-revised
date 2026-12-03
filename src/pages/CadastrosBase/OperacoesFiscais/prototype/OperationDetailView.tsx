// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationDetailView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — leitura compartilhada do
// detalhe da Operação (T-06): código sempre com a descrição oficial (ESP-02, regra 2), datas, etiqueta de
// situação, link para outro cadastro, rótulos do histórico e da comparação com o modelo, e as recusas do servidor
// por campo (as chaves `uf_rules.{UF}.{campo}` da API viram as chaves dos campos visíveis, `tax.{UF}.{campo}`).
// -----------------------------------------------------------------------------

import { Text } from '@chakra-ui/react';
import { isAxiosError } from 'axios';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

import { StatusTag } from '@/components/ui/StatusTag';

import { describeFiscalCode, type FiscalCodeEntry, type FiscalCodeKind, fiscalCodeLabel } from '@/utils/fiscalCodeRules';
import { TAX_FIELDS, type TaxField, type TaxValue } from '@/utils/taxPrecedence';

import type { ModuleOperationFiscal } from '@/@types/language/module-operation-fiscal';

import { TAX_CODE_KIND } from './operationFiscalForm';

/** AAAA-MM-DD → DD/MM/AAAA. */
export const ymdToBr = (ymd: string | null | undefined) => (ymd ? ymd.slice(0, 10).split('-').reverse().join('/') : '');

/** Data (AAAA-MM-DD) ou data e hora ISO → DD/MM/AAAA (a data pura não passa pelo fuso). */
export const isoToBr = (at: string | null | undefined) => {
  if (!at) return '';
  return /^\d{4}-\d{2}-\d{2}$/.test(at) ? ymdToBr(at) : format(new Date(at), 'dd/MM/yyyy');
};

const filled = (value: unknown) => value !== null && value !== undefined && String(value).trim() !== '';

/** "5101 — Venda de produção do estabelecimento"; código fora da lista continua legível; vazio = `empty`. */
export function codeText(entries: FiscalCodeEntry[], kind: FiscalCodeKind, code: string | null | undefined, empty: string): string {
  if (!filled(code)) return empty;
  const found = describeFiscalCode(entries, kind, String(code));
  return found ? fiscalCodeLabel(found.entry) : String(code);
}

/** Valor de um campo da tributação por extenso (alíquota com "%"). */
export function taxValueText(field: TaxField, value: TaxValue | undefined, entries: FiscalCodeEntry[], empty: string): string {
  if (!filled(value)) return empty;
  if (field === 'icms_rate') return `${String(value).replace('.', ',')}%`;
  return codeText(entries, TAX_CODE_KIND[field], String(value), empty);
}

export function OperationStatusTag({ enabled, text }: { enabled: boolean; text: ModuleOperationFiscal }) {
  return <StatusTag size="sm" label={enabled ? text.status.active : text.status.inactive} color={enabled ? 'green.600' : 'semanticNeutral.400'} />;
}

/** Nome de outro cadastro como link para ele (mesmo visual de `OperationLink`). */
export function RecordLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to}>
      <Text as="span" color="primaryMain" textDecoration="underline">
        {label}
      </Text>
    </Link>
  );
}

/** Rótulo de um campo da Operação no histórico e na comparação (`cfop_inside`, `icms_cst` com UF...). */
export function operationFieldLabel(field: string, uf: string | null, text: ModuleOperationFiscal): string {
  if (uf && (TAX_FIELDS as readonly string[]).includes(field)) {
    return text.historyFields.taxField.replace('{uf}', uf).replace('{field}', text.taxFields[field as TaxField]);
  }
  const base = text.historyFields[field as keyof ModuleOperationFiscal['historyFields']];
  if (base) return base;
  return (text.taxFields as Record<string, string>)[field] ?? field;
}

/** Rótulos do histórico (C-04): campos da Operação e os moldes por UF (`tax.{UF}.{campo}`, `uf_rule.{UF}`). */
export function operationHistoryLabels(ufs: readonly string[], text: ModuleOperationFiscal): Record<string, string> {
  const { taxField, ufRule, ...base } = text.historyFields;
  const labels: Record<string, string> = { ...base };
  for (const uf of ufs) {
    labels[`uf_rule.${uf}`] = ufRule.replace('{uf}', uf);
    for (const field of TAX_FIELDS) labels[`tax.${uf}.${field}`] = taxField.replace('{uf}', uf).replace('{field}', text.taxFields[field]);
  }
  return labels;
}

/** Recusas do servidor por campo, nas chaves dos campos da tela (primeira frase de cada campo). */
export function serverFieldErrors(error: unknown): Record<string, string> {
  const raw = isAxiosError(error) ? (error.response?.data as { errors?: unknown } | undefined)?.errors : undefined;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [key, messages] of Object.entries(raw as Record<string, unknown>)) {
    const message = Array.isArray(messages) ? messages.find((m): m is string => typeof m === 'string') : typeof messages === 'string' ? messages : null;
    if (!message) continue;
    const ruleKey = /^uf_rules\.([A-Za-z]{2})\.(.+)$/.exec(key);
    out[ruleKey ? `tax.${ruleKey[1].toUpperCase()}.${ruleKey[2]}` : key] = message;
  }
  return out;
}
