// src/components/ui/AdvancedSection.tsx
// C-14 — Seção avançada recolhível (ESP-01; onda F1 da fila fiscal, 02/12/2026). Esconde o técnico (ex.:
// tributação da Operação): recolhida por padrão, lembra a escolha da pessoa (`storageKey`, no navegador) e
// avisa quando há valor alterado ou erro dentro dela, mesmo recolhida (regra 6: nenhum erro escondido sem
// aviso). O conteúdo continua montado quando recolhido, para os campos não perderem valor nem validação.
// Portável.
//
// Estados: recolhida, aberta, com valores alterados, com erro, foco (cabeçalho é um botão), desabilitada
// (abre só para leitura; quem decide é o conteúdo).

import { type ReactNode, useEffect, useId, useState } from 'react';

import { Box, Flex } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

import { Badge } from './Badge';
import { HintIcon } from './HintIcon';
import { Icon } from './Icon';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

export interface AdvancedSectionProps {
  title: string;
  /** Ajuda curta do título (C-07). */
  hint?: string;
  /** Chave para lembrar aberta/recolhida (ex.: `operacao.tributacao`). Sem ela, não lembra. */
  storageKey?: string;
  defaultOpen?: boolean;
  /** Há valor diferente do padrão dentro da seção. */
  hasChanges?: boolean;
  /** Há erro de validação dentro da seção. */
  hasErrors?: boolean;
  /**
   * Onda F4 (03/12/2026, aditivo): selo neutro no cabeçalho, visível mesmo recolhida (ex.: "Ainda não
   * obrigatório para você" na reforma tributária do produto, Q-07).
   */
  badge?: string;
  /** Aditivo (29/12/2026): abre sozinha quando vira verdadeiro (ex.: recusa da API num campo dentro dela). */
  forceOpen?: boolean;
  children: ReactNode;
}

const STORAGE_PREFIX = 'cerne.advanced-section.';

function readStored(key: string | undefined): boolean | null {
  if (!key) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    return raw === null ? null : raw === '1';
  } catch {
    return null;
  }
}

function store(key: string | undefined, open: boolean) {
  if (!key) return;
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, open ? '1' : '0');
  } catch {
    // sem armazenamento do navegador: só não lembra
  }
}

export function AdvancedSection({
  title,
  hint,
  storageKey,
  defaultOpen = false,
  hasChanges,
  hasErrors,
  badge,
  forceOpen,
  children,
}: AdvancedSectionProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.advanced;
  const [open, setOpen] = useState<boolean>(() => !!forceOpen || (readStored(storageKey) ?? defaultOpen));
  const contentId = useId();

  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);

  const toggle = () =>
    setOpen((current) => {
      store(storageKey, !current);
      return !current;
    });

  return (
    <Box
      mb={6}
      borderWidth="1px"
      borderColor={hasErrors ? 'feedBack.errorMain' : 'semanticNeutral.200'}
      borderRadius="lg"
      bg="cardBG"
      data-state={open ? 'open' : 'closed'}
    >
      <Flex
        as="button"
        {...BUTTON_ATTRS}
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
        w="full"
        align="center"
        gap={3}
        px={4}
        py={3}
        textAlign="left"
        cursor="pointer"
        borderRadius="lg"
        _focusVisible={{ outline: '2px solid', outlineColor: 'focusGlow' }}
      >
        <Box color="fg.muted" transform={open ? 'rotate(0deg)' : 'rotate(-90deg)'} transition="transform 0.15s ease">
          <Icon name="chevron-down" size="sm" />
        </Box>
        <Flex as="span" align="center" gap="6px" flex="1" minW={0}>
          <Box as="span" fontSize="16px" fontWeight="600" color="cardTextPrimary" fontFamily="heading">
            {title}
          </Box>
          {hint && <HintIcon label={hint} size={14} />}
        </Flex>
        <Flex gap={2} wrap="wrap" justify="flex-end">
          {badge && <Badge label={badge} variant="neutral" />}
          {hasErrors && <Badge label={text.errors} variant="danger" />}
          {hasChanges && <Badge label={text.changed} variant="info" />}
        </Flex>
        <Box as="span" fontSize="sm" color="fg.muted" whiteSpace="nowrap">
          {open ? text.hide : text.show}
        </Box>
      </Flex>
      <Box id={contentId} px={4} pb={4} display={open ? 'block' : 'none'}>
        {children}
      </Box>
    </Box>
  );
}

export default AdvancedSection;
