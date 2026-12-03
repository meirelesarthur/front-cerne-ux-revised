// src/pages/Invoices/prototype/EntryItemDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — o que fica sob cada item da
// conferência da nota de entrada (T-13, ESP-19): produto (memória do fornecedor, sugestão pela descrição, cadastrar a
// partir do XML, completar o fiscal do produto), Operação de entrada (sugerida pela linha da ordem e editável, Q-06),
// destino pelo tipo do produto e quando entra no custo (ESP-34), e o armazém só para o item que fica em estoque.
// Onda F8 (03/12/2026; ESP-20): a Operação sugerida pelo CFOP aparece como "Do documento"; o item de entrega futura
// fica "A receber pelas remessas" (sem armazém); o item de simples remessa escolhe a entrega futura que baixa, com a
// mais antiga com saldo já proposta (selo "Proposta").
// -----------------------------------------------------------------------------

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Select } from '@/components/Form/Select';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import type { Option } from '@/@types/option';
import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';

import {
  type EntryCheckItem,
  productSuggestion,
  sameProductName,
} from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import type {
  EntryMemoryHit,
  EntryOperationOption,
  EntryProductRef,
  EntryWarehouseOption,
} from '@/pages/Fiscal/prototype/receivedDocumentsService';

import { fill } from '../../Fiscal/NfeEmitidas/prototype/nfeView';

const productValue = (ref: EntryProductRef) => ref.uuid ?? `line:${ref.name}`;

export interface EntryItemDetailProps {
  item: EntryCheckItem;
  candidates: EntryProductRef[];
  operations: EntryOperationOption[];
  /** Armazéns da fazenda do documento. */
  warehouses: EntryWarehouseOption[];
  memory: EntryMemoryHit | null;
  editable: boolean;
  canCreateProduct: boolean;
  canCompleteProduct: boolean;
  /** Mostra o que falta no campo (depois de tentar confirmar). */
  showErrors: boolean;
  /** O tipo do produto não é aceito pela Operação (a frase da Operação). */
  typeError: string | null;
  onProduct: (product: EntryProductRef | null) => void;
  onOperation: (uuid: string | null) => void;
  onWarehouse: (uuid: string | null) => void;
  onCreateProduct: () => void;
  onCompleteProduct: (product: { uuid: string; name: string }) => void;
  /** Onda F8: entregas futuras que servem à remessa deste item (rótulo já com o saldo). */
  deliveryOptions?: { uuid: string; label: string }[];
  /** Onda F8: rótulo da entrega futura da remessa (leitura). */
  deliveryLabel?: string | null;
  onDelivery?: (uuid: string | null) => void;
  text: ModuleReceivedDocuments;
}

