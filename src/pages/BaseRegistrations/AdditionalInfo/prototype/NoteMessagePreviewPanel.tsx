// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessagePreviewPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — pré-visualização da mensagem da nota
// (T-08, ESP-09, regras 5 e 7): escolhidos o emissor, a Operação, o destino e a data, mostra item por item o que sai
// na nota, com as variáveis resolvidas num exemplo, as outras mensagens da mesma nota e o rascunho no lugar da
// mensagem gravada. É a mesma montagem da emissão (`assembleItemMessages`, no simulador). Acima de 500 caracteres no
// item fica em destaque (vira pendência na emissão; nada é cortado). Com a data, mostra o texto agendado.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { Field } from '@/components/Form/Field';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { Badge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

import { useLanguage } from '@/hooks/useLanguage';

import { todayYmd } from '@/utils/fiscalCodeRules';
import { NOTE_MESSAGE_ITEM_LIMIT } from '@/utils/noteMessages';

import {
  type NoteMessageEditable,
  type NoteMessageOptions,
  noteMessageQueryKey,
  previewNoteMessage,
} from '@/pages/Fiscal/prototype/noteMessageService';

type Destination = 'dentro' | 'fora' | 'exterior';
type Option = { value: string; label: string };

/** UF de outro estado do exemplo (destinatário fictício). */
const otherUf = (uf: string) => (uf === 'SP' ? 'MG' : 'SP');

export interface NoteMessagePreviewPanelProps {
  message: NoteMessageEditable;
  /** Mensagem gravada que o rascunho substitui; `null` na criação. */
  messageUuid: string | null;
  options: NoteMessageOptions | undefined;
}

export function NoteMessagePreviewPanel({ message, messageUuid, options }: NoteMessagePreviewPanelProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.noteMessages;
  const P = text.preview;

  const issuers = options?.issuers ?? [];
  const operations = options?.operations ?? [];
  const [issuerUuid, setIssuerUuid] = useState<string | null>(null);
  const [operationUuid, setOperationUuid] = useState<string | null>(null);
  const [destination, setDestination] = useState<Destination>(message.destination === 'fora' ? 'fora' : 'dentro');
  const [on, setOn] = useState(todayYmd());

  // Padrões: um emissor dentro do escopo da mensagem (o próprio emissor, um da fazenda ou um da UF) e a primeira
  // Operação ligada, para a mensagem aparecer na primeira prévia.
  useEffect(() => {
    if (!issuerUuid && issuers.length) {
      const inScope =
        message.scope_kind === 'emissor'
          ? issuers.find((i) => i.uuid === message.scope_uuid)
          : message.scope_kind === 'fazenda'
            ? issuers.find((i) => i.farm_uuid === message.scope_uuid && (!message.uf || i.uf === message.uf))
            : undefined;
      setIssuerUuid((inScope ?? issuers.find((i) => i.uf === message.uf) ?? issuers[0]).uuid);
    }
    if (!operationUuid && operations.length) {
      setOperationUuid(message.operation_uuids[0] ?? operations.find((o) => o.is_enabled)?.uuid ?? operations[0].uuid);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  // O texto muda a cada tecla: a pré-visualização espera a pessoa parar de digitar.
  const [debounced, setDebounced] = useState(message);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(message), 300);
    return () => window.clearTimeout(timer);
  }, [message]);

  const issuer = issuers.find((i) => i.uuid === issuerUuid);
  const destinationUf = !issuer ? '' : destination === 'exterior' ? 'EX' : destination === 'fora' ? otherUf(issuer.uf) : issuer.uf;
  const input = useMemo(
    () =>
      issuer && operationUuid
        ? { message: debounced, message_uuid: messageUuid, issuer_uuid: issuer.uuid, operation_uuid: operationUuid, destination_uf: destinationUf, on }
        : null,
    [debounced, messageUuid, issuer, operationUuid, destinationUf, on]
  );

  const query = useQuery({
    queryKey: [noteMessageQueryKey.preview, input],
    queryFn: () => previewNoteMessage(input as NonNullable<typeof input>),
    enabled: !!input,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
  const preview = query.data;

  const issuerOptions: Option[] = issuers.map((i) => ({ value: i.uuid, label: `${i.name} · ${i.uf}` }));
  const operationOptions: Option[] = operations
    .filter((o) => o.is_enabled || message.operation_uuids.includes(o.uuid))
    .map((o) => ({ value: o.uuid, label: o.name }));

  return (
    <FormSection title={text.detail.sections.preview} hint={text.detail.hints.preview}>
      <Stack gap={4}>
        <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} gap={4} alignItems="end">
          <Select
            name="preview_issuer"
            label={P.issuer}
            options={issuerOptions}
            value={issuerOptions.find((o) => o.value === issuerUuid) ?? null}
            onChange={(o) => setIssuerUuid((o as Option | null)?.value ?? null)}
            noClearable
          />
          <Select
            name="preview_operation"
            label={P.operation}
            options={operationOptions}
            value={operationOptions.find((o) => o.value === operationUuid) ?? null}
            onChange={(o) => setOperationUuid((o as Option | null)?.value ?? null)}
            noClearable
          />
          <Field label={P.destination}>
            <Box>
              <SegmentedControl<Destination>
                ariaLabel={P.destination}
                value={destination}
                onChange={setDestination}
                options={[
                  { key: 'dentro', label: P.destinationOptions.dentro },
                  { key: 'fora', label: P.destinationOptions.fora },
                  { key: 'exterior', label: P.destinationOptions.exterior },
                ]}
              />
            </Box>
          </Field>
          <Input name="preview_on" type="date" label={P.date} value={on} onChange={(e) => setOn(e.target.value || todayYmd())} />
        </SimpleGrid>

        {!input && (
          <Text fontSize="sm" color="fg.muted">
            {P.choose}
          </Text>
        )}

        {preview?.not_applied && (
          <Flex align="center" gap={2} color="fg.muted">
            <Icon name="info" size={14} />
            <Text fontSize="sm">{P.notApplied[preview.not_applied]}</Text>
          </Flex>
        )}

        {preview && (
          <Stack gap={3} aria-live="polite">
            {preview.items.map((item, index) => (
              <Box key={item.key} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" p={3} bg="cardBG">
                <Flex align="center" justify="space-between" gap={2} wrap="wrap" mb={2}>
                  <Text fontWeight="semibold" fontSize="md">
                    {P.item.replace('{n}', String(index + 1)).replace('{product}', item.product)}
                  </Text>
                  {item.includes_message && <Badge label={P.thisMessage} variant="info" />}
                </Flex>
                {item.text ? (
                  <Text fontSize="md" whiteSpace="pre-wrap" wordBreak="break-word">
                    {item.text}
                  </Text>
                ) : (
                  <Text fontSize="sm" color="fg.muted">
                    {P.emptyItem}
                  </Text>
                )}
                <Flex align="center" gap={2} mt={2} wrap="wrap">
                  <Text fontSize="sm" color={item.over_limit ? 'feedBack.errorMain' : 'fg.muted'}>
                    {P.length.replace('{count}', String(item.length)).replace('{max}', String(NOTE_MESSAGE_ITEM_LIMIT))}
                  </Text>
                  {item.over_limit && <Badge label={P.overLimit.replace('{max}', String(NOTE_MESSAGE_ITEM_LIMIT))} variant="danger" />}
                </Flex>
              </Box>
            ))}
          </Stack>
        )}
      </Stack>
    </FormSection>
  );
}
