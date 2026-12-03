// src/components/ui/HintIcon.tsx
// Ícone de ajuda (DS "hint"): o "i" esmaecido com a explicação curta no tooltip. Fonte única do
// padrão de alta fidelidade (decisão do dono, 02/12/2026): a explicação que o usuário final precisa
// vira hint ao lado do rótulo ou do título — nunca parágrafo na tela. Usado por `ToggleRow`,
// `FormSection` e pelos cabeçalhos de seção das telas (`RequestTabHeader`).
// É a C-07 (ajuda contextual) do kit fiscal (ESP-01, regra 3): o texto segue "o que é, quando usar, o que
// acontece se mudar", em até 3 linhas; vídeo só quando houver conteúdo do Cerne (Q-19).

import { Box } from '@chakra-ui/react';

import { Tooltip } from '../TooLtip';
import { Icon } from './Icon';

export interface HintIconProps {
  /** Explicação curta, mostrada no tooltip (e lida pelo leitor de tela). */
  label: string;
  /** Tamanho do ícone em pixels. Default 12 (ao lado de rótulo); 14 ao lado de título de seção. */
  size?: number;
}

export function HintIcon({ label, size = 12 }: HintIconProps) {
  return (
    <Tooltip label={label}>
      <Box as="span" display="inline-flex" flexShrink={0} color="fg.muted" aria-label={label} tabIndex={0} cursor="help">
        <Icon name="info" size={size} />
      </Box>
    </Tooltip>
  );
}

export default HintIcon;
