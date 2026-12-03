// src/pages/CadastrosBase/Emissores/prototype/implantacao/ProductionStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — passo 7 do assistente de
// implantação fiscal (ESP-14, regra 9; ESP-12, regra 3; Q-12): ativar a produção DESTE emissor com a mesma ação da
// tela do emissor (`IssuerActivationPanel`, onda F4: confirmação reforçada C-05 com o resumo e o motivo; bloqueio C-16
// com o caminho). Não há chave geral: cada emissor ativa a sua. "Concluir" só depois da produção ativa.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Stack } from '@chakra-ui/react';

import { BlockNotice } from '@/components/ui/BlockNotice';
import { EnvironmentBanner } from '@/components/ui/EnvironmentBanner';
import { StepHeader } from '@/components/ui/StepHeader';

import { useLanguage } from '@/hooks/useLanguage';

import { finishSetup, getFiscalSetup } from '@/pages/Fiscal/prototype/fiscalSetupService';

import { IssuerActivationPanel } from '../IssuerActivationPanel';
import { apiRefusal, fill, type SetupStepProps } from './setupShared';

export function ProductionStep({ view, onView, bind, goTo }: SetupStepProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalSetup;
  const T = text.production;

  const issuer = view.issuer;
  const inProduction = issuer?.environment === 'producao';
  const [refusal, setRefusal] = useState<string | null>(null);

  useEffect(() => {
    bind({
      nextLabel: text.actions.finish,
      submit: async () => {
        if (!inProduction) {
          setRefusal(T.errors.notActive);
          return null;
        }
        try {
          return await finishSetup(view.key);
        } catch (error) {
          setRefusal(apiRefusal(error).message);
          return null;
        }
      },
    });
  }, [T.errors.notActive, bind, inProduction, text.actions.finish, view.key]);

  async function refresh() {
    setRefusal(null);
    onView(await getFiscalSetup({ issuer: issuer?.uuid ?? null, step: 'production' }));
  }

  return (
    <Stack gap={6}>
      <StepHeader title={T.title} subtitle={T.subtitle} />
      <EnvironmentBanner environment={issuer?.environment ?? null} sticky={false} mb={0} />

      <Stack gap={4} data-tour="fiscal-setup-production">
        {inProduction && issuer && (
          <BlockNotice
            mt={0}
            tone="ok"
            reason={fill(T.active, { name: issuer.trade_name || issuer.name })}
          />
        )}
        {issuer && (
          <IssuerActivationPanel
            issuer={issuer}
            canEdit
            onEdit={() => goTo('certificate')}
            onChanged={refresh}
            onIssueTest={() => goTo('test_invoice')}
          />
        )}
        {refusal && <BlockNotice mt={0} reason={refusal} />}
      </Stack>
    </Stack>
  );
}

export default ProductionStep;
