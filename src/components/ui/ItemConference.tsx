// src/components/ui/ItemConference.tsx
// C-12 — Conferência item a item (ESP-01; onda F7a da fila fiscal, 03/12/2026). Casa o documento (a nota) com a
// origem (a ordem): para cada item, nota × ordem × recebido × saldo, com a divergência DESTACADA e a decisão
// obrigatória (aceitar, recusar o item ou pedir ajuste). Nenhuma divergência segue sem decisão: a tela bloqueia
// pela regra pura e esta peça mostra qual item falta decidir. Embaixo de cada item, o espaço da tela (`detail`:
// produto, destino, armazém). Os números usam a mesma leitura do C-17 (recebido e saldo). Quem só consulta vê
// a mesma peça sem os botões (`readOnly`). Portável; a regra do motor é da tela (na F7a,
// `conferEntryInvoice`, em `OrdensCompra/prototype/purchaseOrderReceiving.ts`).
//
// Estados por item: confere, preço abaixo (só destaque), sem ordem, falta o produto, divergente sem decisão
// (borda de alerta + "Decida a divergência"), divergente decidido, recusado (esmaecido). Estreito: os números
// passam para duas colunas.

import type { ReactNode } from 'react';

import { Box, Flex, Grid, Stack, Text } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { Badge, type BadgeVariant } from './Badge';
import { HintIcon } from './HintIcon';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

export type ConferenceDecision = 'accept' | 'reject' | 'adjust';
export type ConferenceDivergence = 'quantity' | 'price' | 'unmatched' | 'noBalance';
export type ConferenceRowState = 'ok' | 'priceBelow' | 'divergent' | 'noOrder' | 'noProduct' | 'rejected';

export interface ItemConferenceRow {
  key: string;
  /** Nome do item no documento. */
  label: ReactNode;
  /** Linha de apoio (ex.: código do item no fornecedor). */
  sublabel?: ReactNode;
  /** Texto do item para o rótulo acessível das decisões. */
  name: string;
  invoice: { quantity: number; unit_price: number };
  /** Linha casada (quantidade e preço da origem); `null` = sem linha. */
  order: { quantity: number; unit_price: number } | null;
  /** Já movimentado e saldo da linha antes deste documento (C-17); `null` = sem linha. */
  received: number | null;
  balance: number | null;
  unit?: string;
  state: ConferenceRowState;
  divergences: ConferenceDivergence[];
  price_diff_percent?: number | null;
  /** Decisões possíveis (vazio = o item não pede decisão). */
  options: ConferenceDecision[];
  decision: ConferenceDecision | null;
  /** Conteúdo da tela sob o item (produto, destino, armazém). */
  detail?: ReactNode;
}

export interface ItemConferenceProps {
  rows: ItemConferenceRow[];
  ariaLabel: string;
  onDecision?: (key: string, decision: ConferenceDecision) => void;
  readOnly?: boolean;
  /** Sem origem (ex.: nota sem ordem): só os números do documento. */
  withOrder?: boolean;
  formatQuantity?: (value: number) => string;
  formatMoney?: (value: number) => string;
}

const defaultQuantity = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

const STATE_VARIANT: Record<Exclude<ConferenceRowState, 'divergent'>, BadgeVariant> = {
  ok: 'success',
  priceBelow: 'info',
  noOrder: 'neutral',
  noProduct: 'warning',
  rejected: 'neutral',
};

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap="2px" minW={0}>
      <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.06em" color="fg.muted">
        {label}
      </Text>
      <Text fontSize="base" css={{ fontVariantNumeric: 'tabular-nums' }}>
        {children}
      </Text>
    </Stack>
  );
}

function DecisionGroup({
  row,
  onDecision,
  label,
  texts,
}: {
  row: ItemConferenceRow;
  onDecision: (key: string, decision: ConferenceDecision) => void;
  label: string;
  texts: Record<ConferenceDecision, string>;
}) {
  return (
    <Flex role="radiogroup" aria-label={label} display="inline-flex" bg="semanticNeutral.100" borderRadius="lg" p="3px" gap="2px" wrap="wrap">
      {row.options.map((option) => {
        const active = row.decision === option;
        return (
          <Flex
            as="button"
            key={option}
            role="radio"
            {...BUTTON_ATTRS}
            aria-checked={active}
            onClick={() => onDecision(row.key, option)}
            px="12px"
            py="6px"
            borderRadius="md"
            whiteSpace="nowrap"
            fontSize="base"
            fontWeight={active ? 'semibold' : 'medium'}
            color={active ? 'fg.default' : 'fg.muted'}
            bg={active ? 'cardBG' : 'transparent'}
            boxShadow={active ? 'cardShadow' : 'none'}
            transition="background 0.15s ease, color 0.15s ease"
          >
            {texts[option]}
          </Flex>
        );
      })}
    </Flex>
  );
}

