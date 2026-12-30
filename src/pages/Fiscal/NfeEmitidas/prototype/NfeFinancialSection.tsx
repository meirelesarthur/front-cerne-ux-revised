// src/pages/Fiscal/NfeEmitidas/prototype/NfeFinancialSection.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — o financeiro da NF-e (T-10,
// ESP-15 regra 7; ESP-30 aceite 1): "Gerar financeiro" segue a Operação, com a origem (C-01); mudar só com
// permissão (`nfe_tax_edit`, "Alterar tributação na nota", desde 07/12/2026; antes `natop_edit`) e motivo, pela regra pura `nfeFinancialEffect`. Quando gera,
// as parcelas e o rateio da receita (C-18, `CostApportionment`, categorias de receita e centros da fazenda do emissor)
// que vão para o título a receber na autorização. Na nota autorizada, o título que nasceu dela.
// 29/12/2026 (front oficial): parcelas e rateio fecham o TOTAL A RECEBER, que passa do total da nota quando a regra do
// ano soma IBS/CBS; "Redistribuir parcelas" aparece quando a soma não fecha; a nota que veio de uma origem que já gerou
// financeiro fica sem financeiro e travada.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { Textarea } from '@/components/Form/Textarea';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { CostApportionment } from '@/components/ui/CostApportionment';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';

import type { ApportionmentCategory, ApportionmentLine } from '@/utils/apportionmentRules';
import { OVERRIDE_REASON_MAX, OVERRIDE_REASON_MIN } from '@/utils/fiscalValueOverride';
import { financialOverrideProblem, type NfeInstallment } from '@/utils/nfeFinancialEffect';
import {
  installmentsSumMatches,
  payableDiffers,
  redistributeInstallments,
} from '@/utils/nfePayable';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  listApportionmentCategories,
  listApportionmentCenters,
  managementQueryKey,
} from '@/pages/Fiscal/prototype/managementStructureService';
import { receivableTotal } from '@/pages/Fiscal/prototype/nfeCheck';
import type {
  NfeAuthor,
  NfeDetail,
  NfeDraft,
  NfeResolved,
} from '@/pages/Fiscal/prototype/nfeService';

import { dateBr, fill, money } from './nfeView';

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

const addDaysYmd = (ymd: string, days: number) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

export interface NfeFinancialSectionProps {
  resolved: NfeResolved;
  draft: NfeDraft;
  editable: boolean;
  /** Pode mudar "Gerar financeiro" (D-02). */
  canChange: boolean;
  onChange: (financial: NfeDraft['financial']) => void;
  author: NfeAuthor;
  /** Nota autorizada ou cancelada: o título que nasceu dela. */
  receivable?: NfeDetail['receivable'];
  frozen?: boolean;
}

