// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageDeleteDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar enquanto a API não existir) — excluir a mensagem da nota, na lista e na
// ficha, igual ao front oficial: confirmação simples (C-05). Ela deixa de sair nas notas; nota emitida não muda.
// -----------------------------------------------------------------------------

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { deleteNoteMessage, noteMessageQueryKey } from '@/pages/Fiscal/prototype/noteMessageService';

export interface NoteMessageDeleteDialogProps {
  /** A mensagem a excluir; `null` = fechado. */
  message: { uuid: string; title: string } | null;
  onClose: () => void;
  onDeleted?: () => void;
}

export function NoteMessageDeleteDialog({ message, onClose, onDeleted }: NoteMessageDeleteDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.noteMessages.remove;
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: deleteNoteMessage,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [noteMessageQueryKey.list] });
      void queryClient.invalidateQueries({ queryKey: [noteMessageQueryKey.templates] });
      toaster.success({ title: text.doneToast });
      onClose();
      onDeleted?.();
    },
    onError: (err) => toaster.error({ title: text.title, description: extractApiErrorMessage(err) ?? undefined }),
  });

  return (
    <ProportionalConfirmDialog
      isOpen={!!message}
      onClose={onClose}
      onConfirm={() => {
        if (message) mutation.mutate(message.uuid);
      }}
      action="delete_note_message"
      title={text.title}
      description={text.description.replace('{title}', message?.title ?? '')}
      confirmLabel={text.confirm}
      destructive
      loading={mutation.isPending}
    />
  );
}

export default NoteMessageDeleteDialog;
