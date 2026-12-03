// src/components/ui/BlockNotice.tsx
// C-16 — Mensagem de bloqueio (ESP-01; onda F1 da fila fiscal, 02/12/2026). Explica por que algo não é
// permitido e o que fazer: motivo, próximo passo e, quando houver, o botão para o caminho certo (ESP-01,
// regra 2). Nunca é só um campo desabilitado. Nasceu do `ParameterNotice` das parametrizações de compra, que
// passou a usar esta peça (mesmo visual, tons `warn` e `ok`). Portável.
//
// Estados: normal (`warn`), caminho liberado (`ok`), com ação (link interno, nova aba ou clique), com segunda
// ação (F3: "Criar à mão" e "Dispensar"), estreito (motivo e ação empilham). Sem foco próprio: o foco é o da
// ação.

import type { ReactNode } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';

import { Icon } from './Icon';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

export interface BlockNoticeAction {
  label: string;
  /** Caminho interno (abre na mesma aba, ou em outra com `newTab`, sem perder o que está na tela). */
  to?: string;
  newTab?: boolean;
  onClick?: () => void;
}

export interface BlockNoticeProps {
  /** Por que não pode (frase curta). */
  reason?: ReactNode;
  /** O que fazer. */
  nextStep?: ReactNode;
  /** Botão para o caminho certo (ex.: "Ver tipo de operação"). */
  action?: BlockNoticeAction;
  /** Segunda ação, depois da principal (ex.: "Dispensar" no aviso do catálogo do plano de contas, F3). */
  secondaryAction?: BlockNoticeAction;
  /** `warn` (bloqueio, padrão) ou `ok` (o caminho segue). */
  tone?: 'warn' | 'ok';
  /** Conteúdo livre no lugar de motivo + próximo passo (uso do `ParameterNotice`). */
  children?: ReactNode;
  /** Espaço acima. Padrão 4. */
  mt?: number | string;
}

function ActionLink({ action }: { action: BlockNoticeAction }) {
  const content = (
    <Flex
      as="span"
      align="center"
      gap="4px"
      fontSize="sm"
      fontWeight="semibold"
      textDecoration="underline"
      textUnderlineOffset="2px"
      whiteSpace="nowrap"
      color="inherit"
    >
      {action.label}
      <Icon name={action.newTab ? 'arrow-up-right' : 'chevron-right'} size="xs" />
    </Flex>
  );
  if (action.to) {
    return (
      <RouterLink
        to={action.to}
        {...(action.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        onClick={action.onClick}
      >
        {content}
      </RouterLink>
    );
  }
  return (
    <Box as="button" {...BUTTON_ATTRS} onClick={action.onClick} cursor="pointer" borderRadius="sm" _focusVisible={{ outline: '2px solid', outlineColor: 'focusGlow' }}>
      {content}
    </Box>
  );
}

export function BlockNotice({ reason, nextStep, action, secondaryAction, tone = 'warn', children, mt = 4 }: BlockNoticeProps) {
  const warn = tone === 'warn';
  return (
    <Box
      mt={mt}
      px={4}
      py={3}
      borderRadius="lg"
      bg={warn ? 'feedBack.warn' : 'secondary'}
      color={warn ? 'feedBack.warnMain' : 'green.700'}
      role={warn ? 'status' : undefined}
    >
      {children !== undefined ? (
        typeof children === 'string' ? (
          <Text fontSize="sm" fontWeight="medium">
            {children}
          </Text>
        ) : (
          children
        )
      ) : (
        <Flex gap={3} direction={{ base: 'column', md: 'row' }} align={{ base: 'flex-start', md: 'center' }}>
          <Box flex="1" minW={0}>
            {reason && (
              <Text fontSize="sm" fontWeight="medium">
                {reason}
              </Text>
            )}
            {nextStep && (
              <Text fontSize="sm" mt={reason ? 1 : 0}>
                {nextStep}
              </Text>
            )}
          </Box>
          {(action || secondaryAction) && (
            <Flex align="center" gap={4} flexShrink={0}>
              {action && <ActionLink action={action} />}
              {secondaryAction && <ActionLink action={secondaryAction} />}
            </Flex>
          )}
        </Flex>
      )}
    </Box>
  );
}

export default BlockNotice;
