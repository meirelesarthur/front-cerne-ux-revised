// src/pages/Fiscal/Dfe/prototype/receivedDocumentsView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — leitura compartilhada dos
// documentos recebidos (T-12) e da nota de entrada (T-13): rótulo do documento, situação do lançamento com a cor
// e a manifestação. As datas, o dinheiro e a troca das marcas `{nome}` são os da NF-e (`nfeView.tsx`).
// -----------------------------------------------------------------------------

import { Flex, Text } from '@chakra-ui/react';

import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { StatusTag } from '@/components/ui/StatusTag';

import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';

import type { LaunchState, ManifestState, ReceivedKind } from '@/pages/Fiscal/prototype/receivedDocumentsRules';

import { fill } from '../../NfeEmitidas/prototype/nfeView';

export const LAUNCH_STATE_COLOR: Record<LaunchState, string> = {
  toLaunch: 'blue.600',
  draft: 'semanticNeutral.500',
  divergent: 'orange.600',
  awaitingApproval: 'orange.500',
  launched: 'green.600',
  linked: 'green.600',
  ignored: 'semanticNeutral.400',
};

const MANIFEST_VARIANT: Record<ManifestState, BadgeVariant> = {
  pending: 'neutral',
  awareness: 'info',
  confirmed: 'success',
  unknown: 'danger',
  notPerformed: 'danger',
};

/** "NF-e 5612 · Série 1" (a NFS-e não tem série). */
export function documentLabel(
  doc: { kind: ReceivedKind; number: string; series: string | null },
  text: ModuleReceivedDocuments
): string {
  return doc.series
    ? fill(text.numberSeries, { kind: text.kinds[doc.kind], number: doc.number, series: doc.series })
    : fill(text.numberOnly, { kind: text.kinds[doc.kind], number: doc.number });
}

export function LaunchStateTag({ state, text }: { state: LaunchState; text: ModuleReceivedDocuments }) {
  return <StatusTag size="sm" label={text.launchStates[state]} color={LAUNCH_STATE_COLOR[state]} />;
}

/** Manifestação do documento; CT-e e NFS-e não recebem (traço com a dica). */
export function ManifestCell({ state, text }: { state: ManifestState | null; text: ModuleReceivedDocuments }) {
  if (state === null) {
    return (
      <Flex gap={1} align="center">
        <Text as="span" color="fg.muted">
          —
        </Text>
        <HintIcon label={text.list.manifestNotApplicable} />
      </Flex>
    );
  }
  return <Badge label={text.manifestStates[state]} variant={MANIFEST_VARIANT[state]} />;
}
