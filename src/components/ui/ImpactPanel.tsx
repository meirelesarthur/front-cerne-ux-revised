// src/components/ui/ImpactPanel.tsx
// C-03 — Painel de impacto (ESP-01 e ESP-04; onda F1 da fila fiscal, 02/12/2026). Mostra, ANTES de salvar, o
// que a mudança afeta: notas em digitação (com link), produtos, Operações ou exceções, quem será avisado e que
// as notas já emitidas não mudam (Doc. 2, §7.6). Sem nada afetado, uma linha só: "Sem documentos afetados"
// (para não virar ruído). Cada tela monta as linhas já traduzidas (ex.: "3 notas em digitação"). Portável.
//
// Estados: com impacto, sem impacto (uma linha), carregando.

import type { ReactNode } from 'react';

import { Box, Flex, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';

import { useLanguage } from '@/hooks/useLanguage';

import { impactIsEmpty, impactTotals } from './fiscalKit';
import { Icon } from './Icon';

export interface ImpactItem {
  key: string;
  /** Linha já montada pela tela (ex.: "3 notas em digitação"). */
  label: string;
  count: number;
  /** Na frase padrão: nota em digitação ou cadastro (padrão: `draft` na chave `drafts`, senão `record`). */
  kind?: 'draft' | 'record';
  /** Lista dos afetados (link "Ver lista"). */
  to?: string;
}

export interface ImpactPanelProps {
  items: ImpactItem[];
  /** Quem será avisado (segunda checagem ou envolvidos). */
  notify?: string[];
  loading?: boolean;
  /**
   * Linha final (padrão: "Notas já emitidas não mudam."). `null` tira a linha, para telas fora do fiscal (onda F10:
   * faixas e alçadas de compra, onde a linha de impacto já diz o que acontece com o que foi enviado).
   */
  footnote?: string | null;
}

export function ImpactPanel({ items, notify = [], loading, footnote }: ImpactPanelProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.impact;

  const frame = (children: ReactNode) => (
    <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" bg="semanticNeutral.100" px={4} py={3}>
      {children}
    </Box>
  );

  if (loading) {
    return frame(
      <Stack gap={2}>
        <Skeleton height="14px" width="40%" />
        <Skeleton height="14px" width="70%" />
      </Stack>
    );
  }

  if (impactIsEmpty(items, notify)) {
    return frame(
      <Flex align="center" gap={2} color="fg.muted" fontSize="sm">
        <Icon name="check" size="xs" />
        <Text>{text.none}</Text>
      </Flex>
    );
  }

  const affected = items.filter((item) => item.count > 0);
  // Frase padrão (C-03, 07/12/2026): a mesma em toda tela fiscal ("Afeta X notas em digitação e Y cadastros; notas
  // emitidas não mudam"); as linhas da tela ficam embaixo, como detalhe. Fora do fiscal (`footnote` trocado ou
  // `null`) o painel segue com o título e a linha final da tela.
  const totals = impactTotals(items);
  const standard = footnote === undefined && totals.drafts + totals.records > 0;
  const plural = (count: number, one: string, many: string) => (count === 1 ? one : many.replace('{count}', String(count)));
  const sentence = text.standard
    .replace('{drafts}', plural(totals.drafts, text.draftsOne, text.draftsMany))
    .replace('{records}', plural(totals.records, text.recordsOne, text.recordsMany));
  return frame(
    <Stack gap={2} fontSize="sm">
      <Text fontWeight="semibold" color="strongText" data-testid={standard ? 'impact-sentence' : undefined}>
        {standard ? sentence : text.title}
      </Text>
      <Stack as="ul" gap={1} pl={0} listStyleType="none">
        {affected.map((item) => (
          <Flex as="li" key={item.key} gap={3} align="center" wrap="wrap">
            <Text color="strongText">{item.label}</Text>
            {item.to && (
              <RouterLink to={item.to}>
                <Text as="span" color="primaryMain" textDecoration="underline">
                  {text.open}
                </Text>
              </RouterLink>
            )}
          </Flex>
        ))}
      </Stack>
      {notify.length > 0 && <Text color="strongText">{text.notify.replace('{names}', notify.join(', '))}</Text>}
      {footnote !== null && !standard && <Text color="fg.muted">{footnote ?? text.issuedUnchanged}</Text>}
    </Stack>
  );
}

export default ImpactPanel;
