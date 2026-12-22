import React, { ReactNode } from 'react';

import {
  Box,
  Flex,
  Heading,
  Icon,
  IconButton,
  ScrollArea,
  Separator,
  Text,
} from '@chakra-ui/react';
import { FiX } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { Tooltip } from '../TooLtip';
import { FOOTER_ACTIONS_GAP } from '../ui/ActionFooter';
import { PageCard } from '../ui/PageCard';

interface FormContainerProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  showDivider?: boolean;
  maxWidth?: string;
  isWidthFull?: boolean;
  /** Ações extras à direita do header (ex.: Badge/Editar em Detalhe de Safra). */
  headerActions?: ReactNode;
  /**
   * Rodapé fixo (opt-in). Quando passado, a casca vira `PageCard fullHeight`:
   * header fixo → corpo com scroll → footer fixo full-width. Ausente = fluxo atual.
   */
  footer?: ReactNode;
  /**
   * Corpo sem padding nem scroll próprios, ocupando a altura útil (casca `PageCard fullHeight`).
   * Para telas que montam o próprio layout interno (ex.: workspace de conciliação).
   * Opt-in — ausente = fluxo atual.
   */
  fullBleed?: boolean;
}

export const FormContainer: React.FC<FormContainerProps> = ({
  title,
  subtitle,
  children,
  showDivider = false,
  // Default full-width para casar com a casca da GRID (`ContainerGrid`): mesma
  // moldura `PageCard` com respiro lateral de `padding="2"` (Ajuste global —
  // formulário passa a respeitar o mesmo layout da listagem). Callsites podem
  // capar passando `maxWidth`/`isWidthFull` (hoje só 1 usa).
  maxWidth = 'full',
  isWidthFull = false,
  headerActions,
  footer,
  fullBleed = false,
}) => {
  const navigate = useNavigate();
  const hasFooter = !!footer;
  const isFull = hasFooter || fullBleed;
  const PAD = 5;

  const header = (
    // Header estilo listagem (Ajustes Globais): sem linha separadora, título
    // maior + texto de apoio pequeno (subtítulo opcional) e botão X no extremo
    // oposto. Sem subtítulo mapeado, o espaço não é ocupado e o form sobe.
    <Box px={PAD} py={3} mb={isFull ? 0 : subtitle ? 6 : 4} flexShrink={0}>
      {/* Rodada final fiscal (03/12/2026): com pouco espaço (768 px com os dois menus abertos), as ações do
          header descem para a linha de baixo, à direita, em vez de espremer o título até sobrar uma letra. Com
          espaço, a mesma linha de sempre (título à esquerda, ações no extremo oposto). */}
      <Flex alignItems="center" justifyContent="space-between" gap={4} wrap="wrap">
        <Box minW={0} flex="1 1 12rem">
          <Heading as="h1" fontSize="title" fontWeight="bold" letterSpacing="-0.3px" lineHeight="1.2" color="strongText" lineClamp="1">
            {title}
          </Heading>
          {subtitle && (
            // 22/12/2026 (refino fiscal): até 2 linhas — com ações no cabeçalho, 1 linha cortava o subtítulo no meio
            // (ex.: Alçadas de aprovação em 1280px); o texto inteiro fica no title.
            <Text fontSize="sm" color="fg.muted" mt="4px" lineClamp="2" title={subtitle}>
              {subtitle}
            </Text>
          )}
        </Box>
        <Flex alignItems="center" gap={2} flexShrink={0} ml="auto">
          {headerActions}
          <Tooltip label="Voltar" placement="bottom" content="Voltar">
            <IconButton
              aria-label="Voltar"
              variant="ghost"
              borderRadius="full"
              size="sm"
              onClick={() => navigate(-1)}
            >
              <Icon as={FiX} boxSize={5} />
            </IconButton>
          </Tooltip>
        </Flex>
      </Flex>
    </Box>
  );

  return (
    <Box width="full" p="2" height={isFull ? '100%' : undefined}>
      <Box
        width="full"
        mx="auto"
        maxWidth={isWidthFull ? 'full' : maxWidth}
        height={isFull ? '100%' : undefined}
      >
        <PageCard fullHeight={isFull}>
          {header}
          {isFull ? (
            <>
              {/* Body com scroll SÓ aqui (header e footer ficam fixos). Barra
                  sutil overlay (`ScrollArea`, Chakra 3.37): fininha, aparece no
                  hover/scroll e NÃO ocupa espaço (fica sobre o conteúdo). */}
              {fullBleed ? (
                <Box flex="1" minH={0} width="full">
                  {children}
                </Box>
              ) : (
              <ScrollArea.Root flex="1" minH={0} width="full" type="hover">
                <ScrollArea.Viewport>
                  {/* min-width 0: o ScrollArea grava `min-width: fit-content`
                      inline, e conteúdo largo (tabela editável) alargava o
                      formulário e cortava o lado direito; agora a tabela rola
                      dentro dela. `!important` porque o valor vem inline. */}
                  <ScrollArea.Content
                    px={PAD}
                    pt={PAD}
                    pb={PAD}
                    css={{ minWidth: '0 !important' }}
                  >
                    {children}
                  </ScrollArea.Content>
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar>
                  <ScrollArea.Thumb />
                </ScrollArea.Scrollbar>
              </ScrollArea.Root>
              )}
              {hasFooter && (
              // Padrão único de rodapé (decisão do dono, 08/12/2026): os botões ficam JUNTOS À
              // DIREITA, em ordem de importância (a principal é a última), com o espaçamento
              // fixo do kit — nunca espalhados pela largura. Quem precisa de algo à esquerda
              // (contador de etapa, resumo) usa `StepFooter` ou `ActionFooter`, que ocupam a
              // largura toda e separam "informação × botões" por dentro.
              <Box
                flexShrink={0}
                borderTop="1px solid"
                borderColor="border2"
                px={PAD}
                py={2.5}
                display="flex"
                alignItems="center"
                justifyContent="flex-end"
                flexWrap="wrap"
                gap={FOOTER_ACTIONS_GAP}
              >
                {footer}
              </Box>
              )}
            </>
          ) : (
            <>
              <Box>{children}</Box>
              {showDivider && <Separator marginY="10" borderColor="border1" />}
            </>
          )}
        </PageCard>
      </Box>
    </Box>
  );
};
