// src/components/ui/SetupChecklist.tsx
// Checklist de configuração (07/12/2026). Peças para telas do tipo "o que falta fazer", pensadas para quem lê com
// dificuldade: letra de 16px ou maior, texto escuro (nada de informação importante em cinza claro), situação dita por
// ícone e por texto (nunca só pela cor), uma ação principal por item e o próximo passo destacado. Portável.
//
//   - `ChecklistProgress`: resumo no topo, com o que falta em letra grande e a barra de progresso;
//   - `ChecklistGroup`: título de grupo com a contagem;
//   - `ChecklistTaskRow`: item a fazer, numerado na ordem sugerida, com até duas ações (a principal à direita);
//   - `ChecklistDoneRow`: item resolvido (feito ou "não se aplica"), em uma linha, com nota e ação opcionais.
//
// Estados: incompleto, completo, próximo passo destacado, só leitura (sem ações).

import type { ReactNode } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';

import { Icon } from './Icon';

export interface ChecklistAction {
  label: string;
  onClick: () => void;
}

export interface ChecklistProgressProps {
  done: number;
  total: number;
  complete: boolean;
  /** Frase grande: "Faltam 5 itens" ou "Configuração completa". */
  title: string;
  /** "7 de 12 itens feitos". */
  progressLabel: string;
  /** Linha abaixo da barra (ex.: quando completo). */
  description?: string;
}

export function ChecklistProgress({
  done,
  total,
  complete,
  title,
  progressLabel,
  description,
}: ChecklistProgressProps) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 100;
  return (
    <Box
      bg="cardBG"
      borderWidth="1px"
      borderColor="cardBorder"
      borderRadius="2xl"
      px={{ base: 4, md: 6 }}
      py={5}
      data-testid="checklist-summary"
      data-complete={complete ? 'true' : 'false'}
    >
      <Flex align="center" gap={4}>
        <Flex
          flexShrink={0}
          w="52px"
          h="52px"
          borderRadius="full"
          align="center"
          justify="center"
          bg={complete ? 'feedBack.success' : 'feedBack.warn'}
          color={complete ? 'feedBack.successMain' : 'feedBack.warnMain'}
        >
          <Icon name={complete ? 'check-circle' : 'clipboard-list'} size="xl" />
        </Flex>
        <Stack gap={1} minW={0}>
          <Text as="p" fontSize="2xl" fontWeight="bold" lineHeight="1.2" color="strongText">
            {title}
          </Text>
          <Text as="p" fontSize="xl" color="cardTextSecondary" data-testid="checklist-progress">
            {progressLabel}
          </Text>
        </Stack>
      </Flex>
      <Flex align="center" gap={3} mt={4}>
        <Box
          flex="1"
          h="12px"
          borderRadius="full"
          bg="semanticNeutral.200"
          overflow="hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label={progressLabel}
        >
          <Box h="100%" w={`${percent}%`} bg="feedBack.successMain" borderRadius="full" />
        </Box>
        <Text fontSize="xl" fontWeight="bold" color="strongText" minW="3.2em" textAlign="right">
          {percent}%
        </Text>
      </Flex>
      {description && (
        <Text fontSize="xl" color="cardTextSecondary" mt={3}>
          {description}
        </Text>
      )}
    </Box>
  );
}

export interface ChecklistGroupProps {
  title: string;
  count?: number;
  children: ReactNode;
}

export function ChecklistGroup({ title, count, children }: ChecklistGroupProps) {
  return (
    <Box as="section">
      <Flex as="h2" align="baseline" gap={2} mb={3}>
        <Text as="span" fontSize="figure" fontWeight="bold" color="strongText">
          {title}
        </Text>
        {count !== undefined && (
          <Text as="span" fontSize="xl" color="cardTextSecondary">
            ({count})
          </Text>
        )}
      </Flex>
      <Stack gap={3}>{children}</Stack>
    </Box>
  );
}

export interface ChecklistTaskRowProps {
  /** Posição na ordem sugerida (1, 2, 3…). */
  number: number;
  title: string;
  /** Onde fica (ex.: "Emissor", "Produtos"). */
  area?: string;
  /** Linhas de detalhe: consequência, onde falta, quantidade. */
  details?: string[];
  /** Próximo passo: borda e número em destaque, ação principal cheia. */
  highlight?: boolean;
  highlightLabel?: string;
  action?: ChecklistAction;
  secondaryAction?: ChecklistAction;
  /** Atributos `data-*` para testes e tour. */
  dataAttributes?: Record<string, string>;
}

