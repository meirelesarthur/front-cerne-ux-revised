// src/components/ui/StepIndicator.tsx
// Indicador de etapas de configurador (estilo "simulador"): quadradinho numerado + rótulo,
// ligados por uma linha. A etapa ativa fica em verde; todas são clicáveis (navegação livre).
// Difere do `Steps` (wizard de formulário com validação por etapa).
// Extensões aditivas (onda F9 da fila fiscal, 03/12/2026; assistente de implantação fiscal, sete etapas): `isStepDone`
// marca a etapa concluída com o ícone de "feito" no lugar do número; `labelPlacement="below"` põe o rótulo abaixo do
// número, para caber muitas etapas numa linha. Sem as props, nada muda.
// Vindas do front oficial (08/12/2026, Criar conta): `idPrefix` evita id repetido com dois indicadores na página e
// `compactOnMobile` mostra, no celular, só o rótulo da etapa atual. Também aditivas.

import { Box, Flex } from '@chakra-ui/react';

import { Icon } from './Icon';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

/** Espaçamento: compacto no celular (360 a 430 px), original a partir de `md`. */
const GAP_COMPACT = { base: '6px', md: '14px' };

/**
 * Rótulo de etapa inativa no modo compacto: no celular sai da tela (o leitor de tela continua lendo); a partir de
 * `md` volta ao fluxo normal.
 */
const LABEL_COMPACT = {
  whiteSpace: 'nowrap',
  position: { base: 'absolute', md: 'static' },
  w: { base: '1px', md: 'auto' },
  h: { base: '1px', md: 'auto' },
  m: { base: '-1px', md: '0' },
  overflow: { base: 'hidden', md: 'visible' },
  clipPath: { base: 'inset(50%)', md: 'none' },
} as const;

export interface StepIndicatorItem<K extends string = string> {
  key: K;
  label: string;
}

export interface StepIndicatorProps<K extends string = string> {
  steps: StepIndicatorItem<K>[];
  value: K;
  /** Prefixo dos ids das etapas (`signup` gera `signup-step-plan`): evita id repetido com 2 indicadores na página. */
  idPrefix?: string;
  onChange: (key: K) => void;
  ariaLabel?: string;
  /** Ocupa toda a largura: primeira etapa colada à esquerda, última à direita, linha esticada entre elas. */
  spread?: boolean;
  /** Etapas bloqueadas (ex.: ainda não alcançadas num fluxo linear). */
  isStepDisabled?: (key: K) => boolean;
  /** Etapas concluídas: mostram o ícone de "feito" no lugar do número (a ativa continua com o número). */
  isStepDone?: (key: K) => boolean;
  /** Onde fica o rótulo: ao lado do número (padrão) ou abaixo dele (muitas etapas numa linha). */
  labelPlacement?: 'side' | 'below';
  /** Celular (abaixo de `md`): mostra o rótulo só da etapa atual (as demais ficam só com o número). */
  compactOnMobile?: boolean;
}

export function StepIndicator<K extends string = string>({
  steps,
  value,
  idPrefix,
  onChange,
  ariaLabel,
  spread = false,
  isStepDisabled,
  isStepDone,
  labelPlacement = 'side',
  compactOnMobile = false,
}: StepIndicatorProps<K>) {
  const below = labelPlacement === 'below';
  const gap = below ? '8px' : compactOnMobile ? GAP_COMPACT : '14px';
  return (
    <Flex
      role="tablist"
      aria-label={ariaLabel}
      align={below ? 'flex-start' : 'center'}
      justify={spread ? 'space-between' : 'center'}
      gap={gap}
      wrap={spread ? 'nowrap' : 'wrap'}
      w={spread ? 'full' : undefined}
      // Rodada final fiscal (03/12/2026): com o rótulo abaixo, cada etapa não encolhe abaixo do próprio rótulo (antes
      // os rótulos se sobrepunham em tela estreita); quando não cabem todas, a linha de etapas rola na horizontal.
      // Com espaço, nada muda.
      overflowX={below ? 'auto' : undefined}
    >
      {steps.map((step, index) => {
        const active = step.key === value;
        const disabled = isStepDisabled?.(step.key) ?? false;
        const done = !active && (isStepDone?.(step.key) ?? false);
        return (
          <Flex
            key={step.key}
            align={below ? 'flex-start' : 'center'}
            gap={gap}
            flex={spread && index > 0 ? 1 : undefined}
            minW={below ? 'max-content' : 0}
          >
            {index > 0 && (
              <Box
                aria-hidden="true"
                w={spread ? undefined : '64px'}
                flex={spread ? 1 : undefined}
                h="1px"
                // Abaixo: a linha fica na altura do meio do número (6px de respiro + metade dos 30px).
                mt={below ? '21px' : undefined}
                bg="semanticNeutral.200"
              />
            )}
            <Flex
              as="button"
              role="tab"
              {...BUTTON_ATTRS}
              id={idPrefix ? `${idPrefix}-step-${step.key}` : `step-${step.key}`}
              aria-selected={active}
              {...({ disabled } as Record<string, boolean>)}
              opacity={disabled ? 0.5 : 1}
              cursor={disabled ? 'not-allowed' : 'pointer'}
              onClick={() => !disabled && onChange(step.key)}
              position="relative"
              direction={below ? 'column' : 'row'}
              align="center"
              gap={below ? '6px' : '10px'}
              px="4px"
              py="6px"
              borderRadius="md"
              fontWeight="semibold"
              fontSize={below ? 'sm' : 'md'}
              whiteSpace={below ? 'nowrap' : undefined}
              flexShrink={below ? 0 : undefined}
              color={active ? 'fg.default' : 'fg.muted'}
            >
              <Flex
                align="center"
                justify="center"
                boxSize="30px"
                borderRadius="lg"
                borderWidth="1px"
                borderColor={active ? 'green.600' : done ? 'statCard.successBorder' : 'semanticNeutral.200'}
                bg={active ? 'green.600' : done ? 'feedBack.success' : 'semanticNeutral.100'}
                color={active ? 'white' : done ? 'feedBack.successMain' : 'fg.muted'}
                fontSize="base"
                fontWeight="bold"
                transition="background 0.2s ease, border-color 0.2s ease"
                data-done={done || undefined}
              >
                {done ? <Icon name="check" size="sm" /> : index + 1}
              </Flex>
              {compactOnMobile && !active ? (
                <Box as="span" data-compact-hidden="true" {...LABEL_COMPACT}>
                  {step.label}
                </Box>
              ) : (
                step.label
              )}
            </Flex>
          </Flex>
        );
      })}
    </Flex>
  );
}

export default StepIndicator;
