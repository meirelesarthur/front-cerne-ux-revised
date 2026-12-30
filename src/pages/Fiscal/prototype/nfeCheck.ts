// src/pages/Fiscal/prototype/nfeCheck.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar) — monta a entrada da pré-validação (C-06; `nfePreValidation`)
// a partir da nota resolvida. Fonte única: a tela (com os textos do idioma escolhido) e o simulador (com os de
// PT-BR) usam este mesmo montador, então a tela aponta antes o que a transmissão recusaria, com a mesma frase.
// -----------------------------------------------------------------------------

import type { ModuleNfeEmission } from '@/@types/language/module-nfe-emission';

import {
  apportionmentProblem,
  type ApportionmentProblemTexts,
  checkApportionment,
} from '@/utils/apportionmentRules';
import type { FiscalScope } from '@/utils/fiscalCodeRules';
import { installmentsTarget } from '@/utils/nfePayable';
import {
  type NfeIssue,
  type NfeIssueTexts,
  type NfeIssueValueTexts,
  nfeIssueMessage,
  nfePreValidation,
  type NfePreValidationInput,
} from '@/utils/nfePreValidation';
import type { ProductFiscalField } from '@/utils/productFiscalCompleteness';
import type { TaxField } from '@/utils/taxPrecedence';

import type { NfeResolved } from './nfeService';

/** O total que vira título: o total a receber quando ele difere do total da nota (29/12/2026, front oficial). */
export const receivableTotal = (totals: NfeResolved['totals']): number =>
  installmentsTarget(totals.total, totals.payable);

export interface NfeCheckLabels {
  productField: Record<ProductFiscalField, string> | Partial<Record<string, string>>;
  taxField: Record<TaxField, string> | Partial<Record<string, string>>;
  apportionment: ApportionmentProblemTexts;
}

/** A entrada da pré-validação da nota resolvida (o rateio é conferido de novo com os textos de quem chama). */
export function nfeCheckInput(
  resolved: NfeResolved,
  labels: NfeCheckLabels
): NfePreValidationInput {
  const series = resolved.issuer?.series ?? null;
  const lines = resolved.financial.apportionment.map((row) => ({
    category: row.category
      ? { uuid: row.category.uuid, name: row.category.name, classification: null }
      : null,
    cost_center: row.center ? { uuid: row.center.uuid, name: row.center.name } : null,
    value: row.value,
    percent: row.percent,
  }));
  // Decisão do dono, 07/12/2026: a linha sem categoria financeira é aviso (não impede a emissão). O resto do rateio é
  // conferido como se a categoria estivesse escolhida (um marcador por linha, para não acusar linha repetida).
  const total = receivableTotal(resolved.totals);
  const firstCheck = resolved.financial.generates ? checkApportionment(lines, total) : null;
  const missingCategory = lines.some((line) => !line.category);
  const categoryWarning =
    firstCheck && missingCategory
      ? labels.apportionment.category.replace('{row}', String(lines.findIndex((line) => !line.category) + 1))
      : null;
  const apportionment = firstCheck
    ? apportionmentProblem(
        missingCategory
          ? checkApportionment(
              lines.map((line, index) =>
                line.category ? line : { ...line, category: { uuid: `sem-categoria-${index}`, name: '', classification: null } }
              ),
              total
            )
          : firstCheck,
        labels.apportionment
      )
    : null;
  return {
    today: resolved.on,
    complementary: !!resolved.complement,
    issuer: resolved.issuer
      ? {
          uuid: resolved.issuer.uuid,
          name: resolved.issuer.name,
          certificate_valid_until: resolved.issuer.certificate_valid_until,
          has_series: series !== null,
        }
      : null,
    operation: resolved.operation
      ? {
          uuid: resolved.operation.uuid,
          name: resolved.operation.name,
          is_enabled: resolved.operation.is_enabled,
          unsupported: resolved.operation.unsupported,
          requires: resolved.operation.requires,
        }
      : null,
    links: resolved.links,
    recipient: resolved.recipient
      ? {
          name: resolved.recipient.name,
          document: resolved.recipient.document,
          foreign: resolved.recipient.foreign,
          contributor: resolved.recipient.contributor,
          state_registration: resolved.recipient.state_registration,
          email: resolved.recipient.email,
        }
      : null,
    scope: resolved.scope,
    operation_cfop: resolved.operation_cfop,
    items: resolved.items.map((item) => ({
      key: item.key,
      position: item.position,
      product_uuid: item.product_uuid,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      accepted: item.accepted,
      issues_invoice: item.issues_invoice,
      fiscal_missing: item.fiscal_missing_fields.map(
        (field) => labels.productField[field] ?? field
      ),
      fiscal_missing_fields: item.fiscal_missing_fields,
      cfop: item.cfop.value ? String(item.cfop.value) : null,
      tax_missing: item.tax_missing_fields.map((field) => labels.taxField[field] ?? field),
      tax_missing_fields: item.tax_missing_fields,
      message_length: item.message_length,
      message_over_limit: item.message_over_limit,
    })),
    financial: {
      generates: resolved.financial.generates,
      total: receivableTotal(resolved.totals),
      installments: resolved.financial.installments,
      apportionment_problem: apportionment,
      apportionment_category_warning: categoryWarning,
    },
  };
}

/** Pendências da nota resolvida. */
export function nfeCheck(resolved: NfeResolved, labels: NfeCheckLabels): NfeIssue[] {
  return nfePreValidation(nfeCheckInput(resolved, labels));
}

const brMoney = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const brDate = (ymd: string) => {
  const [y, m, d] = ymd.split('-');
  return y && m && d ? `${d}/${m}/${y}` : ymd;
};

/** Textos das marcas das frases (destino, cenário indisponível, data e dinheiro). */
export function nfeIssueValues(
  text: Pick<ModuleNfeEmission, 'scope' | 'unsupported'>,
  format: { date?: (ymd: string) => string; money?: (value: number) => string } = {}
): NfeIssueValueTexts {
  return {
    scope: text.scope as Record<FiscalScope, string>,
    unsupported: text.unsupported,
    date: format.date ?? brDate,
    money: format.money ?? brMoney,
  };
}

/** A frase de uma pendência no idioma da tela. */
export function nfeIssueText(
  issue: Pick<NfeIssue, 'code' | 'params'>,
  text: ModuleNfeEmission
): string {
  return nfeIssueMessage(issue, text.issues as NfeIssueTexts, nfeIssueValues(text));
}
