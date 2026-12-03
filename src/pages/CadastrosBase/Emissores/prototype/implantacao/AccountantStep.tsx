// src/pages/CadastrosBase/Emissores/prototype/implantacao/AccountantStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — passo 5 do assistente de
// implantação fiscal (ESP-14, regra 7; T-02): escolher um contador que já acompanha o contratante, convidar um novo
// por e-mail (ele entra só para consultar) ou deixar para depois. A recusa é a regra pura `setupAccountantErrors`
// (a mesma do simulador).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Grid, Stack } from '@chakra-ui/react';

import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { StepHeader } from '@/components/ui/StepHeader';
import { toaster } from '@/components/ui/toaster';
import { ToggleCard } from '@/components/ui/ToggleCard';

import { useLanguage } from '@/hooks/useLanguage';

import { type SetupAccountantChoice, setupAccountantErrors } from '@/utils/fiscalSetupChecklist';

import { saveSetupAccountant } from '@/pages/Fiscal/prototype/fiscalSetupService';
import { setupAccountantTexts } from '@/pages/Fiscal/prototype/fiscalSetupTexts';

import { apiRefusal, fill, type SetupStepProps } from './setupShared';

type Option = { value: string; label: string };

export function AccountantStep({ view, bind }: SetupStepProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalSetup;
  const T = text.accountant;
  const texts = useMemo(() => setupAccountantTexts(text), [text]);

  const current = view.issuer?.accountant_uuid
    ? (view.accountants.find((a) => a.uuid === view.issuer?.accountant_uuid) ?? null)
    : null;
  const [choice, setChoice] = useState<SetupAccountantChoice>(
    view.accountant?.choice ?? (current || view.accountants.length ? 'existing' : 'invite')
  );
  const [accountantUuid, setAccountantUuid] = useState<string | null>(current?.uuid ?? null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'accountant' | 'name' | 'email', string>>>(
    {}
  );
  const [refusal, setRefusal] = useState<string | null>(null);

  const options: Option[] = view.accountants.map((a) => ({
    value: a.uuid,
    label: `${a.name} · ${a.email}`,
  }));

  const pick = (next: SetupAccountantChoice) => {
    setChoice(next);
    setErrors({});
    setRefusal(null);
  };

  useEffect(() => {
    bind({
      submit: async () => {
        const payload = {
          choice,
          accountant_uuid: choice === 'existing' ? accountantUuid : null,
          name: name.trim(),
          email: email.trim(),
        };
        const found = setupAccountantErrors(payload, texts);
        if (Object.keys(found).length) {
          setErrors(found);
          return null;
        }
        try {
          const next = await saveSetupAccountant(view.key, payload);
          if (choice === 'invite')
            toaster.success({ title: fill(T.invitedToast, { email: payload.email }) });
          return next;
        } catch (error) {
          const found = apiRefusal(error);
          setRefusal(found.message);
          return null;
        }
      },
    });
  }, [T.invitedToast, accountantUuid, bind, choice, email, name, texts, view.key]);

  const choices: {
    key: SetupAccountantChoice;
    title: string;
    description: string;
    icon: 'user-check' | 'message' | 'clock';
  }[] = [
    {
      key: 'existing',
      title: T.choices.existing,
      description: T.choices.existingDescription,
      icon: 'user-check',
    },
    {
      key: 'invite',
      title: T.choices.invite,
      description: T.choices.inviteDescription,
      icon: 'message',
    },
    {
      key: 'later',
      title: T.choices.later,
      description: T.choices.laterDescription,
      icon: 'clock',
    },
  ];

  return (
    <Stack gap={6}>
      <StepHeader title={T.title} subtitle={T.subtitle} />

      {current && (
        <BlockNotice
          mt={0}
          tone="ok"
          reason={fill(T.current, { name: current.name, email: current.email })}
        />
      )}

      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(3, minmax(0, 1fr))' }}
        gap={3}
        data-tour="fiscal-setup-accountant"
      >
        {choices.map((entry) => (
          <ToggleCard
            key={entry.key}
            icon={entry.icon}
            title={entry.title}
            description={entry.description}
            active={choice === entry.key}
            onToggle={() => pick(entry.key)}
          />
        ))}
      </Grid>

      {choice === 'existing' && (
        <FormSection title={T.choices.existing} columns={2}>
          <Select
            name="accountant"
            label={T.accountant}
            placeholder={text.issuer.selectPlaceholder}
            options={options}
            value={options.find((o) => o.value === accountantUuid) ?? null}
            onChange={(option) => {
              setAccountantUuid((option as Option | null)?.value ?? null);
              setErrors({});
            }}
            error={errors.accountant}
            noClearable
            isRequired
          />
        </FormSection>
      )}

      {choice === 'invite' && (
        <FormSection title={T.choices.invite} columns={2}>
          <Input
            name="accountant_name"
            label={T.name}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((e) => ({ ...e, name: undefined }));
            }}
            error={errors.name}
            isRequired
          />
          <Input
            name="accountant_email"
            type="email"
            label={T.email}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((e) => ({ ...e, email: undefined }));
            }}
            error={errors.email}
            isRequired
          />
        </FormSection>
      )}

      {refusal && <BlockNotice mt={0} reason={refusal} />}
    </Stack>
  );
}

export default AccountantStep;
