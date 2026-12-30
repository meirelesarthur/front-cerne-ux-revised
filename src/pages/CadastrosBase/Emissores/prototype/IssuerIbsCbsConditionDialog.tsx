// src/pages/CadastrosBase/Emissores/prototype/IssuerIbsCbsConditionDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar) — registrar ou alterar a condição IBS/CBS do emissor, igual ao front oficial:
// a nova condição, "Por quê" (base legal), a data do fato (o início é calculado) ou "Vale a partir de" e o motivo.
// Confirmação reforçada (a mesma da troca de regime). Avisa que a opção não se desfaz no mesmo ano e, em data passada,
// quantas notas já saíram. A conferência é a regra pura `ibsCbsConditionProblems`, a mesma do simulador.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';
import {
  firstOfYear,
  IBS_CBS_BASES,
  IBS_CBS_CONDITIONS,
  ibsCbsBasisRule,
  type IbsCbsConditionField,
  type IbsCbsConditionInput,
  ibsCbsConditionProblems,
  inputEffectiveFrom,
  type IssuerIbsCbsBasis,
  type IssuerIbsCbsCondition,
  suggestedValidFrom,
} from '@/utils/issuerIbsCbsCondition';

import { getIssuerIbsCbs, type IssuerIbsCbsState, issuerQueryKey, saveIssuerIbsCbs } from '@/pages/Fiscal/prototype/issuerService';

import type { IssuerIbsCbsEventBasis } from '@/@types/language/module-fiscal-issuers/ibs-cbs';

import { ymdToBr } from './issuerView';

type Option<T extends string> = { value: T; label: string };

const emptyInput = (undeclared: boolean, today: string): IbsCbsConditionInput => ({
  condition: null,
  basis: null,
  event_date: today,
  valid_from: suggestedValidFrom(undeclared, today),
  reason: '',
});

