// src/components/ui/ActionFooter.tsx
// Rodapé e barra de ações padrão (decisão do dono, 08/12/2026 —
// docs/ux/funcionalidades/rodape-e-botoes-de-acao.md).
//
// Regra única: os botões ficam JUNTOS À DIREITA, em ordem de importância, com espaçamento
// fixo — nunca espalhados pela largura. Ordem dos filhos (da esquerda para a direita):
//   1. ação destrutiva (perigo: "Excluir", "Cancelar saldo");
//   2. terciárias ("Voltar", "Cancelar");
//   3. secundárias (contorno);
//   4. a ação PRINCIPAL por último — é a mais à direita.
// `info` é o que fica à esquerda (contador "Etapa X de N", resumo, total); sem `info`, o
// grupo continua à direita.
//
// Use no slot `footer` do `FormContainer`, no rodapé de um painel ou como barra de ações
// de uma ficha. O `StepFooter` (etapas) é montado sobre este componente.

import type { ReactNode } from 'react';

import { Box, Flex } from '@chakra-ui/react';

/** Espaço fixo entre botões de rodapé (DS: 8px). Fonte única — `FormContainer` usa o mesmo. */
export const FOOTER_ACTIONS_GAP = '8px';

export interface ActionFooterProps {
  /** Botões do kit, na ordem de importância (a principal por último). */
  children: ReactNode;
  /** Conteúdo à esquerda (contador de etapa, resumo). Texto simples já sai no estilo de apoio. */
  info?: ReactNode;
}

export function ActionFooter({ children, info }: ActionFooterProps) {
  return (
    <Flex width="full" align="center" justify="space-between" gap={4} wrap="wrap">
      {info != null && info !== false && (
        <Box minW={0} fontSize="base" color="fg.muted">
          {info}
        </Box>
      )}
      <Flex ml="auto" gap={FOOTER_ACTIONS_GAP} wrap="wrap" justify="flex-end" align="center">
        {children}
      </Flex>
    </Flex>
  );
}

export default ActionFooter;
