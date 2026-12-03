// src/components/ui/PreValidationPanel.tsx
// C-06 — Pré-validação (ESP-15, regra 10; onda F6 da fila fiscal, 03/12/2026). Acha o erro antes da SEFAZ: lista
// de pendências agrupada, cada uma com o caminho para resolver ("Ir para o campo", "Completar produto"). Bloqueia
// só o que impede seguir; o resto aparece como aviso. As frases e os grupos vêm da tela, já traduzidos; a peça só
// ordena (impede primeiro), conta e mostra. Portável: serve também à devolução e à nota de entrada.
//
// Estados: conferindo (carregando), pronta (nenhuma pendência), com pendências que impedem, só com avisos.

import type { ReactNode } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

import { Badge } from './Badge';
import { Icon } from './Icon';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

export interface PreValidationAction {
  label: string;
  onClick: () => void;
}

export interface PreValidationEntry {
  key: string;
  /** Frase já montada pela tela (ex.: "Item 1: Milho em grão está sem NCM."). */
  message: ReactNode;
  /** `true` impede seguir; `false` é aviso. */
  blocking: boolean;
  /** Caminho principal (ex.: "Ir para o campo"). */
  action?: PreValidationAction;
  /** Caminho alternativo (ex.: "Completar produto"). */
  secondaryAction?: PreValidationAction;
}

export interface PreValidationGroup {
  key: string;
  title: string;
  entries: PreValidationEntry[];
}

export interface PreValidationPanelProps {
  title: string;
  groups: PreValidationGroup[];
  loading?: boolean;
  /** Resumo próprio da tela (ex.: "2 pendências impedem a emissão."); sem ele, o resumo do kit. */
  summary?: ReactNode;
  /** Ação de rodapé (ex.: "Fechar"). */
  footer?: ReactNode;
  /** Âncora para rolar até o painel. */
  id?: string;
}

/** Contagens do painel; puro, exportado para os testes e para a tela decidir o botão de emitir. */
export function preValidationCounts(groups: PreValidationGroup[]): {
  blocking: number;
  warnings: number;
} {
  let blocking = 0;
  let warnings = 0;
  for (const group of groups) {
    for (const entry of group.entries) {
      if (entry.blocking) blocking += 1;
      else warnings += 1;
    }
  }
  return { blocking, warnings };
}

function ActionButton({ action }: { action: PreValidationAction }) {
  return (
    <Box
      as="button"
      {...BUTTON_ATTRS}
      onClick={action.onClick}
      cursor="pointer"
      borderRadius="sm"
      color="primaryMain"
      fontSize="sm"
      fontWeight="semibold"
      textDecoration="underline"
      textUnderlineOffset="2px"
      whiteSpace="nowrap"
      _focusVisible={{ outline: '2px solid', outlineColor: 'focusGlow' }}
    >
      <Flex as="span" align="center" gap="4px">
        {action.label}
        <Icon name="chevron-right" size="xs" />
      </Flex>
    </Box>
  );
}

export function PreValidationPanel({
  title,
  groups,
  loading,
  summary,
  footer,
  id,
}: PreValidationPanelProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.preValidation;
  const { blocking, warnings } = preValidationCounts(groups);
  const visible = groups.filter((group) => group.entries.length > 0);

  const defaultSummary = (() => {
    const parts: string[] = [];
    if (blocking > 0)
      parts.push(
        blocking === 1 ? text.blockingOne : text.blockingMany.replace('{count}', String(blocking))
      );
    if (warnings > 0)
      parts.push(
        warnings === 1 ? text.warningsOne : text.warningsMany.replace('{count}', String(warnings))
      );
    return parts.length ? parts.join(' ') : text.ready;
  })();

  return (
    <Box
      id={id}
      borderWidth="1px"
      borderColor={blocking > 0 ? 'feedBack.errorMain' : 'semanticNeutral.200'}
      borderRadius="lg"
      bg="formBG"
      px={4}
      py={3}
      role="region"
      aria-label={title}
    >
      <Stack gap={3}>
        <Flex align="center" gap={2} wrap="wrap">
          <Text fontSize="md" fontWeight="semibold" color="strongText">
            {title}
          </Text>
        </Flex>
        {loading ? (
          <Flex align="center" gap={2} color="fg.muted" fontSize="sm" role="status">
            <Spinner size="xs" />
            <Text>{text.checking}</Text>
          </Flex>
        ) : (
          <>
            <Flex
              align="center"
              gap={2}
              fontSize="sm"
              fontWeight="medium"
              color={
                blocking > 0
                  ? 'feedBack.errorMain'
                  : warnings > 0
                    ? 'feedBack.warnMain'
                    : 'feedBack.successMain'
              }
              role="status"
            >
              <Icon
                name={blocking > 0 ? 'error' : warnings > 0 ? 'warning' : 'check-circle'}
                size="sm"
              />
              <Text>{summary ?? defaultSummary}</Text>
            </Flex>
            {visible.map((group) => {
              const ordered = [...group.entries].sort(
                (a, b) => Number(b.blocking) - Number(a.blocking)
              );
              return (
                <Stack key={group.key} gap={2}>
                  <Text
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.muted"
                    textTransform="uppercase"
                    letterSpacing="0.04em"
                  >
                    {group.title}
                  </Text>
                  <Stack as="ul" gap={2} pl={0} listStyleType="none">
                    {ordered.map((entry) => (
                      <Flex
                        as="li"
                        key={entry.key}
                        gap={3}
                        align={{ base: 'flex-start', md: 'center' }}
                        direction={{ base: 'column', md: 'row' }}
                      >
                        <Flex gap={2} align="flex-start" flex="1" minW={0}>
                          <Box flexShrink={0}>
                            <Badge
                              label={entry.blocking ? text.blocking : text.warning}
                              variant={entry.blocking ? 'danger' : 'warning'}
                            />
                          </Box>
                          <Text fontSize="sm" color="strongText" pt="2px" minW={0}>
                            {entry.message}
                          </Text>
                        </Flex>
                        {(entry.action || entry.secondaryAction) && (
                          <Flex gap={4} align="center" flexShrink={0} wrap="wrap">
                            {entry.action && <ActionButton action={entry.action} />}
                            {entry.secondaryAction && (
                              <ActionButton action={entry.secondaryAction} />
                            )}
                          </Flex>
                        )}
                      </Flex>
                    ))}
                  </Stack>
                </Stack>
              );
            })}
          </>
        )}
        {footer}
      </Stack>
    </Box>
  );
}

export default PreValidationPanel;
