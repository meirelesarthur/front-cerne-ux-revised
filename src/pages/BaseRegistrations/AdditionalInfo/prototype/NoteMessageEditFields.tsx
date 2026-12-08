// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageEditFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — edição da mensagem da nota (T-08,
// ESP-09): na criação, o modelo de partida (regra 1); título e situação; texto com inserção de variável da lista
// fechada e a variável fora da lista destacada no próprio texto (regra 2, aceite 4); UF de emissão, dentro/fora/
// ambos, produto e escopo (regra 3); Operações ligadas (regra 4). O aviso "Textos com fundamento legal devem ser
// conferidos pelo seu contador" fica na dica do campo Texto (alta fidelidade).
// -----------------------------------------------------------------------------

import { useRef } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Field } from '@/components/Form/Field';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import { messageTokens, NOTE_MESSAGE_TEXT_MAX, NOTE_MESSAGE_VARIABLES, type NoteMessageDestination, type NoteMessageScopeKind } from '@/utils/noteMessages';

import type { NoteMessageEditable, NoteMessageOptions, NoteMessageTemplate } from '@/pages/Fiscal/prototype/noteMessageService';

import { BLANK_TEMPLATE, type NoteMessageFormErrors } from './noteMessageFormCheck';
import { VariableText } from './noteMessageView';

type Option = { value: string; label: string };

export interface NoteMessageEditFieldsProps {
  draft: NoteMessageEditable;
  onChange: (patch: Partial<NoteMessageEditable>) => void;
  errors: NoteMessageFormErrors;
  options: NoteMessageOptions | undefined;
  /** Só na criação: o modelo de partida. */
  creating?: {
    templates: NoteMessageTemplate[];
    templateUuid: string | null;
    /** `blank` = a pessoa escolheu "Em branco" (07/12/2026). */
    onTemplate: (template: NoteMessageTemplate | null, blank?: boolean) => void;
  };
  /** Só a parte de uma aba da ficha (07/12/2026): o texto e onde vale, ou as Operações ligadas; sem ela, tudo. */
  part?: 'data' | 'operations';
}

