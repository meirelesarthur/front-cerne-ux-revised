// src/pages/Administrativo/Solicitacao/RequestItemProductField.tsx
// -----------------------------------------------------------------------------
// Select de PRODUTO de uma linha de item da Solicitação, na célula da tabela de
// itens: o rótulo vai no cabeçalho e o botão "+"/lápis fica ao lado do campo e abre
// o `ProductFormModal` reutilizado (cria, ou edita o produto já escolhido na linha).
//
// 29/12/2026 (front oficial): a lista só traz os produtos que a Operação da linha
// aceita (`operationUuid`); sem Operação própria, vale a de Dados Gerais.
//
// Depois de criar/editar pelo modal, o produto passa a ser o valor da linha e o
// `SelectAsyncPaginate` relê a página 1 (`cacheUniqs`).
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, IconButton, useDisclosure } from '@chakra-ui/react';
import { useController } from 'react-hook-form';

import { ProductFormModal } from '@/pages/CadastrosBase/Produtos/Catalogo/ProductFormModal';

import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';
import { productServiceFor } from '@/components/Suprimentos/productByOperation';
import { Icon } from '@/components/ui/Icon';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import type { RequestPurchaseForm } from '@/@types/v2/RequestPurchases';

import type { ProductFormModalSavedPayload } from '@/pages/CadastrosBase/Produtos/Catalogo/ProductFormModal';
import type { Control } from 'react-hook-form';

interface RequestItemProductFieldProps {
  control: Control<RequestPurchaseForm>;
  index: number;
  /** Operação que vale para a linha: a própria ou a de Dados Gerais. */
  operationUuid: string | null | undefined;
  disabled: boolean;
}

export function RequestItemProductField({
  control,
  index,
  operationUuid,
  disabled,
}: RequestItemProductFieldProps) {
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.requestPurchases.requestPurchase.form;

  const { field, fieldState } = useController({ control, name: `items.${index}.product_uuid` });

  const productModal = useDisclosure();
  const [optionsCacheKey, setOptionsCacheKey] = useState(0);
  const service = useMemo(() => productServiceFor(operationUuid), [operationUuid]);

  const hasProduct = !!field.value;
  const canManageProduct = can('products_create') || can('products_edit');
  const actionLabel = hasProduct ? text.guards.productEdit : text.guards.productAdd;

  function handleProductSaved(product: ProductFormModalSavedPayload) {
    field.onChange({ label: product.label, value: product.uuid });
    setOptionsCacheKey((key) => key + 1);
  }

  return (
    <>
      <Flex align="flex-start" gap={1}>
        <Box flex="1" minW={0}>
          <SelectAsyncPaginate
            name={field.name}
            aria-label={text.itemsSection.fields.product}
            service={service}
            mapOptions={(item: { uuid: string; code: string; description: string }) => ({
              label: `${item.code} — ${item.description}`,
              value: item.uuid,
            })}
            findParams={(search: string | { search: string }) => ({
              search: typeof search === 'string' ? search : search.search,
            })}
            value={field.value ?? undefined}
            onChange={(option: any) => field.onChange(option ?? null)}
            error={fieldState.error?.message}
            isDisabled={disabled}
            cacheUniqs={[optionsCacheKey, operationUuid]}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />
        </Box>
        <Flex h="38px" align="center" flexShrink={0}>
          <IconButton
            aria-label={actionLabel}
            title={actionLabel}
            variant="ghost"
            size="2xs"
            minH="0"
            h="20px"
            w="20px"
            minW="0"
            p="0"
            color="primaryMain"
            disabled={disabled || !canManageProduct}
            onClick={productModal.onOpen}
          >
            <Icon name={hasProduct ? 'edit' : 'add'} size="sm" />
          </IconButton>
        </Flex>
      </Flex>

      <ProductFormModal
        isOpen={productModal.open}
        onClose={productModal.onClose}
        productUuid={field.value?.value}
        onSaved={handleProductSaved}
      />
    </>
  );
}
