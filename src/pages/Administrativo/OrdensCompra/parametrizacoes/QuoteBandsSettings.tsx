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
// Onda F10 da fila fiscal (03/12/2026; só com `FISCAL_PROTOTYPE`; ESP-24, regra 8): salvar pergunta "Vale a partir
// de" e o motivo (C-15), o aviso da alteração agendada fica no topo e o histórico (C-04) embaixo
// (`ParameterVersioning.tsx`); sem `tenant-parameters_edit`, a tela fica só de leitura.
// Decisão do dono (07/12/2026): cada faixa começa um centavo acima do fim da anterior ("até 10.000,00", "de
// 10.000,01 a 50.000,00"), mostrado no campo "De" (só leitura). Limite fora de ordem (inclusive abaixo da primeira)
// reorganiza as faixas pelo valor ao sair do campo e ao salvar, e limite repetido junta numa faixa só
// (`arrangeBands`), com o aviso "Faixas reorganizadas pelo valor.".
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
import { FieldNote } from '@/components/ui/FieldNote';
import { HintIcon } from '@/components/ui/HintIcon';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import {
  addBand,
  arrangeBands,
  bandRange,
  bandsRearranged,
  bandStart,
  type QuoteBand,
  removeBand,
  setBandLimit,
  validateQuoteBands,
} from './purchaseParameters';
import { ParameterHistory, ParameterSaveDialog, ScheduledNotice } from './ParameterVersioning';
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
  const [saving, setSaving] = useState(false);
  const { can } = usePermissions();
  // Onda F10: só quem altera os parâmetros da empresa muda as faixas (sem a flag, como antes).
  const canEdit = !FISCAL_PROTOTYPE || can('tenant-parameters_edit');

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

  /** Reorganiza pelo valor (07/12/2026) e avisa quando a ordem mudou ou faixas se juntaram. */
  const arrange = (current: QuoteBand[], keepIndex?: number): QuoteBand[] => {
    const arranged = arrangeBands(current, keepIndex);
    if (bandsRearranged(current, arranged)) toaster.info({ title: shared.bandsArranged });
    return arranged;
  };

  const refreshBands = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.quoteBands }),
      queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
    ]);

  async function save() {
    setTried(true);
    const arranged = arrange(bands);
    if (arranged !== bands) setBands(arranged);
    if (validateQuoteBands(arranged)) return;
    // Onda F10: com a flag, salvar pergunta a vigência e o motivo (C-15) e entra no histórico (C-04).
    if (FISCAL_PROTOTYPE) {
      setSaving(true);
      return;
    }
    setBusy(true);
    try {
      await saveQuoteBands(arranged);
      await refreshBands();
      toaster.success({ title: shared.saved });
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormContainer
      title={text.pageTitle}
      subtitle={text.pageSubtitle}
      // Onda F1 da fila fiscal (02/12/2026): glossário "O que significa?" (ESP-07, aceite 4). Onda F10: sem
      // permissão de alterar, a tela fica só de leitura (o motivo no hint).
      headerActions={
        FISCAL_PROTOTYPE ? (
          <Flex align="center" gap={2}>
            {!canEdit && <HintIcon label={languageGB.governance.purchase.effective.readOnly} size={14} />}
            <GlossaryLink />
          </Flex>
        ) : undefined
      }
      footer={
        <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
          {tried && error && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {errorText}
            </Text>
          )}
          <Button title={shared.cancel} variant="secondary" type="button" onClick={() => navigate(-1)} />
          {canEdit && <Button title={shared.save} type="button" onClick={save} loading={busy} disabled={busy} />}
        </Flex>
      }
    >
      {FISCAL_PROTOTYPE && <ScheduledNotice kind="bands" />}
      {/* 02/12 (alta fidelidade): como as faixas se encadeiam e o perfil Simples ficam no hint do título.
          ~~Faixa "Protótipo para apresentação", parágrafo das faixas e a nota do perfil Simples~~. */}
      <RequestTabHeader title={text.bandsTitle} hint={text.bandsHint} />

      <Box
        as="fieldset"
        {...({ disabled: !canEdit } as Record<string, boolean>)}
        maxW="880px"
        border="none"
        p={0}
        m={0}
        minW={0}
      >
        <RepeaterList
          count={bands.length}
          rowKey={(index) => String(index)}
          onAdd={() => setBands((current) => addBand(current, { up_to: null, min_quotes: 1 }))}
          onRemove={(index) => setBands((current) => removeBand(current, index))}
          addLabel={shared.addBand}
          removeLabel={shared.removeBand}
          disabled={!canEdit}
          align="start"
          renderRow={(index) => {
            const last = index === bands.length - 1;
            return (
              <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" px={4} py={3}>
                <Text fontWeight="semibold" mb={3}>
                  {text.band.replace('{n}', String(index + 1))} · {labelOf(index)}
                </Text>
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
                  <FieldNote label={shared.fromLabel} text={money(bandStart(bandRange(bands, index).from))} />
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
                      onBlur={() => {
                        const next = arrange(bands, index);
                        if (next !== bands) setBands(next);
                      }}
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

      {FISCAL_PROTOTYPE && (
        <Box maxW="880px" mt={8}>
          <ParameterHistory kind="bands" />
        </Box>
      )}
      {FISCAL_PROTOTYPE && (
        <ParameterSaveDialog
          kind="bands"
          isOpen={saving}
          onClose={() => setSaving(false)}
          savedTitle={shared.saved}
          onSave={async (meta) => {
            await saveQuoteBands(bands, meta);
            await refreshBands();
            // A tela mostra o que vale hoje: com vigência futura, a resposta é igual à de antes (o cache não muda e o
            // efeito não roda), então o formulário volta ao que está valendo.
            const current = queryClient.getQueryData<QuoteBand[]>(purchaseParametersQueryKey.quoteBands);
            if (current) setBands(current);
          }}
        />
      )}
    </FormContainer>
  );
}
