// src/pages/Public/RequestQuotation/RequestQuotationPublicItemRow.tsx
// -----------------------------------------------------------------------------
// ITEM do formulário público do fornecedor (hash, RequestQuotation — esteira
// 97-Esteiras/035, TASK-CQ-FE-10). A lista de itens é FIXA, definida pelo
// servidor no `GET` (`PublicRequestQuotationData.items[]`): o fornecedor NUNCA
// adiciona/remove itens — só preenche `brand`, `unitary_value` e `observation`
// por linha já existente. Endereçada por `request_item_uuid` (nunca por
// posição/índice do array, fecha a fragilidade do legado — roteiro API §9.1).
//
// `description` e a quantidade são SEMPRE somente leitura (29/12/2026, front
// oficial; a "quantidade ofertada" de 27/11 saiu). O valor da linha = preço
// unitário (até 4 casas) x quantidade, em 2 casas — calculado na tela e nunca
// enviado como valor (o servidor recalcula).
//
// NÃO COTAR (29/12/2026, front oficial; no lugar de "Sem estoque"): o item que o
// fornecedor não fornece vai sem marca e sem preço. Marcar limpa marca, valor e
// total e bloqueia os campos da linha; não impede a cotação do resto. O
// comprador vê "Não cotou" no mapa de propostas.
//
// Cada item é uma LINHA de tabela com edição na própria linha
// (`getItemTableCells`, usada por `RequestQuotationPublicItems`): sem rótulo
// visível por campo — o cabeçalho da tabela rotula e cada campo leva `aria-label`.
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { Controller, useWatch } from 'react-hook-form';

import { Input } from '@/components/Form/Input';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { Checkbox } from '@/components/ui/checkbox';

import type { LanguageDate } from '@/@types/language';
import type {
  PublicRequestQuotationItemRow as PublicItemData,
  PublicRequestQuotationForm,
} from '@/@types/v2/RequestQuotations';

import { formatCurrency } from './publicQuotationProgress';
import { lineAmount } from './publicQuotationTotals';

import type { Control, FieldErrors, UseFormSetValue } from 'react-hook-form';

export interface RequestQuotationPublicItemRowProps {
  control: Control<PublicRequestQuotationForm>;
  errors: FieldErrors<PublicRequestQuotationForm>;
  setValue: UseFormSetValue<PublicRequestQuotationForm>;
  index: number;
  item: PublicItemData;
  disabled: boolean;
}

type PublicFormText = LanguageDate['requestQuotations']['requestQuotation']['publicForm'];

/** Entrega ao filho se o item está marcado "Não cotar" (reativo), para bloquear os campos da linha. */
function NotQuoted({
  control,
  index,
  children,
}: {
  control: Control<PublicRequestQuotationForm>;
  index: number;
  children: (notQuoted: boolean) => ReactNode;
}) {
  const notQuoted = useWatch({ control, name: `items.${index}.not_quoted` });
  return <>{children(notQuoted === true)}</>;
}

