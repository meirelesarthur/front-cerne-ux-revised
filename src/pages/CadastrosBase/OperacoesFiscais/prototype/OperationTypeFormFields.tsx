// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeFormFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (04/12/2026; não portar enquanto a API não existir) — campos do Tipo de operação em edição e na
// criação (decisão do dono de 04/12/2026: a empresa edita o que o Padrão Cerne enviou e cadastra o dela). Compõe só
// peças do kit: `FormSection`, `Input`, `Textarea`, `Select` (simples e múltiplo) e `ToggleRow`.
//   - Identificação: nome (obrigatório, até 80, sem repetir) e descrição (até 300);
//   - O que o tipo faz: direção, produto ou serviço, "Uso da compra" (só entrada; vazio = não é compra), gera
//     financeiro, movimenta estoque e tipos de produto aceitos (ao menos um).
// Os erros chegam prontos (a conferência pura de `operationTypeModels.ts` ou a recusa do simulador).
// -----------------------------------------------------------------------------

import { SimpleGrid, Stack } from '@chakra-ui/react';

import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import { TYPE_DESCRIPTION_MAX, TYPE_NAME_MAX, type OperationTypeValues } from '@/utils/operationTypeModels';

import type { Option } from '@/@types/option';

import {
  FISCAL_PRODUCT_TYPES,
  type FiscalProductType,
  OPERATION_DIRECTIONS,
  OPERATION_ITEM_KINDS,
  type OperationDirection,
  type OperationItemKind,
  PURCHASE_USES,
  type PurchaseUse,
} from '../operationRules';

export type OperationTypeFormErrors = Partial<Record<'name' | 'description' | 'accepted_product_types', string>>;

interface OperationTypeFormFieldsProps {
  draft: OperationTypeValues;
  onChange: (patch: Partial<OperationTypeValues>) => void;
  errors: OperationTypeFormErrors;
}

export function OperationTypeFormFields({ draft, onChange, errors }: OperationTypeFormFieldsProps) {
  const { languageGB } = useLanguage();
  const fiscal = languageGB.fiscalOperations;
  const { options, facts } = fiscal;
  const D = fiscal.operationType.detail;

  const directionOptions: Option[] = OPERATION_DIRECTIONS.map((value) => ({ value, label: options.direction[value] }));
  const itemKindOptions: Option[] = OPERATION_ITEM_KINDS.map((value) => ({ value, label: options.itemKind[value] }));
  const purchaseUseOptions: Option[] = PURCHASE_USES.map((value) => ({ value, label: options.purchaseUse[value] }));
  const productTypeOptions: Option[] = FISCAL_PRODUCT_TYPES.map((value) => ({ value, label: options.productType[value] }));

  return (
    <>
      <FormSection title={D.sections.identification}>
        <Stack gap={4}>
          <Input
            name="name"
            label={D.fields.name}
            placeholder={D.placeholders.name}
            isRequired
            maxLength={TYPE_NAME_MAX}
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            error={errors.name}
          />
          <Textarea
            name="description"
            label={D.fields.description}
            placeholder={D.placeholders.description}
            maxLength={TYPE_DESCRIPTION_MAX}
            value={draft.description ?? ''}
            onChange={(event) => onChange({ description: event.target.value })}
            error={errors.description}
          />
        </Stack>
      </FormSection>

      <FormSection title={D.sections.rule}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Select
            name="direction"
            label={facts.direction}
            isRequired
            noClearable
            options={directionOptions}
            value={directionOptions.find((o) => o.value === draft.direction) ?? null}
            onChange={(selected) => {
              const direction = ((selected as Option | null)?.value ?? draft.direction) as OperationDirection;
              // Saída não tem "Uso da compra".
              onChange({ direction, purchase_use: direction === 'entrada' ? draft.purchase_use : null });
            }}
          />
          <Select
            name="item_kind"
            label={facts.itemKind}
            isRequired
            noClearable
            options={itemKindOptions}
            value={itemKindOptions.find((o) => o.value === draft.item_kind) ?? null}
            onChange={(selected) =>
              onChange({ item_kind: ((selected as Option | null)?.value ?? draft.item_kind) as OperationItemKind })
            }
          />
          {draft.direction === 'entrada' && (
            <Select
              name="purchase_use"
              label={facts.purchaseUse}
              tooltip={D.hints.purchaseUse}
              placeholder={D.placeholders.purchaseUse}
              options={purchaseUseOptions}
              value={purchaseUseOptions.find((o) => o.value === draft.purchase_use) ?? null}
              onChange={(selected) => onChange({ purchase_use: ((selected as Option | null)?.value ?? null) as PurchaseUse | null })}
            />
          )}
          <Select
            name="accepted_product_types"
            label={facts.productTypes}
            tooltip={D.hints.productTypes}
            placeholder={D.placeholders.productTypes}
            isRequired
            multiple
            options={productTypeOptions}
            value={productTypeOptions.filter((o) => draft.accepted_product_types.includes(o.value as FiscalProductType))}
            onChange={(selected) =>
              onChange({
                accepted_product_types: ((selected as Option[] | null) ?? []).map((o) => o.value as FiscalProductType),
              })
            }
            error={errors.accepted_product_types}
          />
        </SimpleGrid>
        <Stack gap={2} mt={4}>
          <ToggleRow
            label={facts.generatesFinancial}
            checked={draft.generates_financial}
            onChange={(value) => onChange({ generates_financial: value })}
          />
          <ToggleRow label={facts.movesStock} checked={draft.moves_stock} onChange={(value) => onChange({ moves_stock: value })} />
        </Stack>
      </FormSection>
    </>
  );
}
