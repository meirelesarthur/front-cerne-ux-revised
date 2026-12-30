// src/pages/CadastrosBase/Emissores/prototype/IssuerEditFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — edição do emissor (T-04,
// ESP-12): dados gerais com "Emite nota?" e regime, séries, inscrições, fazendas, contador, horário da
// captura e ICMS desonerado ("Vale para: este emissor"; D-18).
// Com "Não", os campos de emissão saem e a captura continua (regra 2). Ambiente e certificado não se editam aqui:
// o ambiente muda pelas ações próprias (regra 3).
// 29/12/2026 (igual ao front oficial): contato e endereço, CNAE, perfil SPED, autorização XML, venda a consumidor final
// e numeração de CT-e e MDF-e; o ICMS desonerado passa para "Ambiente e numeração" e o emissor padrão sai da ficha (é da
// Fazenda). A aba Padrões fica com a condição IBS/CBS, que se registra à parte (`IssuerIbsCbsConditionSection`).
// -----------------------------------------------------------------------------

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Field } from '@/components/Form/Field';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/checkbox';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import type { IssuerFormErrors } from '@/pages/Fiscal/prototype/issuerFormCheck';
import type {
  IssuerEditable,
  IssuerOptions,
  IssuerRegime,
  IssuerSeriesView,
  IssuerSpedProfile,
  IssuerTaxBurdenSource,
} from '@/pages/Fiscal/prototype/issuerService';

import { IssuerContactFields } from './IssuerContactFields';
import { IssuerPisCofinsFields } from './IssuerPisCofinsFields';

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
 * As abas da ficha do emissor: Dados (identificação, contato, contador, captura) · Ambiente e numeração (séries, CT-e e
 * MDF-e, ICMS desonerado) · Inscrições e fazendas · Padrões (condição IBS/CBS, que não se edita aqui).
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
  const accountantOptions: Option[] = (options?.accountants ?? []).map((a) => ({ value: a.uuid, label: `${a.name} · ${a.email}` }));
  const regimeOptions: Option[] = (['normal', 'simples'] as IssuerRegime[]).map((r) => ({ value: r, label: text.regime[r] }));
  const spedOptions: Option[] = (['A', 'B', 'C'] as IssuerSpedProfile[]).map((p) => ({ value: p, label: text.detail.spedProfiles[p] }));
  const burdenOptions: Option[] = (['ibpt', 'own'] as IssuerTaxBurdenSource[]).map((s) => ({ value: s, label: text.detail.taxBurdenSources[s] }));
  const otherNumbers = [
    { field: 'cte_series', label: F.cteSeries },
    { field: 'cte_last_number', label: F.cteLastNumber },
    { field: 'mdfe_series', label: F.mdfeSeries },
    { field: 'mdfe_last_number', label: F.mdfeLastNumber },
  ] as const;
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
        <Input
          name="trade_name"
          label={F.tradeName}
          value={draft.trade_name}
          onChange={(e) => onChange({ trade_name: e.target.value })}
          error={errors.fields.trade_name}
          isRequired
        />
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
        <Input name="cnae" label={F.cnae} value={draft.cnae} maxLength={20} onChange={(e) => onChange({ cnae: e.target.value })} />
        <ToggleRow label={F.status} checked={draft.is_enabled} onChange={(checked) => onChange({ is_enabled: checked })} />
        {/* 21/12/2026 (front oficial): alíquotas padrão de PIS e de COFINS, juntas, só quando emite nota. */}
        {draft.issues_invoice && (
          <Box gridColumn={{ md: 'span 2' }}>
            <IssuerPisCofinsFields regime={draft.regime} value={draft} onChange={onChange} />
          </Box>
        )}
      </FormSection>
      )}

      {show('data') && (
        <FormSection title={S.contact} hint={H.contact} columns={2}>
          <IssuerContactFields value={draft} onChange={onChange} errors={errors.fields} addressRequired contactRequired />
        </FormSection>
      )}

      {show('data') && (
        <FormSection title={S.fiscalFiles} columns={2}>
          <Select
            name="sped_profile"
            label={F.spedProfile}
            placeholder={text.detail.spedPlaceholder}
            options={spedOptions}
            value={spedOptions.find((o) => o.value === draft.sped_profile) ?? null}
            onChange={(option) => onChange({ sped_profile: ((option as Option | null)?.value as IssuerSpedProfile | undefined) ?? null })}
          />
          <MaskedInput
            kind="cpfCnpj"
            name="aut_xml"
            label={F.autXml}
            tooltip={H.autXml}
            value={draft.aut_xml}
            onChange={(event) => onChange({ aut_xml: event.target.value })}
            error={errors.fields.aut_xml}
          />
          {draft.issues_invoice && (
            <ToggleRow
              label={F.sellsToFinalConsumer}
              hint={H.sellsToFinalConsumer}
              checked={draft.sells_to_final_consumer}
              onChange={(checked) => onChange({ sells_to_final_consumer: checked, ...(checked ? {} : { tax_burden_source: null }) })}
            />
          )}
          {draft.issues_invoice && draft.sells_to_final_consumer && (
            <Select
              name="tax_burden_source"
              label={F.taxBurdenSource}
              tooltip={H.taxBurdenSource}
              placeholder={text.detail.taxBurdenPlaceholder}
              options={burdenOptions}
              value={burdenOptions.find((o) => o.value === draft.tax_burden_source) ?? null}
              onChange={(option) =>
                onChange({ tax_burden_source: ((option as Option | null)?.value as IssuerTaxBurdenSource | undefined) ?? null })
              }
            />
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

      {draft.issues_invoice && show('numbering') && (
        <FormSection title={S.otherDocuments} columns={2}>
          {otherNumbers.map(({ field, label }) => (
            <MaskedInput
              key={field}
              kind="integer"
              name={field}
              label={label}
              value={draft[field]}
              onValueChange={(value) => onChange({ [field]: value })}
              error={errors.fields[field]}
            />
          ))}
        </FormSection>
      )}

      {draft.issues_invoice && show('numbering') && (
        <FormSection title={S.icmsRelief}>
          <Stack gap={2} id="icms-desonerado">
            <ToggleRow label={F.icmsRelief} hint={H.icmsRelief} checked={draft.icms_relief} onChange={(checked) => onChange({ icms_relief: checked })} />
            <Flex>
              <Badge label={F.appliesTo} variant="info" />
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
            onChange={(selected) => onChange({ farm_uuids: values(selected as Option[] | null) })}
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
    </Stack>
  );
}

export default IssuerEditFields;
