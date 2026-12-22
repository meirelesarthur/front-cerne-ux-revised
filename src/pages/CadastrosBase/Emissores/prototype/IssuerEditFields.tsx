// src/pages/CadastrosBase/Emissores/prototype/IssuerEditFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — edição do emissor (T-04,
// ESP-12): dados gerais com "Vai emitir nota?" e regime, séries, inscrições, fazendas, contador, horário da
// captura, ICMS desonerado ("Vale para: este emissor"; D-18) e emissor padrão por fazenda ou pessoa (regra 7).
// Com "Não", os campos de emissão saem e a captura continua (regra 2). Ambiente e certificado não se editam aqui:
// o ambiente muda pelas ações próprias (regra 3). Campos de escrituração (D-04) e padrões fiscais guardados no
// emissor (CF-08) não aparecem.
// -----------------------------------------------------------------------------

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Field } from '@/components/Form/Field';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { PercentInput } from '@/components/Form/PercentInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/checkbox';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import type { IssuerFormErrors } from '@/pages/Fiscal/prototype/issuerFormCheck';
import type { IssuerEditable, IssuerOptions, IssuerRegime, IssuerSeriesView } from '@/pages/Fiscal/prototype/issuerService';

export interface IssuerEditFieldsProps {
  draft: IssuerEditable;
  onChange: (patch: Partial<IssuerEditable>) => void;
  /** Troca de regime passa pela confirmação reforçada com o impacto (quem chama decide). */
  onRegimeChange: (regime: IssuerRegime | null) => void;
  errors: IssuerFormErrors;
  options: IssuerOptions | undefined;
  /** Só a parte de uma aba da ficha (07/12/2026); sem ela, tudo (assistente de implantação). */
  part?: IssuerPart;
}

/**
 * As abas de edição da ficha do emissor: Dados (identificação, contador, captura) · Numeração (séries) · Inscrições e
 * fazendas · Padrões (ICMS desonerado e padrões de emissão).
 */
export type IssuerPart = 'data' | 'numbering' | 'registrations' | 'defaults';

type Option = { value: string; label: string };

