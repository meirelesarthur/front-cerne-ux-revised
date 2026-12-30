// src/pages/Fiscal/NfeEmitidas/prototype/NfeItemFiscalDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — "Ver detalhes fiscais" do item
// da NF-e (T-10, ESP-15 regras 3, 4 e 6): cada valor com a origem (C-01: da Operação e UF, do
// produto, do grupo, alterado), a classificação do produto e o ICMS desonerado do emissor. Quem pode (permissão
// própria "Alterar tributação na nota", `nfe_tax_edit`, desde 07/12/2026; antes `natop_edit`) altera um valor com motivo; o valor ganha "Alterado" com quem e quando, e "Restaurar"
// volta ao da ordem da tributação. A regra é a pura `fiscalValueOverride`, a mesma do simulador.
// 22/12/2026 (ajustes fiscais de 18 a 21/12, tela 16): alíquotas de PIS/COFINS com a origem "Do emissor"; CST da NF-e
// de devolução com "Da Operação de devolução"; bloco IBS/CBS do item (fonte "Parâmetro da Operação", "Parâmetro do
// CFOP", "Padrão da empresa") e as pendências do motor (`NfeItemIbsCbsSection.tsx`).
// 29/12/2026 (front oficial): entram a redução e o diferimento do ICMS, o motivo da desoneração e o FCP, cada um só no
// CST que o aceita; a exceção fiscal sai da nota; na regra de 2027, PIS/COFINS zerados com a origem "Reforma 2027".
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Input } from '@/components/Form/Input';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import { useLanguage } from '@/hooks/useLanguage';

import type { FiscalCodeEntry, FiscalCodeKind, FiscalScope } from '@/utils/fiscalCodeRules';
import {
  type FiscalOverrides,
  fiscalOverrideProblem,
  isRateField,
  type OverridableField,
  OVERRIDE_REASON_MAX,
  OVERRIDE_REASON_MIN,
  restoreFiscalValue,
} from '@/utils/fiscalValueOverride';
import type { TaxField, TaxValue } from '@/utils/taxPrecedence';

import { getMotDesIcmsOptions } from '@/constants/Fiscal/mot-des-icms-catalog';

import type { Option } from '@/@types/option';

import {
  codeText,
  taxValueText,
} from '@/pages/CadastrosBase/OperacoesFiscais/prototype/OperationDetailView';
import type {
  NfeAuthor,
  NfeResolvedIssuer,
  NfeResolvedItem,
  NfeResolvedValue,
} from '@/pages/Fiscal/prototype/nfeService';

import { NfeItemTaxationExtras } from './NfeItemIbsCbsSection';
import { percentText } from './nfeItemTaxation';
import { fill } from './nfeView';

const CODE_KIND: Record<OverridableField, FiscalCodeKind | null> = {
  cfop: 'cfop',
  icms_cst: 'cst_icms',
  icms_csosn: 'csosn',
  icms_rate: null,
  icms_reduction: null,
  icms_deferral: null,
  icms_exemption_reason: null,
  fcp_rate: null,
  pis_cst: 'cst_pis_cofins',
  cofins_cst: 'cst_pis_cofins',
  ipi_cst: 'cst_ipi',
};

/** As listas oficiais que a nota lê (C-02, fonte única). */
export const NFE_CATALOG_KINDS: readonly FiscalCodeKind[] = [
  'cfop',
  'cst_icms',
  'csosn',
  'cst_pis_cofins',
  'cst_ipi',
  'origem',
  'unidade_tributavel',
  'finalidade_nfe',
];

/** Valor fiscal por extenso (código com a descrição oficial, alíquota com "%"). */
export function fiscalValueText(
  field: OverridableField,
  value: TaxValue | undefined,
  entries: FiscalCodeEntry[],
  empty: string,
  icmsCst?: TaxValue
): string {
  if (field === 'icms_exemption_reason') {
    if (value === null || value === undefined || value === '') return empty;
    return (
      getMotDesIcmsOptions(icmsCst).find((option) => String(option.value) === String(value))
        ?.label ?? String(value)
    );
  }
  if (isRateField(field)) return percentText(value) || empty;
  if (field === 'cfop')
    return codeText(
      entries,
      'cfop',
      value === null || value === undefined ? null : String(value),
      empty
    );
  return taxValueText(field as TaxField, value, entries, empty);
}

/** A etiqueta de origem (C-01) de um valor do item. */
export function ResolvedOrigin({ value }: { value: NfeResolvedValue }) {
  if (value.origin === 'changed')
    return <ValueOrigin origin="changed" changedBy={value.override?.by ?? null} />;
  if (value.origin === 'operation')
    return <ValueOrigin origin="operation" uf={value.uf} changedBy={value.changed_by} />;
  if (value.origin === 'group') return <ValueOrigin origin="group" />;
  // 22/12/2026 (ajustes fiscais de 18 a 21/12): na NF-e de devolução, o CST vem da Operação de devolução.
  if (value.origin === 'return_operation') return <ValueOrigin origin="return_operation" uf={value.uf} />;
  return <ValueOrigin origin="product" />;
}

