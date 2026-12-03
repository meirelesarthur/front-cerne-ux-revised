// src/components/ui/IntentSelect.tsx
// C-11 — Seletor por intenção (onda F5 da fila fiscal, 03/12/2026). Escolhe uma Operação (ou o modelo de onde ela
// nasce) pelo que a pessoa quer fazer, sem decorar nome nem código: itens agrupados pela intenção ("Vender",
// "Comprar e receber", "Remessas e retornos"...), cada um com a descrição de uso em uma frase e um exemplo; a busca
// olha o nome, a descrição, o exemplo e o grupo, palavra por palavra, sem diferença de acento nem de maiúscula. Item
// indisponível (cenário que o Cerne não emite) aparece com o selo e não pode ser escolhido. Usado na criação da
// Operação (F5); servirá à emissão da nota (F6). Portável: grupos e itens chegam prontos da tela.
//
// Composição: `Combobox` do Chakra (mesmo campo do `SelectCombobox` do formulário: altura 38px, contorno e foco
// herdados) com `ItemGroup` por intenção e o `Badge` do kit no selo.
// Estados: normal, foco, erro, desabilitado, carregando, sem resultado.

import { useEffect, useMemo, useState } from 'react';

import { Combobox, createListCollection, Flex, Portal, Skeleton, Text } from '@chakra-ui/react';

import { Field } from '@/components/Form/Field';

import { useLanguage } from '@/hooks/useLanguage';

import { Badge } from './Badge';

export interface IntentSelectGroup {
  key: string;
  label: string;
}

export interface IntentSelectItem {
  value: string;
  label: string;
  /** Chave do grupo de intenção (um de `groups`). */
  group: string;
  /** Descrição de uso em uma frase. */
  description?: string | null;
  example?: string | null;
  /** Indisponível: aparece com o selo e não pode ser escolhido. */
  unavailable?: boolean;
  /** Selo do item (padrão do indisponível: "Indisponível"). */
  badge?: string | null;
  badgeTone?: 'neutral' | 'warning';
}

