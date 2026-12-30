// src/pages/CadastrosBase/Emissores/prototype/IssuerPisCofinsFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar) — alíquotas padrão de PIS e de COFINS do emissor, juntas, com o aviso do
// Simples Nacional quando alguma passa de zero (igual ao front oficial; avisa e não bloqueia). Usado na ficha do emissor
// e no passo 1 da implantação fiscal.
// -----------------------------------------------------------------------------

import { SimpleGrid, Stack } from '@chakra-ui/react';

import { PercentInput } from '@/components/Form/PercentInput';
import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';

import type { IssuerRegime } from '@/pages/Fiscal/prototype/issuerService';

export interface PisCofinsRates {
  perc_pis_padrao: number | null;
  perc_cofins_padrao: number | null;
}

/** O emissor do Simples não destaca PIS nem COFINS na nota: alíquota maior que zero pede atenção. */
export const simplesWithPisCofins = (regime: IssuerRegime | null, rates: PisCofinsRates): boolean =>
  regime === 'simples' && ((rates.perc_pis_padrao ?? 0) > 0 || (rates.perc_cofins_padrao ?? 0) > 0);

export function SimplesPisCofinsNotice({ regime, rates }: { regime: IssuerRegime | null; rates: PisCofinsRates }) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers.detail.simplesPisCofins;
  return simplesWithPisCofins(regime, rates) ? <BlockNotice tone="warn" title={text.title} reason={text.reason} mt={0} /> : null;
}

export function IssuerPisCofinsFields({
  regime,
  value,
  onChange,
  errors = {},
  isRequired,
}: {
  regime: IssuerRegime | null;
  value: PisCofinsRates;
  onChange: (patch: Partial<PisCofinsRates>) => void;
  errors?: Partial<Record<keyof PisCofinsRates, string>>;
  isRequired?: boolean;
}) {
  const { languageGB } = useLanguage();
  const { fields, hints } = languageGB.fiscalIssuers.detail;
  return (
    <Stack gap={4} w="full">
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
        <PercentInput
          name="perc_pis_padrao"
          label={fields.percPisPadrao}
          tooltip={hints.percPisCofins}
          maxValue={100}
          value={value.perc_pis_padrao}
          onValueChange={(rate) => onChange({ perc_pis_padrao: rate })}
          onClear={() => onChange({ perc_pis_padrao: null })}
          error={errors.perc_pis_padrao}
          isRequired={isRequired}
        />
        <PercentInput
          name="perc_cofins_padrao"
          label={fields.percCofinsPadrao}
          maxValue={100}
          value={value.perc_cofins_padrao}
          onValueChange={(rate) => onChange({ perc_cofins_padrao: rate })}
          onClear={() => onChange({ perc_cofins_padrao: null })}
          error={errors.perc_cofins_padrao}
          isRequired={isRequired}
        />
      </SimpleGrid>
      <SimplesPisCofinsNotice regime={regime} rates={value} />
    </Stack>
  );
}

export default IssuerPisCofinsFields;
