// src/pages/BaseRegistrations/TaxReform/shared/TaxReformRowDialog.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma (porte do front oficial, ajustes fiscais 18-21/12/2026) — nova linha / alterar linha de qualquer
// tabela, em DOIS passos no mesmo diálogo (`CustomDialog` do kit):
//   1. Formulário (campos do kit lado a lado, na ordem do ERP): `Input` (texto, número, percentual, data, ano),
//      `Textarea`, `ToggleRow` (Sim/Não), `Select` (lista), `Checkbox` (escolha múltipla) e o seletor de município
//      ("Nome — UF"). A chave natural só se digita ao criar. Campo que o Cerne ainda não usa leva a nota discreta.
//      Campo da lei não tem mais selo (29/12/2026, front oficial): o aviso vem na confirmação.
//   2. Confirmação: o que muda (antes → depois), os avisos do servidor (não impedem gravar) e o MOTIVO, obrigatório em
//      toda gravação. A recusa do servidor volta para o campo certo (ex.: a combinação repetida da Classificação do
//      destinatário cai no primeiro marcador ligado).
// Escolha exclusiva (`exclusiveChoice` na configuração; 5110, decisão do dono de 20/12): ao criar, "Informar: Por CFOP |
// Por Operação" (rádio do kit) mostra só o campo escolhido (obrigatório), limpa o outro e só ele vai no corpo.
// Conteúdo extra na edição (`TaxReformEditExtraProvider`): a seção "CSTs ligados" da Classe tributária.
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { Checkbox } from '@/components/ui/checkbox';
import { Radio, RadioGroup } from '@/components/ui/radio';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import type { TaxReformRow, TaxReformWarning } from '@/@types/v2/TaxReform';

import { MunicipalityPicker } from './MunicipalityPicker';
import { useTaxReformEditExtra } from './TaxReformEditExtra';
import { readTaxReformError } from './taxReformErrors';
import {
  buildFormValues,
  buildPayload,
  changedFields,
  isFieldUnused,
  joinMultiselect,
  multiselectCodes,
  type TaxReformField,
  type TaxReformFieldErrorCode,
  type TaxReformFormValues,
  type TaxReformResourceConfig,
  touchesLawField,
  validateForm,
} from './taxReformFields';
import { formatFormValue } from './taxReformFormat';
import { UnusedNote } from './TaxReformMarks';
import { TAX_REFORM_WARNING_CODES, warningKey, warningText } from './taxReformWarnings';
import { useTaxReformCheck, useTaxReformMutations } from './useTaxReform';
import { useTaxReformContext } from './useTaxReformContext';

export interface TaxReformRowDialogProps {
  isOpen: boolean;
  onClose: () => void;
  config: TaxReformResourceConfig;
  /** `null` = nova linha. */
  row: TaxReformRow | null;
  /** Marcas que vieram da lista (`meta`); sem elas valem as de reserva da configuração. */
  unusedFields: string[];
  lawFields: string[];
  /** Campos que a tela quer travar nesta linha (ex.: ano da linha protegida), além da chave. */
  lockedFields?: string[];
  /** Conteúdo da tela no passo de confirmação, antes de "O que muda". */
  confirmExtra?: (context: TaxReformConfirmContext) => ReactNode;
}

/** O que a tela recebe para montar o conteúdo extra da confirmação. */
export interface TaxReformConfirmContext {
  values: TaxReformFormValues;
  mode: 'create' | 'edit';
  /** Avisos que o servidor devolveu ao conferir (ou lista vazia se a conferência falhou). */
  warnings: TaxReformWarning[];
  row: TaxReformRow | null;
}

/** Uma opção da escolha exclusiva: o rótulo e o campo (`name`) que ela mostra. */
export interface TaxReformExclusiveOption {
  value: string;
  label: string;
  field: string;
}

/** Escolha exclusiva entre campos: a linha tem exatamente UM deles (ex.: CFOP ou Operação na 5110). */
export interface TaxReformExclusiveChoice {
  label: string;
  options: TaxReformExclusiveOption[];
  hint?: string;
}

/** Configuração com a escolha exclusiva (o restante segue `TaxReformResourceConfig`). */
export type TaxReformExclusiveResourceConfig = TaxReformResourceConfig & {
  exclusiveChoice?: TaxReformExclusiveChoice;
};

type Step = 'form' | 'confirm';

