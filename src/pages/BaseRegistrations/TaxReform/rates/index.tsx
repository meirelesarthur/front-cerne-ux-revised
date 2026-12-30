// src/pages/BaseRegistrations/TaxReform/rates/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Alíquotas e transição (OBFI5060; porte do front oficial, ajustes fiscais 18-21/12/2026). Rota
// /cadastros-base/tabelas-da-reforma/aliquotas (`tax-reform_view`; `tax-reform_edit` libera gravar), item `cad-ref-ali`.
// As quatro tabelas na ordem do ERP, cada uma numa seção (`FormSection`): Parâmetros gerais (CBS/IS/IBS), Transição
// tributária, IBS estadual e IBS municipal (município pelo seletor "Nome — UF"). A linha ativa do ano não se inativa.
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Stack, Text } from '@chakra-ui/react';

import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { buildCityRatesConfig, buildRatesConfig, buildStateRatesConfig, buildTransitionsConfig } from './ratesConfig';

export default function TaxReformRates() {
  const { languageGB } = useTaxReformContext();
  const t = languageGB.taxReform.rates;
  const configs = useMemo(
    () => ({
      rates: buildRatesConfig(t),
      transitions: buildTransitionsConfig(t),
      states: buildStateRatesConfig(t),
      cities: buildCityRatesConfig(t),
    }),
    [t]
  );

  return (
    <TaxReformScreenFrame
      title={t.title}
      subtitle={t.subtitle}
      historyConfigs={[configs.rates, configs.transitions, configs.states, configs.cities]}
    >
      <Stack gap={8}>
        <TaxReformListPanel
          config={configs.rates}
          heading={t.sections.general}
          note={t.yearProtected}
          extraFilters={[{ name: 'year', label: t.filters.year, maxLength: 4 }]}
          // Só se inativa o que ainda não vale; a linha ativa do ano não pode ser inativada.
          isProtectedRow={(row) => row.status === 'active'}
          testId="tax-reform-rates"
        />
        <TaxReformListPanel
          config={configs.transitions}
          heading={t.sections.transitions}
          extraFilters={[{ name: 'year', label: t.filters.year, maxLength: 4 }]}
          testId="tax-reform-transitions"
        />
        <TaxReformListPanel
          config={configs.states}
          heading={t.sections.states}
          extraFilters={[{ name: 'uf', label: t.filters.uf, maxLength: 2 }]}
          testId="tax-reform-state-rates"
        />
        <TaxReformListPanel
          config={configs.cities}
          heading={t.sections.cities}
          extraFilters={[{ name: 'ibge_code', label: t.filters.ibge, maxLength: 7 }]}
          testId="tax-reform-city-rates"
        />
        <Text fontSize="sm" color="fg.muted" data-testid="tax-reform-rates-only-record">
          {t.onlyRecord}
        </Text>
      </Stack>
    </TaxReformScreenFrame>
  );
}
