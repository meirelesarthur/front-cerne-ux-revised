// src/pages/CadastrosBase/Emissores/prototype/implantacao/ActivitiesStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — passo 3 do assistente de
// implantação fiscal (ESP-14, regras 5 e 6; T-02): o que a fazenda faz. Cada atividade traz Operações do pacote padrão
// no passo 4; a que o Cerne não emite (substituição tributária, importação) só avisa, com o motivo da Operação
// (ESP-08, regra 12; C-16). A recusa é a regra pura `firstActivitiesMessage` (a mesma do simulador).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Grid, Stack } from '@chakra-ui/react';

import { BlockNotice } from '@/components/ui/BlockNotice';
import type { IconName } from '@/components/ui/Icon';
import { StepHeader } from '@/components/ui/StepHeader';
import { ToggleCard } from '@/components/ui/ToggleCard';

import { useLanguage } from '@/hooks/useLanguage';

import {
  type ActivityPackageMap,
  type FarmActivity,
  firstActivitiesMessage,
  normalizeActivities,
} from '@/utils/activityToOperations';

import { saveSetupActivities } from '@/pages/Fiscal/prototype/fiscalSetupService';
import { activityPackageTexts } from '@/pages/Fiscal/prototype/fiscalSetupTexts';

import { apiRefusal, type SetupStepProps, useRevealOnChange } from './setupShared';

const ACTIVITY_ICON: Record<FarmActivity, IconName> = {
  sells_production: 'grain',
  buys_inputs: 'cart',
  uses_warehouse: 'warehouse',
  rural_partnership: 'handshake',
  exports: 'globe',
  transfers_between_farms: 'transfer',
  sells_assets: 'wrench',
  sells_with_tax_substitution: 'percent',
  imports_inputs: 'package-open',
};

export function ActivitiesStep({ view, bind }: SetupStepProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalSetup;
  const T = text.activities;
  const unsupportedText = languageGB.operationFiscal.unsupported;
  const texts = useMemo(() => activityPackageTexts(text), [text]);

  // O mapa que a regra pura precisa, montado do catálogo que o simulador devolve (só o "não emite" importa aqui).
  const map = useMemo(
    () =>
      Object.fromEntries(
        view.activity_catalog.map((entry) => [
          entry.activity,
          { operation_templates: [], message_templates: [], unsupported: entry.unsupported },
        ])
      ) as unknown as ActivityPackageMap,
    [view.activity_catalog]
  );

  const [marked, setMarked] = useState<FarmActivity[]>(view.activities);
  const [refusal, setRefusal] = useState<string | null>(null);
  const refusalRef = useRevealOnChange<HTMLDivElement>(refusal);

  const toggle = (activity: FarmActivity, on: boolean) => {
    setRefusal(null);
    setMarked((current) =>
      normalizeActivities(on ? [...current, activity] : current.filter((a) => a !== activity))
    );
  };

  useEffect(() => {
    bind({
      submit: async () => {
        const message = firstActivitiesMessage(marked, map, texts);
        if (message) {
          setRefusal(message);
          return null;
        }
        try {
          return await saveSetupActivities(view.key, marked);
        } catch (error) {
          setRefusal(apiRefusal(error).message);
          return null;
        }
      },
    });
  }, [bind, map, marked, texts, view.key]);

  const unsupported = view.activity_catalog.filter(
    (entry) => entry.unsupported && marked.includes(entry.activity)
  );

  return (
    <Stack gap={6}>
      <StepHeader title={T.title} subtitle={T.subtitle} />

      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }}
        gap={3}
        data-tour="fiscal-setup-activities"
      >
        {view.activity_catalog.map(({ activity }) => (
          <ToggleCard
            key={activity}
            icon={ACTIVITY_ICON[activity]}
            title={T.labels[activity]}
            description={T.descriptions[activity]}
            active={marked.includes(activity)}
            onToggle={(on) => toggle(activity, on)}
          />
        ))}
      </Grid>

      {unsupported.length > 0 && (
        <BlockNotice
          mt={0}
          reason={T.unsupportedTitle}
          items={unsupported.map((entry) => ({
            key: entry.activity,
            text: `${T.labels[entry.activity]}: ${entry.unsupported ? unsupportedText.reasons[entry.unsupported] : ''}`,
          }))}
          nextStep={T.unsupportedNextStep}
        />
      )}
      <Box ref={refusalRef}>{refusal && <BlockNotice mt={0} reason={refusal} />}</Box>
    </Stack>
  );
}

export default ActivitiesStep;
