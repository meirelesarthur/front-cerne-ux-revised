// src/components/ui/PlanOptionCard.tsx
// Cartão selecionável de plano (Pro / Deluxe / Enterprise): nome na cor do plano,
// preço, preço mensal, descrição curta e selo opcional (ex.: "Plano atual"). Uso em grupo de rádio.
// Aditivo (08/12/2026, Criar conta): lista curta do que o plano traz (`listLabel` + `items`), no padrão
// "Tudo do Pro, mais:" — o que diferencia os planos fica no próprio cartão. Sem `items`, nada muda.

import { useId } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';

import { Icon } from './Icon';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

export interface PlanOptionCardProps {
  name: string;
  /** Preço já formatado (ex.: "R$ 349"). */
  price: string;
  /** Sufixo do preço (ex.: "/mês"). */
  priceSuffix: string;
  description: string;
  /** Cor de identidade do plano (hex do catálogo). */
  accent: string;
  selected: boolean;
  onSelect: () => void;
  /** Selo no canto (ex.: "Plano atual"). */
  badge?: string;
  /** Rótulo da lista (ex.: "Inclui" ou "Tudo do Pro, mais:"). */
  listLabel?: string;
  /** O que o plano traz (mostra até `maxItems`; o resto vira `moreLabel`). */
  items?: string[];
  maxItems?: number;
  /** Texto do excedente, com `{n}` (ex.: "+ {n} itens"). */
  moreLabel?: string;
}

export function PlanOptionCard({
  name,
  price,
  priceSuffix,
  description,
  accent,
  selected,
  onSelect,
  badge,
  listLabel,
  items,
  maxItems = 4,
  moreLabel,
}: PlanOptionCardProps) {
  // Nome acessível = nome e preço do plano; a lista entra como descrição (sem ela, o nome do Deluxe teria "Pro").
  const uid = useId();
  const nameId = `${uid}-name`;
  const priceId = `${uid}-price`;
  const detailsId = `${uid}-details`;
  const shown = items?.slice(0, maxItems) ?? [];
  const rest = (items?.length ?? 0) - shown.length;
  return (
    <Flex
      as="button"
      role="radio"
      {...BUTTON_ATTRS}
      aria-checked={selected}
      aria-labelledby={`${nameId} ${priceId}`}
      aria-describedby={detailsId}
      onClick={onSelect}
      direction="column"
      align="flex-start"
      gap="4px"
      textAlign="left"
      px={4}
      py="14px"
      borderRadius="xl"
      borderWidth="1px"
      borderColor={selected ? accent : 'semanticNeutral.200'}
      bg={selected ? 'semanticNeutral.100' : 'cardBG'}
      boxShadow={selected ? `0 0 0 1px ${accent} inset` : 'none'}
      transition="background 0.2s ease, border-color 0.2s ease"
      _hover={{ bg: 'semanticNeutral.100' }}
    >
      <Flex w="full" align="center" justify="space-between" gap={2}>
        <Text id={nameId} fontSize="lg" fontWeight="bold" style={{ color: accent }}>
          {name}
        </Text>
        {badge && (
          <Box as="span" px="8px" py="1px" borderRadius="full" fontSize="sm" fontWeight="semibold" bg="semanticNeutral.200" color="fg.default">
            {badge}
          </Box>
        )}
      </Flex>
      <Text id={priceId} fontSize="xl" fontWeight="bold" lineHeight="1.2">
        {price}
        <Text as="span" fontSize="sm" fontWeight="medium" color="fg.muted" ml="2px">
          {priceSuffix}
        </Text>
      </Text>
      <Text id={detailsId} fontSize="sm" color="fg.muted" lineHeight="1.35">
        {description}
      </Text>
      {shown.length > 0 && (
        <Box w="full" mt="6px" pt="8px" borderTopWidth="1px" borderColor="semanticNeutral.200" data-testid="plan-card-items">
          {listLabel && (
            <Text fontSize="sm" fontWeight="semibold" color="fg.default" mb="4px">
              {listLabel}
            </Text>
          )}
          <Flex as="ul" direction="column" gap="3px" listStyleType="none">
            {shown.map((item) => (
              <Flex as="li" key={item} align="flex-start" gap="6px" fontSize="sm" color="fg.muted" lineHeight="1.35">
                <Box as="span" flexShrink={0} mt="1px" style={{ color: accent }}>
                  <Icon name="check" size="sm" />
                </Box>
                <span>{item}</span>
              </Flex>
            ))}
          </Flex>
          {rest > 0 && moreLabel && (
            <Text fontSize="sm" color="fg.muted" mt="4px" fontWeight="medium">
              {moreLabel.replace('{n}', String(rest))}
            </Text>
          )}
        </Box>
      )}
    </Flex>
  );
}

export default PlanOptionCard;
