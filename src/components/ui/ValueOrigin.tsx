// src/components/ui/ValueOrigin.tsx
// C-01 — Origem do valor (ESP-01; onda F1 da fila fiscal, 02/12/2026). Etiqueta discreta ao lado de um valor
// que diz de onde ele veio. Só as etiquetas da ESP-01, regra 5 ("Padrão do pacote", "Da Operação", "Do
// grupo", "Do produto", "Da exceção", "Do documento", "Alterado por você"; "Do grupo" é oficial desde 07/12/2026);
// quando o valor vem de regra por UF, a etiqueta diz a UF. Ao passar o mouse (ou focar), quem alterou e quando. Portável.
//
// Estados: normal; alterado (tom de destaque); com UF; foco (tabulável quando tem dica); carregando.

import { Box, Skeleton } from '@chakra-ui/react';
import { format } from 'date-fns';

import { Tooltip } from '../TooLtip';
import type { ValueOriginKind } from './fiscalKit';

import { useLanguage } from '@/hooks/useLanguage';

export interface ValueOriginProps {
  origin: ValueOriginKind;
  /** UF da regra que deu o valor (ex.: "TO"). */
  uf?: string | null;
  /** Quem alterou e quando (ISO): vira a dica da etiqueta. */
  changedBy?: { name: string; at: string } | null;
  /**
   * Onda F5 (03/12/2026, aditivo): nome do registro que deu o valor (ex.: a exceção "Diferimento do ICMS — soja em
   * grão (TO)" na etiqueta "Da exceção"). Vai na dica, antes de quem e quando; a etiqueta continua curta.
   */
  name?: string | null;
  loading?: boolean;
}

export function ValueOrigin({ origin, uf, changedBy, name, loading }: ValueOriginProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.valueOrigin;

  if (loading) return <Skeleton height="18px" width="96px" borderRadius="md" />;

  const base = text[origin];
  const label = uf ? text.withUf.replace('{origin}', base).replace('{uf}', uf) : base;
  const who = changedBy
    ? text.changedBy.replace('{name}', changedBy.name).replace('{date}', format(new Date(changedBy.at), 'dd/MM/yyyy HH:mm'))
    : undefined;
  const tip = [name?.trim() || null, who].filter(Boolean).join(' · ') || undefined;
  const changed = origin === 'changed';

  const tag = (
    <Box
      as="span"
      display="inline-flex"
      alignItems="center"
      px="6px"
      py="1px"
      borderRadius="md"
      fontSize="sm"
      fontWeight="medium"
      lineHeight="1.5"
      whiteSpace="nowrap"
      bg={changed ? 'feedBack.info' : 'semanticNeutral.100'}
      color={changed ? 'feedBack.infoMain' : 'semanticNeutral.600'}
      data-origin={origin}
      {...(tip ? { tabIndex: 0, cursor: 'help', 'aria-label': `${label}: ${tip}` } : {})}
      _focusVisible={{ outline: '2px solid', outlineColor: 'focusGlow' }}
    >
      {label}
    </Box>
  );

  return tip ? <Tooltip label={tip}>{tag}</Tooltip> : tag;
}

export default ValueOrigin;
