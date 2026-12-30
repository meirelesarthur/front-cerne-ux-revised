// src/pages/Fiscal/NfeEmitidas/prototype/NfeEmitDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — emitir na própria tela (T-10,
// ESP-15 regra 11): o resumo do que vai à SEFAZ (totais, tributos calculados e o ambiente, com os avisos que não
// impedem) e, depois de "Transmitir", os estados do envio ("Enviando…", "Aguardando a resposta…"). A resposta
// (autorizada, rejeitada ou SEFAZ fora do ar) fecha o diálogo e aparece na nota. Onda F8: a devolução a partir do
// documento usa o mesmo diálogo, com a nota de origem e o IPI espelhado (props opcionais).
// -----------------------------------------------------------------------------

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { type PreValidationGroup, PreValidationPanel } from '@/components/ui/PreValidationPanel';

import { useLanguage } from '@/hooks/useLanguage';

import { payableDiffers } from '@/utils/nfePayable';

import type { NfeTotals } from '@/pages/Fiscal/prototype/nfeService';

import { money } from './nfeView';

export type NfeEmitPhase = 'summary' | 'sending' | 'waiting';

export interface NfeEmitDialogProps {
  isOpen: boolean;
  onClose: () => void;
  phase: NfeEmitPhase;
  /** Sem a base do ICMS (devolução, onda F8: os impostos vêm da nota de origem), a linha da base não aparece. */
  totals: Pick<NfeTotals, 'products' | 'icms' | 'pis' | 'cofins' | 'total'> &
    // 29/12/2026 (front oficial): IPI, IBS, CBS e total a receber, quando a nota os calcula.
    Partial<Pick<NfeTotals, 'ipi' | 'ibs' | 'cbs' | 'payable'>> & { icms_base?: number | null };
  /** Ambiente do emissor da nota (ESP-15, regra 11). */
  environment: 'producao' | 'homologacao' | null;
  /** Avisos que não impedem (já em grupos). */
  warnings: PreValidationGroup[];
  onTransmit: () => void;
  transmitting: boolean;
  /** Nota de origem (devolução a partir do documento, onda F8). */
  reference?: string;
  /** IPI da nota, quando há (devolução de compra com IPI destacado, onda F8). */
  ipi?: number;
}

export function NfeEmitDialog({
  isOpen,
  onClose,
  phase,
  totals,
  environment,
  warnings,
  onTransmit,
  transmitting,
  reference,
  ipi,
}: NfeEmitDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.nfeEmission;
  const M = text.emission;
  const busy = phase !== 'summary';

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={busy ? () => undefined : onClose}
      title={M.title}
      size="md"
      preventCloseOnOutside
      footer={
        busy ? null : (
          <>
            <Button
              title={text.actions.cancel}
              variant="secondary"
              type="button"
              onClick={onClose}
              disabled={transmitting}
            />
            <Button
              title={text.actions.transmit}
              type="button"
              onClick={onTransmit}
              loading={transmitting}
            />
          </>
        )
      }
      showFooter={!busy}
    >
      {busy ? (
        <Flex direction="column" align="center" gap={4} py={8} role="status" aria-live="polite">
          <Spinner size="lg" />
          <Text fontWeight="medium">{phase === 'sending' ? M.sending : M.waiting}</Text>
        </Flex>
      ) : (
        <Stack gap={4}>
          <Flex align="center" gap={2}>
            <Text fontWeight="semibold">{M.summary}</Text>
            <HintIcon label={M.taxesHint} />
          </Flex>
          <DetailGrid
            columns={{ base: 1, md: 2 }}
            items={[
              ...(reference ? [{ itemKey: 'reference', label: M.reference, value: reference }] : []),
              { itemKey: 'products', label: M.products, value: money(totals.products) },
              ...(typeof totals.icms_base === 'number'
                ? [{ itemKey: 'icmsBase', label: M.icmsBase, value: money(totals.icms_base) }]
                : []),
              { itemKey: 'icms', label: M.icms, value: money(totals.icms) },
              ...(ipi || typeof totals.ipi === 'number'
                ? [{ itemKey: 'ipi', label: M.ipi, value: money(ipi || totals.ipi) }]
                : []),
              { itemKey: 'pis', label: M.pis, value: money(totals.pis) },
              { itemKey: 'cofins', label: M.cofins, value: money(totals.cofins) },
              ...(typeof totals.ibs === 'number'
                ? [{ itemKey: 'ibs', label: M.ibs, value: money(totals.ibs) }]
                : []),
              ...(typeof totals.cbs === 'number'
                ? [{ itemKey: 'cbs', label: M.cbs, value: money(totals.cbs) }]
                : []),
              {
                itemKey: 'total',
                label: M.total,
                value: (
                  <Text as="span" fontWeight="semibold">
                    {money(totals.total)}
                  </Text>
                ),
              },
              ...(payableDiffers(totals.total, totals.payable)
                ? [
                    {
                      itemKey: 'payable',
                      label: text.payable.amount,
                      hint: text.payable.amountHint,
                      value: (
                        <Text as="span" fontWeight="semibold">
                          {money(totals.payable)}
                        </Text>
                      ),
                    },
                  ]
                : []),
              {
                itemKey: 'environment',
                label: text.fields.environment,
                value: environment ? (
                  <Badge
                    label={text.environment[environment]}
                    variant={environment === 'homologacao' ? 'warning' : 'success'}
                  />
                ) : (
                  '—'
                ),
              },
            ]}
          />
          {warnings.length > 0 && (
            <Box>
              <PreValidationPanel title={text.check.title} groups={warnings} />
            </Box>
          )}
        </Stack>
      )}
    </CustomDialog>
  );
}
