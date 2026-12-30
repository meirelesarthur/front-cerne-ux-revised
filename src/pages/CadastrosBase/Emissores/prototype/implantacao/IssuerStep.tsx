// src/pages/CadastrosBase/Emissores/prototype/implantacao/IssuerStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — passo 1 do assistente de
// implantação fiscal (ESP-14, regras 2 e 3; T-02): quem emite, "Vai emitir nota fiscal pelo Cerne?" (com "Não vou
// emitir nota agora", que encerra a implantação deste emissor), nome, CPF ou CNPJ com dígito, regime, UF, município e
// inscrição estadual e, desde 07/12/2026 (decisão do dono), a fazenda daquela inscrição. Contratante sem emissor já
// começa com os dados do titular. A conferência é a regra pura `setupIssuerErrors` (a mesma do simulador).
// 29/12/2026 (igual ao front oficial): três grupos (dados, endereço, PIS e COFINS); o município vem da busca, com a UF; a
// inscrição vazia recebe a da fazenda e a diferente só avisa; o aviso do Simples não bloqueia.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Grid, Stack } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Field } from '@/components/Form/Field';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { StepHeader } from '@/components/ui/StepHeader';
import { ToggleCard } from '@/components/ui/ToggleCard';

import { useLanguage } from '@/hooks/useLanguage';

import {
  type SetupIssuerErrors,
  setupIssuerErrors,
  type SetupRegime,
  setupRegistrationDiffers,
} from '@/utils/fiscalSetupChecklist';

import {
  saveSetupIssuer,
  type SetupIssuerPayload,
} from '@/pages/Fiscal/prototype/fiscalSetupService';
import { setupIssuerTexts } from '@/pages/Fiscal/prototype/fiscalSetupTexts';
import { getIssuerOptions, issuerQueryKey } from '@/pages/Fiscal/prototype/issuerService';

import { IssuerCityField, IssuerContactFields } from '../IssuerContactFields';
import { IssuerPisCofinsFields } from '../IssuerPisCofinsFields';
import { apiRefusal, type SetupStepProps } from './setupShared';

type Option = { value: string; label: string };

