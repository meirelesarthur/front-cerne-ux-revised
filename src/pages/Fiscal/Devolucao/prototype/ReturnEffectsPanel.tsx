// src/pages/Fiscal/Devolucao/prototype/ReturnEffectsPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial; não portar enquanto a API não existir) — "Estoque e título" da aba
// Itens da devolução: antes de emitir, o que a autorização vai fazer (a prévia da devolução gravada); depois, cada
// efeito com a situação (aplicado ou desfeito pelo cancelamento). A regra é a de `utils/returnEffects.ts`.
// Sem prévia e sem efeito, antes de emitir, o quadro não aparece.
// -----------------------------------------------------------------------------

import { Stack, Text } from '@chakra-ui/react';

import { FormSection } from '@/components/FormSection';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';

import { effectAmount, type ReturnEffect, type ReturnEffectsPreview } from '@/utils/returnEffects';

import { fill, money } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';

interface ReturnEffectsPanelProps {
  effects: ReturnEffect[];
  preview: ReturnEffectsPreview | null;
  /** A devolução ainda pode ser emitida. */
  beforeIssue: boolean;
  partnerName: string;
  formatQuantity: (value: number) => string;
}

export function ReturnEffectsPanel({ effects, preview, beforeIssue, partnerName, formatQuantity }: ReturnEffectsPanelProps) {
  const { languageGB } = useLanguage();
  const E = languageGB.fiscalReturn.effects;
  if (beforeIssue && !preview && effects.length === 0) return null;

  const previewLines =
    beforeIssue && preview
      ? [
          preview.stock_items === 0 && preview.title_amount === 0
            ? E.preview.none
            : fill(E.preview.line, {
                count: preview.stock_items,
                amount: money(preview.title_amount),
                title: preview.title_label ?? '—',
              }),
          ...(preview.compensation_amount > 0
            ? [fill(E.preview.compensation, { amount: money(preview.compensation_amount) })]
            : []),
          ...(preview.credit ? [fill(E.preview.credit, { amount: money(preview.credit.amount) })] : []),
        ]
      : [];
  const returnCredit = effectAmount(effects, 'supplier_credit');
  const creditPending = effectAmount(effects, 'credit_pending');

  return (
    <FormSection title={E.title} hint={E.hint} columns={1}>
      <Stack gap={3} data-testid="return-effects">
        {previewLines.map((line) => (
          <Text key={line}>{line}</Text>
        ))}
        {returnCredit > 0 && (
          <BlockNotice
            tone="info"
            mt={0}
            title={fill(E.returnCredit.title, { amount: money(returnCredit) })}
            reason={fill(E.returnCredit.body, { partner: partnerName })}
          />
        )}
        {creditPending > 0 && (
          <BlockNotice
            tone="warn"
            mt={0}
            title={fill(E.creditPending.title, { amount: money(creditPending) })}
            reason={E.creditPending.reason}
            nextStep={E.creditPending.nextStep}
          />
        )}
        {effects.length > 0 && (
          <SimpleTable
            ariaLabel={E.title}
            columns={[
              { key: 'effect', header: E.columns.effect, minWidth: '200px' },
              { key: 'quantity', header: E.columns.quantity, align: 'right' },
              { key: 'amount', header: E.columns.amount, align: 'right' },
              { key: 'status', header: E.columns.status },
            ]}
            rows={effects.map((effect, index) => {
              const detail =
                effect.item ??
                (effect.kind === 'payable_compensation'
                  ? fill(E.compensationLine, {
                      installment: effect.installment_label ?? '—',
                      title: effect.title_number ?? '—',
                    })
                  : null);
              return {
                key: `${effect.kind}-${index}`,
                cells: {
                  effect: (
                    <Stack gap={0}>
                      <Text>{E.kinds[effect.kind]}</Text>
                      {detail && (
                        <Text fontSize="sm" color="fg.muted">
                          {detail}
                        </Text>
                      )}
                    </Stack>
                  ),
                  quantity: effect.quantity === null ? '—' : formatQuantity(effect.quantity),
                  amount: effect.amount === null ? '—' : money(effect.amount),
                  status: (
                    <StatusTag
                      size="sm"
                      label={effect.reversed ? E.reversed : E.applied}
                      color={effect.reversed ? 'semanticNeutral.500' : 'green.600'}
                    />
                  ),
                },
              };
            })}
          />
        )}
        {effects.length === 0 && !beforeIssue && <Text color="fg.muted">{E.empty}</Text>}
      </Stack>
    </FormSection>
  );
}
