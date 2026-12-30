// src/pages/Administrativo/OrdensCompra/parametrizacoes/ParameterVersioning.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — vigência (C-15) e histórico (C-04)
// das Faixas de cotação e das Alçadas de aprovação (ESP-24, regra 8):
//   - salvar abre o `ChangeSaveDialog` do kit: o que a mudança atinge (nas alçadas, as compras aguardando aprovação,
//     que seguem com a alçada de quando foram enviadas), "Vale a partir de" e o motivo (opcional); havendo alteração
//     agendada, o aviso de que gravar com data até lá a substitui;
//   - o aviso da alteração agendada no topo da tela (a tela mostra o que vale hoje);
//   - o histórico do registro embaixo (antes e depois legíveis, quem, quando, vigência e motivo), com "Restaurar esta
//     versão" para quem altera a tela (29/12/2026, front oficial): grava uma versão nova, com vigência e motivo.
// Só com `FISCAL_PROTOTYPE` (as telas chamam estas peças só com a flag). Dados: `purchaseParametersDemo.ts`.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { FormSection } from '@/components/FormSection';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { toaster } from '@/components/ui/toaster';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { recordVersions, restorePlan } from '@/utils/changeLogRules';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';

import {
  listOperationTypeOptions,
  operationTypeQueryKey,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { dateBr, fill } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import { changeLogQueryKey, listChangeLog, restoreVersion } from '@/pages/Fiscal/prototype/changeLogService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import {
  fetchParametersSchedule,
  purchaseParametersF10QueryKey,
  purchaseParametersQueryKey,
  type VersionMeta,
} from './purchaseParametersService';

export type ParameterKind = 'bands' | 'tiers';

const RECORD = {
  bands: { area: 'purchase_parameters', uuid: 'quote-bands' },
  tiers: { area: 'approval_tier', uuid: 'approval-rules' },
} as const;

export function useParameterSchedule(kind: ParameterKind) {
  const query = useQuery({
    queryKey: purchaseParametersF10QueryKey.schedule,
    queryFn: fetchParametersSchedule,
    enabled: FISCAL_PROTOTYPE,
  });
  const schedule = kind === 'bands' ? query.data?.quote_bands : query.data?.approval_rules;
  return {
    next: schedule?.scheduled[0] ?? null,
    awaiting: query.data?.awaiting_approval ?? 0,
    loading: query.isLoading,
  };
}

/** "Há uma alteração agendada para…" (a tela mostra o que vale hoje). */
export function ScheduledNotice({ kind }: { kind: ParameterKind }) {
  const { languageGB } = useLanguage();
  const { next } = useParameterSchedule(kind);
  if (!next) return null;
  return (
    <Box mb={4} maxW="1040px">
      <BlockNotice
        mt={0}
        tone="ok"
        reason={fill(languageGB.governance.purchase.effective.scheduledNotice, {
          date: dateBr(next.effective_from),
        })}
      />
    </Box>
  );
}

/** Salvar com vigência e motivo. `onSave` grava (e lança a recusa do servidor). */
export function ParameterSaveDialog({
  kind,
  isOpen,
  onClose,
  onSave,
  savedTitle,
  title,
  confirmLabel,
}: {
  /** Título e botão próprios (padrão: os do salvar); o restaurar usa os dele. */
  title?: string;
  confirmLabel?: string;
  kind: ParameterKind;
  isOpen: boolean;
  onClose: () => void;
  onSave: (meta: VersionMeta) => Promise<void>;
  /** O aviso de sempre ("Parametrizações salvas") quando vale hoje. */
  savedTitle: string;
}) {
  const { languageGB } = useLanguage();
  const E = languageGB.governance.purchase.effective;
  const queryClient = useQueryClient();
  const { next, awaiting, loading } = useParameterSchedule(kind);

  const impact =
    kind === 'tiers' && awaiting > 0
      ? [
          {
            key: 'awaiting',
            label:
              awaiting === 1 ? E.impactPendingOne : fill(E.impactPendingMany, { count: awaiting }),
            count: awaiting,
          },
        ]
      : [];

  return (
    <ChangeSaveDialog
      isOpen={isOpen}
      onClose={onClose}
      area={RECORD[kind].area}
      title={title ?? (kind === 'tiers' ? E.saveTitleTiers : E.saveTitleBands)}
      confirmLabel={confirmLabel ?? E.confirm}
      cancelLabel={E.cancel}
      impact={impact}
      impactLoading={loading}
      warning={next ? fill(E.scheduledWarning, { date: dateBr(next.effective_from) }) : undefined}
      // Compras, não notas: a dica da vigência fala de compras e a linha "notas já emitidas" sai (a linha de impacto
      // das alçadas já diz que a compra enviada segue com a alçada de quando foi enviada).
      effectiveHint={E.dateHint}
      impactFootnote={null}
      onConfirm={async ({ reason, effective_from }) => {
        try {
          await onSave({ reason, effective_from });
          if (effective_from > todayYmd()) {
            toaster.success({
              title: E.scheduledToast,
              description: fill(E.savedDescription, { date: dateBr(effective_from) }),
            });
          } else {
            toaster.success({ title: savedTitle });
          }
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: purchaseParametersF10QueryKey.schedule }),
            queryClient.invalidateQueries({ queryKey: [changeLogQueryKey.list] }),
          ]);
          onClose();
          return null;
        } catch (error) {
          return extractApiErrorMessage(error) ?? savedTitle;
        }
      }}
    />
  );
}