export function IssuerStep({ view, bind }: SetupStepProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalSetup;
  const T = text.issuer;
  const texts = useMemo(
    () => setupIssuerTexts(text, languageGB.fiscalIssuers),
    [text, languageGB.fiscalIssuers]
  );

  const [draft, setDraft] = useState<SetupIssuerPayload>(() => {
    const issuer = view.issuer;
    if (issuer) {
      return {
        name: issuer.name,
        trade_name: issuer.trade_name,
        document: issuer.document,
        issues_invoice: view.not_issuing ? false : issuer.issues_invoice,
        regime: issuer.regime,
        uf: issuer.uf,
        city: issuer.city,
        farm_uuid: issuer.farm_uuids[0] ?? null,
        state_registration: issuer.state_registrations[0] ?? '',
        street: issuer.street,
        street_number: issuer.street_number,
        district: issuer.district,
        zip_code: issuer.zip_code,
        phone: issuer.phone,
        email: issuer.email,
        perc_pis_padrao: issuer.perc_pis_padrao ?? null,
        perc_cofins_padrao: issuer.perc_cofins_padrao ?? null,
      };
    }
    const holder = view.holder;
    return {
      name: holder?.name ?? '',
      trade_name: holder?.trade_name ?? '',
      document: holder?.document ?? '',
      issues_invoice: null,
      regime: null,
      uf: holder?.uf ?? null,
      city: holder?.city ?? null,
      farm_uuid: null,
      state_registration: '',
      street: '',
      street_number: '',
      district: '',
      zip_code: '',
      phone: '',
      email: '',
      perc_pis_padrao: null,
      perc_cofins_padrao: null,
    };
  });
  const [errors, setErrors] = useState<SetupIssuerErrors>({});

  const change = (patch: Partial<SetupIssuerPayload>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[key as keyof SetupIssuerErrors];
      return next;
    });
  };

  // As fazendas do cliente (as mesmas da ficha do emissor).
  const optionsQuery = useQuery({
    queryKey: [issuerQueryKey.options],
    queryFn: getIssuerOptions,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const farms = optionsQuery.data?.farms ?? [];
  const farmOptions: Option[] = farms.map((farm) => ({ value: farm.uuid, label: farm.name }));
  const farmRegistration = farms.find((farm) => farm.uuid === draft.farm_uuid)?.state_registration ?? null;
  const registration = { state_registration: draft.state_registration, farm_state_registration: farmRegistration };

  /** A inscrição vazia recebe a da fazenda; a digitada fica (só avisa se for diferente). */
  function changeFarm(uuid: string | null) {
    const inherited = farms.find((farm) => farm.uuid === uuid)?.state_registration;
    change({ farm_uuid: uuid, ...(inherited && !draft.state_registration.trim() ? { state_registration: inherited } : {}) });
  }

  const regimeOptions: Option[] = (['normal', 'simples'] as SetupRegime[]).map((r) => ({
    value: r,
    label: languageGB.fiscalIssuers.regime[r],
  }));

  useEffect(() => {
    bind({
      nextLabel: draft.issues_invoice === false ? text.actions.finish : undefined,
      submit: async () => {
        const found = setupIssuerErrors({ ...draft, farm_state_registration: farmRegistration }, texts);
        if (Object.keys(found).length) {
          setErrors(found);
          return null;
        }
        try {
          return await saveSetupIssuer(view.key, draft);
        } catch (error) {
          const refusal = apiRefusal(error);
          setErrors({
            ...(refusal.fields as SetupIssuerErrors),
            ...(Object.keys(refusal.fields).length ? {} : { name: refusal.message ?? undefined }),
          });
          return null;
        }
      },
    });
  }, [bind, draft, farmRegistration, texts, text, view.key]);

  const issues = draft.issues_invoice === true;

  return (
    <Stack gap={6}>
      <StepHeader title={T.title} subtitle={T.subtitle} />

      <Field
        label={T.issuesInvoice}
        tooltip={T.issuesInvoiceHint}
        isRequired
        errorText={errors.issues_invoice}
        invalid={!!errors.issues_invoice}
      >
        <Grid
          templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }}
          gap={3}
          w="full"
          data-tour="fiscal-setup-issues-invoice"
        >
          <ToggleCard
            icon="receipt"
            title={T.yes}
            active={draft.issues_invoice === true}
            onToggle={() => change({ issues_invoice: true })}
          />
          <ToggleCard
            icon="inbox"
            title={T.no}
            active={draft.issues_invoice === false}
            onToggle={() => change({ issues_invoice: false })}
          />
        </Grid>
      </Field>

      <FormSection title={T.sections.general} columns={2}>
        <Input
          name="name"
          label={T.name}
          value={draft.name}
          onChange={(e) => change({ name: e.target.value })}
          error={errors.name}
          isRequired
        />
        <Input
          name="trade_name"
          label={T.tradeName}
          value={draft.trade_name}
          onChange={(e) => change({ trade_name: e.target.value })}
        />
        <MaskedInput
          kind="cpfCnpj"
          name="document"
          label={T.document}
          value={draft.document}
          onChange={(event) => change({ document: event.target.value })}
          error={errors.document}
          isRequired
        />
        {issues && (
          <Select
            name="regime"
            label={T.regime}
            tooltip={T.regimeHint}
            placeholder={T.selectPlaceholder}
            options={regimeOptions}
            value={regimeOptions.find((o) => o.value === draft.regime) ?? null}
            onChange={(option) =>
              change({
                regime: ((option as Option | null)?.value as SetupRegime | undefined) ?? null,
              })
            }
            error={errors.regime}
            noClearable
            isRequired
          />
        )}
        {issues && (
          <IssuerCityField
            label={T.city}
            city={draft.city}
            uf={draft.uf}
            onChange={change}
            error={errors.city ?? errors.uf}
            isRequired
          />
        )}
        {issues && (
          <MaskedInput
            kind="digits"
            name="state_registration"
            label={T.stateRegistration}
            tooltip={T.stateRegistrationHint}
            value={draft.state_registration}
            onChange={(event) => change({ state_registration: event.target.value })}
            helperText={
              setupRegistrationDiffers(registration)
                ? T.registrationDiffers.replace('{ie}', farmRegistration ?? '')
                : undefined
            }
            error={errors.state_registration}
            isRequired={!farmRegistration}
          />
        )}
        {/* 07/12/2026 (decisão do dono): a fazenda junto da inscrição — no produtor a IE é da propriedade. */}
        {issues && (
          <Select
            name="farm_uuid"
            label={T.farm}
            tooltip={T.farmHint}
            placeholder={T.selectPlaceholder}
            options={farmOptions}
            loading={optionsQuery.isLoading}
            value={farmOptions.find((o) => o.value === draft.farm_uuid) ?? null}
            onChange={(option) => changeFarm((option as Option | null)?.value ?? null)}
            error={errors.farm_uuid}
            noClearable
            isRequired
          />
        )}
      </FormSection>

      {issues && (
        <FormSection title={T.sections.address} hint={T.sections.addressHint} columns={2}>
          <IssuerContactFields value={draft} onChange={change} errors={errors} addressRequired hideCity />
        </FormSection>
      )}

      {issues && (
        <FormSection title={T.sections.taxes}>
          <IssuerPisCofinsFields regime={draft.regime} value={draft} onChange={change} errors={errors} isRequired />
        </FormSection>
      )}
    </Stack>
  );
}

export default IssuerStep;
