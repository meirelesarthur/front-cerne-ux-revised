// src/pages/Operacional/Appropriations/tabs/OccurrenceMissingItems.tsx
// PROTÓTIPO (28/12/2026; não portar) — itens em falta da ocorrência (produto e quantidade), quando o tipo pede.

import type { ElementType } from 'react';

import { Box, Flex, Icon, Text } from '@chakra-ui/react';
import { Controller, useFieldArray } from 'react-hook-form';
import { FiPlus, FiTrash2 } from 'react-icons/fi';

import { Button } from '@/components/Button';
import { NumberInput } from '@/components/Form/NumberInput';
import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';
import { IconButtonTable } from '@/components/IconButtonTable';

import { useLanguage } from '@/hooks/useLanguage';

import { listProductOptions } from '@/services/v2/Products/product-service';

import type { AppropriationForm } from '@/@types/v2/Appropriations';

import type { Control } from 'react-hook-form';

interface OccurrenceMissingItemsProps {
  control: Control<AppropriationForm>;
  index: number;
  isDisabled: boolean;
}

export function OccurrenceMissingItems({ control, index, isDisabled }: OccurrenceMissingItemsProps) {
  const { languageGB } = useLanguage();
  const formText = languageGB.appropriations.appropriation.form;
  const t = formText.occurrences.missing;
  const { fields, append, remove } = useFieldArray({ control, name: `occurrences.${index}.missing_items` });

  return (
    <Box mt={4}>
      <Text fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="uppercase" mb={2}>
        {t.title}
      </Text>
      <Flex direction="column" gap={3} mb={3}>
        {fields.map((row, itemIndex) => (
          <Flex key={row.id} gap={4} align="flex-end">
            <Box flex="1" minW={0}>
              <Controller
                name={`occurrences.${index}.missing_items.${itemIndex}.product_uuid`}
                control={control}
                render={({ field }) => (
                  <SelectAsyncPaginate
                    name={field.name}
                    label={t.product}
                    service={listProductOptions}
                    mapOptions={(item: { uuid: string; code: string; description: string }) => ({
                      label: `${item.code} — ${item.description}`,
                      value: item.uuid,
                    })}
                    findParams={(search: string | { search: string }) => ({
                      search: typeof search === 'string' ? search : search.search,
                    })}
                    value={field.value ?? undefined}
                    onChange={(option: any) => field.onChange(option ?? null)}
                    isRequired
                    isDisabled={isDisabled}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                  />
                )}
              />
            </Box>
            <Box w="160px" flexShrink={0}>
              <Controller
                name={`occurrences.${index}.missing_items.${itemIndex}.quantity`}
                control={control}
                render={({ field }) => (
                  <NumberInput
                    name={field.name}
                    label={t.quantity}
                    value={field.value ?? null}
                    onValueChange={(value) => field.onChange(value ?? null)}
                    min={0}
                    isRequired
                    disabled={isDisabled}
                  />
                )}
              />
            </Box>
            <IconButtonTable
              aria-label={formText.removeItem}
              mensegerTooltip={formText.removeItem}
              size="sm"
              color="red.500"
              variant="ghost"
              disabled={isDisabled}
              onClick={() => remove(itemIndex)}
            >
              <Icon as={FiTrash2} />
            </IconButtonTable>
          </Flex>
        ))}
      </Flex>
      <Button
        title={t.add}
        icon={FiPlus as ElementType}
        variant="outline"
        size="sm"
        type="button"
        onClick={() => append({ product_uuid: null, quantity: null })}
        disabled={isDisabled}
      />
    </Box>
  );
}
