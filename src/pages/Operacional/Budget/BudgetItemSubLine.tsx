// src/pages/Operacional/Budget/BudgetItemSubLine.tsx
// -----------------------------------------------------------------------------
// Refino de 22/12/2026 — linha complementar do item do orçamento (`SimpleTable`, `sub`), no formulário e na
// visualização: "Operação" e "Tributos" do item, discretos, embaixo da linha dos números (Produto, Quantidade, Valor,
// Total). Assim a tabela de itens cabe sem rolagem lateral e o que mais importa para quem vende fica na linha de cima.
// Os rótulos são os mesmos das colunas do oficial ("Operação", "Tributos", "Ver tributos").
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Flex, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { HintIcon } from '@/components/ui/HintIcon';

interface TaxesInlineProps {
  label: string;
  value: string;
  /** Sem tributos ainda ("Calculado ao salvar"): valor esmaecido e sem botão. */
  muted?: boolean;
  open: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
  /** Sem detalhe para abrir (ex.: visualização sem tributos): esconde o botão. */
  canToggle?: boolean;
  testIdPrefix: string;
}

// "Tributos  R$ 94,08  Ver tributos ▾" — o botão abre a linha de detalhe da tabela.
export function BudgetItemTaxesInline({
  label,
  value,
  muted = false,
  open,
  onToggle,
  showLabel,
  hideLabel,
  canToggle = true,
  testIdPrefix,
}: TaxesInlineProps) {
  return (
    <Flex align="center" gap={2} minH="32px">
      <Text fontSize="base" color="fg.muted" whiteSpace="nowrap">
        {label}
      </Text>
      <Text
        fontSize="base"
        fontWeight={muted ? 'normal' : 'medium'}
        color={muted ? 'fg.muted' : undefined}
        whiteSpace="nowrap"
        css={{ fontVariantNumeric: 'tabular-nums' }}
        data-testid={`${testIdPrefix}-taxes-total`}
      >
        {value}
      </Text>
      {canToggle && (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          action="none"
          iconName={open ? 'chevron-up' : 'chevron-down'}
          iconPosition="end"
          title={open ? hideLabel : showLabel}
          onClick={onToggle}
          aria-expanded={open}
          data-testid={`${testIdPrefix}-taxes-toggle`}
        />
      )}
    </Flex>
  );
}

interface SubLineProps {
  operationLabel: string;
  operationHint?: string;
  /** Seletor (formulário) ou texto (visualização) da Operação do item. */
  operation: ReactNode;
  taxes: ReactNode;
}

// Linha complementar: "Operação ⓘ [Operação do item]" à esquerda e os tributos do item ao lado.
export function BudgetItemSubLine({ operationLabel, operationHint, operation, taxes }: SubLineProps) {
  return (
    <Flex align="center" columnGap={8} rowGap={2} wrap="wrap">
      <Flex align="center" gap={2} minW={0}>
        <Flex align="center" gap={1} flexShrink={0}>
          <Text fontSize="base" color="fg.muted" whiteSpace="nowrap">
            {operationLabel}
          </Text>
          {operationHint && <HintIcon label={operationHint} />}
        </Flex>
        {operation}
      </Flex>
      {taxes}
    </Flex>
  );
}
