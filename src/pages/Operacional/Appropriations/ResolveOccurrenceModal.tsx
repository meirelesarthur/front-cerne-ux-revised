// src/pages/Operacional/Appropriations/ResolveOccurrenceModal.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (28/12/2026; não portar enquanto a API não tiver a rota) — o escritório marca como resolvida a
// ocorrência que interrompeu o apontamento (o material chegou, havia saldo em outro armazém, a máquina voltou). O
// apontamento segue Interrompido até o campo retomar.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Dialog, Portal } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Textarea } from '@/components/Form/Textarea';

import { useLanguage } from '@/hooks/useLanguage';

import { useResolveOccurrence } from './useAppropriations';

interface ResolveOccurrenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  appropriationUuid?: string;
  occurrenceUuid?: string;
}

export function ResolveOccurrenceModal({ isOpen, onClose, appropriationUuid, occurrenceUuid }: ResolveOccurrenceModalProps) {
  const { languageGB } = useLanguage();
  const t = languageGB.appropriations.appropriation.resolveModal;
  const [resolution, setResolution] = useState('');

  useEffect(() => {
    if (isOpen) setResolution('');
  }, [isOpen]);

  const mutation = useResolveOccurrence({ actionSuccess: onClose });
  const busy = mutation.isPending;
  const canSubmit = !!appropriationUuid && !!occurrenceUuid && !!resolution.trim();

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(details: { open: boolean }) => {
        if (!details.open && !busy) onClose();
      }}
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop />
        {/* @ts-ignore ChakraUI v3 headless dialog: tipos ainda não compatíveis */}
        <Dialog.Positioner>
          {/* @ts-ignore ChakraUI v3 headless dialog: tipos ainda não compatíveis */}
          <Dialog.Content>
            <Dialog.Header>
              {/* @ts-ignore ChakraUI v3 headless dialog: tipos ainda não compatíveis */}
              <Dialog.Title>{t.title}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Textarea
                name="resolution"
                label={t.resolution}
                placeholder={t.placeholder}
                maxLength={500}
                rows={3}
                isRequired
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                disabled={busy}
              />
            </Dialog.Body>
            <Dialog.Footer>
              <Button title={t.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
              <Button
                title={t.confirm}
                type="button"
                onClick={() =>
                  mutation.mutate({ uuid: appropriationUuid, occurrenceUuid, resolution: resolution.trim() })
                }
                loading={busy}
                disabled={!canSubmit}
              />
            </Dialog.Footer>
            {/* @ts-ignore ChakraUI v3 headless dialog */}
            <Dialog.CloseTrigger />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
