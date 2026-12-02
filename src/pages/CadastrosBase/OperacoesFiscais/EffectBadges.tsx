// src/pages/CadastrosBase/OperacoesFiscais/EffectBadges.tsx
// PROTÓTIPO (01/12/2026, não portar) — etiquetas do que um Tipo de operação gera (Financeiro, Estoque,
// Fiscal, Contábil), usadas na lista de tipos e no resumo da Operação. Compõe o `Badge` do kit.

import { Flex, Text } from '@chakra-ui/react';

import { Badge } from '@/components/ui/Badge';

import { useLanguage } from '@/hooks/useLanguage';

import { activeEffects, EFFECT_LABEL_KEY, type OperationTypeEffects } from './operationRules';

interface EffectBadgesProps {
  effects: OperationTypeEffects;
  /** Texto quando nenhum efeito está ligado. */
  emptyLabel: string;
  /** Mantém as etiquetas numa linha só (coluna de tabela). */
  singleLine?: boolean;
}

export function EffectBadges({ effects, emptyLabel, singleLine }: EffectBadgesProps) {
  const { languageGB } = useLanguage();
  const labels = languageGB.fiscalOperations.options.effects;
  const active = activeEffects(effects);

  if (active.length === 0) return <Text color="fg.muted">{emptyLabel}</Text>;

  return (
    <Flex gap="6px" wrap={singleLine ? 'nowrap' : 'wrap'} minW={singleLine ? 'max-content' : undefined}>
      {active.map((key) => (
        <Badge key={key} label={labels[EFFECT_LABEL_KEY[key]]} variant="neutral" />
      ))}
    </Flex>
  );
}
