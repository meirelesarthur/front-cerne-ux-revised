// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationCopiesDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — "Desativar cópias" das Operações
// parecidas (ESP-08, regra 10 e aceite 10; T-05, estado de exceção). Dois passos:
//   1. escolher a Operação que continua ativa e ver as que serão desativadas (C-05, confirmação simples: a ação é
//      reversível, a Operação desativada pode ser ativada de novo);
//   2. gravar pelo registro de alterações (C-04, área `operation`): impacto (quantas Operações e quantas notas em
//      digitação delas), vigência e motivo. A recusa do servidor aparece no próprio diálogo.
// Nunca exclui: as notas já emitidas com as cópias continuam legíveis.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Flex, Stack, Text } from '@chakra-ui/react';
import { useQueries } from '@tanstack/react-query';

import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { Radio, RadioGroup } from '@/components/ui/radio';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  deactivateOperationCopies,
  getOperationImpact,
  operationFiscalQueryKey,
  type OperationIntentRow,
} from '@/pages/Fiscal/prototype/operationFiscalService';

import { copiesToDeactivate } from '../similarOperations';

export interface OperationCopiesDialogProps {
  /** As Operações ativas do grupo de parecidas; `null` = fechado. */
  group: OperationIntentRow[] | null;
  onClose: () => void;
  onDone: (deactivated: number) => void;
}

/** A sugerida para continuar ativa: a mais usada nos últimos 90 dias (empate: a primeira em ordem de nome). */
export function suggestedKeep(group: readonly Pick<OperationIntentRow, 'uuid' | 'usage_90d'>[]): string | null {
  if (group.length === 0) return null;
  return [...group].sort((a, b) => b.usage_90d - a.usage_90d)[0].uuid;
}

export function OperationCopiesDialog({ group, onClose, onDone }: OperationCopiesDialogProps) {
  const { languageGB } = useLanguage();
  const shared = languageGB.operationFiscal;
  const T = languageGB.operationFiscalList.copies;

  const isOpen = !!group && group.length > 1;
  const [step, setStep] = useState<'choose' | 'save'>('choose');
  const [keep, setKeep] = useState<string | null>(null);

  useEffect(() => {
    if (!group) return;
    setStep('choose');
    setKeep(suggestedKeep(group));
  }, [group]);

  const deactivate = useMemo(() => (group && keep ? copiesToDeactivate(group, keep) : []), [group, keep]);

  // Impacto: notas em digitação de cada Operação que será desativada.
  const impacts = useQueries({
    queries: deactivate.map((uuid) => ({
      queryKey: [operationFiscalQueryKey.impact, uuid],
      queryFn: () => getOperationImpact(uuid),
      enabled: isOpen && step === 'save',
      refetchOnWindowFocus: false,
    })),
  });
  const impactLoading = impacts.some((result) => result.isLoading);
  const drafts = impacts.reduce((sum, result) => sum + (result.data?.drafts ?? 0), 0);
  const draftLink = impacts.find((result) => (result.data?.drafts ?? 0) > 0)?.data?.draft_link ?? undefined;

  const impact: ImpactItem[] = [
    { key: 'operations', label: countLabel(deactivate.length, T.impactOne, T.impactMany), count: deactivate.length },
    { key: 'drafts', label: countLabel(drafts, T.draftsOne, T.draftsMany), count: drafts, to: draftLink },
  ];

  async function save(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!keep) return shared.errors.keepRequired;
    try {
      const result = await deactivateOperationCopies({
        keep_uuid: keep,
        deactivate_uuids: deactivate,
        reason: input.reason,
        effective_from: input.effective_from,
      });
      toaster.success({ title: countLabel(result.deactivated, T.doneOne, T.doneMany) });
      onDone(result.deactivated);
      onClose();
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? shared.errors.nothingToDeactivate;
    }
  }

  return (
    <>
      <ProportionalConfirmDialog
        isOpen={isOpen && step === 'choose'}
        onClose={onClose}
        onConfirm={() => {
          if (keep && deactivate.length > 0) setStep('save');
        }}
        action="deactivate_operation_copies"
        title={T.title}
        confirmLabel={T.continue}
        size="md"
        description={
          <Stack gap={4}>
            <Text fontSize="sm" color="fg.muted">
              {T.description}
            </Text>
            <RadioGroup value={keep} onValueChange={(details: { value: string | null }) => setKeep(details.value)}>
              <Stack gap={2}>
                {(group ?? []).map((row) => {
                  const kept = row.uuid === keep;
                  return (
                    <Flex
                      key={row.uuid}
                      align="center"
                      justify="space-between"
                      gap={3}
                      px={3}
                      py={2}
                      borderWidth="1px"
                      borderColor={kept ? 'primary.500' : 'semanticNeutral.200'}
                      borderRadius="md"
                      bg={kept ? 'selectedBG' : undefined}
                      data-copy={row.uuid}
                    >
                      <Radio value={row.uuid}>
                        <Stack gap={0}>
                          <Text fontSize="sm" fontWeight="medium" color="strongText">
                            {row.name}
                          </Text>
                          <Text fontSize="sm" color="fg.muted">
                            {row.usage_90d === 0
                              ? shared.usage.none
                              : countLabel(row.usage_90d, shared.usage.one, shared.usage.many)}
                          </Text>
                        </Stack>
                      </Radio>
                      <StatusTag
                        label={kept ? T.keep : T.willDeactivate}
                        color={kept ? 'green.600' : 'semanticNeutral.400'}
                        size="sm"
                      />
                    </Flex>
                  );
                })}
              </Stack>
            </RadioGroup>
          </Stack>
        }
      />
      <ChangeSaveDialog
        isOpen={isOpen && step === 'save'}
        onClose={onClose}
        area="operation"
        title={T.saveTitle}
        confirmLabel={T.confirm}
        cancelLabel={T.cancel}
        impact={impact}
        impactLoading={impactLoading}
        onConfirm={save}
      />
    </>
  );
}

export default OperationCopiesDialog;
