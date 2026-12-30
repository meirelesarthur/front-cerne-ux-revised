// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessagePreviewPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — pré-visualização da mensagem da nota
// (T-08, ESP-09, regras 5 e 7), igual ao front oficial (29/12/2026): emissor, Operação, UF de destino, fazenda da nota e
// data; mostra se esta mensagem sai (ou por que não), as que saem com o texto pronto e para onde vão, e as que não saem
// com o motivo. Acima de 500 caracteres a nota fica com pendência (nada é cortado).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';

import { todayYmd } from '@/utils/fiscalCodeRules';
import { NOTE_MESSAGE_ITEM_LIMIT } from '@/utils/noteMessages';

import { ufOptions } from '@/constants/BaseRegistrations/options/uf-options';

import { type NoteMessageDetail, type NoteMessageOptions, noteMessageQueryKey, previewNoteMessage } from '@/pages/Fiscal/prototype/noteMessageService';

type Option = { value: string; label: string };

export interface NoteMessagePreviewPanelProps {
  message: NoteMessageDetail;
  options: NoteMessageOptions | undefined;
}

export function NoteMessagePreviewPanel({ message, options }: NoteMessagePreviewPanelProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.noteMessages;
  const P = text.preview;

  const [issuerUuid, setIssuerUuid] = useState<string | null>(null);
  const [operationUuid, setOperationUuid] = useState<string | null>(message.links[0]?.operation_uuid ?? null);
  const [destinationUf, setDestinationUf] = useState<string | null>(null);
  const [farmUuid, setFarmUuid] = useState<string | null>(null);
  const [on, setOn] = useState(todayYmd());

  const input =
    issuerUuid && operationUuid
      ? { message_uuid: message.uuid, issuer_uuid: issuerUuid, operation_uuid: operationUuid, destination_uf: destinationUf, farm_uuid: farmUuid, on }
      : null;
  const query = useQuery({
    queryKey: [noteMessageQueryKey.preview, input],
    queryFn: () => previewNoteMessage(input as NonNullable<typeof input>),
    enabled: !!input,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
  const preview = input ? query.data : undefined;
  const miss = preview?.excluded.find((m) => m.uuid === message.uuid)?.reason ?? null;

  const issuerOptions: Option[] = (options?.issuers ?? []).map((i) => ({ value: i.uuid, label: `${i.name} · ${i.uf}` }));
  const operationOptions: Option[] = (options?.operations ?? [])
    .filter((o) => o.is_enabled || message.links.some((link) => link.operation_uuid === o.uuid))
    .map((o) => ({ value: o.uuid, label: o.name }));
  const farmOptions: Option[] = (options?.farms ?? []).map((f) => ({ value: f.uuid, label: f.name }));

  return (
    <FormSection title={text.detail.sections.preview} hint={text.detail.hints.preview}>
      <Stack gap={4} data-testid="note-message-preview">
        <SimpleGrid columns={{ base: 1, md: 2, xl: 5 }} gap={4} alignItems="end">
          <Select
            name="preview_issuer"
            label={P.issuer}
            ariaLabel={P.issuer}
            placeholder={text.detail.selectPlaceholder}
            options={issuerOptions}
            value={issuerOptions.find((o) => o.value === issuerUuid) ?? null}
            onChange={(o: Option | null) => setIssuerUuid(o?.value ?? null)}
          />
          <Select
            name="preview_operation"
            label={P.operation}
            ariaLabel={P.operation}
            placeholder={text.detail.selectPlaceholder}
            options={operationOptions}
            value={operationOptions.find((o) => o.value === operationUuid) ?? null}
            onChange={(o: Option | null) => setOperationUuid(o?.value ?? null)}
          />
          <Select
            name="preview_destination_uf"
            label={P.destinationUf}
            ariaLabel={P.destinationUf}
            placeholder={P.sameUf}
            options={ufOptions}
            value={ufOptions.find((o) => o.value === destinationUf) ?? null}
            onChange={(o: Option | null) => setDestinationUf(o?.value ?? null)}
          />
          <Select
            name="preview_farm"
            label={P.farm}
            ariaLabel={P.farm}
            placeholder={P.anyFarm}
            options={farmOptions}
            value={farmOptions.find((o) => o.value === farmUuid) ?? null}
            onChange={(o: Option | null) => setFarmUuid(o?.value ?? null)}
          />
          <Input name="preview_on" type="date" label={P.date} value={on} onChange={(e) => setOn(e.target.value || todayYmd())} />
        </SimpleGrid>

        {!input && (
          <Text fontSize="sm" color="fg.muted">
            {P.choose}
          </Text>
        )}

        {preview && (
          <Stack gap={4} aria-live="polite">
            <Text fontSize="sm" color="fg.muted">
              {P.route.replace('{from}', preview.issuer_uf).replace('{to}', preview.destination_uf)}
            </Text>
            <BlockNotice tone={miss ? 'warn' : 'ok'} mt={0} reason={miss ? P.notApplied[miss] : P.applies} />

            <Stack gap={2}>
              <Text fontSize="md" fontWeight="semibold">
                {P.assembled}
              </Text>
              {preview.messages.length === 0 && (
                <Text fontSize="sm" color="fg.muted">
                  {P.noneAssembled}
                </Text>
              )}
              {preview.messages.map((m) => (
                <Box key={m.uuid} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" p={3} bg="cardBG">
                  <Flex align="center" gap={2} wrap="wrap" mb={2}>
                    <Text fontWeight="semibold" fontSize="md">
                      {m.title}
                    </Text>
                    {m.uuid === message.uuid && <Badge label={P.thisMessage} variant="info" />}
                  </Flex>
                  <Text fontSize="md" whiteSpace="pre-wrap" wordBreak="break-word">
                    {m.text}
                  </Text>
                  <Text fontSize="sm" color="fg.muted" mt={2}>
                    {P.target.replace('{target}', text.xmlTarget[m.xml_target])}
                  </Text>
                </Box>
              ))}
              {preview.over_limit && <BlockNotice mt={0} reason={P.overLimit.replace('{max}', String(NOTE_MESSAGE_ITEM_LIMIT))} />}
            </Stack>

            {preview.excluded.length > 0 && (
              <Stack gap={1}>
                <Text fontSize="md" fontWeight="semibold">
                  {P.excluded}
                </Text>
                {preview.excluded.map((m) => (
                  <Text key={m.uuid} fontSize="sm">
                    {`${m.title} — ${P.notApplied[m.reason]}`}
                  </Text>
                ))}
              </Stack>
            )}
          </Stack>
        )}
      </Stack>
    </FormSection>
  );
}
