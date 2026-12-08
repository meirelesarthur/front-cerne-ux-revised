// src/components/ui/RadioCardGroup.tsx
// Cartões de escolha única com CONTEÚDO LIVRE (decisão do dono, 08/12/2026: "o próprio fluxo é
// clicável" no Fluxo de compra). Cada cartão: título · legenda curta, hint opcional, etiqueta à
// direita e o corpo (ex.: a linha de etapas `StepTrack`) na largura toda. O escolhido fica com a
// borda verde. Diferente do `ChoiceCardGroup` (grade de cartões com título/valor/descrição fixos),
// aqui os cartões empilham e aceitam qualquer corpo. Acessível como `radiogroup`/`radio`:
// Tab entra no escolhido, setas trocam a escolha, Espaço/Enter escolhem. Controlado.

import { type KeyboardEvent, type ReactNode, useRef } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';

import { HintIcon } from './HintIcon';

export interface RadioCardOption<K extends string = string> {
  key: K;
  title: string;
  /** Legenda curta ao lado do título ("Padrão · Cotação e aprovação"). */
  caption?: string;
  /** Explicação longa no ícone de ajuda ao lado do título. */
  hint?: string;
  /** Etiqueta à direita (ex.: `StatusTag` "Em uso"). */
  badge?: ReactNode;
  /** Corpo do cartão, na largura toda. */
  children?: ReactNode;
}

export interface RadioCardGroupProps<K extends string = string> {
  options: RadioCardOption<K>[];
  value: K;
  onChange: (key: K) => void;
  ariaLabel: string;
}

export function RadioCardGroup<K extends string = string>({ options, value, onChange, ariaLabel }: RadioCardGroupProps<K>) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  const move = (from: number, delta: number) => {
    const next = (from + delta + options.length) % options.length;
    onChange(options[next].key);
    refs.current[next]?.focus();
  };

  const onKeyDown = (index: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      move(index, 1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(index, -1);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onChange(options[index].key);
    }
  };

  return (
    <Flex role="radiogroup" aria-label={ariaLabel} direction="column" gap={3}>
      {options.map((opt, index) => {
        const selected = opt.key === value;
        return (
          <Flex
            key={opt.key}
            ref={(el: HTMLDivElement | null) => {
              refs.current[index] = el;
            }}
            role="radio"
            aria-checked={selected}
            aria-label={opt.caption ? `${opt.title} · ${opt.caption}` : opt.title}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(opt.key)}
            onKeyDown={onKeyDown(index)}
            direction="column"
            gap={3}
            px={4}
            py={3}
            minW={0}
            cursor="pointer"
            bg="cardBG"
            borderRadius="xl"
            borderWidth="2px"
            borderStyle="solid"
            borderColor={selected ? 'green.600' : 'cardBorder'}
            transition="border-color 0.15s ease"
            _hover={{ borderColor: selected ? 'green.600' : 'semanticNeutral.300' }}
            _focusVisible={{ outline: '2px solid', outlineColor: 'green.600', outlineOffset: '2px' }}
          >
            <Flex align="center" gap={2} wrap="wrap">
              <Text fontWeight="semibold" color={selected ? 'selectedText' : 'strongText'}>
                {opt.title}
              </Text>
              {opt.caption && (
                <Text fontSize="sm" color="fg.muted">
                  · {opt.caption}
                </Text>
              )}
              {opt.hint && (
                // O hint não troca a escolha ao ser clicado.
                <Box
                  as="span"
                  display="inline-flex"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <HintIcon label={opt.hint} />
                </Box>
              )}
              {opt.badge && (
                <Box ml="auto" display="inline-flex">
                  {opt.badge}
                </Box>
              )}
            </Flex>
            {opt.children && <Box minW={0}>{opt.children}</Box>}
          </Flex>
        );
      })}
    </Flex>
  );
}

export default RadioCardGroup;
