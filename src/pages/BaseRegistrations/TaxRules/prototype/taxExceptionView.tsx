// src/pages/BaseRegistrations/TaxRules/prototype/taxExceptionView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — leitura compartilhada da lista e
// do detalhe das EXCEÇÕES FISCAIS: etiqueta de situação, resumo de escopo, vigência e valores (código sempre com
// descrição; ESP-02, regra 2).
// -----------------------------------------------------------------------------

import { Stack, Text } from '@chakra-ui/react';

import { StatusTag } from '@/components/ui/StatusTag';

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import type { TaxExceptionOptions, TaxExceptionStatus } from '@/pages/Fiscal/prototype/taxExceptionService';
import { describeFiscalCode, type FiscalCodeEntry, fiscalCodeLabel } from '@/utils/fiscalCodeRules';
import { scopeGroups, type TaxExceptionScope } from '@/utils/taxExceptionScope';
import { TAX_FIELDS, type TaxField, type TaxValues } from '@/utils/taxPrecedence';

import type { ModuleTaxExceptions } from '@/@types/language/module-tax-exceptions';

import { TAX_FIELD_KIND } from './taxExceptionForm';

const STATUS_COLOR: Record<TaxExceptionStatus, string> = {
  active: 'green.600',
  scheduled: 'blue.600',
  ended: 'semanticNeutral.500',
  inactive: 'semanticNeutral.400',
};

export function ExceptionStatusTag({ status, label }: { status: TaxExceptionStatus; label: string }) {
  return <StatusTag size="sm" label={label} color={STATUS_COLOR[status]} />;
}

/** AAAA-MM-DD → DD/MM/AAAA. */
export const ymdToBr = (ymd: string | null | undefined) => (ymd ? ymd.split('-').reverse().join('/') : '');

/** "Desde 20/11/2026", "A partir de 01/01/2027" ou "01/02/2026 a 31/07/2026". */
export function validityText(validFrom: string, validUntil: string | null, today: string, text: ModuleTaxExceptions): string {
  if (validUntil) return text.summary.range.replace('{from}', ymdToBr(validFrom)).replace('{until}', ymdToBr(validUntil));
  return (validFrom > today ? text.summary.from : text.summary.since).replace('{date}', ymdToBr(validFrom));
}

export interface ScopeTexts {
  products: string;
  /** Grupos de produto (07/12/2026). */
  productGroups: string;
  productTypes: string;
  operations: string;
  ufs: string;
}

/** O escopo por extenso (vazio = todos). */
export function scopeTexts(
  scope: TaxExceptionScope,
  options: TaxExceptionOptions | undefined,
  text: ModuleTaxExceptions,
  typeLabels: Record<FiscalProductType, string>
): ScopeTexts {
  const groups = scopeGroups(scope);
  const noProductFilter = !scope.product_uuids.length && !scope.product_types.length && !groups.length;
  const productNames = scope.product_uuids.map((uuid) => options?.products.find((p) => p.uuid === uuid)?.name ?? uuid);
  const groupNames = groups.map((uuid) => options?.product_groups?.find((g) => g.uuid === uuid)?.name ?? uuid);
  const operationNames = scope.operation_uuids.map((uuid) => options?.operations.find((o) => o.uuid === uuid)?.name ?? uuid);
  return {
    products: productNames.length ? productNames.join(', ') : noProductFilter ? text.summary.allProducts : text.detail.none,
    productGroups: groupNames.length ? groupNames.join(', ') : noProductFilter ? text.summary.allProductGroups : text.detail.none,
    productTypes: scope.product_types.length
      ? scope.product_types.map((t) => typeLabels[t]).join(', ')
      : noProductFilter
        ? text.summary.allProductTypes
        : text.detail.none,
    operations: operationNames.length ? operationNames.join(', ') : text.summary.allOperations,
    ufs: scope.ufs.length ? [...scope.ufs].sort().join(', ') : text.summary.allUfs,
  };
}

/** Resumo de uma linha para a lista: produtos e tipos · Operações · UFs. */
export function scopeSummary(
  scope: TaxExceptionScope,
  options: TaxExceptionOptions | undefined,
  text: ModuleTaxExceptions,
  typeLabels: Record<FiscalProductType, string>
): string {
  const parts = scopeTexts(scope, options, text, typeLabels);
  const productCount = scope.product_uuids.length;
  const products =
    productCount > 2 ? countLabel(productCount, text.summary.productsOne, text.summary.productsMany) : parts.products;
  // Produtos, grupos e tipos somam: mostra só os que foram escolhidos (nenhum = "Todos os produtos").
  const chosen = [productCount ? products : null, scopeGroups(scope).length ? parts.productGroups : null, scope.product_types.length ? parts.productTypes : null].filter(
    (part): part is string => !!part
  );
  const productPart = chosen.length ? chosen.join(', ') : products;
  const operationCount = scope.operation_uuids.length;
  const operations =
    operationCount > 1 ? countLabel(operationCount, text.summary.operationsOne, text.summary.operationsMany) : parts.operations;
  return [productPart, operations, parts.ufs].join(' · ');
}

/** Um valor de tributação legível: código com descrição, ou a alíquota em %. */
export function taxValueText(field: TaxField, value: TaxValues[TaxField], entries: FiscalCodeEntry[], text: ModuleTaxExceptions): string {
  if (value === null || value === undefined || String(value).trim() === '') return text.detail.none;
  if (field === 'icms_rate') return text.detail.rateValue.replace('{rate}', Number(value).toLocaleString('pt-BR'));
  const found = describeFiscalCode(entries, TAX_FIELD_KIND[field], String(value));
  return found ? fiscalCodeLabel(found.entry) : String(value);
}

/** Os campos preenchidos, na ordem fixa. */
export const filledTaxFields = (values: TaxValues): TaxField[] =>
  TAX_FIELDS.filter((field) => values[field] !== null && values[field] !== undefined && String(values[field]).trim() !== '');

/** Valores da exceção em linhas ("CST do ICMS: 51 — Diferimento"). */
export function TaxValuesLines({ values, entries, text }: { values: TaxValues; entries: FiscalCodeEntry[]; text: ModuleTaxExceptions }) {
  const fields = filledTaxFields(values);
  if (!fields.length) return <Text color="fg.muted">{text.summary.noValues}</Text>;
  return (
    <Stack gap={0} minW={0}>
      {fields.map((field) => (
        <Text key={field} fontSize="sm" lineClamp="2">
          {`${text.detail.tax[field]}: ${taxValueText(field, values[field], entries, text)}`}
        </Text>
      ))}
    </Stack>
  );
}
