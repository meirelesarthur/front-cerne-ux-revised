// src/pages/Operacional/Appropriations/AppropriationHeaderFields.tsx
// -----------------------------------------------------------------------------
// Bloco Header/Identificação do Apontamento — TASK-FE-731 (execução 034/035,
// refação completa da Finalização). Extraído de `CreateOrUpdateAppropriation.
// tsx` (JSX inline, linhas 727-939 da versão anterior) para ser reaproveitado
// LITERALMENTE por `FinishAppropriation.tsx` (TASK-FE-737) — mirror 1:1 do
// JSX original, sem mudança de comportamento em `CreateOrUpdateAppropriation.
// tsx` (create/edit continuam idênticos, `showCode` default `false`).
//
// Máscara da Finalização (ratificada pelo dono 2026-08-11, `GAP-BE-655`
// `## Decisão do Desenvolvedor`, nota 2): readonly = Código (NOVO, só quando
// `showCode`) + Responsável + Área Total; editável = `date`, `description`,
// `area_uuid`, `service_type_uuid`, `service_uuid`, `used_area`,
// `cultivation_uuid`, `harvest_uuid` — os MESMOS 8 campos já editáveis em
// create/edit, sem nenhuma mudança de comportamento aqui.
// -----------------------------------------------------------------------------

import { Box, SimpleGrid } from '@chakra-ui/react';
import { Controller } from 'react-hook-form';

import { DateInput } from '@/components/DateInput';
import { Field } from '@/components/Form/Field';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { NumberInput } from '@/components/Form/NumberInput';
import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';
import { SelectCultivation } from '@/components/Form/SelectCultivation';
import { Textarea } from '@/components/Form/Textarea';

import { useLanguage } from '@/hooks/useLanguage';

import { columnsForm } from '@/constants/coluns-form';

import { listHarvests } from '@/services/v2/Harvests/harvest-service';
import { listServices } from '@/services/v2/Services/service-service';
import { listServiceTypes } from '@/services/v2/ServiceTypes/service-type-service';

import type { ResponsePagination } from '@/@types/response-api';
import type { AppropriationForm as AppropriationFormType } from '@/@types/v2/Appropriations';
import type { AreaListItem } from '@/@types/v2/BaseRegistrations/areas';
import type { Harvest } from '@/@types/v2/Harvests';
import type { ServiceListItem } from '@/@types/v2/Services';
import type { ServiceTypeListItem } from '@/@types/v2/ServiceTypes';

