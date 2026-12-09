// src/components/ui/LogoUploadField.tsx
// Campo de envio de imagem com pré-visualização (ex.: logos da Identidade visual, 08/12/2026).
// Mostra a imagem enviada sobre o fundo em que ela vai aparecer (`surface`: claro ou escuro),
// com "Enviar" e "Remover". Lê o arquivo como data URL e devolve ao chamador, que decide onde guardar.

import { useRef } from 'react';

import { Box, Flex, IconButton, Image, Text, VisuallyHidden } from '@chakra-ui/react';

import { Button } from '@/components/Button';

import { Icon } from './Icon';
import { Tooltip } from './tooltip';

export interface LogoUploadFieldProps {
  label: string;
  help?: string;
  value?: string;
  /** Fundo da área de pré-visualização: o logo é visto como vai aparecer. */
  surface?: 'light' | 'dark';
  uploadLabel: string;
  removeLabel: string;
  /** Tipos aceitos (atributo `accept`). */
  accept?: string;
  onSelect: (file: File) => void;
  onRemove: () => void;
}

export function LogoUploadField({
  label,
  help,
  value,
  surface = 'light',
  uploadLabel,
  removeLabel,
  accept = 'image/svg+xml,image/png,image/webp',
  onSelect,
  onRemove,
}: LogoUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dark = surface === 'dark';

  return (
    <Flex align="center" gap={4} minW={0} w="full">
      <Flex
        flexShrink={0}
        w="128px"
        h="82px"
        align="center"
        justify="center"
        borderRadius="lg"
        borderWidth="1px"
        borderStyle={value || dark ? 'solid' : 'dashed'}
        borderColor={dark ? 'gray.900' : 'cardBorder'}
        bg={dark ? 'gray.900' : 'cardBG'}
        px={3}
        overflow="hidden"
      >
        {value ? (
          <Image src={value} alt={label} maxH="40px" maxW="100%" objectFit="contain" />
        ) : (
          <Box color={dark ? 'gray.400' : 'fg.muted'} lineHeight={0}>
            <Icon name="image-add" size={22} />
          </Box>
        )}
      </Flex>
      <Flex direction="column" gap="2px" minW={0} flex="1">
        <Text fontSize="md" fontWeight="semibold" color="strongText" lineHeight="20px" truncate>
          {label}
        </Text>
        {help && (
          <Text fontSize="sm" color="fg.muted" lineHeight="18px" truncate>
            {help}
          </Text>
        )}
        <Flex gap="6px" mt="6px">
          <VisuallyHidden>
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              aria-label={`${uploadLabel}: ${label}`}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onSelect(file);
                e.target.value = '';
              }}
            />
          </VisuallyHidden>
          <Button title={uploadLabel} variant="secondary" size="sm" type="button" iconName="upload" onClick={() => inputRef.current?.click()} />
          {value && (
            // Só ícone: com "Enviar" e "Remover" escritos, a linha não cabe na coluna de 400px.
            <Tooltip content={removeLabel}>
              <IconButton
                {...({ variant: 'secondary' } as Record<string, string>)}
                size="sm"
                w="34px"
                minW="34px"
                px={0}
                type="button"
                aria-label={`${removeLabel}: ${label}`}
                onClick={onRemove}
              >
                <Icon name="delete" size="sm" />
              </IconButton>
            </Tooltip>
          )}
        </Flex>
      </Flex>
    </Flex>
  );
}

export default LogoUploadField;
