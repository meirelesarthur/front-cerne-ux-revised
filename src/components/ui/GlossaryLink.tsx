// src/components/ui/GlossaryLink.tsx
// Glossário canônico — "O que significa?" (ESP-07, aceite 4; onda F1 da fila fiscal, 02/12/2026). Link
// discreto nas telas fiscais e de parametrização que abre um diálogo (sem rota) com cada termo da tabela da
// seção 7.9 do Doc. 2 e a definição em uma frase. Busca pelo termo ou pela definição. Os termos vêm do i18n
// (`fiscalKit.glossary.terms`, 3 idiomas); nenhum nome novo entra no produto sem entrar aqui (ESP-07, regra 8).
// Portável.
//
// Composição: `CustomDialog` + `ListToolbar` (busca) do kit.

import { useMemo, useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';

import { useLanguage } from '@/hooks/useLanguage';

import { Icon } from './Icon';
import { ListToolbar } from './ListToolbar';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

const fold = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export function GlossaryLink() {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.glossary;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const terms = useMemo(() => {
    const term = fold(search.trim());
    return term ? text.terms.filter((t) => fold(`${t.term} ${t.definition}`).includes(term)) : text.terms;
  }, [search, text.terms]);

  return (
    <>
      <Flex
        as="button"
        {...BUTTON_ATTRS}
        onClick={() => {
          setSearch('');
          setOpen(true);
        }}
        align="center"
        gap="6px"
        fontSize="base"
        fontWeight="medium"
        color="fg.muted"
        whiteSpace="nowrap"
        cursor="pointer"
        borderRadius="md"
        px={1}
        _hover={{ color: 'strongText' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'focusGlow' }}
      >
        <Icon name="book" size="sm" />
        {text.link}
      </Flex>

      <CustomDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        title={text.title}
        size="lg"
        footer={<Button title={text.close} variant="secondary" type="button" onClick={() => setOpen(false)} />}
      >
        <Box mb={4}>
          <ListToolbar search={search} onSearch={setSearch} searchPlaceholder={text.searchPlaceholder} />
        </Box>
        {terms.length === 0 ? (
          <Text fontSize="sm" color="fg.muted">
            {text.empty}
          </Text>
        ) : (
          <Stack as="dl" gap={3}>
            {terms.map((t) => (
              <Box key={t.term} pb={3} borderBottomWidth="1px" borderColor="semanticNeutral.200" _last={{ borderBottomWidth: 0, pb: 0 }}>
                <Text as="dt" fontWeight="semibold" color="strongText" fontSize="md">
                  {t.term}
                </Text>
                <Text as="dd" fontSize="sm" color="fg.muted" mt={1}>
                  {t.definition}
                </Text>
              </Box>
            ))}
          </Stack>
        )}
      </CustomDialog>
    </>
  );
}

export default GlossaryLink;
