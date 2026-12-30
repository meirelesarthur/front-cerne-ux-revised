// src/components/ConfirmLeaveDialog.tsx
// Confirmação "Sair sem salvar?" (29/12/2026, do front oficial; portável). Dois botões: "Sair e descartar" (vermelho)
// e "Continuar editando" (primário, com o foco). Fechar pelo ESC ou clicando fora equivale a continuar editando.
// Sempre montado pela tela, que alterna `isOpen` (em geral com `useUnsavedChangesGuard`).

import type { ReactNode } from 'react';

import { Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';

export interface ConfirmLeaveDialogProps {
  isOpen: boolean;
  /** "Continuar editando" (também ESC e clique fora): fecha o aviso e mantém os dados. */
  onStay: () => void;
  /** "Sair e descartar": a tela navega e descarta o que não foi salvo. */
  onLeave: () => void;
  title: string;
  description: ReactNode;
  stayLabel: string;
  leaveLabel: string;
}

export function ConfirmLeaveDialog({
  isOpen,
  onStay,
  onLeave,
  title,
  description,
  stayLabel,
  leaveLabel,
}: ConfirmLeaveDialogProps) {
  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onStay}
      title={title}
      size="md"
      footer={
        <>
          <Button title={leaveLabel} type="button" variant="destructive" onClick={onLeave} />
          <Button title={stayLabel} type="button" autoFocus onClick={onStay} />
        </>
      }
    >
      <Text fontSize="md" color="fg.muted">
        {description}
      </Text>
    </CustomDialog>
  );
}

export default ConfirmLeaveDialog;
