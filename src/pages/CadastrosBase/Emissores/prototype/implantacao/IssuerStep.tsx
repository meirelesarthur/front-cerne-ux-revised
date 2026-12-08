// src/pages/CadastrosBase/Emissores/prototype/implantacao/IssuerStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — passo 1 do assistente de
// implantação fiscal (ESP-14, regras 2 e 3; T-02): quem emite, "Vai emitir nota fiscal pelo Cerne?" (com "Não vou
// emitir nota agora", que encerra a implantação deste emissor), nome, CPF ou CNPJ com dígito, regime, UF, município e
// inscrição estadual e, desde 07/12/2026 (decisão do dono), a fazenda daquela inscrição. Contratante sem emissor já começa com os dados do titular. A conferência é a regra pura
// `setupIssuerErrors` (a mesma do simulador).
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

import { ufOptions } from '@/constants/BaseRegistrations/options/uf-options';

import { useLanguage } from '@/hooks/useLanguage';

import {
  type SetupIssuerErrors,
  setupIssuerErrors,
  type SetupRegime,
} from '@/utils/fiscalSetupChecklist';

import {
  saveSetupIssuer,
  type SetupIssuerPayload,
} from '@/pages/Fiscal/prototype/fiscalSetupService';
import { setupIssuerTexts } from '@/pages/Fiscal/prototype/fiscalSetupTexts';
import { getIssuerOptions, issuerQueryKey } from '@/pages/Fiscal/prototype/issuerService';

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
        city: issuer.city ?? '',
        farm_uuid: issuer.farm_uuids[0] ?? null,
        state_registration: issuer.state_registrations[0] ?? '',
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
      city: holder?.city ?? '',
      farm_uuid: null,
      state_registration: '',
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
  const farmOptions: Option[] = (optionsQuery.data?.farms ?? []).map((farm) => ({ value: farm.uuid, label: farm.name }));

  const regimeOptions: Option[] =(['normal', 'simples'] as SetupRegime[]).map((r) => ({
    value: r,
    label: languageGB.fiscalIssuers.regime[r],
  }));

  useEffect(() => {
    bind({
      nextLabel: draft.issues_invoice === false ? text.actions.finish : undefined,
      submit: async () => {
        const found = setupIssuerErrors(draft, texts);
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
  }, [bind, draft, texts, text, view.key]);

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

      <FormSection title={languageGB.fiscalIssuers.detail.sections.general} columns={2}>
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
        <Select
          name="uf"
          label={T.uf}
          placeholder={T.selectPlaceholder}
          options={ufOptions}
          value={ufOptions.find((o) => o.value === draft.uf) ?? null}
          onChange={(option) => change({ uf: (option as Option | null)?.value ?? null })}
          error={errors.uf}
          noClearable
          isRequired={issues}
        />
        <Input
          name="city"
          label={T.city}
          value={draft.city}
          onChange={(e) => change({ city: e.target.value })}
        />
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
            onChange={(option) => change({ farm_uuid: (option as Option | null)?.value ?? null })}
            error={errors.farm_uuid}
            noClearable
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
            error={errors.state_registration}
            isRequired
          />
        )}
      </FormSection>
    </Stack>
  );
}

export default IssuerStep;
