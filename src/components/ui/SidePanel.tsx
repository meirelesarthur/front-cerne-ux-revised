// src/components/ui/SidePanel.tsx
// Painel lateral (onda F6 da fila fiscal, 03/12/2026). Resolve algo sem sair da tela: completar o produto a partir
// da nota (ESP-15, regra 10) e corrigir na origem depois de uma rejeição (regra 12). Mesmo visual do painel de
// filtros (`FilterSide`): cartão à direita, alinhado à faixa dos cards, cabeçalho com título e fechar, corpo com
// rolagem e rodapé fixo para as ações. Em tela estreita ocupa a largura toda. Portável.
//
// Estados: aberto, fechado, com rodapé, sem rodapé. O foco vai para o painel ao abrir e volta ao fechar (Drawer).

import type { ReactNode } from 'react';

import { Box, CloseButton, Drawer, Flex, Portal, Text } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

export interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Ações fixas embaixo (ex.: "Cancelar" e "Salvar"). */
  footer?: ReactNode;
  /**
   * `md` (padrão, 480px), `lg` (640px) ou `xl` (960px, aditivo de 08/12/2026: painel largo para tabela com
   * seleção, como o "Aceitar e gerar ordens" por fornecedor).
   */
  size?: 'md' | 'lg' | 'xl';
  /**
   * Aditivo (08/12/2026, painel de colunas): o corpo vai sem margem e sem rolagem própria, para um conteúdo que já
   * traz a sua rolagem e o seu rodapé fixo (ex.: `GridSettingsPanelBody`). Sem a prop, nada muda.
   */
  bodyFlush?: boolean;
  children: ReactNode;
}

export function SidePanel({
  isOpen,
  onClose,
  title,
  subtitle,
  footer,
  size = 'md',
  bodyFlush = false,
  children,
}: SidePanelProps) {
  const { languageGB } = useLanguage();
  return (
    // @ts-ignore — tipos do Drawer v3 não expõem todas as props usadas aqui (igual ao `FilterSide`).
    <Drawer.Root
      open={isOpen}
      onOpenChange={(e: { open: boolean }) => {
        if (!e.open) onClose();
      }}
      placement="end"
      closeOnInteractOutside={false}
    >
      <Portal>
        <Drawer.Backdrop />
        {/* @ts-ignore — inset alinhado à faixa dos cards, como no `FilterSide`. */}
        <Drawer.Positioner
          paddingTop={{ base: '8px', md: 'calc(8px + 48px + 8px)' }}
          paddingBottom="calc(8px + 8px)"
          paddingInlineEnd={{ base: '8px', md: 'calc(8px + 8px)' }}
          paddingInlineStart={{ base: '8px', md: 0 }}
        >
          {/* @ts-ignore */}
          <Drawer.Content
            bg="formBG"
            border="1px solid"
            borderColor="border2"
            borderRadius="xl"
            overflow="hidden"
            boxShadow="overlay"
            width="100%"
            maxWidth={size === 'xl' ? '960px' : size === 'lg' ? '640px' : '480px'}
          >
            <Drawer.Header borderBottom="1px solid" borderColor="border2" pr="12">
              <Box minW={0}>
                <Drawer.Title>
                  <Text fontSize="md" fontWeight="semibold" color="strongText">
                    {title}
                  </Text>
                </Drawer.Title>
                {subtitle && (
                  <Text fontSize="sm" color="fg.muted" mt={1}>
                    {subtitle}
                  </Text>
                )}
              </Box>
              {/* Fechar chama a tela direto (sem depender da máquina de estado do Drawer); Esc continua pelo `onOpenChange`. */}
              <CloseButton
                size="sm"
                position="absolute"
                top="3"
                insetEnd="3"
                aria-label={languageGB.fiscalKit.sidePanel.close}
                onClick={onClose}
              />
            </Drawer.Header>
            {bodyFlush ? (
              <Drawer.Body
                p={0}
                overflow="hidden"
                flex="1"
                minHeight="0"
                display="flex"
                flexDirection="column"
              >
                {children}
              </Drawer.Body>
            ) : (
              <Drawer.Body overflow="auto" flex="1" minHeight="0" py={4}>
                {children}
              </Drawer.Body>
            )}
            {footer && (
              <Drawer.Footer borderTop="1px solid" borderColor="border2">
                <Flex gap={2} justify="flex-end" wrap="wrap" width="100%">
                  {footer}
                </Flex>
              </Drawer.Footer>
            )}
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}

export default SidePanel;
