// src/pages/Administrativo/OrdensCompra/parametrizacoes/QuoteBandsSettings.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 6) — "Faixas de
// cotação" (menu Suprimentos › Parametrizações): faixas LIVRES de valor ("até
// X", "de X a Y", "acima de Z"; a pessoa adiciona e remove) e o MÍNIMO de
// cotações respondidas em cada uma. Sem o mínimo, a Cotação não gera as Ordens
// ("Finalizar e gerar ordens" fica bloqueado). Sem buraco nem sobreposição por
// construção (`purchaseParameters.ts`). Grava nos dados de demonstração
// (`/prototype/purchase-parameters/quote-bands`). Rota
// `/administrativo/ordens-de-compra/parametros/faixas-de-cotacao`.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { FormContainer } from '@/components/Layout/FormContainer';
import { GlossaryLink } from '@/components/ui/GlossaryLink';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import {
  addBand,
  bandRange,
  type QuoteBand,
  removeBand,
  setBandLimit,
  validateQuoteBands,
} from './purchaseParameters';
import { bandLabel, fetchQuoteBands, purchaseParametersQueryKey, saveQuoteBands } from './purchaseParametersService';

export default function QuoteBandsSettings() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const shared = proto.parameters;
  const text = shared.quoteBands;

  const { data: saved, isLoading } = useQuery({
    queryKey: purchaseParametersQueryKey.quoteBands,
    queryFn: fetchQuoteBands,
  });
  const [bands, setBands] = useState<QuoteBand[]>([]);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (saved) setBands(saved);
  }, [saved]);

  if (isLoading || !saved) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  const money = (value: number) => formatCurrencyBRL(value);
  const labelOf = (index: number) => bandLabel(bandRange(bands, index), { ...shared, any: shared.anyValue }, money);
  const error = validateQuoteBands(bands);
  const errorText = error ? shared.bandErrors[error.code].replace('{n}', String(error.index + 1)) : '';

  async function save() {
    setTried(true);
    if (error) return;
    setBusy(true);
    try {
      await saveQuoteBands(bands);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.quoteBands }),
        queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
      ]);
      toaster.success({ title: shared.saved });
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormContainer
      title={text.pageTitle}
      subtitle={text.pageSubtitle}
      // Onda F1 da fila fiscal (02/12/2026): glossário "O que significa?" (ESP-07, aceite 4).
      headerActions={FISCAL_PROTOTYPE ? <GlossaryLink /> : undefined}
      footer={
        <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
          {tried && error && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {errorText}
            </Text>
          )}
          <Button title={shared.cancel} variant="secondary" type="button" onClick={() => navigate(-1)} />
          <Button title={shared.save} type="button" onClick={save} loading={busy} disabled={busy} />
        </Flex>
      }
    >
      {/* 02/12 (alta fidelidade): como as faixas se encadeiam e o perfil Simples ficam no hint do título.
          ~~Faixa "Protótipo para apresentação", parágrafo das faixas e a nota do perfil Simples~~. */}
      <RequestTabHeader title={text.bandsTitle} hint={text.bandsHint} />

      <Box maxW="880px">
        <RepeaterList
          count={bands.length}
          rowKey={(index) => String(index)}
          onAdd={() => setBands((current) => addBand(current, { up_to: null, min_quotes: 1 }))}
          onRemove={(index) => setBands((current) => removeBand(current, index))}
          addLabel={shared.addBand}
          removeLabel={shared.removeBand}
          align="start"
          renderRow={(index) => {
            const last = index === bands.length - 1;
            return (
              <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" px={4} py={3}>
                <Text fontWeight="semibold" mb={3}>
                  {text.band.replace('{n}', String(index + 1))} · {labelOf(index)}
                </Text>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                  {last ? (
                    <Box>
                      <Text fontSize="sm" fontWeight="medium" mb={2}>
                        {shared.limitLabel}
                      </Text>
                      <Text fontSize="sm" color="fg.muted">
                        {shared.lastBandHint}
                      </Text>
                    </Box>
                  ) : (
                    <MaskedInput
                      kind="currency"
                      name={`band_limit_${index}`}
                      label={shared.limitLabel}
                      value={bands[index].up_to}
                      onValueChange={(value) => setBands((current) => setBandLimit(current, index, value))}
                      min={0}
                    />
                  )}
                  <MaskedInput
                    kind="integer"
                    name={`band_quotes_${index}`}
                    label={text.minQuotes}
                    value={bands[index].min_quotes}
                    onValueChange={(value) =>
                      setBands((current) => current.map((band, i) => (i === index ? { ...band, min_quotes: value } : band)))
                    }
                    min={0}
                  />
                </SimpleGrid>
              </Box>
            );
          }}
        />
      </Box>
    </FormContainer>
  );
}