export interface NfeItemFiscalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  item: NfeResolvedItem | null;
  issuer: NfeResolvedIssuer | null;
  scope: FiscalScope | null;
  /** A nota ainda pode ser alterada (em digitação ou rejeitada, com permissão de editar). */
  editable: boolean;
  /** Pode alterar valor fiscal (D-02). */
  canChange: boolean;
  overrides: FiscalOverrides;
  onChange: (overrides: FiscalOverrides) => void;
  entries: FiscalCodeEntry[];
  entriesLoading: boolean;
  author: NfeAuthor;
}

export function NfeItemFiscalDialog({
  isOpen,
  onClose,
  item,
  issuer,
  scope,
  editable,
  canChange,
  overrides,
  onChange,
  entries,
  entriesLoading,
  author,
}: NfeItemFiscalDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.nfeEmission;
  const D = text.details;
  const O = text.override;
  const I = text.ibsCbs;
  const taxLabels = {
    ...languageGB.operationFiscal.taxFields,
    ...text.icmsFields,
  } as Record<string, string>;

  const [editing, setEditing] = useState<OverridableField | null>(null);
  const [value, setValue] = useState<TaxValue>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<{ value?: string; reason?: string }>({});

  useEffect(() => {
    if (!isOpen) setEditing(null);
  }, [isOpen]);

  if (!item) return null;

  const label = (field: OverridableField) =>
    field === 'cfop' ? text.fields.cfop : (taxLabels[field] ?? field);
  const values: NfeResolvedValue[] = [item.cfop, ...item.taxes];
  const current = editing ? values.find((v) => v.field === editing) : undefined;
  const icmsCst = item.taxes.find((tax) => tax.field === 'icms_cst')?.value ?? null;
  // Motivos de desoneração que o CST do item aceita.
  const exemptionOptions: Option[] = getMotDesIcmsOptions(icmsCst).map((option) => ({
    value: String(option.value),
    label: option.label,
  }));

  const startEdit = (field: OverridableField) => {
    const found = values.find((v) => v.field === field);
    setEditing(field);
    setValue(found?.value ?? null);
    setReason('');
    setError({});
  };

  const confirm = () => {
    if (!editing || !current) return;
    const problem = fiscalOverrideProblem({
      canChange,
      field: editing,
      resolved: current.resolved,
      value,
      reason,
      allowedValues: exemptionOptions.map((option) => option.value),
    });
    if (problem) {
      const message = fill(O.errors[problem], {
        min: OVERRIDE_REASON_MIN,
        max: OVERRIDE_REASON_MAX,
      });
      const onReason =
        problem === 'permission' ||
        problem === 'reason' ||
        problem === 'reasonMin' ||
        problem === 'reasonMax';
      setError(onReason ? { reason: message } : { value: message });
      return;
    }
    onChange({
      ...overrides,
      [editing]: {
        value,
        reason: reason.trim(),
        by: { name: author.name, at: new Date().toISOString() },
      },
    });
    setEditing(null);
  };

  const fieldRows = values.map((v) => ({
    key: v.field,
    cells: {
      field: label(v.field),
      value: fiscalValueText(v.field, v.value, entries, D.empty, icmsCst),
      origin: <ResolvedOrigin value={v} />,
      actions:
        editable && canChange ? (
          <Flex gap={3} justify="flex-end" wrap="wrap">
            <Button
              title={text.actions.change}
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => startEdit(v.field)}
            />
            {v.origin === 'changed' && (
              <Button
                title={text.actions.restore}
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => onChange(restoreFiscalValue(overrides, v.field))}
              />
            )}
          </Flex>
        ) : null,
    },
  }));

  const productRows = [
    { key: 'ncm', field: D.product.ncm, value: item.fiscal.ncm ?? D.empty },
    {
      key: 'origin',
      field: D.product.origin,
      value: codeText(entries, 'origem', item.fiscal.origin, D.empty),
    },
    {
      key: 'tax_unit',
      field: D.product.taxUnit,
      value: codeText(entries, 'unidade_tributavel', item.fiscal.tax_unit, D.empty),
    },
  ].map((row) => ({
    key: row.key,
    cells: {
      field: row.field,
      value: row.value,
      origin: <ValueOrigin origin="product" />,
      actions: null,
    },
  }));

  // 22/12/2026 (decisão do dono de 21/12): a alíquota de PIS/COFINS vem do emissor ("Do emissor"); só leitura na nota.
  const rates = item.pis_cofins_rates ?? null;
  const rateRows = rates
    ? [
        { key: 'pis_rate', field: I.pisRate, value: rates.pis },
        { key: 'cofins_rate', field: I.cofinsRate, value: rates.cofins },
      ].map((row) => ({
        key: row.key,
        cells: {
          field: row.field,
          value: row.value === null ? D.empty : percentText(row.value),
          origin:
            rates.origin === 'reform_2027' ? (
              <ValueOrigin origin="reform_2027" name={D.zeroedByReform} />
            ) : (
              <ValueOrigin origin="issuer" name={issuer?.name ?? null} />
            ),
          actions: null,
        },
      }))
    : [];

  const kind = editing ? CODE_KIND[editing] : null;

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={fill(D.title, { product: item.product_name })}
      size="lg"
    >
      <Stack gap={4}>
        <SimpleTable
          ariaLabel={fill(D.title, { product: item.product_name })}
          columns={[
            { key: 'field', header: D.columns.field, minWidth: '140px' },
            { key: 'value', header: D.columns.value, minWidth: '200px' },
            { key: 'origin', header: D.columns.origin, minWidth: '130px' },
            {
              key: 'actions',
              // Sem a permissão, o porquê fica na ajuda, no lugar do "Alterar" (alta fidelidade).
              header: editable && !canChange ? <HintIcon label={D.noPermission} /> : '',
              align: 'right',
            },
          ]}
          rows={[...fieldRows, ...rateRows, ...productRows]}
        />

        <NfeItemTaxationExtras ibs={item.ibs_cbs} pendencies={item.pendencies} itemKey={item.product_name} />

        <Flex gap={2} align="center" fontSize="sm">
          <Text fontWeight="medium">{D.icmsRelief}</Text>
          <HintIcon label={text.hints.icmsRelief} />
          <Text color="fg.muted">{issuer?.icms_relief ? D.icmsReliefYes : D.icmsReliefNo}</Text>
        </Flex>

        {editing && current && (
          <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" p={4}>
            <Stack gap={3}>
              <Text fontWeight="semibold">{fill(O.title, { field: label(editing) })}</Text>
              <Text fontSize="sm" color="fg.muted">
                {fill(O.current, {
                  value: fiscalValueText(editing, current.resolved, entries, D.empty, icmsCst),
                })}
              </Text>
              {editing === 'icms_exemption_reason' && exemptionOptions.length === 0 && (
                <Text fontSize="sm">
                  {fill(O.exemptionReasonNone, { cst: String(icmsCst ?? D.empty) })}
                </Text>
              )}
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
                {kind ? (
                  <FiscalCodeSelect
                    name={`override.${editing}`}
                    label={O.newValue}
                    kind={kind}
                    entries={entries}
                    context={
                      kind === 'cfop'
                        ? { direction: 'saida', scope }
                        : kind === 'cst_icms' || kind === 'csosn'
                          ? { regime: issuer?.regime ?? null }
                          : { direction: 'saida' }
                    }
                    value={value === null || value === undefined ? null : String(value)}
                    onChange={(code) => setValue(code)}
                    error={error.value}
                    isRequired
                    loading={entriesLoading}
                  />
                ) : editing === 'icms_exemption_reason' ? (
                  <Select
                    name={`override.${editing}`}
                    label={O.newValue}
                    placeholder={O.exemptionReasonPlaceholder}
                    isRequired
                    disablePortal
                    options={exemptionOptions}
                    isDisabled={exemptionOptions.length === 0}
                    value={exemptionOptions.find((o) => o.value === String(value ?? '')) ?? null}
                    onChange={(selected) => setValue((selected as Option | null)?.value ?? null)}
                    error={error.value}
                  />
                ) : (
                  <NumberInput
                    name={`override.${editing}`}
                    label={O.newValue}
                    isRequired
                    decimalPlaces={2}
                    value={
                      value === null || value === undefined || value === '' ? null : Number(value)
                    }
                    onValueChange={(next) => setValue(next)}
                    error={error.value}
                  />
                )}
                <Input
                  name="override.reason"
                  label={O.reasonLabel}
                  isRequired
                  placeholder={O.reasonPlaceholder}
                  maxLength={255}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  error={error.reason}
                />
              </SimpleGrid>
              <Flex gap={3} justify="flex-end">
                <Button
                  title={text.actions.cancel}
                  variant="secondary"
                  type="button"
                  onClick={() => setEditing(null)}
                />
                <Button title={O.confirm} type="button" onClick={confirm} />
              </Flex>
            </Stack>
          </Box>
        )}
      </Stack>
    </CustomDialog>
  );
}
