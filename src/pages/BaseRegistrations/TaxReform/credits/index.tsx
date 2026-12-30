// src/pages/BaseRegistrations/TaxReform/credits/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Crédito presumido (OBFI5130; porte do front oficial, ajustes fiscais 18-21/12/2026). Rota
// /cadastros-base/tabelas-da-reforma/credito-presumido (`tax-reform_view`; `tax-reform_edit` libera gravar), item
// `cad-ref-cre`. A lista (Id | Descrição | início e final do IBS | início e final do CBS); o formulário de alterar traz
// todos os campos (Lei complementar e Configurações) na ordem do ERP. Nenhum campo entra no cálculo: "Ainda não usado
// pelo Cerne" fica UMA vez, na dica do título, e some dos cabeçalhos das colunas.
// Embaixo, o crédito escolhido na lista (`CreditDetail`): Lei complementar e Configurações.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Stack } from '@chakra-ui/react';

import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { CreditDetail } from './CreditDetail';
import { buildCreditsConfig } from './creditsConfig';

export default function TaxReformCredits() {
  const { languageGB } = useTaxReformContext();
  const t = languageGB.taxReform.credits;
  const config = useMemo(() => buildCreditsConfig(t), [t]);
  const [selected, setSelected] = useState<{ uuid: string; code: string } | null>(null);

  return (
    <TaxReformScreenFrame title={t.title} subtitle={t.subtitle} hint={t.notUsedOnce} historyConfigs={[config]}>
      <Stack gap={8}>
        <TaxReformListPanel
          config={config}
          hideUnusedInHeader
          selectedUuid={selected?.uuid ?? null}
          onSelectRow={(row) => setSelected({ uuid: row.uuid, code: String(row.code ?? '') })}
          testId="tax-reform-credits"
        />
        <CreditDetail creditUuid={selected?.uuid ?? null} creditCode={selected?.code ?? null} texts={t} />
      </Stack>
    </TaxReformScreenFrame>
  );
}
