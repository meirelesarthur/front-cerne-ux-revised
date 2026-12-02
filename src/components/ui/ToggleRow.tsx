// src/components/ui/ToggleRow.tsx
// Campo booleano em linha (DS `ToggleRow`): interruptor + rótulo e, opcional, ícone de ajuda com
// explicação em tooltip. Controlado. `children` (opcional) entra à direita, dentro da mesma caixa —
// ex.: o valor que o interruptor liga (campo compacto, sem rótulo próprio).

import type { ReactNode } from 'react';

import { Box, Flex } from '@chakra-ui/react';

import { Tooltip } from '../TooLtip';
import { Switch } from './switch';
import { Icon } from './Icon';

export interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  /** Explicação curta, mostrada no tooltip do ícone de ajuda. */
  hint?: string;
  disabled?: boolean;
  /**
   * Conteúdo à direita, dentro da caixa (ex.: campo do valor quando ligado). Passar a prop — mesmo `null` —
   * deixa a caixa na altura de um campo (38px), para alinhar na mesma linha de outros campos.
   */
  children?: ReactNode;
}

export function ToggleRow({ label, checked, onChange, hint, disabled, children }: ToggleRowProps) {
  const inline = children !== undefined;
  return (
    <Flex
      align="center"
      gap="12px"
      px="12px"
      py={inline ? 0 : '10px'}
      h={inline ? '38px' : undefined}
      bg="semanticNeutral.100"
      borderWidth="1px"
      borderColor="semanticNeutral.200"
      borderRadius="8px"
    >
      <Switch checked={checked} onCheckedChange={(details: { checked: boolean }) => onChange(details.checked)} disabled={disabled}>
        {label}
      </Switch>
      {hint && (
        <Tooltip label={hint}>
          <Box as="span" display="flex" color="fg.muted" aria-label={hint}>
            <Icon name="info" size={12} />
          </Box>
        </Tooltip>
      )}
      {children && (
        <Box ml="auto" flexShrink={0}>
          {children}
        </Box>
      )}
    </Flex>
  );
}

export default ToggleRow;