export function ChecklistTaskRow({
  number,
  title,
  area,
  details = [],
  highlight = false,
  highlightLabel,
  action,
  secondaryAction,
  dataAttributes,
}: ChecklistTaskRowProps) {
  const hasActions = !!action || !!secondaryAction;
  return (
    <Flex
      as="article"
      gap={4}
      p={{ base: 4, md: 5 }}
      bg="cardBG"
      borderWidth={highlight ? '2px' : '1px'}
      borderColor={highlight ? 'feedBack.successMain' : 'cardBorder'}
      borderRadius="xl"
      // Quebra pelo espaço que sobra, não pela largura da tela: com os dois menus abertos, a área útil fica
      // estreita mesmo em telas médias, e as ações descem para baixo do texto em vez de espremê-lo.
      wrap="wrap"
      align="center"
      {...dataAttributes}
    >
      <Flex gap={4} flex="1 1 320px" minW={0} align="flex-start">
        <Flex
          flexShrink={0}
          w="36px"
          h="36px"
          borderRadius="full"
          align="center"
          justify="center"
          fontSize="xl"
          fontWeight="bold"
          bg={highlight ? 'feedBack.successMain' : 'semanticNeutral.100'}
          color={highlight ? 'cardBG' : 'strongText'}
          aria-hidden
        >
          {number}
        </Flex>
        <Stack gap={1} minW={0}>
          {(area || (highlight && highlightLabel)) && (
            <Flex gap={3} align="center" wrap="wrap">
              {highlight && highlightLabel && (
                <Flex as="span" align="center" gap={1} fontSize="md" fontWeight="semibold" color="feedBack.successMain">
                  <Icon name="arrow-right" size="sm" />
                  {highlightLabel}
                </Flex>
              )}
              {area && (
                <Text as="span" fontSize="md" color="cardTextSecondary">
                  {area}
                </Text>
              )}
            </Flex>
          )}
          <Text as="h3" fontSize="figure" fontWeight="semibold" lineHeight="1.3" color="strongText">
            {title}
          </Text>
          {details.map((line, index) => (
            <Text key={`${index}-${line}`} fontSize="xl" lineHeight="1.5" color="cardTextSecondary">
              {line}
            </Text>
          ))}
        </Stack>
      </Flex>
      {hasActions && (
        <Flex gap={2} flex="0 1 auto" maxW="100%" ml="auto" wrap="wrap-reverse" justify="flex-end">
          {secondaryAction && (
            <Button
              title={secondaryAction.label}
              variant="ghost"
              type="button"
              onClick={secondaryAction.onClick}
            />
          )}
          {action && (
            <Button
              title={action.label}
              variant={highlight ? 'solid' : 'secondary'}
              type="button"
              onClick={action.onClick}
            />
          )}
        </Flex>
      )}
    </Flex>
  );
}

export interface ChecklistDoneRowProps {
  title: string;
  area?: string;
  /** "done" = feito (marca verde); "skipped" = não se aplica (traço neutro). */
  tone: 'done' | 'skipped';
  /** Nome da situação, lido por leitor de tela junto do ícone. */
  toneLabel: string;
  note?: string;
  action?: ChecklistAction;
  dataAttributes?: Record<string, string>;
}

export function ChecklistDoneRow({
  title,
  area,
  tone,
  toneLabel,
  note,
  action,
  dataAttributes,
}: ChecklistDoneRowProps) {
  return (
    <Flex
      gap={3}
      py={3}
      borderBottomWidth="1px"
      borderColor="cardBorder"
      _last={{ borderBottomWidth: 0 }}
      wrap="wrap"
      align="center"
      {...dataAttributes}
    >
      <Flex gap={3} flex="1 1 260px" minW={0} align="flex-start">
        <Box
          flexShrink={0}
          pt="1px"
          color={tone === 'done' ? 'feedBack.successMain' : 'cardTextSecondary'}
        >
          <Icon name={tone === 'done' ? 'check-circle' : 'remove'} size="lg" label={toneLabel} />
        </Box>
        <Stack gap={0} minW={0}>
          <Text fontSize="xl" fontWeight="medium" color="strongText">
            {title}
          </Text>
          {note && (
            <Text fontSize="lg" color="cardTextSecondary">
              {note}
            </Text>
          )}
        </Stack>
      </Flex>
      {area && (
        <Text fontSize="md" color="cardTextSecondary" flex="0 0 auto" ml="auto">
          {area}
        </Text>
      )}
      {action && (
        <Box flex="0 0 auto">
          <Button title={action.label} variant="secondary" size="md" type="button" onClick={action.onClick} />
        </Box>
      )}
    </Flex>
  );
}