export function NfeFinancialSection({
  resolved,
  draft,
  editable,
  canChange,
  onChange,
  author,
  receivable,
  frozen,
}: NfeFinancialSectionProps) {
  const { languageGB } = useLanguage();
  const { activeFarmUuid } = useAuth();
  const text = languageGB.nfeEmission;
  const R = text.financial;
  const F = text.fields;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();

  const financial = resolved.financial;
  // O que vira título: o total a receber (igual ao total da nota enquanto a regra do ano não soma IBS/CBS).
  const total = receivableTotal(resolved.totals);
  const differs = payableDiffers(resolved.totals.total, resolved.totals.payable);
  const sourceKind = draft.source?.kind ?? null;
  const lockedBySource = financial.origin === 'source';
  const farm = resolved.issuer?.farm_uuid ?? activeFarmUuid ?? '';

  const categoriesQuery = useQuery({
    queryKey: [managementQueryKey.categoryOptions, 'income'],
    queryFn: () => listApportionmentCategories('income'),
    enabled: financial.generates,
    refetchOnWindowFocus: false,
  });
  const centersQuery = useQuery({
    queryKey: [managementQueryKey.centerOptions, farm],
    queryFn: () => listApportionmentCenters(farm),
    enabled: financial.generates && !!farm,
    refetchOnWindowFocus: false,
  });
  const categories = categoriesQuery.data ?? [];
  const centers = (centersQuery.data ?? []).map((c) => ({ uuid: c.uuid, name: c.name }));

  const setFinancial = (patch: Partial<NfeDraft['financial']>) =>
    onChange({ ...draft.financial, ...patch });

  // ---- "Gerar financeiro" ----
  const next = !financial.generates;
  const openChange = () => {
    setReason('');
    setReasonError(undefined);
    setDialogOpen(true);
  };
  const confirmChange = () => {
    const problem = financialOverrideProblem({
      canChange,
      operationGenerates: financial.operation_generates,
      current: financial.generates,
      value: next,
      reason,
    });
    if (problem === 'permission' || problem === 'reason') {
      setReasonError(R.errors[problem]);
      return;
    }
    if (problem === 'reasonMin' || problem === 'reasonMax') {
      setReasonError(
        fill(text.override.errors[problem], { min: OVERRIDE_REASON_MIN, max: OVERRIDE_REASON_MAX })
      );
      return;
    }
    const override =
      next === financial.operation_generates
        ? null
        : {
            value: next,
            reason: reason.trim(),
            by: { name: author.name, at: new Date().toISOString() },
          };
    setFinancial({ override, installments: null, apportionment: null });
    setDialogOpen(false);
  };

  // ---- parcelas ----
  const installments = financial.installments;
  const sum = round2(installments.reduce((acc, i) => acc + (Number(i.value) || 0), 0));
  const balanced = installmentsSumMatches(sum, installments.length, total);
  const setInstallments = (list: NfeInstallment[]) => setFinancial({ installments: list });
  const lastDue = installments[installments.length - 1]?.due_date ?? resolved.on;

  // ---- rateio ----
  const lines: ApportionmentLine[] = financial.apportionment.map((row) => {
    const category: ApportionmentCategory | null = row.category
      ? (categories.find((c) => c.uuid === row.category?.uuid) ?? {
          uuid: row.category.uuid,
          name: row.category.name,
          classification: null,
          account: null,
        })
      : null;
    return {
      category,
      cost_center: row.center,
      value: row.value,
      percent: row.percent,
      origin: row.origin,
    };
  });

  const generatesValue = (
    <Flex gap={2} align="center" wrap="wrap">
      <Text as="span">{financial.generates ? R.yes : R.no}</Text>
      {financial.origin === 'changed' ? (
        <ValueOrigin origin="changed" changedBy={financial.override?.by ?? null} />
      ) : (
        !lockedBySource && <ValueOrigin origin="operation" />
      )}
      {lockedBySource && <Text as="span">{text.source.lockedByOrigin}</Text>}
      {editable && canChange && !lockedBySource && (
        <Button
          title={text.actions.change}
          variant="ghost"
          size="sm"
          type="button"
          onClick={openChange}
        />
      )}
      {editable && !canChange && !lockedBySource && <HintIcon label={R.noPermission} />}
    </Flex>
  );

  const receivableText = (() => {
    if (!frozen) return null;
    if (!receivable) return R.noReceivableRead;
    if (receivable.cancelled) return R.receivableCancelled;
    return fill(countLabel(receivable.installments.length, R.receivableOne, R.receivableMany), {
      total: money(receivable.total),
    });
  })();

  return (
    <Stack gap={4}>
      {lockedBySource && sourceKind && (
        <BlockNotice mt={0} reason={text.source.financialLocked[sourceKind]} />
      )}
      <DetailGrid
        columns={{ base: 1, md: 2 }}
        items={[
          {
            itemKey: 'generates',
            label: F.generatesFinancial,
            hint: text.hints.financial,
            value: generatesValue,
          },
          {
            itemKey: 'effects',
            label: text.sections.financial,
            value: (
              <Stack gap={0}>
                <Text as="span">{financial.generates ? R.createsReceivable : R.noReceivable}</Text>
                {/* Remessa para armazém geral ou parceria rural: estoque com terceiro, sem baixar o patrimônio (presunção 3). */}
                <Text as="span">
                  {!resolved.operation?.moves_stock
                    ? R.noStock
                    : resolved.operation.stock_with_third_party
                      ? R.stockWithThirdParty
                      : R.stock}
                </Text>
              </Stack>
            ),
          },
          ...(financial.generates && differs
            ? [
                {
                  itemKey: 'noteTotal',
                  label: text.payable.noteTotal,
                  value: money(resolved.totals.total),
                },
                {
                  itemKey: 'payable',
                  label: text.payable.total,
                  hint: text.payable.hint,
                  value: (
                    <Text as="span" fontWeight="semibold">
                      {money(resolved.totals.payable)}
                    </Text>
                  ),
                },
              ]
            : []),
        ]}
      />

      {receivableText && (
        <Text fontSize="md" fontWeight="medium">
          {receivableText}
        </Text>
      )}

      {financial.generates && (
        <Box id="nfe-field-installments">
          <Flex align="center" gap={2} mb={2}>
            <Text fontWeight="semibold">{F.installments}</Text>
            <HintIcon label={text.hints.installments} />
          </Flex>
          {editable ? (
            <Stack gap={3}>
              {installments.map((installment, index) => (
                <Flex key={`inst-${index}`} gap={3} align="flex-end" wrap="wrap">
                  <Box flex="1" minW="160px">
                    <Input
                      name={`installments.${index}.due_date`}
                      type="date"
                      label={`${F.dueDate} ${index + 1}`}
                      isRequired
                      value={installment.due_date ?? ''}
                      onChange={(event) =>
                        setInstallments(
                          installments.map((i, k) =>
                            k === index ? { ...i, due_date: event.target.value || null } : i
                          )
                        )
                      }
                    />
                  </Box>
                  <Box flex="1" minW="160px">
                    <MoneyInput
                      name={`installments.${index}.value`}
                      label={F.value}
                      isRequired
                      value={installment.value}
                      onValueChange={(value) =>
                        setInstallments(
                          installments.map((i, k) => (k === index ? { ...i, value } : i))
                        )
                      }
                    />
                  </Box>
                  {installments.length > 1 && (
                    <Button
                      title={text.actions.removeInstallment}
                      variant="ghost_danger"
                      size="sm"
                      type="button"
                      onClick={() => setInstallments(installments.filter((_, k) => k !== index))}
                    />
                  )}
                </Flex>
              ))}
              <Flex justify="space-between" align="center" gap={3} wrap="wrap">
                <Flex gap={3} wrap="wrap">
                  <Button
                    title={text.actions.addInstallment}
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={() =>
                      setInstallments([
                        ...installments,
                        {
                          due_date: addDaysYmd(lastDue, 30),
                          value: round2(Math.max(0, total - sum)),
                        },
                      ])
                    }
                  />
                  {!balanced && installments.length > 0 && (
                    <Button
                      title={text.payable.redistribute}
                      variant="secondary"
                      size="sm"
                      type="button"
                      onClick={() => setInstallments(redistributeInstallments(installments, total))}
                    />
                  )}
                </Flex>
                <Text
                  fontSize="sm"
                  color={balanced ? 'fg.muted' : 'feedBack.errorMain'}
                  css={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fill(R.installmentsBalance, { sum: money(sum), total: money(total) })}
                </Text>
              </Flex>
            </Stack>
          ) : (
            <SimpleTable
              ariaLabel={F.installments}
              columns={[
                { key: 'position', header: '#' },
                { key: 'due', header: F.dueDate },
                { key: 'value', header: F.value, align: 'right' },
              ]}
              rows={installments.map((i, index) => ({
                key: `i-${index}`,
                cells: {
                  position: String(index + 1),
                  due: dateBr(i.due_date),
                  value: money(i.value),
                },
              }))}
            />
          )}
        </Box>
      )}

      {financial.generates && (
        <Box id="nfe-field-apportionment">
          <Text fontWeight="semibold" mb={2}>
            {R.apportionmentTitle}
          </Text>
          <CostApportionment
            name="nfe-apportionment"
            total={total}
            lines={lines}
            onChange={(nextLines) =>
              setFinancial({
                apportionment: nextLines.map((line) => ({
                  category: line.category
                    ? { uuid: line.category.uuid, name: line.category.name }
                    : null,
                  center: line.cost_center
                    ? { uuid: line.cost_center.uuid, name: line.cost_center.name }
                    : null,
                  value: line.value,
                  percent: line.percent,
                  origin: line.origin,
                })),
              })
            }
            categories={categories}
            centers={centers}
            readOnly={!editable}
            loading={categoriesQuery.isLoading}
            adjustedBy={editable ? { name: author.name, at: new Date().toISOString() } : null}
            hideTotal
          />
        </Box>
      )}

      <CustomDialog
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={R.changeTitle}
        size="sm"
        footer={
          <>
            <Button
              title={text.actions.cancel}
              variant="secondary"
              type="button"
              onClick={() => setDialogOpen(false)}
            />
            <Button title={text.actions.change} type="button" onClick={confirmChange} />
          </>
        }
      >
        <Stack gap={4}>
          <Text>
            {next === financial.operation_generates
              ? R.restoreDescription
              : next
                ? R.changeDescriptionOn
                : R.changeDescriptionOff}
          </Text>
          {next !== financial.operation_generates && (
            <Textarea
              name="financial.reason"
              label={text.override.reasonLabel}
              placeholder={text.override.reasonPlaceholder}
              isRequired
              maxLength={255}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError(undefined);
              }}
              error={reasonError}
            />
          )}
        </Stack>
      </CustomDialog>
    </Stack>
  );
}