export function EntryItemDetail({
  item,
  candidates,
  operations,
  warehouses,
  memory,
  editable,
  canCreateProduct,
  canCompleteProduct,
  showErrors,
  typeError,
  onProduct,
  onOperation,
  onWarehouse,
  onCreateProduct,
  onCompleteProduct,
  deliveryOptions = [],
  deliveryLabel = null,
  onDelivery,
  text,
}: EntryItemDetailProps) {
  const E = text.entry;
  const F = E.fields;
  const D = E.delivery;
  const product = item.draft.product;
  const enters = item.row.enters;
  const fieldName = (field: string) => `items.${item.key}.${field}`;
  const isFuture = item.delivery === 'future';
  const isShipment = item.delivery === 'shipment';

  const productOptions: Option<string>[] = candidates.map((candidate) => ({
    value: productValue(candidate),
    label: candidate.name,
  }));
  const operationOptions: Option<string>[] = operations.map((operation) => ({ value: operation.uuid, label: operation.name }));
  const warehouseOptions: Option<string>[] = warehouses.map((warehouse) => ({ value: warehouse.uuid, label: warehouse.name }));

  const destinationText = product
    ? isFuture
      ? D.futureDestination
      : `${E.destinations[item.destination]} · ${E.costTiming[item.timing]}`
    : '';
  const destinationHint = isFuture ? D.futureHint : isShipment ? D.shipmentHint : E.destinationHint;
  const warehouseName = warehouses.find((warehouse) => warehouse.uuid === item.draft.warehouse_uuid)?.name ?? '';
  const showWarehouse = enters && item.needs_warehouse && !!product;
  const deliverySelectOptions: Option<string>[] = deliveryOptions.map((option) => ({ value: option.uuid, label: option.label }));

  const productOrigin =
    item.draft.product_origin === 'memory' ? 'provider' : item.draft.product_origin === 'changed' ? 'changed' : null;
  // Onda F8: a Operação sugerida pelo CFOP do documento também é "Do documento".
  const operationOrigin =
    item.draft.operation_origin === 'order' || item.draft.operation_origin === 'cfop'
      ? 'document'
      : item.draft.operation_origin === 'memory'
        ? 'provider'
        : item.draft.operation_origin === 'changed'
          ? 'changed'
          : null;
  const corrected =
    item.draft.product_origin === 'changed' && !!memory && !!product && !sameProductName(memory.product.name, product.name);
  const incomplete = !!item.product && item.product.product_type === null;

  if (!editable) {
    return (
      <DetailGrid
        columns={{ base: 1, md: 2, lg: 4 }}
        gap={4}
        items={[
          { itemKey: 'product', label: F.product, value: product?.name },
          { itemKey: 'operation', label: F.operation, value: item.operation?.name },
          { itemKey: 'destination', label: F.destination, hint: destinationHint, value: destinationText },
          ...(showWarehouse ? [{ itemKey: 'warehouse', label: F.warehouse, value: warehouseName }] : []),
          ...(isShipment ? [{ itemKey: 'delivery', label: D.field, value: deliveryLabel ?? '—' }] : []),
        ]}
      />
    );
  }

  const suggestion = product ? null : productSuggestion(item.doc, candidates);

  return (
    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4} alignItems="start">
      <Stack gap={2} minW={0}>
        <Select
          name={fieldName('product')}
          label={F.product}
          placeholder={E.placeholders.product}
          isRequired
          options={productOptions}
          value={product ? (productOptions.find((option) => option.value === productValue(product)) ?? null) : null}
          onChange={(selected) => {
            const value = (selected as Option<string> | null)?.value ?? null;
            onProduct(value ? (candidates.find((candidate) => productValue(candidate) === value) ?? null) : null);
          }}
          error={showErrors && !product ? E.placeholders.product : undefined}
        />
        {product && productOrigin && (
          <Flex align="center" gap={1} wrap="wrap">
            <ValueOrigin origin={productOrigin} />
            {corrected && <HintIcon label={E.correctionHint} />}
          </Flex>
        )}
        {suggestion && (
          <Flex align="center" gap={2} wrap="wrap">
            <Text fontSize="sm" color="fg.muted">
              {fill(E.suggestion, { product: suggestion.name })}
            </Text>
            <Button title={E.useSuggestion} variant="ghost" size="sm" type="button" onClick={() => onProduct(suggestion)} />
          </Flex>
        )}
        {(!product && canCreateProduct) || (incomplete && canCompleteProduct && item.product) ? (
          <Flex gap={2} wrap="wrap">
            {!product && canCreateProduct && (
              <Button title={E.createProduct} variant="secondary" size="sm" type="button" onClick={onCreateProduct} />
            )}
            {incomplete && canCompleteProduct && item.product && (
              <Button
                title={E.completeProduct}
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => item.product && onCompleteProduct({ uuid: item.product.uuid, name: item.product.name })}
              />
            )}
          </Flex>
        ) : null}
      </Stack>

      <Stack gap={2} minW={0}>
        <Select
          name={fieldName('operation')}
          label={F.operation}
          placeholder={E.placeholders.operation}
          isRequired={enters}
          options={operationOptions}
          value={operationOptions.find((option) => option.value === item.draft.operation_uuid) ?? null}
          onChange={(selected) => onOperation((selected as Option<string> | null)?.value ?? null)}
          error={
            enters && typeError
              ? typeError
              : showErrors && enters && !item.draft.operation_uuid
                ? E.placeholders.operation
                : undefined
          }
        />
        {item.draft.operation_uuid && operationOrigin && (
          <Box>
            <ValueOrigin origin={operationOrigin} />
          </Box>
        )}
        {isShipment && enters && (
          <Stack gap={2}>
            <Select
              name={fieldName('future_delivery')}
              label={D.field}
              tooltip={D.shipmentHint}
              isRequired
              options={deliverySelectOptions}
              value={deliverySelectOptions.find((option) => option.value === item.future_delivery_uuid) ?? null}
              onChange={(selected) => onDelivery?.((selected as Option<string> | null)?.value ?? null)}
            />
            {item.future_delivery_proposed && (
              <Flex align="center" gap={1}>
                <Badge label={D.proposed} variant="info" />
                <HintIcon label={D.proposedHint} />
              </Flex>
            )}
          </Stack>
        )}
      </Stack>

      <Stack gap={3} minW={0}>
        {product && (
          <Stack gap="2px">
            <Flex align="center" gap={1}>
              <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.06em" color="fg.muted">
                {F.destination}
              </Text>
              <HintIcon label={destinationHint} />
            </Flex>
            <Text fontSize="md">{destinationText}</Text>
          </Stack>
        )}
        {showWarehouse && (
          <Select
            name={fieldName('warehouse')}
            label={F.warehouse}
            placeholder={E.placeholders.warehouse}
            isRequired
            options={warehouseOptions}
            value={warehouseOptions.find((option) => option.value === item.draft.warehouse_uuid) ?? null}
            onChange={(selected) => onWarehouse((selected as Option<string> | null)?.value ?? null)}
            error={showErrors && !item.draft.warehouse_uuid ? E.placeholders.warehouse : undefined}
          />
        )}
      </Stack>
    </SimpleGrid>
  );
}
