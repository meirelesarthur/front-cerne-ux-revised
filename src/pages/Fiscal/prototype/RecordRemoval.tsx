// src/pages/Fiscal/prototype/RecordRemoval.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar) — desativar, ativar e excluir um cadastro da estrutura
// gerencial (categoria ou centro). Cadastro em uso só desativa, e o diálogo diz em quantos lugares é usado
// (T-28; ESP-33, regra 9); sem uso, pode excluir. Confirmação simples (C-05: são ações reversíveis ou de
// cadastro sem uso). A recusa do simulador aparece num aviso, com a mesma frase da regra.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Text } from '@chakra-ui/react';

import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

export type RemovalAction = 'deactivate' | 'activate' | 'delete';

export interface RemovalTarget {
  uuid: string;
  name: string;
  usage_count: number;
}

export interface RemovalState {
  target: RemovalTarget;
  action: RemovalAction;
}

/** Estado e gravação da remoção; `setActive` e `remove` são as chamadas do cadastro. */
export function useRecordRemoval(
  ops: { setActive: (uuid: string, active: boolean) => Promise<unknown>; remove: (uuid: string) => Promise<void> },
  onDone: () => void
) {
  const { languageGB } = useLanguage();
  const common = languageGB.managementStructure.common;
  const [state, setState] = useState<RemovalState | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm(): Promise<boolean> {
    if (!state) return false;
    setBusy(true);
    try {
      if (state.action === 'delete') await ops.remove(state.target.uuid);
      else await ops.setActive(state.target.uuid, state.action === 'activate');
      toaster.success({
        title:
          state.action === 'delete'
            ? common.deletedToast
            : state.action === 'activate'
              ? common.activatedToast
              : common.deactivatedToast,
      });
      onDone();
      setState(null);
      return true;
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? common.deleteTitle });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    state,
    busy,
    ask: (target: RemovalTarget, action: RemovalAction) => setState({ target, action }),
    reset: () => setState(null),
    confirm,
  };
}

export function RemovalDialog({
  state,
  busy,
  onClose,
  onConfirm,
  note,
}: {
  state: RemovalState | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /**
   * Frase a mais, abaixo da pergunta (F3, plano de contas: a conta do catálogo deixa de receber as
   * atualizações, ou a excluída não volta).
   */
  note?: string | null;
}) {
  const { languageGB } = useLanguage();
  const common = languageGB.managementStructure.common;
  if (!state) return null;
  const { target, action } = state;
  const title = action === 'delete' ? common.deleteTitle : action === 'activate' ? common.activate : common.deactivateTitle;
  const description =
    action === 'delete'
      ? common.deleteBody.replace('{name}', target.name)
      : action === 'deactivate' && target.usage_count > 0
        ? common.deactivateInUse.replace('{name}', target.name).replace('{count}', String(target.usage_count))
        : action === 'deactivate'
          ? common.deactivateUnused.replace('{name}', target.name)
          : undefined;
  return (
    <ProportionalConfirmDialog
      isOpen={!!state}
      onClose={onClose}
      onConfirm={onConfirm}
      action={action}
      title={`${title}: ${target.name}`}
      description={
        note ? (
          <>
            {description && <Text>{description}</Text>}
            <Text mt={description ? 2 : 0}>{note}</Text>
          </>
        ) : (
          description
        )
      }
      confirmLabel={action === 'delete' ? common.delete : action === 'activate' ? common.activate : common.deactivate}
      destructive={action === 'delete'}
      loading={busy}
    />
  );
}