export function ItemConference({
  rows,
  ariaLabel,
  onDecision,
  readOnly,
  withOrder = true,
  formatQuantity = defaultQuantity,
  formatMoney = formatCurrencyBRL,
}: ItemConferenceProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.conference;
  const withUnit = (value: number, unit?: string) => (unit ? `${formatQuantity(value)} ${unit}` : formatQuantity(value));
  const pair = (quantity: number, price: number) =>
    text.quantityPrice.replace('{quantity}', formatQuantity(quantity)).replace('{price}', formatMoney(price));
  const divergenceText = (row: ItemConferenceRow, kind: ConferenceDivergence) =>
    kind === 'price'
      ? text.divergences.price.replace('{diff}', (row.price_diff_percent ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 }))
      : text.divergences[kind];

  return (
    <Stack as="ul" aria-label={ariaLabel} gap={3} listStyleType="none" m={0} p={0}>
      {rows.map((row) => {
        const undecided = row.options.length > 0 && !row.decision;
        const rejected = row.state === 'rejected';
        return (
          <Box
            as="li"
            key={row.key}
            data-state={row.state}
            borderWidth="1px"
            borderColor={undecided ? 'feedBack.warnMain' : 'semanticNeutral.200'}
            borderRadius="xl"
            bg="cardBG"
            boxShadow="cardShadow"
            px={4}
            py={3}
          >
            <Stack gap={3} opacity={rejected ? 0.7 : 1}>
              <Flex gap={3} align="flex-start" justify="space-between" wrap="wrap">
                <Stack gap={0} minW={0} flex="1 1 220px">
                  <Text fontWeight="semibold" textDecoration={rejected ? 'line-through' : undefined}>
                    {row.label}
                  </Text>
                  {row.sublabel && (
                    <Text fontSize="sm" color="fg.muted">
                      {row.sublabel}
                    </Text>
                  )}
                </Stack>
                <Flex gap={2} wrap="wrap" justify="flex-end">
                  {row.state === 'divergent'
                    ? row.divergences.map((kind) => (
                        <Badge key={kind} label={divergenceText(row, kind)} variant={undecided ? 'danger' : 'warning'} />
                      ))
                    : (
                        <Badge label={text.states[row.state]} variant={STATE_VARIANT[row.state]} />
                      )}
                </Flex>
              </Flex>

              <Grid templateColumns={{ base: 'repeat(2, minmax(0, 1fr))', md: withOrder ? 'repeat(4, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))' }} gap={3}>
                <Figure label={text.columns.invoice}>{pair(row.invoice.quantity, row.invoice.unit_price)}</Figure>
                {withOrder && (
                  <>
                    <Figure label={text.columns.order}>{row.order ? pair(row.order.quantity, row.order.unit_price) : text.noLine}</Figure>
                    <Figure label={text.columns.received}>{row.received === null ? '—' : withUnit(row.received, row.unit)}</Figure>
                    <Figure label={text.columns.balance}>{row.balance === null ? '—' : withUnit(row.balance, row.unit)}</Figure>
                  </>
                )}
              </Grid>

              {row.options.length > 0 && (
                <Flex gap={3} align="center" wrap="wrap">
                  {readOnly || !onDecision ? (
                    row.decision && <Badge label={text.decisions[row.decision]} variant="neutral" />
                  ) : (
                    <DecisionGroup
                      row={row}
                      onDecision={onDecision}
                      label={text.decisionLabel.replace('{item}', row.name)}
                      texts={text.decisions}
                    />
                  )}
                  {row.divergences.includes('price') && row.options.includes('accept') && <HintIcon label={text.acceptPriceHint} />}
                  {undecided && !readOnly && (
                    <Text fontSize="sm" fontWeight="medium" color="feedBack.errorMain">
                      {text.decide}
                    </Text>
                  )}
                </Flex>
              )}
            </Stack>
            {row.detail && (
              <Box mt={3} pt={3} borderTopWidth="1px" borderColor="semanticNeutral.200">
                {row.detail}
              </Box>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}

export default ItemConference;
