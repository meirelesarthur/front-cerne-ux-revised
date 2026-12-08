// src/components/ui/SelectionList.tsx
// Lista de seleção múltipla para painel (decisão do dono, 08/12/2026: na ficha do Aprovador, "Fazendas que controla"
// e "É encarregado de" ficam em dois painéis lado a lado). Vai dentro da caixa cinza (`SettingsPanel`):
//   - linha de ferramentas: busca (34px, mesma medida da `ListToolbar`) e, à direita, "Marcar todos" / "Limpar";
//   - cartão branco com as linhas clicáveis (caixa de marcar + marca opcional: ícone ou iniciais da pessoa);
//     linha marcada fica em verde claro; altura fixa com rolagem, para os painéis vizinhos ficarem alinhados;
//   - rodapé do cartão com o contador "N de M selecionadas".
// "Marcar todos" atua só no que a busca mostra. Controlado (a busca também), como o `CheckboxListField`, que
// segue em uso nas outras telas.

import { Box, Flex, Text } from '@chakra-ui/react';

import { Checkbox } from './checkbox';
import { Icon, type IconName } from './Icon';
import { LIST_CONTROL_HEIGHT } from './listControl';

export interface SelectionListItem {
  value: string;
  label: string;
}

export interface SelectionListProps {
  /** Itens já filtrados pela busca. */
  items: SelectionListItem[];
  /** Seleção completa (não só a visível). */
  selectedValues: string[];
  onChange: (values: string[]) => void;
  /** Total do cadastro (para o contador "N de M"); padrão: `items.length`. */
  total?: number;
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  /** Marca de cada linha: ícone do sistema ou as iniciais do nome (pessoas). */
  marker?: { icon: IconName } | 'initials';
  labels: {
    selectAll: string;
    clear: string;
    /** Modelo com `{count}` e `{total}`. */
    count: string;
    empty: string;
    clearSearch: string;
  };
  disabled?: boolean;
  /** Altura da área com rolagem. */
  height?: string;
  /** Mensagem de erro abaixo do cartão. */
  error?: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .join('')
    .toLocaleUpperCase('pt-BR');

export function SelectionList({
  items,
  selectedValues,
  onChange,
  total,
  search,
  onSearch,
  searchPlaceholder,
  marker,
  labels,
  disabled = false,
  height = '264px',
  error,
}: SelectionListProps) {
  const selected = new Set(selectedValues);
  const allVisibleSelected = items.length > 0 && items.every((item) => selected.has(item.value));

  const toggle = (value: string) =>
    onChange(selected.has(value) ? selectedValues.filter((v) => v !== value) : [...selectedValues, value]);
  const selectAll = () => onChange([...new Set([...selectedValues, ...items.map((item) => item.value)])]);
  const clear = () => {
    const visible = new Set(items.map((item) => item.value));
    onChange(search ? selectedValues.filter((v) => !visible.has(v)) : []);
  };

  const actionProps = (onClick: () => void) => ({
    as: 'button' as const,
    ...({ type: 'button' } as Record<string, string>),
    onClick,
    fontSize: 'md',
    fontWeight: 'semibold',
    color: 'brandColorText',
    whiteSpace: 'nowrap' as const,
    _hover: { textDecoration: 'underline' },
  });

  return (
    <Box minW={0}>
      <Flex align="center" gap={3} mb={3}>
        <Flex
          flex="1"
          minW={0}
          align="center"
          gap="8px"
          h={LIST_CONTROL_HEIGHT}
          boxSizing="border-box"
          px="10px"
          borderRadius="8px"
          borderWidth="1.5px"
          borderStyle="solid"
          borderColor="semanticNeutral.300"
          bg="cardBG"
          transition="border-color 0.15s ease"
          css={{ '&:focus-within': { borderColor: 'var(--chakra-colors-green-600)' } }}
        >
          <Box color="fg.muted" display="flex" flexShrink={0}>
            <Icon name="search" size="xs" />
          </Box>
          <input
            type="search"
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: 'var(--chakra-font-sizes-md)', color: 'inherit' }}
          />
          {search && (
            <Box
              as="button"
              {...({ type: 'button' } as Record<string, string>)}
              aria-label={labels.clearSearch}
              onClick={() => onSearch('')}
              color="fg.muted"
              display="flex"
              _hover={{ color: 'fg.default' }}
            >
              <Icon name="close" size={11} />
            </Box>
          )}
        </Flex>
        {!disabled && items.length > 0 && (
          <Flex gap={3} flexShrink={0}>
            {!allVisibleSelected && <Box {...actionProps(selectAll)}>{labels.selectAll}</Box>}
            {selectedValues.length > 0 && <Box {...actionProps(clear)}>{labels.clear}</Box>}
          </Flex>
        )}
      </Flex>

      <Box
        bg="cardBG"
        borderRadius="lg"
        borderWidth="1px"
        borderColor={error ? 'red.500' : 'cardBorder'}
        overflow="hidden"
      >
        <Box h={height} overflowY="auto" p={2}>
          {items.length === 0 ? (
            <Flex h="full" direction="column" align="center" justify="center" gap={2} color="fg.muted">
              <Icon name="search-empty" size="md" />
              <Text fontSize="md">{labels.empty}</Text>
            </Flex>
          ) : (
            <Flex direction="column" gap="2px">
              {items.map((item) => {
                const checked = selected.has(item.value);
                return (
                  <Checkbox
                    key={item.value}
                    size="sm"
                    checked={checked}
                    disabled={disabled}
                    onCheckedChange={() => toggle(item.value)}
                    width="full"
                    px={3}
                    py={2}
                    borderRadius="md"
                    bg={checked ? 'selectedBG' : 'transparent'}
                    transition="background 0.15s ease"
                    _hover={!disabled ? { bg: checked ? 'selectedBG' : 'semanticNeutral.100' } : undefined}
                  >
                    <Flex align="center" gap={3} minW={0}>
                      {marker === 'initials' ? (
                        <Flex
                          align="center"
                          justify="center"
                          flexShrink={0}
                          boxSize="28px"
                          borderRadius="full"
                          fontSize="xs"
                          fontWeight="semibold"
                          bg={checked ? 'green.600' : 'semanticNeutral.100'}
                          color={checked ? 'white' : 'fg.muted'}
                        >
                          {initials(item.label)}
                        </Flex>
                      ) : marker ? (
                        <Flex
                          align="center"
                          justify="center"
                          flexShrink={0}
                          boxSize="28px"
                          borderRadius="md"
                          bg={checked ? 'cardBG' : 'semanticNeutral.100'}
                          color={checked ? 'green.600' : 'fg.muted'}
                        >
                          <Icon name={marker.icon} size="sm" />
                        </Flex>
                      ) : null}
                      <Text
                        fontSize="md"
                        fontWeight={checked ? 'semibold' : 'normal'}
                        color={checked ? 'selectedText' : 'fg.default'}
                        lineClamp="1"
                      >
                        {item.label}
                      </Text>
                    </Flex>
                  </Checkbox>
                );
              })}
            </Flex>
          )}
        </Box>
        <Flex
          align="center"
          px={4}
          py={2}
          borderTopWidth="1px"
          borderColor="cardBorder"
          bg="semanticNeutral.100"
          fontSize="sm"
          color="fg.muted"
        >
          {labels.count.replace('{count}', String(selectedValues.length)).replace('{total}', String(total ?? items.length))}
        </Flex>
      </Box>
      {error && (
        <Text fontSize="sm" color="fg.error" mt={2}>
          {error}
        </Text>
      )}
    </Box>
  );
}

export default SelectionList;
