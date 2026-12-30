// src/pages/Administrativo/Solicitacao/RequestItemRow.tsx
// -----------------------------------------------------------------------------
// Aba "Itens" do formulário da Solicitação. Dona do `useFieldArray` de `items`, do
// botão "Adicionar Item", do estado vazio e do botão de limpar/remover por linha.
//
// 29/12/2026 (front oficial): o formato do item vem da OPERAÇÃO, não mais do tipo de
// 11 códigos. Os itens são uma tabela com as mesmas colunas em qualquer Operação:
// Produto (obrigatório em Operação de produto), Quantidade, Descrição, Observação e
// Operação da linha (vazia = "Mesma da solicitação"). A Operação da linha define a
// lista de produtos e o que é obrigatório; trocá-la mantém o que foi digitado e só
// tira o produto que a nova Operação não aceita, com aviso.
//
// Guardas (itemRowGuards.ts): "Adicionar Item" bloqueado com a última linha
// incompleta; linha única vazia sem botão, linha única preenchida com "Limpar"
// (sem confirmação) e, com duas ou mais, "Remover" com confirmação.
// A matriz de obrigatórios é a do schema (`REQUIRED_ITEM_FIELDS`).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Text } from '@chakra-ui/react';
import { Controller, useFieldArray } from 'react-hook-form';

import { Button } from '@/components/Button';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { IconButtonTable } from '@/components/IconButtonTable';
import { findRejectedProducts, isRejectedPair } from '@/components/Suprimentos/productByOperation';
import { RequestOperationSelect } from '@/components/Suprimentos/RequestOperationSelect';
import { Icon } from '@/components/ui/Icon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { resolveItemLayout } from '@/constants/RequestPurchases/purchase-operation';

import {
  ITEM_DESCRIPTION_MAX,
  ITEM_OBSERVATION_MAX,
  ITEM_SERVICE_DESCRIPTION_MAX,
} from '@/validations/schemas/RequestPurchases/request-purchase-schema';

import type { Option } from '@/@types/option';
import type { RequestOperationOption, RequestPurchaseForm } from '@/@types/v2/RequestPurchases';

import { rowItemKind } from './itemOperation';
import {
  canRemoveItem,
  emptyItemRow,
  isItemRowFilled,
  isItemRowIncomplete,
  rowActionFor,
} from './itemRowGuards';
import { RequestItemProductField } from './RequestItemProductField';
import { RequestTabEmpty, RequestTabHeader } from './RequestTabParts';

import type { Control, FieldErrors, UseFormWatch } from 'react-hook-form';

export interface RequestItemRowProps {
  control: Control<RequestPurchaseForm>;
  errors: FieldErrors<RequestPurchaseForm>;
  watch: UseFormWatch<RequestPurchaseForm>;
  isLoading: boolean;
  canSave: boolean;
}