export interface IntentSelectProps {
  name: string;
  label: string;
  /** Grupos na ordem da tela; grupo sem item não aparece. */
  groups: IntentSelectGroup[];
  items: IntentSelectItem[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  /** Ajuda do campo (C-07). */
  tooltip?: string;
  error?: string;
  isRequired?: boolean;
  isDisabled?: boolean;
  loading?: boolean;
}

const normalize = (text: string | null | undefined) =>
  (text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/**
 * O item atende a busca? Olha o nome, a descrição de uso, o exemplo e o nome do grupo de intenção (sem acento e sem
 * caixa). Cada palavra da busca precisa aparecer em algum deles, em qualquer ordem: "vender soja" acha "Venda de soja"
 * no grupo "Vender".
 */
export function intentItemMatches(
  item: Pick<IntentSelectItem, 'label' | 'description' | 'example'>,
  query: string,
  groupLabel?: string | null
): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = normalize(`${item.label} ${item.description ?? ''} ${item.example ?? ''} ${groupLabel ?? ''}`);
  return words.every((word) => haystack.includes(word));
}

/** Os itens que a lista mostra: só os de grupo conhecido e que atendem a busca. */
export function visibleIntentItems(items: readonly IntentSelectItem[], groups: readonly IntentSelectGroup[], query: string): IntentSelectItem[] {
  const labels = new Map(groups.map((group) => [group.key, group.label] as const));
  return items.filter((item) => labels.has(item.group) && intentItemMatches(item, query, labels.get(item.group)));
}

/** A escolha vale? Item indisponível é ignorado (`accept: false`); limpar (`null`) sempre vale. */
export function resolveIntentChoice(items: readonly IntentSelectItem[], next: string | null | undefined): { accept: boolean; value: string | null } {
  if (!next) return { accept: true, value: null };
  const item = items.find((candidate) => candidate.value === next);
  if (!item || item.unavailable) return { accept: false, value: null };
  return { accept: true, value: item.value };
}

export function IntentSelect({
  name,
  label,
  groups,
  items,
  value,
  onChange,
  placeholder,
  tooltip,
  error,
  isRequired,
  isDisabled,
  loading,
}: IntentSelectProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.intentSelect;

  const selected = items.find((item) => item.value === value) ?? null;
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState(selected?.label ?? '');
  const [query, setQuery] = useState('');

  // Fechado, o campo mostra o item escolhido.
  useEffect(() => {
    if (!open) setInputValue(selected?.label ?? '');
  }, [selected?.label, open]);

  const groupOrder = useMemo(() => groups.map((group) => group.key), [groups]);
  const collection = useMemo(
    () =>
      createListCollection<IntentSelectItem>({
        items: visibleIntentItems(items, groups, query),
        itemToValue: (item: IntentSelectItem) => item.value,
        itemToString: (item: IntentSelectItem) => item.label,
        isItemDisabled: (item: IntentSelectItem) => !!item.unavailable,
        groupBy: (item: IntentSelectItem) => item.group,
        groupSort: groupOrder,
      }),
    [items, groups, query, groupOrder]
  );
  const groupLabel = (key: string) => groups.find((group) => group.key === key)?.label ?? key;

  return (
    <Field label={label} errorText={error} tooltip={tooltip} isRequired={isRequired} invalid={!!error}>
      <Skeleton loading={!!loading} borderRadius="md" width="full">
        {/* @ts-ignore - Chakra UI v3 types issue */}
        <Combobox.Root
          name={name}
          collection={collection}
          value={value ? [value] : []}
          inputValue={inputValue}
          open={open}
          openOnClick
          disabled={isDisabled}
          width="100%"
          size="sm"
          onOpenChange={(details: { open: boolean }) => {
            setOpen(details.open);
            setQuery('');
            if (!details.open) setInputValue(selected?.label ?? '');
          }}
          onInputValueChange={(details: { inputValue: string }) => {
            setInputValue(details.inputValue);
            setQuery(details.inputValue);
          }}
          onValueChange={(details: { value: string[] }) => {
            const choice = resolveIntentChoice(items, details.value[0]);
            if (!choice.accept) return;
            onChange(choice.value);
            setInputValue(items.find((candidate) => candidate.value === choice.value)?.label ?? '');
          }}
        >
          {/* @ts-ignore - Chakra UI v3 types issue */}
          <Combobox.Control position="relative" display="flex" alignItems="center" borderRadius="md">
            {/* @ts-ignore - Chakra UI v3 types issue */}
            <Combobox.Input
              {...({ autoComplete: 'off', placeholder: placeholder ?? text.placeholder } as any)}
              width="full"
              minHeight="38px"
              height="38px"
              paddingLeft="3"
              paddingRight="10"
              fontSize="sm"
              color="semantic.neutral.900"
              background="inputBG"
              border="1px solid"
              borderColor={error ? 'danger.default' : 'border2'}
              borderRadius="md"
              _placeholder={{ color: 'semantic.neutral.500' }}
              _hover={{ borderColor: error ? 'danger.default' : 'border.muted' }}
              _focus={{
                borderColor: error ? 'danger.default' : 'primary.500',
                boxShadow: error ? '0 0 0 1px var(--chakra-colors-danger-default)' : '0 0 0 1px var(--chakra-colors-primary-500)',
                outline: 'none',
              }}
              _disabled={{ opacity: 0.4, cursor: 'not-allowed', backgroundColor: 'semantic.neutral.200' }}
            />
            {/* @ts-ignore - Chakra UI v3 types issue */}
            <Combobox.IndicatorGroup position="absolute" right="0" top="0" bottom="0" display="flex" alignItems="center" paddingRight="3">
              {/* @ts-ignore - Chakra UI v3 types issue */}
              <Combobox.Trigger color="semantic.neutral.700" cursor="pointer" fontSize="sm" />
            </Combobox.IndicatorGroup>
          </Combobox.Control>

          <Portal>
            {/* @ts-ignore - Chakra UI v3 types issue */}
            <Combobox.Positioner zIndex={9999}>
              {/* @ts-ignore - Chakra UI v3 types issue */}
              <Combobox.Content
                background="cardBG"
                borderRadius="md"
                boxShadow="lg"
                border="1px solid"
                borderColor="border2"
                padding="1"
                maxHeight="360px"
                overflowY="auto"
                marginTop="1"
              >
                <Combobox.Empty paddingX="2" paddingY="1.5" fontSize="sm" color="semantic.neutral.700">
                  {text.empty}
                </Combobox.Empty>
                {(collection.group() as [string, IntentSelectItem[]][]).map(([groupKey, groupItems]) => (
                  // @ts-ignore - Chakra UI v3 types issue
                  <Combobox.ItemGroup key={groupKey} marginBottom="1">
                    {/* @ts-ignore - Chakra UI v3 types issue */}
                    <Combobox.ItemGroupLabel
                      paddingX="2"
                      paddingTop="2"
                      paddingBottom="1"
                      fontSize="xs"
                      fontWeight="semibold"
                      textTransform="uppercase"
                      letterSpacing="0.05em"
                      color="fg.muted"
                    >
                      {groupLabel(groupKey)}
                    </Combobox.ItemGroupLabel>
                    {groupItems.map((item: IntentSelectItem) => {
                      const isSelected = item.value === value;
                      const badge = item.badge ?? (item.unavailable ? text.unavailable : null);
                      return (
                        // @ts-ignore - Chakra UI v3 types issue
                        <Combobox.Item
                          key={item.value}
                          item={item}
                          display="block"
                          paddingX="2"
                          paddingY="2"
                          borderRadius="sm"
                          cursor={item.unavailable ? 'not-allowed' : 'pointer'}
                          background={isSelected ? 'selectedBG' : 'transparent'}
                          _highlighted={{ backgroundColor: isSelected ? 'selectedBG' : 'semanticNeutral.100' }}
                          _disabled={{ opacity: 0.65 }}
                          data-unavailable={item.unavailable ? 'true' : undefined}
                        >
                          <Flex align="center" justify="space-between" gap={2}>
                            {/* @ts-ignore - Chakra UI v3 types issue */}
                            <Combobox.ItemText fontSize="sm" fontWeight="medium" color="semantic.neutral.900">
                              {item.label}
                            </Combobox.ItemText>
                            {badge && <Badge label={badge} variant={item.unavailable || item.badgeTone === 'warning' ? 'warning' : 'neutral'} />}
                          </Flex>
                          {item.description && (
                            <Text fontSize="sm" color="fg.muted" lineHeight="1.35" mt="2px">
                              {item.description}
                            </Text>
                          )}
                          {item.example && (
                            <Text fontSize="sm" color="fg.muted" lineHeight="1.35">
                              {item.example}
                            </Text>
                          )}
                        </Combobox.Item>
                      );
                    })}
                  </Combobox.ItemGroup>
                ))}
              </Combobox.Content>
            </Combobox.Positioner>
          </Portal>
        </Combobox.Root>
      </Skeleton>
    </Field>
  );
}

export default IntentSelect;