export function IssuerEditFields({ draft, onChange, onRegimeChange, errors, options, part }: IssuerEditFieldsProps) {
  const show = (wanted: IssuerPart) => !part || part === wanted;
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers;
  const F = text.detail.fields;
  const H = text.detail.hints;
  const S = text.detail.sections;

  const farmOptions: Option[] = (options?.farms ?? []).map((f) => ({ value: f.uuid, label: f.name }));
  const linkedFarmOptions = farmOptions.filter((o) => draft.farm_uuids.includes(o.value));
  const userOptions: Option[] = (options?.users ?? []).map((u) => ({ value: u.uuid, label: u.name }));
  const accountantOptions: Option[] = (options?.accountants ?? []).map((a) => ({ value: a.uuid, label: `${a.name} · ${a.email}` }));
  const regimeOptions: Option[] = (['normal', 'simples'] as IssuerRegime[]).map((r) => ({ value: r, label: text.regime[r] }));
  const pick = (list: Option[], values: string[]) => list.filter((o) => values.includes(o.value));
  const values = (selected: Option[] | null) => (selected ?? []).map((o) => o.value);

  const setSeries = (index: number, patch: Partial<IssuerSeriesView>) =>
    onChange({ series: draft.series.map((s, i) => (i === index ? { ...s, ...patch } : s)) });
  const setDefaultSeries = (index: number) => onChange({ series: draft.series.map((s, i) => ({ ...s, is_default: i === index })) });
  const nextSeriesNumber = Math.max(0, ...draft.series.map((s) => s.number || 0)) + 1;

  // A frase da série vai para o campo dela: número da série ou último número.
  const lastNumberMessages = [text.errors.series.last_number, text.errors.series.last_number_decreased];
  const seriesError = (index: number, field: 'number' | 'last') => {
    const message = errors.series[index];
    if (!message) return undefined;
    return lastNumberMessages.includes(message) === (field === 'last') ? message : undefined;
  };

  const setRegistration = (index: number, value: string) =>
    onChange({ state_registrations: draft.state_registrations.map((n, i) => (i === index ? value : n)) });

  return (
    <Stack gap={6}>
      {show('data') && (
      <FormSection title={S.general} columns={2}>
        <Input name="name" label={F.name} value={draft.name} onChange={(e) => onChange({ name: e.target.value })} error={errors.name} isRequired />
        <Input name="trade_name" label={F.tradeName} value={draft.trade_name} onChange={(e) => onChange({ trade_name: e.target.value })} />
        <MaskedInput
          kind="cpfCnpj"
          name="document"
          label={F.document}
          value={draft.document}
          onChange={(event) => onChange({ document: event.target.value })}
          error={errors.document}
          isRequired
        />
        <Field label={F.issuesInvoice} tooltip={H.issuesInvoice}>
          <Box>
            <SegmentedControl<'yes' | 'no'>
              ariaLabel={F.issuesInvoice}
              value={draft.issues_invoice ? 'yes' : 'no'}
              onChange={(key) => onChange({ issues_invoice: key === 'yes' })}
              options={[
                { key: 'yes', label: text.detail.yes },
                { key: 'no', label: text.detail.no },
              ]}
            />
          </Box>
        </Field>
        {draft.issues_invoice && (
          <Select
            name="regime"
            label={F.regime}
            tooltip={H.regime}
            placeholder={text.detail.selectPlaceholder}
            options={regimeOptions}
            value={regimeOptions.find((o) => o.value === draft.regime) ?? null}
            onChange={(option) => onRegimeChange(((option as Option | null)?.value as IssuerRegime | undefined) ?? null)}
            error={errors.regime}
            noClearable
            isRequired
          />
        )}
        <ToggleRow label={F.status} checked={draft.is_enabled} onChange={(checked) => onChange({ is_enabled: checked })} />
        {/* 21/12/2026 (front oficial): alíquotas padrão de PIS e de COFINS, juntas, só quando emite nota. A ajuda é
            uma só para o par (no primeiro campo), para não repetir o mesmo texto. */}
        {draft.issues_invoice && (
          <SimpleGrid gridColumn={{ md: 'span 2' }} columns={{ base: 1, md: 2 }} gap={4}>
            <PercentInput
              name="perc_pis_padrao"
              label={F.percPisPadrao}
              tooltip={H.percPisCofins}
              maxValue={100}
              value={draft.perc_pis_padrao}
              onValueChange={(rate) => onChange({ perc_pis_padrao: rate })}
              onClear={() => onChange({ perc_pis_padrao: null })}
            />
            <PercentInput
              name="perc_cofins_padrao"
              label={F.percCofinsPadrao}
              maxValue={100}
              value={draft.perc_cofins_padrao}
              onValueChange={(rate) => onChange({ perc_cofins_padrao: rate })}
              onClear={() => onChange({ perc_cofins_padrao: null })}
            />
          </SimpleGrid>
        )}
      </FormSection>
      )}

      {draft.issues_invoice && show('numbering') && (
        <FormSection title={S.series} hint={H.series}>
          <Stack gap={3}>
            <SimpleTable
              ariaLabel={S.series}
              columns={[
                { key: 'number', header: F.series, minWidth: '120px' },
                { key: 'last', header: F.lastNumber, minWidth: '160px' },
                { key: 'default', header: F.isDefault, align: 'center' },
                { key: 'active', header: F.isActive, align: 'center' },
                { key: 'remove', header: '', align: 'right' },
              ]}
              rows={draft.series.map((s, index) => ({
                key: `series-${index}`,
                cells: {
                  number: (
                    <MaskedInput
                      kind="integer"
                      name={`series_number_${index}`}
                      aria-label={F.series}
                      value={s.number || null}
                      onValueChange={(value) => setSeries(index, { number: value ?? 0 })}
                      disabled={s.in_use}
                      error={seriesError(index, 'number')}
                    />
                  ),
                  last: (
                    <MaskedInput
                      kind="integer"
                      name={`series_last_${index}`}
                      aria-label={F.lastNumber}
                      tooltip={H.lastNumber}
                      value={s.last_number}
                      onValueChange={(value) => setSeries(index, { last_number: value ?? -1 })}
                      error={seriesError(index, 'last')}
                    />
                  ),
                  default: (
                    <Checkbox
                      aria-label={F.isDefault}
                      checked={s.is_default}
                      onCheckedChange={(e: { checked: boolean | 'indeterminate' }) => (e.checked === true ? setDefaultSeries(index) : setSeries(index, { is_default: false }))}
                    />
                  ),
                  active: (
                    <Checkbox
                      aria-label={F.isActive}
                      checked={s.is_active}
                      onCheckedChange={(e: { checked: boolean | 'indeterminate' }) => setSeries(index, { is_active: e.checked === true })}
                    />
                  ),
                  remove: s.in_use ? null : (
                    <Button
                      title={text.detail.remove}
                      variant="ghost_danger"
                      size="sm"
                      type="button"
                      onClick={() => onChange({ series: draft.series.filter((_, i) => i !== index) })}
                    />
                  ),
                },
              }))}
            />
            {errors.series_list && (
              <Text fontSize="sm" color="fg.error" role="alert">
                {errors.series_list}
              </Text>
            )}
            <Flex>
              <Button
                title={text.detail.addSeries}
                variant="secondary"
                type="button"
                onClick={() =>
                  onChange({
                    series: [
                      ...draft.series,
                      { number: nextSeriesNumber, last_number: 0, is_default: draft.series.length === 0, is_active: true, in_use: false },
                    ],
                  })
                }
              />
            </Flex>
          </Stack>
        </FormSection>
      )}

      {show('registrations') && (
      <FormSection title={S.registrations} hint={H.registrations}>
        <Stack gap={3}>
          {draft.state_registrations.map((number, index) => (
            <Flex key={`registration-${index}`} gap={3} align="flex-end">
              <Box flex="1" maxW="360px">
                <MaskedInput
                  kind="digits"
                  name={`registration_${index}`}
                  label={F.registration}
                  value={number}
                  onChange={(event) => setRegistration(index, event.target.value)}
                  error={errors.registrations[index]}
                />
              </Box>
              <Button
                title={text.detail.remove}
                variant="ghost_danger"
                type="button"
                onClick={() => onChange({ state_registrations: draft.state_registrations.filter((_, i) => i !== index) })}
              />
            </Flex>
          ))}
          {errors.registrations_list && (
            <Text fontSize="sm" color="fg.error" role="alert">
              {errors.registrations_list}
            </Text>
          )}
          <Flex>
            <Button
              title={text.detail.addRegistration}
              variant="secondary"
              type="button"
              onClick={() => onChange({ state_registrations: [...draft.state_registrations, ''] })}
            />
          </Flex>
        </Stack>
      </FormSection>
      )}

      <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
        {show('registrations') && (
        <FormSection title={S.farms} hint={H.farms}>
          <Select
            name="farm_uuids"
            label={F.farms}
            placeholder={text.detail.selectPlaceholder}
            options={farmOptions}
            multiple
            value={pick(farmOptions, draft.farm_uuids)}
            onChange={(selected) => {
              const farms = values(selected as Option[] | null);
              onChange({ farm_uuids: farms, default_farm_uuids: draft.default_farm_uuids.filter((uuid) => farms.includes(uuid)) });
            }}
          />
        </FormSection>
        )}
        {show('data') && (
        <FormSection title={S.accountant} hint={H.accountant}>
          <Select
            name="accountant_uuid"
            label={F.accountant}
            placeholder={text.detail.selectPlaceholder}
            options={accountantOptions}
            value={accountantOptions.find((o) => o.value === draft.accountant_uuid) ?? null}
            onChange={(option) => onChange({ accountant_uuid: (option as Option | null)?.value ?? null })}
          />
        </FormSection>
        )}
      </SimpleGrid>

      {show('data') && (
      <FormSection title={S.capture} hint={H.captureTime}>
        <Box maxW="200px">
          <Input
            name="capture_time"
            type="time"
            label={F.captureTime}
            value={draft.capture_time}
            onChange={(e) => onChange({ capture_time: e.target.value })}
            error={errors.capture_time}
            isRequired
          />
        </Box>
      </FormSection>
      )}

      {draft.issues_invoice && show('defaults') && (
        <FormSection title={S.icmsRelief}>
          <Stack gap={2} id="icms-desonerado">
            <ToggleRow label={F.icmsRelief} hint={H.icmsRelief} checked={draft.icms_relief} onChange={(checked) => onChange({ icms_relief: checked })} />
            <Flex>
              <Badge label={F.appliesTo} variant="info" />
            </Flex>
          </Stack>
        </FormSection>
      )}

      {draft.issues_invoice && show('defaults') && (
        <FormSection title={S.defaults} hint={H.defaults} columns={2}>
          <Select
            name="default_farm_uuids"
            label={F.defaultFarms}
            placeholder={text.detail.selectPlaceholder}
            options={linkedFarmOptions}
            multiple
            value={pick(linkedFarmOptions, draft.default_farm_uuids)}
            onChange={(selected) => onChange({ default_farm_uuids: values(selected as Option[] | null) })}
          />
          <Select
            name="default_user_uuids"
            label={F.defaultUsers}
            placeholder={text.detail.selectPlaceholder}
            options={userOptions}
            multiple
            value={pick(userOptions, draft.default_user_uuids)}
            onChange={(selected) => onChange({ default_user_uuids: values(selected as Option[] | null) })}
          />
        </FormSection>
      )}
    </Stack>
  );
}

export default IssuerEditFields;