export function NoteMessageEditFields({ draft, onChange, errors, options, creating, part }: NoteMessageEditFieldsProps) {
  const showData = !part || part === 'data';
  const { languageGB } = useLanguage();
  const text = languageGB.noteMessages;
  const S = text.detail.sections;
  const F = text.detail.fields;
  const H = text.detail.hints;
  const textRef = useRef<HTMLTextAreaElement>(null);

  const ufOptions: Option[] = [{ value: '', label: text.allUfs }, ...(options?.ufs ?? []).map((uf) => ({ value: uf, label: uf }))];
  const productOptions: Option[] = [{ value: '', label: text.allProducts }, ...(options?.products ?? []).map((p) => ({ value: p.uuid, label: p.name }))];
  const farmOptions: Option[] = (options?.farms ?? []).map((f) => ({ value: f.uuid, label: f.name }));
  const issuerOptions: Option[] = (options?.issuers ?? []).map((i) => ({ value: i.uuid, label: `${i.name} · ${i.uf}` }));
  const operationOptions: Option[] = (options?.operations ?? [])
    .filter((o) => o.is_enabled || draft.operation_uuids.includes(o.uuid))
    .map((o) => ({ value: o.uuid, label: o.is_enabled ? o.name : `${o.name} (${text.detail.operationStatus.inactive})` }));
  const templateOptions: Option[] = [
    { value: BLANK_TEMPLATE, label: text.templates.blank },
    ...(creating?.templates ?? []).map((t) => ({ value: t.uuid, label: t.title })),
  ];
  const chosenTemplate = creating?.templates.find((t) => t.uuid === creating.templateUuid) ?? null;

  function insertVariable(name: string) {
    const token = `{${name}}`;
    const el = textRef.current;
    const start = el?.selectionStart ?? draft.text.length;
    const end = el?.selectionEnd ?? start;
    const next = `${draft.text.slice(0, start)}${token}${draft.text.slice(end)}`;
    onChange({ text: next });
    window.setTimeout(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    }, 0);
  }

  const hasTokens = messageTokens(draft.text).length > 0;

  return (
    <Stack gap={6}>
      {creating && showData && (
        <FormSection title={S.template} hint={H.template}>
          <Stack gap={2}>
            <Select
              name="template_uuid"
              label={F.template}
              placeholder={text.detail.selectPlaceholder}
              options={templateOptions}
              value={templateOptions.find((o) => o.value === creating.templateUuid) ?? null}
              onChange={(o) => {
                const value = (o as Option | null)?.value;
                creating.onTemplate(creating.templates.find((t) => t.uuid === value) ?? null, value === BLANK_TEMPLATE);
              }}
              error={errors.template}
              isRequired
              noClearable
            />
            {chosenTemplate && (
              <Text fontSize="sm" color="fg.muted">
                {chosenTemplate.usage}
              </Text>
            )}
          </Stack>
        </FormSection>
      )}

      {showData && (
      <FormSection title={S.general} columns={2}>
        <Input name="title" label={F.title} value={draft.title} onChange={(e) => onChange({ title: e.target.value })} error={errors.title} isRequired />
        <ToggleRow label={F.status} checked={draft.is_enabled} onChange={(checked) => onChange({ is_enabled: checked })} />
      </FormSection>
      )}

      {showData && (
      <FormSection title={S.text}>
        <Stack gap={3}>
          <Textarea
            ref={textRef}
            name="text"
            label={F.text}
            tooltip={H.text}
            value={draft.text}
            onChange={(e) => onChange({ text: e.target.value })}
            error={errors.text}
            helperText={text.detail.textCounter.replace('{count}', String(draft.text.length)).replace('{max}', String(NOTE_MESSAGE_TEXT_MAX))}
            isRequired
            rows={5}
          />
          <Flex align="center" gap={2} wrap="wrap">
            <Text fontSize="sm" color="fg.muted">
              {text.detail.insertVariable}
            </Text>
            {NOTE_MESSAGE_VARIABLES.map((name) => (
              <Button key={name} title={text.variables[name]} variant="secondary" size="xs" type="button" onClick={() => insertVariable(name)} />
            ))}
          </Flex>
          {hasTokens && (
            <Box borderWidth="1px" borderColor={errors.text ? 'feedBack.errorMain' : 'semanticNeutral.200'} borderRadius="md" p={3} bg="semanticNeutral.100">
              <VariableText value={draft.text} ariaLabel={text.detail.textWithVariables} />
            </Box>
          )}
        </Stack>
      </FormSection>
      )}

      {showData && (
      <FormSection title={S.where} columns={2}>
        <Select
          name="uf"
          label={F.uf}
          tooltip={H.uf}
          options={ufOptions}
          value={ufOptions.find((o) => o.value === (draft.uf ?? '')) ?? ufOptions[0]}
          onChange={(o) => onChange({ uf: (o as Option | null)?.value || null })}
          noClearable
        />
        <Field label={F.destination} tooltip={H.destination}>
          <Box>
            <SegmentedControl<NoteMessageDestination>
              ariaLabel={F.destination}
              value={draft.destination}
              onChange={(key) => onChange({ destination: key })}
              options={(['dentro', 'fora', 'ambos'] as NoteMessageDestination[]).map((key) => ({ key, label: text.destination[key] }))}
            />
          </Box>
        </Field>
        <Select
          name="product_uuid"
          label={F.product}
          tooltip={H.product}
          options={productOptions}
          value={productOptions.find((o) => o.value === (draft.product_uuid ?? '')) ?? productOptions[0]}
          onChange={(o) => onChange({ product_uuid: (o as Option | null)?.value || null })}
          noClearable
        />
        <Stack gap={3}>
          <Field label={F.scopeKind} tooltip={H.scope}>
            <Box>
              <SegmentedControl<NoteMessageScopeKind>
                ariaLabel={F.scopeKind}
                value={draft.scope_kind}
                onChange={(key) => onChange({ scope_kind: key, scope_uuid: null })}
                options={(['cliente', 'fazenda', 'emissor'] as NoteMessageScopeKind[]).map((key) => ({ key, label: text.scopeKind[key] }))}
              />
            </Box>
          </Field>
          {draft.scope_kind === 'fazenda' && (
            <Select
              name="scope_uuid"
              label={F.farm}
              placeholder={text.detail.selectPlaceholder}
              options={farmOptions}
              value={farmOptions.find((o) => o.value === draft.scope_uuid) ?? null}
              onChange={(o) => onChange({ scope_uuid: (o as Option | null)?.value ?? null })}
              error={errors.scope}
              isRequired
              noClearable
            />
          )}
          {draft.scope_kind === 'emissor' && (
            <Select
              name="scope_uuid"
              label={F.issuer}
              placeholder={text.detail.selectPlaceholder}
              options={issuerOptions}
              value={issuerOptions.find((o) => o.value === draft.scope_uuid) ?? null}
              onChange={(o) => onChange({ scope_uuid: (o as Option | null)?.value ?? null })}
              error={errors.scope}
              isRequired
              noClearable
            />
          )}
        </Stack>
      </FormSection>
      )}

      {(!part || part === 'operations') && (
      <FormSection title={S.operations} hint={H.operations}>
        <Select
          name="operation_uuids"
          label={F.operations}
          placeholder={text.detail.selectPlaceholder}
          options={operationOptions}
          multiple
          value={operationOptions.filter((o) => draft.operation_uuids.includes(o.value))}
          onChange={(selected) => onChange({ operation_uuids: ((selected as Option[] | null) ?? []).map((o) => o.value) })}
        />
      </FormSection>
      )}
    </Stack>
  );
}