const isEmptyValue = (value: string | boolean | undefined) =>
  value === undefined || value === false || String(value).trim() === '';

// Objeto de referência da resposta (`city` = `{ ibge_code, name, uf }`), para mostrar o valor já gravado.
function readFieldValueObject(row: TaxReformRow, key: string) {
  const value = row[key];
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

export function TaxReformRowDialog({
  isOpen,
  onClose,
  config,
  row,
  unusedFields,
  lawFields,
  lockedFields = [],
  confirmExtra,
}: TaxReformRowDialogProps) {
  const { languageGB, text, kit, format } = useTaxReformContext();
  const mode: 'create' | 'edit' = row ? 'edit' : 'create';
  const mutations = useTaxReformMutations(config.resource);
  const check = useTaxReformCheck(config.resource);
  const editExtra = useTaxReformEditExtra();

  const initial = useMemo(() => buildFormValues(config.fields, row), [config.fields, row]);
  const exclusive = (config as TaxReformExclusiveResourceConfig).exclusiveChoice;
  const firstChoice = exclusive?.options[0]?.value ?? '';
  const [values, setValues] = useState<TaxReformFormValues>(initial);
  const [choice, setChoice] = useState(firstChoice);
  const [step, setStep] = useState<Step>('form');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<TaxReformWarning[]>([]);
  const [checkFailed, setCheckFailed] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setValues(initial);
    setChoice(firstChoice);
    setStep('form');
    setErrors({});
    setFormNotice(null);
    setWarnings([]);
    setCheckFailed(false);
    setReason('');
    setReasonError(undefined);
    setServerError(undefined);
  }, [isOpen, initial, firstChoice]);

  // Campos que a escolha exclusiva esconde. Ao criar: os das opções não escolhidas. Ao alterar (chave travada): os
  // vazios, quando a linha tem algum deles preenchido.
  const hiddenFields = useMemo(() => {
    if (!exclusive) return [] as string[];
    const optionFields = exclusive.options.map((option) => option.field);
    if (mode === 'create') {
      return exclusive.options.filter((option) => option.value !== choice).map((option) => option.field);
    }
    const filled = optionFields.filter((name) => !isEmptyValue(initial[name]));
    return filled.length > 0 ? optionFields.filter((name) => !filled.includes(name)) : [];
  }, [exclusive, mode, choice, initial]);
  const chosenField = exclusive && mode === 'create' ? exclusive.options.find((option) => option.value === choice)?.field : undefined;
  const activeFields = useMemo(() => {
    if (!exclusive || mode !== 'create') return config.fields;
    return config.fields
      .filter((field) => !hiddenFields.includes(field.name))
      .map((field) => (field.name === chosenField ? { ...field, required: true } : field));
  }, [exclusive, mode, chosenField, hiddenFields, config.fields]);

  const fieldTexts = text.form.fieldErrors as Record<TaxReformFieldErrorCode, string>;
  const changes = useMemo(() => changedFields(activeFields, initial, values, mode), [activeFields, initial, values, mode]);
  const labelOf = (name: string) => config.fields.find((field) => field.name === name)?.label ?? name;

  function setValue(name: string, value: string | boolean) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
    setFormNotice(null);
  }

  // Troca "Por A / Por B": limpa o campo que sai de cena (a linha nunca leva os dois).
  function changeChoice(next: string) {
    if (!exclusive || next === choice) return;
    const cleared = exclusive.options.filter((option) => option.value !== next).map((option) => option.field);
    setChoice(next);
    setValues((current) => ({ ...current, ...Object.fromEntries(cleared.map((name) => [name, ''])) }));
    setErrors({});
    setFormNotice(null);
  }

  // Recusa de campo: a mensagem vai no campo; se o campo está escondido pela escolha, sobe para o aviso do formulário.
  function showFieldErrors(fields: Record<string, string>, fallback?: string) {
    setErrors(fields);
    const hidden = Object.entries(fields).find(([name]) => hiddenFields.includes(name));
    setFormNotice(hidden ? hidden[1] : (fallback ?? null));
  }

  async function goToConfirm() {
    const invalid = validateForm(activeFields, values, mode);
    if (Object.keys(invalid).length > 0) {
      setErrors(Object.fromEntries(Object.entries(invalid).map(([name, code]) => [name, fieldTexts[code]])));
      return;
    }
    if (mode === 'edit' && changes.length === 0) {
      setFormNotice(text.confirm.noChanges);
      return;
    }
    setBusy(true);
    setCheckFailed(false);
    try {
      const serverWarnings = await check.mutateAsync({
        payload: buildPayload(activeFields, values, mode, config.fixedPayload),
        uuid: row?.uuid,
      });
      setWarnings(serverWarnings);
    } catch (error) {
      const problem = readTaxReformError(error, config.fields, text.errors);
      if (problem.copyNotReady || problem.status === 403) {
        setFormNotice(problem.message);
        return;
      }
      if (Object.keys(problem.fields).length > 0) {
        showFieldErrors(problem.fields);
        return;
      }
      // Recusa de regra sem campo: aparece no formulário, não passa.
      if (problem.status === 422 && problem.code && problem.message) {
        setFormNotice(problem.message);
        return;
      }
      // A conferência é só um aviso: se falhar, ainda dá para gravar (o servidor confere de novo ao gravar).
      setWarnings([]);
      setCheckFailed(true);
    } finally {
      setBusy(false);
    }
    setStep('confirm');
  }

  async function save() {
    if (!reason.trim()) {
      setReasonError(kit.changeLog.errors.reason);
      return;
    }
    setReasonError(undefined);
    setServerError(undefined);
    setBusy(true);
    try {
      const payload = { ...buildPayload(activeFields, values, mode, config.fixedPayload), reason: reason.trim() };
      if (row) await mutations.update.mutateAsync({ uuid: row.uuid, payload });
      else await mutations.create.mutateAsync(payload);
      toaster.success({ title: config.tableName, description: row ? text.toasts.saved : text.toasts.created });
      onClose();
    } catch (error) {
      const problem = readTaxReformError(error, config.fields, text.errors);
      if (problem.reason) {
        setReasonError(kit.changeLog.errors.reason);
      } else if (Object.keys(problem.fields).length > 0) {
        showFieldErrors(problem.fields, problem.message);
        setStep('form');
      } else {
        setServerError(problem.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const shownWarnings = useMemo(() => {
    if (warnings.length > 0 || !checkFailed) return warnings;
    // Sem a conferência do servidor, o aviso de dado da lei ainda sai pelo que a tela já sabe.
    if (!touchesLawField(changes, lawFields)) return warnings;
    return [
      {
        code: TAX_REFORM_WARNING_CODES.LAW_VALUE,
        message: text.warnings.lawNoSource,
        fields: changes.filter((change) => lawFields.includes(change.field.name)).map((c) => c.field.name),
      },
    ] as TaxReformWarning[];
  }, [warnings, checkFailed, changes, lawFields, text.warnings.lawNoSource]);

  const title = (row ? text.form.editTitle : text.form.newTitle).replace('{table}', config.tableName);

  function marks(field: TaxReformField): ReactNode {
    const unused = isFieldUnused(field, unusedFields);
    const keyLocked = mode === 'edit' && !!field.key;
    // Só avisa; não impede seguir (a regra de verdade é do servidor).
    const warning = errors[field.name] ? null : (field.warning?.(values) ?? null);
    if (!unused && !keyLocked && !warning) return null;
    return (
      <Flex align="center" gap={2} wrap="wrap">
        {warning && (
          <Text fontSize="sm" color="feedBack.warnText" role="status" data-testid={`field-warning-${field.name}`}>
            {warning}
          </Text>
        )}
        {unused && <UnusedNote text={text.notUsed} />}
        {keyLocked && (
          <Text fontSize="xs" color="fg.muted">
            {text.form.keyLocked}
          </Text>
        )}
      </Flex>
    );
  }

  function renderField(field: TaxReformField) {
    const id = `tax-reform-field-${field.name}`;
    const value = values[field.name];
    const locked = (mode === 'edit' && !!field.key) || lockedFields.includes(field.name) || busy;
    const error = errors[field.name];
    const required = (field.required || field.name === chosenField) && !(field.generated && mode === 'create');

    let control: ReactNode;
    if (field.kind === 'bool') {
      control = (
        <Stack gap={1}>
          <ToggleRow label={field.label} checked={value === true} onChange={(next) => setValue(field.name, next)} hint={field.hint} disabled={locked} />
          {error && (
            <Text fontSize="sm" color="fg.error" role="alert" data-testid={`field-error-${field.name}`}>
              {error}
            </Text>
          )}
        </Stack>
      );
    } else if (field.kind === 'multiselect') {
      const checked = multiselectCodes(value);
      control = (
        <Stack gap={2}>
          <Text fontSize="md" fontWeight="medium" color="strongText">
            {field.label}
            {required ? ' *' : ''}
          </Text>
          <Flex role="group" aria-label={field.label} wrap="wrap" gap={3} data-testid={id}>
            {(field.options ?? []).map((option) => (
              <Checkbox
                key={option.value}
                checked={checked.includes(option.value)}
                disabled={locked}
                onCheckedChange={(details: { checked: boolean | 'indeterminate' }) =>
                  setValue(
                    field.name,
                    joinMultiselect(
                      details.checked === true ? [...checked, option.value] : checked.filter((code) => code !== option.value),
                      field.options
                    )
                  )
                }
                data-testid={`${id}-${option.value}`}
              >
                {option.label}
              </Checkbox>
            ))}
          </Flex>
          {field.hint && (
            <Text fontSize="sm" color="fg.muted">
              {field.hint}
            </Text>
          )}
          {error && (
            <Text fontSize="sm" color="fg.error" role="alert" data-testid={`field-error-${field.name}`}>
              {error}
            </Text>
          )}
        </Stack>
      );
    } else if (field.kind === 'select') {
      const options = [{ value: '', label: text.form.standardSelect }, ...(field.options ?? [])];
      control = (
        <Box data-testid={id}>
          <Select
            name={id}
            label={field.label}
            ariaLabel={field.label}
            isRequired={required}
            options={options}
            value={options.find((option) => option.value === String(value ?? '')) ?? options[0]}
            onChange={(option) => setValue(field.name, option?.value ?? '')}
            isDisabled={locked}
            error={error}
            helperText={error ? undefined : field.hint}
            disablePortal
            noClearable
          />
        </Box>
      );
    } else if (field.kind === 'textarea') {
      control = (
        <Textarea
          name={id}
          label={field.label}
          isRequired={required}
          rows={3}
          maxLength={field.maxLength}
          value={String(value ?? '')}
          disabled={locked}
          error={error}
          helperText={error ? undefined : field.hint}
          onChange={(event) => setValue(field.name, event.target.value)}
          data-testid={id}
        />
      );
    } else if (field.kind === 'municipality') {
      const saved = row ? readFieldValueObject(row, 'city') : null;
      control = (
        <Stack gap={1} data-testid={id}>
          <Text fontSize="md" fontWeight="medium" color="strongText">
            {field.label}
            {required ? ' *' : ''}
          </Text>
          <MunicipalityPicker
            id={id}
            label={field.label}
            value={String(value ?? '')}
            saved={saved}
            placeholder={text.form.municipalityPlaceholder}
            disabled={locked}
            invalid={!!error}
            onChange={(code) => setValue(field.name, code)}
          />
          {error ? (
            <Text fontSize="sm" color="fg.error" role="alert" data-testid={`field-error-${field.name}`}>
              {error}
            </Text>
          ) : (
            field.hint && (
              <Text fontSize="sm" color="fg.muted">
                {field.hint}
              </Text>
            )
          )}
        </Stack>
      );
    } else {
      const isYear = field.kind === 'year';
      const numeric = field.kind === 'integer' || field.kind === 'percent' || isYear;
      control = (
        <Input
          name={id}
          label={field.label}
          isRequired={required}
          type={field.kind === 'date' ? 'date' : 'text'}
          inputMode={isYear ? 'numeric' : numeric ? 'decimal' : undefined}
          maxLength={isYear ? 4 : field.maxLength}
          textAlign={numeric ? 'right' : undefined}
          value={String(value ?? '')}
          disabled={locked}
          error={error}
          helperText={error ? undefined : field.generated && mode === 'create' ? text.form.generated : field.hint}
          onChange={(event) => setValue(field.name, event.target.value)}
          data-testid={id}
        />
      );
    }

    return (
      <Stack key={field.name} gap={1} gridColumn={field.wide || field.kind === 'multiselect' ? '1 / -1' : undefined} data-testid={`field-${field.name}`}>
        {control}
        {marks(field)}
      </Stack>
    );
  }

  const formFields = config.fields.filter((field) => field.inForm !== false && !hiddenFields.includes(field.name));

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={step === 'confirm' ? text.confirm.title : title}
      subtitle={step === 'confirm' ? title : row ? config.rowLabel(row) : undefined}
      size="lg"
      preventCloseOnOutside
      scrollableBody
      footer={
        step === 'form' ? (
          <Flex gap={3}>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
            <Button
              title={text.actions.continue}
              type="button"
              onClick={goToConfirm}
              loading={busy}
              disabled={busy}
              data-testid="tax-reform-continue"
            />
          </Flex>
        ) : (
          <Flex gap={3}>
            <Button
              title={text.actions.back}
              variant="secondary"
              type="button"
              onClick={() => setStep('form')}
              disabled={busy}
              data-testid="tax-reform-back"
            />
            <Button title={text.actions.save} type="button" onClick={save} loading={busy} disabled={busy} data-testid="tax-reform-save" />
          </Flex>
        )
      }
    >
      {step === 'form' ? (
        <Stack gap={5} data-testid="tax-reform-form">
          {formNotice && (
            <Text fontSize="sm" color="fg.error" role="alert" data-testid="tax-reform-form-notice">
              {formNotice}
            </Text>
          )}
          {exclusive && mode === 'create' && (
            <Stack gap={2} data-testid="tax-reform-exclusive">
              <Text fontSize="md" fontWeight="medium" color="strongText">
                {exclusive.label}
              </Text>
              <RadioGroup
                value={choice}
                onValueChange={(details: { value: string | null }) => changeChoice(details.value ?? firstChoice)}
                disabled={busy}
                aria-label={exclusive.label}
              >
                <Flex gap={5} wrap="wrap">
                  {exclusive.options.map((option) => (
                    <Radio key={option.value} value={option.value} data-testid={`tax-reform-exclusive-${option.value}`}>
                      {option.label}
                    </Radio>
                  ))}
                </Flex>
              </RadioGroup>
              {exclusive.hint && (
                <Text fontSize="sm" color="fg.muted">
                  {exclusive.hint}
                </Text>
              )}
            </Stack>
          )}
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            {formFields.map(renderField)}
          </SimpleGrid>
          {mode === 'edit' && row && editExtra && (
            <Box borderTopWidth="1px" borderColor="semanticNeutral.200" pt={5} data-testid="tax-reform-edit-extra">
              {editExtra(row)}
            </Box>
          )}
        </Stack>
      ) : (
        <Stack gap={5} data-testid="tax-reform-confirm">
          {shownWarnings.length > 0 && (
            <BlockNotice
              reason={text.confirm.warningsTitle}
              items={shownWarnings.map((warning, index) => ({
                key: warningKey(warning, index),
                text: warningText(warning, text.warnings, labelOf, languageGB.taxReform.choice.reach.lists),
              }))}
              mt={0}
            />
          )}
          {checkFailed && (
            <Text fontSize="sm" color="fg.muted" data-testid="tax-reform-check-failed">
              {text.confirm.checkFailed}
            </Text>
          )}
          {confirmExtra?.({ values, mode, warnings, row })}
          <Stack gap={2} data-testid="tax-reform-changes">
            <Text fontSize="md" fontWeight="semibold" color="strongText">
              {text.confirm.changesTitle}
            </Text>
            <Stack as="ul" gap={1} pl={5} fontSize="md" color="strongText">
              {changes.map((change) => (
                <li key={change.field.name}>
                  {mode === 'create'
                    ? text.confirm.createLine
                        .replace('{field}', change.field.label)
                        .replace('{value}', formatFormValue(change.field, change.after, format))
                    : text.confirm.change
                        .replace('{field}', change.field.label)
                        .replace('{before}', formatFormValue(change.field, change.before, format))
                        .replace('{after}', formatFormValue(change.field, change.after, format))}
                </li>
              ))}
            </Stack>
            <Text fontSize="sm" color="fg.muted">
              {text.confirm.scope}
            </Text>
          </Stack>
          <Textarea
            name="tax-reform-reason"
            label={kit.changeLog.reasonLabel}
            placeholder={kit.changeLog.reasonPlaceholder}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            isRequired
            error={reasonError}
            rows={3}
            maxLength={500}
            data-testid="tax-reform-reason"
          />
          {serverError && (
            <Text color="fg.error" fontSize="sm" role="alert" data-testid="tax-reform-server-error">
              {serverError}
            </Text>
          )}
        </Stack>
      )}
    </CustomDialog>
  );
}

export default TaxReformRowDialog;
