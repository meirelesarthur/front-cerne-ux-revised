// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageTemplatesDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — "Usar modelos" das Mensagens da
// nota (T-08, ESP-13, regras 2, 6 e 7): lista as mensagens-modelo do pacote ("Padrão Cerne", com quem validou e
// quando), marca as que já estão em uso e cria só as que faltam, sem duplicar ao reaplicar.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/checkbox';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  applyNoteMessageTemplates,
  listNoteMessageTemplates,
  noteMessageQueryKey,
  type NoteMessageRef,
} from '@/pages/Fiscal/prototype/noteMessageService';

import { VariableText, ymdToBr } from './noteMessageView';

export interface NoteMessageTemplatesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (created: NoteMessageRef[]) => void;
}

export function NoteMessageTemplatesDialog({ isOpen, onClose, onCreated }: NoteMessageTemplatesDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.noteMessages;
  const T = text.templates;

  const query = useQuery({
    queryKey: [noteMessageQueryKey.templates],
    queryFn: listNoteMessageTemplates,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });
  const templates = query.data ?? [];
  const free = templates.filter((t) => !t.in_use).map((t) => t.uuid);

  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) setSelected(free);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, query.data]);

  async function confirm() {
    setBusy(true);
    try {
      const result = await applyNoteMessageTemplates(selected);
      toaster.success({ title: countLabel(result.created.length, T.createdOne, T.createdMany) });
      onCreated(result.created);
      onClose();
    } catch (err) {
      toaster.error({ title: T.title, description: extractApiErrorMessage(err) ?? undefined });
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={T.title}
      subtitle={T.description}
      size="lg"
      footer={
        <Flex gap={3}>
          <Button title={T.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button title={T.confirm} type="button" onClick={confirm} loading={busy} disabled={busy || selected.length === 0} />
        </Flex>
      }
    >
      <Stack gap={4}>
        {templates.map((t) => (
          <Stack key={t.uuid} gap={1} borderBottomWidth="1px" borderColor="semanticNeutral.200" pb={3}>
            <Flex align="center" gap={2} wrap="wrap">
              <Checkbox
                checked={!t.in_use && selected.includes(t.uuid)}
                disabled={t.in_use}
                onCheckedChange={(e: { checked: boolean | 'indeterminate' }) =>
                  setSelected((current) => (e.checked === true ? [...new Set([...current, t.uuid])] : current.filter((uuid) => uuid !== t.uuid)))
                }
              >
                {t.title}
              </Checkbox>
              {t.in_use && <Badge label={T.inUse} variant="neutral" />}
            </Flex>
            <Stack gap={1} pl="26px">
              <Text fontSize="sm" color="fg.muted">
                {t.usage}
              </Text>
              <VariableText value={t.text} />
              <Flex align="center" gap={2} wrap="wrap">
                <Badge label={T.standard} variant="info" />
                {t.validated_by && (
                  <Text fontSize="sm" color="fg.muted">
                    {T.validatedBy.replace('{name}', t.validated_by.name).replace('{date}', ymdToBr(t.validated_by.at))}
                  </Text>
                )}
              </Flex>
            </Stack>
          </Stack>
        ))}
        {!query.isLoading && free.length === 0 && (
          <Text fontSize="sm" color="fg.muted">
            {T.allInUse}
          </Text>
        )}
      </Stack>
    </CustomDialog>
  );
}