/** Valor da linha = preço unitário x quantidade, reativo (aria-live fica no total geral). */
function LineAmount({
  control,
  index,
  quantity,
}: {
  control: Control<PublicRequestQuotationForm>;
  index: number;
  quantity: number;
}) {
  const unit = useWatch({ control, name: `items.${index}.unitary_value` });
  return (
    <Text
      as="span"
      fontSize="inherit"
      fontWeight="semibold"
      color="cardTextPrimary"
      css={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {formatCurrency(lineAmount(unit, quantity))}
    </Text>
  );
}

/** Campos editáveis do item (sem rótulo visível: o cabeçalho da tabela rotula). */
function renderEditableFields(
  { control, errors, setValue, index, item, disabled }: RequestQuotationPublicItemRowProps,
  text: PublicFormText
): {
  notQuoted: ReactNode;
  brand: ReactNode;
  unit: ReactNode;
  observation: ReactNode;
} {
  const itemErrors = errors.items?.[index];

  function toggleNotQuoted(checked: boolean) {
    if (checked) {
      setValue(`items.${index}.brand`, '', { shouldDirty: true });
      setValue(`items.${index}.unitary_value`, null, { shouldDirty: true });
      setValue(`items.${index}.amount`, 0, { shouldDirty: true });
    }
    setValue(`items.${index}.not_quoted`, checked, { shouldDirty: true, shouldValidate: checked });
  }

  return {
    notQuoted: (
      <Controller
        name={`items.${index}.not_quoted`}
        control={control}
        render={({ field }) => (
          <Flex align="center">
            <Checkbox
              checked={field.value === true}
              onCheckedChange={(details: { checked: boolean | 'indeterminate' }) =>
                toggleNotQuoted(details.checked === true)
              }
              aria-label={`${text.fields.notQuoted} - ${item.description}`}
              disabled={disabled}
            />
          </Flex>
        )}
      />
    ),
    brand: (
      <NotQuoted control={control} index={index}>
        {(notQuoted) => (
          <Controller
            name={`items.${index}.brand`}
            control={control}
            render={({ field }) => (
              <Input
                aria-label={`${text.fields.brand} - ${item.description}`}
                name={field.name}
                placeholder={notQuoted ? '—' : text.placeholders.brand}
                value={field.value ?? ''}
                onChange={(event) => field.onChange(event.target.value)}
                error={itemErrors?.brand?.message as string | undefined}
                isRequired={!notQuoted}
                disabled={disabled || notQuoted}
              />
            )}
          />
        )}
      </NotQuoted>
    ),
    unit: (
      <NotQuoted control={control} index={index}>
        {(notQuoted) => (
          <Controller
            name={`items.${index}.unitary_value`}
            control={control}
            render={({ field }) => (
              <MoneyInput
                name={field.name}
                aria-label={`${text.fields.unitaryValue} - ${item.description}`}
                fractionDigits={4}
                value={field.value}
                onValueChange={(value) => field.onChange(value)}
                error={itemErrors?.unitary_value?.message as string | undefined}
                isRequired={!notQuoted}
                disabled={disabled || notQuoted}
              />
            )}
          />
        )}
      </NotQuoted>
    ),
    observation: (
      <Controller
        name={`items.${index}.observation`}
        control={control}
        render={({ field }) => (
          <Input
            aria-label={`${text.fields.observation} - ${item.description}`}
            name={field.name}
            placeholder={text.placeholders.observation}
            maxLength={60}
            value={field.value ?? ''}
            onChange={(event) => field.onChange(event.target.value)}
            error={itemErrors?.observation?.message as string | undefined}
            disabled={disabled}
          />
        )}
      />
    ),
  };
}

/** Células da linha para o `SimpleTable`. Chaves = colunas da tabela. */
export function getItemTableCells(
  props: RequestQuotationPublicItemRowProps,
  text: PublicFormText
): Record<string, ReactNode> {
  const fields = renderEditableFields(props, text);
  return {
    index: (
      <Text as="span" fontSize="inherit" color="cardTextSecondary" fontWeight="semibold">
        {props.index + 1}
      </Text>
    ),
    item: (
      <Box minW="160px">
        <Text as="span" fontSize="inherit" fontWeight="medium" color="cardTextPrimary">
          {props.item.description}
        </Text>
      </Box>
    ),
    quantity: (
      <Text as="span" fontSize="inherit" css={{ fontVariantNumeric: 'tabular-nums' }}>
        {props.item.quantity.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
      </Text>
    ),
    brand: <Box minW="110px">{fields.brand}</Box>,
    unit: <Box minW="115px">{fields.unit}</Box>,
    total: <LineAmount control={props.control} index={props.index} quantity={props.item.quantity} />,
    observation: <Box minW="130px">{fields.observation}</Box>,
    notQuoted: <Box>{fields.notQuoted}</Box>,
  };
}