export function IssuerIbsCbsConditionDialog({
  issuerUuid,
  issuerName,
  state,
  isOpen,
  onClose,
  onSaved,
}: {
  issuerUuid: string;
  issuerName: string;
  state: IssuerIbsCbsState;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers.ibsCbs;
  const dialog = text.dialog;
  const today = todayYmd();
  const [input, setInput] = useState<IbsCbsConditionInput>(() => emptyInput(state.requires_declaration, today));
  const [errors, setErrors] = useState<Partial<Record<IbsCbsConditionField, string>>>({});
  const [busy, setBusy] = useState(false);

  // Cada abertura começa limpa.
  useEffect(() => {
    if (!isOpen) return;
    setInput(emptyInput(state.requires_declaration, today));
    setErrors({});
  }, [isOpen, state.requires_declaration, today]);

  const change = (patch: Partial<IbsCbsConditionInput>) => {
    setInput((current) => ({ ...current, ...patch }));
    setErrors({});
  };

  const rule = ibsCbsBasisRule(input.basis);
  const effectiveFrom = inputEffectiveFrom(input);
  const retroactive = !!effectiveFrom && effectiveFrom >= firstOfYear(today) && effectiveFrom <= today;

  const invoicesQuery = useQuery({
    queryKey: [issuerQueryKey.ibsCbs, issuerUuid, 'since', effectiveFrom],
    queryFn: () => getIssuerIbsCbs(issuerUuid, effectiveFrom),
    enabled: isOpen && retroactive,
    refetchOnWindowFocus: false,
  });
  const invoices = retroactive ? (invoicesQuery.data?.authorized_invoices_since ?? 0) : 0;

  const conditionOptions: Option<IssuerIbsCbsCondition>[] = IBS_CBS_CONDITIONS.map((value) => ({ value, label: text.conditions[value] }));
  const basisOptions: Option<IssuerIbsCbsBasis>[] = IBS_CBS_BASES.filter((item) => item.condition === input.condition).map((item) => ({
    value: item.basis,
    label: text.bases[item.basis],
  }));

  function changeCondition(condition: IssuerIbsCbsCondition | null) {
    // Uma só base para a condição (Simples): já vem escolhida.
    const bases = IBS_CBS_BASES.filter((item) => item.condition === condition);
    change({ condition, basis: bases.length === 1 ? bases[0].basis : null });
  }

  async function confirm() {
    const problems = Object.entries(ibsCbsConditionProblems(input, state.timeline, today));
    if (problems.length) {
      setErrors(Object.fromEntries(problems.map(([field, problem]) => [field, text.errors[problem]])));
      return;
    }
    setBusy(true);
    try {
      await saveIssuerIbsCbs(issuerUuid, {
        ...input,
        event_date: rule?.event ? input.event_date : null,
        valid_from: rule?.event ? null : input.valid_from,
        reason: input.reason.trim(),
      });
      await onSaved();
      toaster.success({ title: text.doneToast });
      onClose();
    } catch (error) {
      setErrors({ reason: extractApiErrorMessage(error) ?? text.errors.reasonRequired });
    } finally {
      setBusy(false);
    }
  }

  const fromLabel = state.current.source === 'default' ? text.undeclared : text.conditions[state.current.condition];

  return (
    <ProportionalConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      action="change_regime"
      size="lg"
      title={dialog.title}
      description={
        <Stack gap={4}>
          <Select
            name="ibs_cbs_condition"
            label={dialog.conditionLabel}
            options={conditionOptions}
            value={conditionOptions.find((option) => option.value === input.condition) ?? null}
            onChange={(option) => changeCondition((option as Option<IssuerIbsCbsCondition> | null)?.value ?? null)}
            error={errors.condition}
            isRequired
          />
          {input.condition && (
            <Select
              name="ibs_cbs_basis"
              label={dialog.basisLabel}
              options={basisOptions}
              value={basisOptions.find((option) => option.value === input.basis) ?? null}
              onChange={(option) => change({ basis: (option as Option<IssuerIbsCbsBasis> | null)?.value ?? null })}
              helperText={rule?.article ?? undefined}
              error={errors.basis}
              isRequired
            />
          )}
          {rule?.event && (
            <Stack gap={1}>
              <Input
                name="ibs_cbs_event_date"
                type="date"
                label={text.eventDateLabels[rule.basis as IssuerIbsCbsEventBasis]}
                value={input.event_date ?? ''}
                max={today}
                onChange={(event) => change({ event_date: event.target.value || null })}
                error={errors.date}
                isRequired
              />
              {effectiveFrom && (
                <Text fontSize="sm" color="strongText" role="status">
                  {dialog.effectiveFrom
                    .replace('{date}', ymdToBr(effectiveFrom))
                    .replace('{rule}', text.effectiveRules[rule.basis as IssuerIbsCbsEventBasis])}
                </Text>
              )}
            </Stack>
          )}
          {rule && !rule.event && (
            <Input
              name="ibs_cbs_valid_from"
              type="date"
              label={dialog.validFromLabel}
              tooltip={dialog.validFromHint}
              value={input.valid_from ?? ''}
              min={firstOfYear(today)}
              onChange={(event) => change({ valid_from: event.target.value || null })}
              error={errors.date}
              isRequired
            />
          )}
          {input.basis === 'option' && <BlockNotice tone="warn" title={dialog.optionTitle} reason={dialog.optionReason} mt={0} />}
          {invoices > 0 && effectiveFrom && (
            <BlockNotice
              tone="warn"
              title={(invoices === 1 ? dialog.invoicesOne : dialog.invoicesMany)
                .replace('{count}', String(invoices))
                .replace('{date}', ymdToBr(effectiveFrom))}
              reason={dialog.invoicesReason}
              mt={0}
            />
          )}
          <Textarea
            name="ibs_cbs_reason"
            label={dialog.reasonLabel}
            placeholder={dialog.reasonPlaceholder}
            value={input.reason}
            onChange={(event) => change({ reason: event.target.value })}
            error={errors.reason}
            isRequired
            rows={3}
            maxLength={500}
          />
        </Stack>
      }
      summary={[
        dialog.summaryIssuer.replace('{name}', issuerName),
        ...(input.condition ? [dialog.summaryChange.replace('{from}', fromLabel).replace('{to}', text.conditions[input.condition])] : []),
        ...(effectiveFrom ? [dialog.summaryFrom.replace('{date}', ymdToBr(effectiveFrom))] : []),
      ]}
      confirmLabel={dialog.confirm}
      loading={busy}
      onConfirm={confirm}
    />
  );
}

export default IssuerIbsCbsConditionDialog;
