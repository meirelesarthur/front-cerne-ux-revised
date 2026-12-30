// src/pages/Invoices/prototype/EntryItemDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — o que fica sob cada item da
// conferência da nota de entrada (T-13, ESP-19): produto (memória do fornecedor; sem ela, a descrição com 90% ou mais,
// "Do documento"; cadastrar a partir do XML, completar o fiscal do produto), Operação de entrada (sugerida pela linha
// da ordem e editável, Q-06), destino pelo tipo do produto e quando entra no custo (ESP-34), e o armazém só para o
// item que fica em estoque, começando vazio (decisões do dono de 04/12/2026, presunções 20 e 23).
// Produto, Operação e Armazém ficam na mesma linha; o destino vai embaixo do Armazém (`FieldNote`), como as
// etiquetas de origem; sem armazém, o destino ocupa o lugar do campo (pedido do dono, 04/12/2026).
// Onda F8 (03/12/2026; ESP-20): a Operação sugerida pelo CFOP aparece como "Do documento"; o item de entrega futura
// fica "A receber pelas remessas" (sem armazém); o item de simples remessa escolhe a entrega futura que baixa, com a
// mais antiga com saldo já proposta (selo "Proposta").
// 29/12/2026 (front oficial): o item digitado tem os campos editáveis (`EntryManualItems`); o de patrimônio, o bloco
// "Patrimônio" (`EntryItemAsset`); todo item mostra os impostos em leitura (`EntryItemTaxes`), com o selo "Imposto
// diferente do previsto" quando a nota não bate com o que a Ordem calculou.
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Box, Flex, SimpleGrid, Stack } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Select } from '@/components/Form/Select';
import { Badge } from '@/components/ui/Badge';
import { FieldNote } from '@/components/ui/FieldNote';
import { HintIcon } from '@/components/ui/HintIcon';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import type { Option } from '@/@types/option';
import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';

import { type EntryCheckItem, sameProductName } from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import { entryItemTaxes, entryOrderTaxes } from '@/pages/Fiscal/prototype/entryInvoiceTaxes';
import type { ReceivedKind } from '@/pages/Fiscal/prototype/receivedDocumentsRules';
import type {
  EntryMemoryHit,
  EntryOperationOption,
  EntryProductRef,
  EntryWarehouseOption,
} from '@/pages/Fiscal/prototype/receivedDocumentsService';

import { EntryItemAsset } from './EntryItemAsset';
import { EntryItemTaxes } from './EntryItemTaxes';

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
  /** 29/12/2026: tipo do documento e se foi digitado (de onde vêm os impostos do item). */
  kind: ReceivedKind;
  manual: boolean;
  /** 29/12/2026: famílias de bens e a mudança do bem, para o item de patrimônio. */
  assetFamilies?: readonly { uuid: string; name: string }[];
  onAsset: (asset: { description: string; family_uuid: string | null }) => void;
  /** 29/12/2026: os campos do item digitado (só na nota digitada ainda não lançada). */
  manualFields?: ReactNode;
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
  kind,
  manual,
  assetFamilies = [],
  onAsset,
  manualFields,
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

  // Desde 04/12/2026 (presunção 23), o produto preenchido pela descrição (90% ou mais) é "Do documento".
  const productOrigin =
    item.draft.product_origin === 'memory'
      ? 'provider'
      : item.draft.product_origin === 'description'
        ? 'document'
        : item.draft.product_origin === 'changed'
          ? 'changed'
          : null;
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

  const taxes = entryItemTaxes({ item: item.doc, kind, manual, operation_uuid: item.draft.operation_uuid });
  const orderTaxes = entryOrderTaxes({ item: item.doc, kind, line: item.line, taxes });
  /** O que fica acima e abaixo dos campos do item, igual em leitura e em edição. */
  const framed = (fields: ReactNode) => (
    <Stack gap={4}>
      {orderTaxes.different && (
        <Flex>
          <Badge label={E.orderTaxes.different} variant="warning" />
        </Flex>
      )}
      {manualFields}
      {fields}
      {item.asset && enters && (
        <EntryItemAsset
          itemKey={item.key}
          asset={item.asset}
          families={assetFamilies}
          editable={editable}
          showErrors={showErrors}
          onChange={onAsset}
          text={text}
        />
      )}
      <EntryItemTaxes itemKey={item.key} itemName={item.doc.description} taxes={taxes} orderTaxes={orderTaxes} text={text} />
    </Stack>
  );

  if (!editable) {
    return framed(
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

  return framed(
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

      <Stack gap={2} minW={0}>
        {showWarehouse ? (
          <>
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
            <FieldNote text={destinationText} hint={destinationHint} />
          </>
        ) : (
          product && <FieldNote label={F.destination} text={destinationText} hint={destinationHint} />
        )}
      </Stack>
    </SimpleGrid>
  );
}
