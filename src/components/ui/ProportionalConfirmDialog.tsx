// src/components/ui/ProportionalConfirmDialog.tsx
// C-05 — Confirmação proporcional (ESP-01; onda F1 da fila fiscal, 02/12/2026). Dois níveis (regra 4): a
// SIMPLES pergunta e confirma; a REFORÇADA mostra o resumo do que vai acontecer e só libera "Confirmar" depois
// da ciência explícita. O nível sai da ação (`confirmationLevel`): reforçada só em cancelar nota, inutilizar
// numeração, ativar produção, trocar regime ou ambiente do emissor, apagar a classificação fiscal de um
// produto e importar o plano de contas excluindo contas (F3). Nenhuma ação reversível pede confirmação
// reforçada (aceite 4). Portável.
//
// Composição: `CustomDialog` + `Checkbox` do kit. Estados: simples, reforçada sem ciência (botão
// desabilitado), reforçada com ciência, gravando (carregando).

import { type ReactNode, useEffect, useState } from 'react';

import { Box, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';

import { useLanguage } from '@/hooks/useLanguage';

import { Checkbox } from './checkbox';
import { confirmationLevel } from './fiscalKit';

export interface ProportionalConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  /** Ação confirmada (ex.: `cancel_invoice`, `deactivate_operation`): decide o nível. */
  action: string;
  title: string;
  /** Pergunta ou texto curto da confirmação simples. */
  description?: ReactNode;
  /** Resumo do que vai acontecer (reforçada). */
  summary?: string[];
  confirmLabel?: string;
  /** Ação destrutiva (botão vermelho). */
  destructive?: boolean;
  loading?: boolean;
  /** Largura do diálogo; o padrão sai do nível (`sm` simples, `md` reforçada). Aditivo (onda F4): use `lg` quando a
   *  descrição traz uma prévia em tabela. */
  size?: 'sm' | 'md' | 'lg';
}

export function ProportionalConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  action,
  title,
  description,
  summary = [],
  confirmLabel,
  destructive,
  loading,
  size,
}: ProportionalConfirmDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.confirm;
  const reinforced = confirmationLevel(action) === 'reinforced';
  const [acknowledged, setAcknowledged] = useState(false);

  // Cada abertura pede a ciência de novo.
  useEffect(() => {
    if (isOpen) setAcknowledged(false);
  }, [isOpen]);

  const blocked = reinforced && !acknowledged;

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size={size ?? (reinforced ? 'md' : 'sm')}
      preventCloseOnOutside={reinforced}
      footer={
        <>
          <Button title={text.cancel} variant="secondary" type="button" onClick={onClose} disabled={loading} />
          <Button
            title={confirmLabel ?? text.confirm}
            variant={destructive ? 'destructive' : 'solid'}
            type="button"
            onClick={() => onConfirm()}
            loading={loading}
            disabled={blocked || loading}
            data-level={reinforced ? 'reinforced' : 'simple'}
          />
        </>
      }
    >
      <Stack gap={4}>
        {description && (
          <Box fontSize="md" color="strongText">
            {description}
          </Box>
        )}
        {reinforced && summary.length > 0 && (
          <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" bg="semanticNeutral.100" px={4} py={3}>
            <Text fontSize="sm" fontWeight="semibold" color="strongText" mb={2}>
              {text.summaryTitle}
            </Text>
            <Stack as="ul" gap={1} pl={5} fontSize="sm" color="strongText">
              {summary.map((line) => (
                <Box as="li" key={line}>
                  {line}
                </Box>
              ))}
            </Stack>
          </Box>
        )}
        {reinforced && (
          <Checkbox checked={acknowledged} onCheckedChange={(e: { checked: boolean | 'indeterminate' }) => setAcknowledged(e.checked === true)}>
            {text.acknowledge}
          </Checkbox>
        )}
      </Stack>
    </CustomDialog>
  );
}

export default ProportionalConfirmDialog;
