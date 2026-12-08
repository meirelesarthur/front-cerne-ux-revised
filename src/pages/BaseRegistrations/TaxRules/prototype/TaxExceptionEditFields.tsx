// src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionEditFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — campos da EXCEÇÃO FISCAL em
// edição (T-07 alternativa A, ESP-10): identificação, a quem se aplica (produtos, tipos, Operações, UFs; vazio =
// todos), tributação pelo seletor de código (C-02: CST do ICMS e alíquota no regime normal, CSOSN no Simples, PIS,
// COFINS e IPI com a direção das Operações) e vigência (início pelo diálogo de gravação na criação, PF5-30; fim
// opcional). Os itens afetados e o conflito ficam na tela (`TaxExceptionAffected`).
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { PercentInput } from '@/components/Form/PercentInput';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { FISCAL_PRODUCT_TYPES, type FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { TaxExceptionEditable, TaxExceptionOptions } from '@/pages/Fiscal/prototype/taxExceptionService';
import type { FiscalCodeEntry, FiscalDirection } from '@/utils/fiscalCodeRules';
import { scopeGroups, type TaxExceptionScope } from '@/utils/taxExceptionScope';
import type { TaxField, TaxValues } from '@/utils/taxPrecedence';

import type { Option } from '@/@types/option';
import type { ModuleTaxExceptions } from '@/@types/language/module-tax-exceptions';

import { isTaxCodeField, TAX_FIELD_KIND, taxCodeContext, type TaxExceptionFormErrors } from './taxExceptionForm';
import { ymdToBr } from './taxExceptionView';

const pick = (options: Option[], values: readonly string[]) => options.filter((o) => values.includes(String(o.value)));
const values = (selected: Option[] | null | undefined) => (selected ?? []).map((o) => String(o.value));

export interface TaxExceptionEditFieldsProps {
  draft: TaxExceptionEditable;
  onChange: (patch: Partial<TaxExceptionEditable>) => void;
  errors: TaxExceptionFormErrors;
  options: TaxExceptionOptions | undefined;
  optionsLoading?: boolean;
  entries: FiscalCodeEntry[];
  entriesLoading?: boolean;
  /** Campos de tributação que valem para o escopo atual. */
  fields: TaxField[];
  direction: FiscalDirection | null;
  /** Início gravado; `null` na criação (vem do diálogo). */
  validFrom: string | null;
  today: string;
  text: ModuleTaxExceptions;
  typeLabels: Record<FiscalProductType, string>;
  /** Itens afetados e conflito (montados pela tela). */
  affected: ReactNode;
  /** Só a parte de uma aba da ficha (07/12/2026); sem ela, tudo. */
  part?: TaxExceptionPart;
}

/** As abas de edição da ficha: Dados (identificação e vigência), A quem se aplica (com os itens afetados), Tributação. */
export type TaxExceptionPart = 'data' | 'scope' | 'taxation';

export function TaxExceptionEditFields({
  draft,
  onChange,
  errors,
  options,
  optionsLoading,
  entries,
  entriesLoading,
  fields,
  direction,
  validFrom,
  today,
  text,
  typeLabels,
  affected,
  part,
}: TaxExceptionEditFieldsProps) {
  const S = text.detail.sections;
  const F = text.detail.fields;
  const H = text.detail.hints;

  const productOptions: Option[] = (options?.products ?? []).map((p) => ({ value: p.uuid, label: p.name }));
  const groupOptions: Option[] = (options?.product_groups ?? []).map((g) => ({ value: g.uuid, label: g.name }));
  const typeOptions: Option[] = FISCAL_PRODUCT_TYPES.map((t) => ({ value: t, label: typeLabels[t] }));
  const operationOptions: Option[] = (options?.operations ?? []).map((o) => ({ value: o.uuid, label: o.name }));
  const ufOptions: Option[] = (options?.ufs ?? []).map((uf) => ({ value: uf, label: uf }));

  const setScope = (patch: Partial<TaxExceptionScope>) => onChange({ scope: { ...draft.scope, ...patch } });
  const setValue = (field: TaxField, value: string | number | null) => {
    const next: TaxValues = { ...draft.values };
    if (value === null || value === '') delete next[field];
    else next[field] = value;
    onChange({ values: next });
  };

  const codeField = (field: TaxField) => {
    if (!isTaxCodeField(field)) return null;
    return (
      <FiscalCodeSelect
        key={field}
        name={`values.${field}`}
        label={text.detail.tax[field]}
        kind={TAX_FIELD_KIND[field]}
        entries={entries}
        context={taxCodeContext(field, direction)}
        value={(draft.values[field] as string | null | undefined) ?? null}
        onChange={(code) => setValue(field, code)}
        error={errors[field]}
        loading={entriesLoading}
      />
    );
  };

  const taxationHint = direction ? H.taxation : `${H.taxation} ${H.pisCofinsIpi}`;

  const show = (wanted: TaxExceptionPart) => !part || part === wanted;

  return (
    <Stack gap={6}>
      {show('data') && (
      <FormSection title={S.general} hint={H.general}>
        <Stack gap={4}>
          <Input
            name="name"
            label={F.name}
            placeholder={text.detail.placeholders.name}
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            error={errors.name}
            isRequired
            maxLength={120}
          />
          <Textarea
            name="description"
            label={F.description}
            placeholder={text.detail.placeholders.description}
            value={draft.description ?? ''}
            onChange={(event) => onChange({ description: event.target.value || null })}
            rows={2}
            maxLength={300}
          />
          <ToggleRow label={F.enabled} hint={H.enabled} checked={draft.is_enabled} onChange={(checked) => onChange({ is_enabled: checked })} />
        </Stack>
      </FormSection>
      )}

      {show('scope') && (
      <FormSection title={S.scope} hint={H.scope}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Select
            name="scope.product_uuids"
            label={F.products}
            tooltip={H.products}
            placeholder={text.summary.allProducts}
            options={productOptions}
            multiple
            loading={optionsLoading}
            value={pick(productOptions, draft.scope.product_uuids)}
            onChange={(selected) => setScope({ product_uuids: values(selected as Option[] | null) })}
          />
          <Select
            name="scope.product_group_uuids"
            label={F.productGroups}
            tooltip={H.productGroups}
            placeholder={text.summary.allProductGroups}
            options={groupOptions}
            multiple
            loading={optionsLoading}
            value={pick(groupOptions, scopeGroups(draft.scope))}
            onChange={(selected) => setScope({ product_group_uuids: values(selected as Option[] | null) })}
          />
          <Select
            name="scope.product_types"
            label={F.productTypes}
            tooltip={H.productTypes}
            placeholder={text.summary.allProductTypes}
            options={typeOptions}
            multiple
            value={pick(typeOptions, draft.scope.product_types)}
            onChange={(selected) => setScope({ product_types: values(selected as Option[] | null) as FiscalProductType[] })}
          />
          <Select
            name="scope.operation_uuids"
            label={F.operations}
            tooltip={H.operations}
            placeholder={text.summary.allOperations}
            options={operationOptions}
            multiple
            loading={optionsLoading}
            value={pick(operationOptions, draft.scope.operation_uuids)}
            onChange={(selected) => setScope({ operation_uuids: values(selected as Option[] | null) })}
          />
          <Select
            name="scope.ufs"
            label={F.ufs}
            tooltip={H.ufs}
            placeholder={text.summary.allUfs}
            options={ufOptions}
            multiple
            loading={optionsLoading}
            value={pick(ufOptions, draft.scope.ufs)}
            onChange={(selected) => setScope({ ufs: values(selected as Option[] | null) })}
          />
        </SimpleGrid>
      </FormSection>
      )}

      {show('taxation') && (
      <FormSection title={S.taxation} hint={taxationHint}>
        <Stack gap={3}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            {fields.map((field) =>
              field === 'icms_rate' ? (
                <PercentInput
                  key={field}
                  name="values.icms_rate"
                  label={text.detail.tax.icms_rate}
                  maxValue={100}
                  value={(draft.values.icms_rate as number | null | undefined) ?? null}
                  onValueChange={(rate) => setValue('icms_rate', rate)}
                  onClear={() => setValue('icms_rate', null)}
                  error={errors.icms_rate}
                />
              ) : (
                codeField(field)
              )
            )}
          </SimpleGrid>
          {errors.values && (
            <Text fontSize="sm" color="fg.error" role="alert">
              {errors.values}
            </Text>
          )}
        </Stack>
      </FormSection>
      )}

      {show('data') && (
      <FormSection title={S.validity}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
          <DetailGrid
            columns={1}
            items={[{ label: F.validFrom, hint: H.validFrom, value: validFrom ? ymdToBr(validFrom) : text.detail.startsOnSave }]}
          />
          <Input
            name="valid_until"
            type="date"
            label={F.validUntil}
            tooltip={H.validUntil}
            value={draft.valid_until ?? ''}
            min={validFrom && validFrom > today ? validFrom : today}
            onChange={(event) => onChange({ valid_until: event.target.value || null })}
            error={errors.valid_until}
          />
        </SimpleGrid>
      </FormSection>
      )}

      {show('scope') && (
      <FormSection title={S.affected} hint={H.affected}>
        {affected}
      </FormSection>
      )}
    </Stack>
  );
}