export function RequestItemRow({ control, errors, watch, isLoading, canSave }: RequestItemRowProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form;
  const itemText = text.itemsSection;
  const flowText = text.prototype.requestFlow.items;
  const guardText = text.guards;
  const { incompatibleProduct } = text.prototype.orderFlow.standalone;

  const { fields, append, remove, update } = useFieldArray({ control, name: 'items' });

  const isDisabled = !canSave || isLoading;

  const topOperation = watch('operation');
  const itemKind = topOperation?.item_kind ?? null;
  const layout = topOperation ? resolveItemLayout(itemKind) : null;
  const items = watch('items') ?? [];
  const kindAt = (index: number) => rowItemKind(itemKind, items[index]);
  const rowKinds = fields.map((_, index) => kindAt(index));
  const [indexToRemove, setIndexToRemove] = useState<number | null>(null);

  // "Adicionar Item" fica bloqueado com a última linha incompleta.
  function handleAdd() {
    const last = items[items.length - 1];
    if (items.length > 0 && isItemRowIncomplete(kindAt(items.length - 1), last)) {
      toaster.warning({
        title: guardText.addBlockedTitle,
        description: guardText.addBlockedDescription,
      });
      return;
    }
    append(emptyItemRow(itemKind));
  }

  // Remover confirma; o último item não sai.
  function handleRemoveConfirm() {
    if (indexToRemove !== null && canRemoveItem(fields.length)) remove(indexToRemove);
    setIndexToRemove(null);
  }

  // Tira das linhas o produto que a Operação delas não aceita. Lê as linhas de novo depois da resposta:
  // a pessoa pode ter mexido nelas enquanto a API respondia.
  async function releaseRejectedProduct(operationUuid: string, product: Option<string>) {
    const rejected = await findRejectedProducts([{ operationUuid, product }]);
    if (rejected.length === 0) return;
    const topUuid = watch('operation')?.value;
    let released = false;
    (watch('items') ?? []).forEach((row, index) => {
      if (!isRejectedPair(rejected, row.operation?.value ?? topUuid, row.product_uuid)) return;
      update(index, { ...row, product_uuid: null });
      released = true;
    });
    if (released) {
      toaster.warning({ title: itemText.fields.product, description: incompatibleProduct });
    }
  }

  // Trocar a Operação da linha mantém produto, descrição e observação.
  function handleOperationChange(
    index: number,
    operation: RequestOperationOption | null,
    onChange: (value: RequestOperationOption | null) => void
  ) {
    const row = items[index];
    const becomesService = resolveItemLayout(rowItemKind(itemKind, { operation })) === 'servico';
    if (row && becomesService && row.quantity == null) {
      update(index, { ...row, quantity: 1, operation });
    } else {
      onChange(operation);
    }
    const operationUuid = operation?.value ?? topOperation?.value;
    if (row?.product_uuid && operationUuid) {
      void releaseRejectedProduct(operationUuid, row.product_uuid);
    }
  }

  // Erro de nível de ARRAY (campos obrigatórios e mínimo de um item).
  const itemsArrayError = errors.items?.message as string | undefined;

  // Cabeçalho de coluna; `*` nos obrigatórios (a mesma matriz do schema).
  const head = (label: string, required = false) => (
    <>
      {label}
      {required && (
        <Text as="span" color="fg.error" ml={1} fontSize="inherit">
          *
        </Text>
      )}
    </>
  );

  const columns: SimpleTableColumn[] = [
    {
      key: 'product',
      header: head(itemText.fields.product, rowKinds.includes('produto')),
      minWidth: '260px',
    },
    { key: 'quantity', header: head(itemText.fields.quantity, true), minWidth: '130px' },
    { key: 'description', header: head(itemText.fields.description, true), minWidth: '240px' },
    { key: 'observation', header: head(itemText.fields.observation), minWidth: '220px' },
    { key: 'operation', header: head(flowText.operation), minWidth: '240px' },
    { key: 'remove', header: '', align: 'right', minWidth: '56px' },
  ];

  const rows: SimpleTableRow[] = fields.map((field, index) => {
    const isService = resolveItemLayout(rowKinds[index]) === 'servico';
    const action = rowActionFor(fields.length, isItemRowFilled(rowKinds[index], items[index]));
    return {
      key: field.id,
      cells: {
        product: (
          <RequestItemProductField
            control={control}
            index={index}
            operationUuid={items[index]?.operation?.value ?? topOperation?.value}
            disabled={isDisabled}
          />
        ),
        quantity: (
          <Controller
            name={`items.${index}.quantity`}
            control={control}
            render={({ field: rowField, fieldState }) => (
              <MaskedInput
                kind="quantity"
                name={rowField.name}
                aria-label={itemText.fields.quantity}
                value={rowField.value ?? null}
                onValueChange={(value) => rowField.onChange(value)}
                decimalPlaces={4}
                min={0}
                error={fieldState.error?.message}
                disabled={isDisabled}
              />
            )}
          />
        ),
        description: (
          <Controller
            name={`items.${index}.description`}
            control={control}
            render={({ field: rowField, fieldState }) => (
              <Input
                name={rowField.name}
                aria-label={itemText.fields.description}
                maxLength={isService ? ITEM_SERVICE_DESCRIPTION_MAX : ITEM_DESCRIPTION_MAX}
                value={rowField.value ?? ''}
                onChange={(event) => rowField.onChange(event.target.value)}
                error={fieldState.error?.message}
                disabled={isDisabled}
              />
            )}
          />
        ),
        observation: (
          <Controller
            name={`items.${index}.observation`}
            control={control}
            render={({ field: rowField, fieldState }) => (
              <Input
                name={rowField.name}
                aria-label={itemText.fields.observation}
                maxLength={ITEM_OBSERVATION_MAX}
                value={rowField.value ?? ''}
                onChange={(event) => rowField.onChange(event.target.value)}
                error={fieldState.error?.message}
                disabled={isDisabled}
              />
            )}
          />
        ),
        operation: (
          <Controller
            name={`items.${index}.operation`}
            control={control}
            render={({ field: rowField, fieldState }) => (
              <RequestOperationSelect
                name={rowField.name}
                label={flowText.operation}
                hideLabel
                placeholder={flowText.sameOperation}
                value={rowField.value ?? null}
                onChange={(option) => handleOperationChange(index, option, rowField.onChange)}
                isClearable
                isDisabled={isDisabled}
                error={fieldState.error?.message}
              />
            )}
          />
        ),
        remove:
          action === 'none' ? null : (
            <IconButtonTable
              aria-label={action === 'remove' ? itemText.removeButton : flowText.clearButton}
              mensegerTooltip={action === 'remove' ? itemText.removeButton : flowText.clearButton}
              size="sm"
              color={action === 'remove' ? 'fg.error' : undefined}
              variant="ghost"
              type="button"
              disabled={isDisabled}
              onClick={() =>
                action === 'remove' ? setIndexToRemove(index) : update(index, emptyItemRow(itemKind))
              }
            >
              <Icon name={action === 'remove' ? 'delete' : 'undo'} />
            </IconButtonTable>
          ),
      },
    };
  });

  return (
    <Box pt={4}>
      <RequestTabHeader title={text.tabs.items} count={fields.length} hint={flowText.hint}>
        <Button
          title={flowText.addButton}
          iconName="add"
          variant="outline"
          size="sm"
          type="button"
          onClick={handleAdd}
          disabled={isDisabled || !layout}
        />
      </RequestTabHeader>

      {itemsArrayError && (
        <Text fontSize="xs" color="fg.error" mb={4} role="alert">
          {itemsArrayError}
        </Text>
      )}

      {!layout ? (
        <RequestTabEmpty>{flowText.chooseOperation}</RequestTabEmpty>
      ) : fields.length === 0 ? (
        <RequestTabEmpty>{itemText.emptyLabel}</RequestTabEmpty>
      ) : (
        <SimpleTable columns={columns} rows={rows} ariaLabel={flowText.tableLabel} />
      )}

      <DeleteConfirmDialog
        isOpen={indexToRemove !== null}
        onClose={() => setIndexToRemove(null)}
        onConfirm={handleRemoveConfirm}
        title={guardText.removeConfirmTitle}
        description={guardText.removeConfirmDescription}
        confirmButtonText={guardText.removeConfirm}
        cancelButtonText={guardText.removeCancel}
        warningText=""
        hideQuestionMark
        tone="warning"
      />
    </Box>
  );
}
