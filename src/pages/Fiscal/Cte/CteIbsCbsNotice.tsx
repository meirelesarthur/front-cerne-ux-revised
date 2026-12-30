// src/pages/Fiscal/Cte/CteIbsCbsNotice.tsx
// Aviso do IBS/CBS do CT-e (29/12/2026, como no front oficial), usado na edição e no Resumo da emissão. Diz de onde
// veio o que está gravado (`ibs_cbs_origin`): `company` (calculado pelos parâmetros da empresa), `company_off` (a
// empresa está em "Não": sai sem IBS/CBS, com o link para os parâmetros quando há permissão) ou `typed` (digitado).
// Origem nula = CT-e anterior à regra: nada a avisar. `serverError` mostra a recusa do servidor ao salvar. A dica do
// CT-e novo ("calculado ao salvar") fica na ajuda ao lado do título da seção, não aqui. Desenho: `BlockNotice` do kit.

import { Box } from '@chakra-ui/react';

import { BlockNotice } from '@/components/ui/BlockNotice';

import type { LanguageDate } from '@/@types/language';
import type { CteIbsCbsOrigin } from '@/@types/v2/Fiscal/cte';

/** Tela de Parâmetros de cálculo IBS/CBS. */
export const CTE_IBS_CBS_PARAMETERS_ROUTE = '/cadastros-base/ibs-cbs-padrao';

export interface CteIbsCbsNoticeProps {
  languageGB: LanguageDate;
  /** Origem gravada no CT-e; ausente no CT-e ainda não salvo. */
  origin?: CteIbsCbsOrigin | null;
  /** `tax-rules_view`: libera o link para os parâmetros. */
  canOpenParameters?: boolean;
  /** Recusa do servidor (422) ao salvar. */
  serverError?: string | null;
}

export function CteIbsCbsNotice({ languageGB, origin, canOpenParameters = false, serverError }: CteIbsCbsNoticeProps) {
  const text = languageGB.ctes.cte.ibsCbsNotice;
  if (!origin && !serverError) return null;

  const off = origin === 'company_off';
  const messages: Record<CteIbsCbsOrigin, string> = {
    company: text.company,
    company_off: text.companyOff,
    typed: text.typed,
  };

  return (
    <Box gridColumn="1 / -1" data-testid="cte-ibs-cbs-notice">
      {origin && (
        <BlockNotice
          tone={off ? 'warn' : 'info'}
          title={text.title}
          reason={messages[origin]}
          nextStep={off && !canOpenParameters ? text.noPermission : undefined}
          action={off && canOpenParameters ? { label: text.openParameters, to: CTE_IBS_CBS_PARAMETERS_ROUTE } : undefined}
          mt={0}
        />
      )}
      {serverError && (
        <Box role="alert" mt={origin ? 2 : 0}>
          <BlockNotice title={text.serverErrorTitle} reason={serverError} mt={0} />
        </Box>
      )}
    </Box>
  );
}
