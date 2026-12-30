// src/pages/Administrativo/Solicitacao/prototype/PrototypeOrderActions.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO — `PrototypeJustifyDialog`: diálogo com justificativa obrigatória,
// usado pela tela da Cotação e pelas rodadas de aprovação.
// 29/12/2026 (front oficial): ~~`PrototypeOrderActions` (rodapé da Solicitação)~~ —
// "Aceitar e cotar" está em `AcceptRequestDialog.tsx` e "Reabrir" saiu da
// Solicitação (a encerrada não volta).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Textarea } from '@/components/Form/Textarea';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

interface JustifyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  onConfirm: (justify: string) => Promise<unknown>;
}

/** Diálogo com justificativa obrigatória (ex.: cancelar, devolver, reprovar). */
export function PrototypeJustifyDialog({ isOpen, onClose, title, description, onConfirm }: JustifyDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.actions;
  const [justify, setJustify] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) setJustify('');
  }, [isOpen]);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm(justify.trim());
      toaster.success({ title, description: text.toastDone });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <ActionFooter>
          <Button title={text.cancel} action="cancel" variant="secondary" type="button" onClick={onClose} />
          <Button
            title={text.confirm}
            action="confirm"
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={!justify.trim() || busy}
          />
        </ActionFooter>
      }
    >
      <Text fontSize="sm" color="fg.muted" mb={4}>
        {description}
      </Text>
      <Textarea
        name="prototype_justify"
        label={text.justification}
        placeholder={text.justificationPlaceholder}
        value={justify}
        onChange={(event) => setJustify(event.target.value)}
        rows={3}
        isRequired
      />
    </CustomDialog>
  );
}