/** Versão escolhida para restaurar: o número (`recordVersions`) e como ela se chama na tela. */
interface RestoreTarget {
  version: number;
  title: string;
}

/**
 * O histórico das faixas ou das alçadas (uma linha por tipo de operação nas alçadas). Quem altera a tela restaura uma
 * versão anterior por aqui (29/12/2026, front oficial): pede vigência e motivo e grava uma versão nova.
 */
export function ParameterHistory({ kind }: { kind: ParameterKind }) {
  const { languageGB } = useLanguage();
  const G = languageGB.governance;
  const E = G.purchase.effective;
  const H = G.history.detail;
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const canRestore = can('tenant-parameters_edit');
  const [restoring, setRestoring] = useState<RestoreTarget | null>(null);
  const { area, uuid } = RECORD[kind];
  // Mesma chave do `RecordHistory`: uma busca só.
  const { data: entries = [] } = useQuery({
    queryKey: [changeLogQueryKey.list, area, uuid],
    queryFn: () => listChangeLog({ area, record_uuid: uuid }),
    refetchOnWindowFocus: false,
  });
  const versions = recordVersions(entries);
  // Igual à última gravação não há o que restaurar (o servidor recusaria como "nada mudou").
  const canRestoreVersion = (version: number) =>
    canRestore && (restorePlan(versions, version)?.changes.length ?? 0) > 0;
  const restoreButton = (target: RestoreTarget) => (
    <Button
      title={E.restoreVersion}
      variant="outline"
      size="xs"
      type="button"
      onClick={() => setRestoring(target)}
    />
  );
  const { data: types = [] } = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
    enabled: kind === 'tiers',
  });
  const labels: Record<string, string> =
    kind === 'bands'
      ? { bands: G.history.fields.quoteBands }
      : Object.fromEntries(
          types.map((t) => [
            `rule.${t.uuid}`,
            fill(G.history.fields.approvalRule, { type: t.name }),
          ])
        );
  return (
    <FormSection title={E.historyTitle} columns={1}>
      <RecordHistory
        area={area}
        recordUuid={uuid}
        fieldLabels={labels}
        renderAction={(entryUuid) => {
          const version = versions.find((v) => v.entry?.uuid === entryUuid);
          if (!version?.entry || !canRestoreVersion(version.number)) return null;
          return (
            <Box>
              {restoreButton({
                version: version.number,
                title: fill(E.restoreTitle, { date: format(new Date(version.entry.at), 'dd/MM/yyyy HH:mm') }),
              })}
            </Box>
          );
        }}
      />
      {/* Como estava antes da primeira gravação registrada (versão 0). */}
      {canRestoreVersion(0) && (
        <Flex align="center" gap={3} wrap="wrap">
          <Text fontSize="sm" color="fg.muted">
            {H.versionOriginal}
          </Text>
          {restoreButton({ version: 0, title: H.versionOriginal })}
        </Flex>
      )}
      <ParameterSaveDialog
        kind={kind}
        isOpen={!!restoring}
        onClose={() => setRestoring(null)}
        title={restoring?.title}
        confirmLabel={H.restoreConfirm}
        savedTitle={H.restoredToast}
        onSave={async (meta) => {
          if (!restoring) return;
          await restoreVersion({
            area,
            record_uuid: uuid,
            version: restoring.version,
            reason: meta.reason ?? null,
            effective_from: meta.effective_from ?? todayYmd(),
          });
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey:
                kind === 'tiers' ? purchaseParametersQueryKey.approvalRules : purchaseParametersQueryKey.quoteBands,
            }),
            queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
          ]);
        }}
      />
    </FormSection>
  );
}