import type {
  Control,
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';

import { type AppropriationLayout, DEFAULT_APPROPRIATION_LAYOUT } from './appropriationServiceTypeLayout';

export interface AppropriationHeaderFieldsProps {
  control: Control<AppropriationFormType>;
  errors: FieldErrors<AppropriationFormType>;
  watch: UseFormWatch<AppropriationFormType>;
  setValue: UseFormSetValue<AppropriationFormType>;
  register: UseFormRegister<AppropriationFormType>;
  canSave: boolean;
  isLoading: boolean;
  /** Gate de sequência (AP-02) — em CRIAÇÃO, Serviço só habilita após
   *  Tipo de serviço escolhido; em EDIÇÃO/Finalização, nunca desabilitar (dados
   *  históricos podem ter Serviço sem Tipo de serviço persistido). Mirror EXATO
   *  do `isEditing` já usado em `CreateOrUpdateAppropriation.tsx`. */
  isEditing: boolean;
  /** "Responsável" — já resolvido pelo caller (CREATE = usuário logado,
   *  EDIT/Finalização = `employee.name`/`user.name` do detalhe). */
  responsibleLabel: string;
  /** Catálogo de Área já escopado pela farm ativa do caller (evita
   *  prop-drilling de `activeFarmUuid`/`useAuth` para este componente). */
  listAreasForActiveFarm: (params: {
    search?: string;
    page?: number;
    per_page?: number;
  }) => Promise<ResponsePagination<AreaListItem[]>>;
  /** TASK-FE-731 — Campo NOVO, exclusivo da Finalização (`FinishAppropriation.
   *  tsx`, `showCode={true}`). Default `false` preserva `CreateOrUpdateAppropriation.
   *  tsx` sem Código visível — fiel ao comportamento atual, que também não
   *  mostra esse campo. */
  showCode?: boolean;
  code?: string | null;
  /** PROTÓTIPO (07/12/2026; não portar): como o Apontamento fica pelo Tipo de serviço escolhido
   *  (`useAppropriationLayout`). Ausente = como sempre foi (tudo à vista, nada obrigatório por tipo). */
  layout?: AppropriationLayout;
  /** "Este tipo de serviço pede: …", na ajuda do campo Tipo de serviço. */
  serviceTypeAsks?: string;
}

export function AppropriationHeaderFields({
  control,
  errors,
  watch,
  setValue,
  register,
  canSave,
  isLoading,
  isEditing,
  responsibleLabel,
  listAreasForActiveFarm,
  showCode = false,
  code,
  layout = DEFAULT_APPROPRIATION_LAYOUT,
  serviceTypeAsks,
}: AppropriationHeaderFieldsProps) {
  const { languageGB } = useLanguage();
  const formText = languageGB.appropriations.appropriation.form;

  return (
    <>
      <SimpleGrid columns={columnsForm.default} gap={6} pt={4}>
        {showCode && (
          <InputReadOnly label={formText.fields.code} value={code ?? '—'} loading={isLoading} />
        )}

        <Controller
          name="date"
          control={control}
          render={({ field: { value, onChange } }) => (
            <Field
              label={formText.fields.date}
              isRequired
              errorText={errors.date?.message as string | undefined}
            >
              <DateInput
                value={value ?? null}
                onChange={onChange}
                disabled={!canSave || isLoading}
              />
            </Field>
          )}
        />

        <Controller
          name="area_uuid"
          control={control}
          render={({ field }) => (
            <SelectAsyncPaginate
              name={field.name}
              label={formText.fields.area}
              placeholder={formText.placeholders.area}
              error={errors.area_uuid?.message as string | undefined}
              service={listAreasForActiveFarm}
              mapOptions={(item: AreaListItem) => ({
                label: item.description,
                value: item.uuid,
                productive_area: item.productive_area,
              })}
              findParams={(search: string | { search: string }) => ({
                search: typeof search === 'string' ? search : search.search,
              })}
              value={field.value ?? undefined}
              onChange={(option: any) => {
                field.onChange(option ?? null);
                setValue('area_total', option?.productive_area ?? null);
              }}
              isRequired
              isDisabled={!canSave || isLoading}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
          )}
        />

        <InputReadOnly
          label={formText.fields.areaTotal}
          value={
            watch('area_total') !== null
              ? Number(watch('area_total')).toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
              : '—'
          }
        />

        <Controller
          name="service_type_uuid"
          control={control}
          render={({ field }) => (
            <SelectAsyncPaginate
              name={field.name}
              label={formText.fields.operation}
              placeholder={formText.placeholders.operation}
              tooltip={serviceTypeAsks || undefined}
              service={listServiceTypes}
              // Tipo de serviço (ex-Operação, esteira 115 de 25-26/11/2026): a API
              // filtra os Serviços pelo `service_type_uuid` (uuid), sem o antigo
              // `operation_id` numérico — como no front oficial.
              mapOptions={(item: ServiceTypeListItem) => ({
                label: item.name,
                value: item.uuid,
              })}
              findParams={(search: string | { search: string }) => ({
                search: typeof search === 'string' ? search : search.search,
              })}
              value={field.value ?? undefined}
              onChange={(option: any) => {
                field.onChange(option ?? null);
                // CASCATA (AP-02) — trocar o Tipo de serviço invalida o Serviço
                // escolhido (pode não pertencer ao novo Tipo).
                setValue('service_uuid', null);
              }}
              isDisabled={!canSave || isLoading}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
          )}
        />

        <Controller
          name="service_uuid"
          control={control}
          render={({ field }) => (
            <SelectAsyncPaginate
              name={field.name}
              label={formText.fields.activity}
              placeholder={formText.placeholders.activity}
              error={errors.service_uuid?.message as string | undefined}
              service={listServices}
              mapOptions={(item: ServiceListItem) => ({
                label: item.name,
                value: item.uuid,
              })}
              findParams={(search: string | { search: string }) => ({
                search: typeof search === 'string' ? search : search.search,
                // Cascata (AP-02): só os Serviços do Tipo de serviço escolhido
                // (`ServiceFilterData::serviceTypeUuid`, como no front oficial).
                service_type_uuid: (watch('service_type_uuid') as any)?.value,
              })}
              // Descarta o cache de opções quando o Tipo de serviço muda — senão o
              // menu continuaria oferecendo Serviços do Tipo anterior.
              cacheUniqs={[(watch('service_type_uuid') as any)?.value]}
              value={field.value ?? null}
              onChange={(option: any) => field.onChange(option ?? null)}
              isRequired
              // Gate de sequência (AP-02, mirror AP-05/TASK-FE-604): em
              // CRIAÇÃO, Serviço só habilita após escolher o Tipo de serviço. Em
              // EDIÇÃO/Finalização, nunca desabilitar — dados históricos
              // podem ter Serviço sem Tipo de serviço persistido.
              isDisabled={!canSave || isLoading || (!isEditing && !watch('service_type_uuid'))}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
          )}
        />

        <Controller
          name="cultivation_uuid"
          control={control}
          render={({ field }) => (
            <SelectCultivation
              name={field.name}
              label={formText.fields.cultivation}
              placeholder={formText.placeholders.cultivation}
              isRequired={layout.fields.cultivation.required}
              value={field.value ?? null}
              onChange={(option) => field.onChange(option ?? null)}
              isDisabled={!canSave || isLoading}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
          )}
        />

        <Controller
          name="harvest_uuid"
          control={control}
          render={({ field }) => (
            <SelectAsyncPaginate
              name={field.name}
              label={formText.fields.harvest}
              placeholder={formText.placeholders.harvest}
              isRequired={layout.fields.harvest.required}
              service={listHarvests}
              mapOptions={(item: Harvest) => ({ label: item.description, value: item.uuid })}
              findParams={(search: string | { search: string }) => ({
                search: typeof search === 'string' ? search : search.search,
              })}
              value={field.value ?? undefined}
              onChange={(option: any) => field.onChange(option ?? null)}
              isDisabled={!canSave || isLoading}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
          )}
        />

        {/* PROTÓTIPO: sem "Exige área utilizada" no Tipo de serviço, o campo some (02/12/2026). */}
        {layout.fields.usedArea.show && (
        <Controller
          name="used_area"
          control={control}
          render={({ field }) => (
            <NumberInput
              name={field.name}
              label={formText.fields.usedArea}
              isRequired={layout.fields.usedArea.required}
              allowDot
              decimalPlaces={2}
              value={field.value ?? null}
              onValueChange={(value) => field.onChange(value)}
              error={errors.used_area?.message as string | undefined}
              disabled={!canSave || isLoading}
            />
          )}
        />
        )}

        <InputReadOnly
          label={formText.fields.responsible}
          value={responsibleLabel}
          loading={isLoading}
        />
      </SimpleGrid>

      <Box mt={6} w="full">
        <Textarea
          label={formText.fields.description}
          {...register('description')}
          disabled={!canSave || isLoading}
        />
      </Box>
    </>
  );
}
