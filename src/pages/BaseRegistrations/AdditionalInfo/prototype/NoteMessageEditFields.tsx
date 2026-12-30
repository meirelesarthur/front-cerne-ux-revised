// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageEditFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — criação e edição da mensagem da nota
// (T-08, ESP-09), na ordem do front oficial (29/12/2026): Identificação ("Começar de" na criação, "Origem" só em leitura
// na edição, e o título); Texto (variáveis por botão, contador, destaque da variável fora da lista e, na edição, "Texto
// vale a partir de"); Destino no XML e produtos ("Enviar para", vários produtos, ativa); Onde esta mensagem sai.
// -----------------------------------------------------------------------------

import { useRef } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import { todayYmd } from '@/utils/fiscalCodeRules';
import { messageTokens, NOTE_MESSAGE_TEXT_MAX, NOTE_MESSAGE_VARIABLES, NOTE_MESSAGE_XML_TARGETS } from '@/utils/noteMessages';

import type { NoteMessageDetail, NoteMessageEditable, NoteMessageOptions, NoteMessageTemplate } from '@/pages/Fiscal/prototype/noteMessageService';

import { BLANK_TEMPLATE, type NoteMessageFormErrors } from './noteMessageFormCheck';
import { NoteMessageLinksTable } from './NoteMessageLinksTable';
import { originLabel, VariableText } from './noteMessageView';

type Option = { value: string; label: string };

export interface NoteMessageEditFieldsProps {
  draft: NoteMessageEditable;
  onChange: (patch: Partial<NoteMessageEditable>) => void;
  errors: NoteMessageFormErrors;
  options: NoteMessageOptions | undefined;
  /** Na edição: a mensagem gravada (a origem não muda depois). */
  detail?: NoteMessageDetail | null;
  /** Só na criação: o modelo de partida. */
  creating?: {
    templates: NoteMessageTemplate[];
    templateUuid: string | null;
    /** `blank` = a pessoa escolheu "Em branco" (07/12/2026). */
    onTemplate: (template: NoteMessageTemplate | null, blank?: boolean) => void;
  };
}

export function NoteMessageEditFields({ draft, onChange, errors, options, detail, creating }: NoteMessageEditFieldsProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.noteMessages;
  const S = text.detail.sections;
  const F = text.detail.fields;
  const H = text.detail.hints;
  const textRef = useRef<HTMLTextAreaElement>(null);

  const productOptions: Option[] = (options?.products ?? []).map((p) => ({ value: p.uuid, label: p.name }));
  const targetOptions = NOTE_MESSAGE_XML_TARGETS.map((value) => ({ value, label: text.xmlTarget[value] }));
  const templateOptions: Option[] = [
    { value: BLANK_TEMPLATE, label: text.origin.blank },
    ...(creating?.templates ?? []).map((t) => ({ value: t.uuid, label: `${t.code} — ${t.title}` })),
  ];

  function insertVariable(name: string) {
    const token = `{${name}}`;
    const el = textRef.current;
    const start = el?.selectionStart ?? draft.text.length;
    const end = el?.selectionEnd ?? start;
    onChange({ text: `${draft.text.slice(0, start)}${token}${draft.text.slice(end)}` });
    window.setTimeout(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    }, 0);
  }

  return (
    <Stack gap={6}>
      <FormSection title={S.general} columns={2}>
        {creating ? (
          <Select
            name="template_uuid"
            label={F.startFrom}
            tooltip={H.startFrom}
            ariaLabel={F.startFrom}
            placeholder={text.detail.startFromPlaceholder}
            options={templateOptions}
            value={templateOptions.find((o) => o.value === creating.templateUuid) ?? null}
            onChange={(o: Option | null) => creating.onTemplate(creating.templates.find((t) => t.uuid === o?.value) ?? null, o?.value === BLANK_TEMPLATE)}
            error={errors.template}
            isRequired
            noClearable
          />
        ) : (
          <DetailGrid columns={{ base: 1 }} items={[{ label: F.template, value: originLabel(text, detail?.template ?? null) }]} />
        )}
        <Input
          name="title"
          label={F.title}
          value={draft.title}
          maxLength={80}
          onChange={(e) => onChange({ title: e.target.value })}
          error={errors.title}
          isRequired
        />
      </FormSection>

      <FormSection title={S.text}>
        <Stack gap={3}>
          <Flex align="center" gap={2} wrap="wrap">
            <Text fontSize="sm" color="fg.muted">
              {text.detail.insertVariable}
            </Text>
            {NOTE_MESSAGE_VARIABLES.map((name) => (
              <Button key={name} title={text.variables[name]} variant="secondary" size="xs" type="button" onClick={() => insertVariable(name)} />
            ))}
          </Flex>
          <Textarea
            ref={textRef}
            name="text"
            label={F.text}
            value={draft.text}
            onChange={(e) => onChange({ text: e.target.value })}
            error={errors.text}
            helperText={text.detail.textCounter.replace('{count}', String(draft.text.length)).replace('{max}', String(NOTE_MESSAGE_TEXT_MAX))}
            isRequired
            rows={5}
          />
          {messageTokens(draft.text).length > 0 && (
            <Box borderWidth="1px" borderColor={errors.text ? 'feedBack.errorMain' : 'semanticNeutral.200'} borderRadius="md" p={3} bg="semanticNeutral.100">
              <VariableText value={draft.text} ariaLabel={text.detail.textWithVariables} />
            </Box>
          )}
          {!creating && (
            <Box maxW="260px">
              <Input
                name="text_valid_from"
                type="date"
                label={F.textValidFrom}
                tooltip={H.textValidFrom}
                min={todayYmd()}
                value={draft.text_valid_from ?? ''}
                onChange={(e) => onChange({ text_valid_from: e.target.value || null })}
                error={errors.textValidFrom}
              />
            </Box>
          )}
        </Stack>
      </FormSection>

      <FormSection title={S.target} columns={2}>
        <Select
          name="xml_target"
          label={F.xmlTarget}
          tooltip={H.xmlTarget}
          ariaLabel={F.xmlTarget}
          options={targetOptions}
          value={targetOptions.find((o) => o.value === draft.xml_target) ?? null}
          onChange={(o: (typeof targetOptions)[number] | null) => onChange({ xml_target: o?.value ?? 'taxpayer' })}
          noClearable
        />
        <Select
          name="product_uuids"
          label={F.products}
          tooltip={H.products}
          ariaLabel={F.products}
          placeholder={text.allProducts}
          options={productOptions}
          multiple
          value={productOptions.filter((o) => draft.product_uuids.includes(o.value))}
          onChange={(selected: Option[] | null) => onChange({ product_uuids: (selected ?? []).map((o) => o.value) })}
        />
        <ToggleRow label={F.status} checked={draft.is_enabled} onChange={(checked) => onChange({ is_enabled: checked })} />
      </FormSection>

      <FormSection title={S.operations} hint={text.links.hint}>
        <NoteMessageLinksTable links={draft.links} options={options} onChange={(links) => onChange({ links })} errors={errors.links} />
      </FormSection>
    </Stack>
  );
}
