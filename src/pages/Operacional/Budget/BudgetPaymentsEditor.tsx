// src/pages/Operacional/Budget/BudgetPaymentsEditor.tsx
// -----------------------------------------------------------------------------
// Editor de PAGAMENTOS do formulário de CRIAÇÃO/EDIÇÃO de Orçamento (Budget —
// Operacional / Vendas, F-018, 97-Esteiras/054, TASK-BG-FE-04). Consumido por
// `CreateOrUpdateBudget.tsx` (campo `payments` de `BudgetForm`), montado
// abaixo de `<BudgetItemsEditor>` no MESMO `<Form>` (mesmo `useForm<BudgetForm>`
// da fundação `TASK-BG-FE-01`/`TASK-BG-FE-03`).
//
// Moldura (`useFieldArray({ control, name: 'payments' })`, mesmo nível de
// `items`) — mirror ESTRUTURAL de `RequestQuotationPublicPaymentRow.tsx`
// (Público/RequestQuotation) quanto à casca (título + botão adicionar +
// estado vazio + linhas). UT-000834: cada forma é uma ALTERNATIVA que cobre
// o total do orçamento (legado) — o Valor Total da linha é somente leitura e
// o antigo indicador Σ`payments.total` foi removido (texto informativo no lugar).
//
// A COMPLEXIDADE (bloco financeiro de parcelamento, `useFieldArray` aninhado)
// vive em `BudgetPaymentRow.tsx` — mirror `RequisitionItemRow`/`BudgetItemRow`
// quanto ao princípio "hooks de linha vivem na linha".
//
// UT-001215 (VI-5, parte orçamento): a base de cada forma é o TOTAL A PAGAR (`budgetPayableBase`): o `total_payable`
// salvo sem mudança fiscal; com mudança e a chave do ano Sim, a estimativa "total + tributos da última gravação"
// (avisada); sem chave, o total local (2026 não muda). Na recusa 422 `budget.payments_total`, um aviso com o botão
// "Usar R$ X nas formas de pagamento" (P4: só pelo botão; a pessoa salva de novo).
// -----------------------------------------------------------------------------

import { ElementType } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import {
  Control,
  FieldArrayWithId,
  FieldErrors,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  useWatch,
} from 'react-hook-form';
import { FiPlus } from 'react-icons/fi';

import { Button } from '@/components/Button';
import { BlockNotice } from '@/components/ui/BlockNotice';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import type { LanguageDate } from '@/@types/language';
import type { BudgetForm, BudgetPaymentForm } from '@/@types/v2/Budgets';

import {
  budgetPayableBase,
  budgetPayableIsEstimate,
  type BudgetPayableOverride,
  type BudgetPayableSaved,
  type BudgetPaymentsTotalError,
} from './budget-payable';
import { BudgetPaymentRow } from './BudgetPaymentRow';

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

export interface BudgetPaymentsFieldValues {
  payments: BudgetPaymentForm[];
}

export interface BudgetPaymentsEditorProps {
  /** `control` do `useForm` do formulário PAI (`BudgetForm`, TASK-BG-FE-03). */
  control: Control<BudgetForm>;
  /** `fields` do `useFieldArray({ control, name: 'payments' })` do PAI. */
  fields: FieldArrayWithId<BudgetPaymentsFieldValues, 'payments', 'id'>[];
  /** `append` do mesmo `useFieldArray` do PAI. */
  append: UseFieldArrayAppend<BudgetPaymentsFieldValues, 'payments'>;
  /** `remove` do mesmo `useFieldArray` do PAI. */
  remove: UseFieldArrayRemove;
  /** `formState.errors` do formulário PAI. */
  errors: FieldErrors<BudgetForm>;
  languageGB: LanguageDate;
  /** Gate de permissão do formulário PAI — opcional, default habilitado. */
  disabled?: boolean;
  /** UT-001215: orçamento gravado (`total_payable`, `taxes_total`, `taxes_in_total`); ausente no novo. */
  saved?: BudgetPayableSaved | null;
  /** UT-001215: houve mudança fiscal desde a gravação (itens, frete, data, cliente, Operação). */
  fiscalDirty?: boolean;
  /** UT-001215: valor posto pelo botão "Usar R$ X". */
  payableOverride?: BudgetPayableOverride | null;
  /** UT-001215: recusa 422 `budget.payments_total` da última tentativa. */
  totalMismatch?: BudgetPaymentsTotalError | null;
  /** UT-001215: botão "Usar R$ X" (recebe o total local do momento). */
  onUseExpectedTotal?: (localTotal: number) => void;
}

export function emptyPaymentRow(dueDate: string, total: number): BudgetPaymentForm {
  return {
    payment_method: null,
    installments: 1,
    interval: 0,
    due_date: dueDate,
    amount: null,
    total,
    installment_details: null,
  };
}

export function BudgetPaymentsEditor({
  control,
  fields,
  append,
  remove,
  errors,
  languageGB,
  disabled = false,
  saved = null,
  fiscalDirty = false,
  payableOverride = null,
  totalMismatch = null,
  onUseExpectedTotal,
}: BudgetPaymentsEditorProps) {
  const text = languageGB.budgets.budget;
  const paymentText = text.form.fields.payment;

  // Cast local (não vaza na API pública) — mesmo racional do irmão
  // `BudgetItemsEditor` (`genericControl`).
  const genericControl = control as unknown as Control<BudgetPaymentsFieldValues>;

  const arrayError = (errors as any)?.payments?.message as string | undefined;

  // IG-08/09 — `date` do orçamento, repassado à linha para o sincronismo
  // bidirecional `interval`<->`due_date` (mirror do racional já registrado
  // no Roteiro).
  const budgetDate = useWatch({ control, name: 'date' }) || null;

  // Total do orçamento (UT-000834: valor de CADA forma) — mesmo
  // racional de duplicação de cálculo já aceito nesta feature entre
  // `BudgetItemsEditor` (Σ itens no seu próprio cabeçalho) e
  // `BudgetFooterTotals` (subtotal/total do rodapé do form), Lei 4 (não é
  // estado, é `useWatch` derivado).
  const watchedItems = useWatch({ control, name: 'items' }) ?? [];
  const freight = Number(useWatch({ control, name: 'freight' })) || 0;
  const localTotal = roundTo2(
    watchedItems.reduce((sum, item) => {
      const quantity = Number(item?.quantity) || 0;
      const amount = Number(item?.amount) || 0;
      const discount = Number(item?.discount) || 0;
      return sum + roundTo2(quantity * amount - discount);
    }, 0) + freight
  );

  // UT-001215 — cada forma cobre o TOTAL A PAGAR (com a chave do ano Não, igual ao total local).
  const payableInput = { localTotal, saved, fiscalDirty, override: payableOverride };
  const payableBase = budgetPayableBase(payableInput);
  const payableIsEstimate = budgetPayableIsEstimate(payableInput);
  const showPayableLabel = !!saved?.taxes_in_total || Math.abs(payableBase - localTotal) > 0.005;
  const mismatchPending =
    !!totalMismatch && Math.abs(payableBase - totalMismatch.expectedTotal) > 0.005;

  function handleAdd() {
    append(emptyPaymentRow(budgetDate || '', payableBase));
  }

  return (
    <Box
      mt={6}
      bg="bg.muted"
      border="1px solid"
      borderColor="border.subtle"
      borderRadius="lg"
      p={4}
    >
      <Flex justify="space-between" align="center" wrap="wrap" gap={3} mb={4}>
        <Text fontSize="sm" fontWeight="semibold">
          {paymentText.sectionTitle}
        </Text>
      </Flex>

      {fields.length > 0 && (
        <Text fontSize="xs" color="fg.muted" mb={4}>
          {paymentText.totalReadOnlyHint}
        </Text>
      )}

      {payableIsEstimate && (
        <Text fontSize="xs" color="fg.muted" mb={4} data-testid="budget-payments-estimate">
          {text.form.fields.item.taxesStale}
        </Text>
      )}

      {/* UT-001215 — recusa 422 `budget.payments_total`: o valor certo e o botão (P4, nunca automático). */}
      {mismatchPending && totalMismatch && (
        <Box mb={4} data-testid="budget-payments-mismatch">
          <BlockNotice
            mt={0}
            title={paymentText.totalMismatchTitle}
            reason={paymentText.totalMismatchReason.replace(
              '{value}',
              formatCurrencyBRL(totalMismatch.expectedTotal)
            )}
            nextStep={paymentText.totalMismatchNextStep}
            action={
              onUseExpectedTotal && !disabled
                ? {
                    label: paymentText.useExpectedTotal.replace(
                      '{value}',
                      formatCurrencyBRL(totalMismatch.expectedTotal)
                    ),
                    onClick: () => onUseExpectedTotal(localTotal),
                  }
                : undefined
            }
          />
        </Box>
      )}

      {arrayError && (
        <Box mb={4}>
          <Text fontSize="sm" color="fg.error">
            {arrayError}
          </Text>
        </Box>
      )}

      {fields.length === 0 ? (
        <Box py={2}>
          <Text fontSize="sm" color={arrayError ? 'fg.error' : 'fg.muted'}>
            {arrayError || paymentText.emptyLabel}
          </Text>
        </Box>
      ) : (
        <Flex direction="column" gap={5} mb={4}>
          {fields.map((field, index) => (
            <BudgetPaymentRow
              key={field.id}
              control={genericControl}
              index={index}
              remove={remove}
              budgetDate={budgetDate}
              budgetTotal={payableBase}
              totalLabel={showPayableLabel ? paymentText.totalPayable : undefined}
              errors={errors}
              languageGB={languageGB}
              disabled={disabled}
            />
          ))}
        </Flex>
      )}

      <Button
        type="button"
        title={paymentText.addPayment}
        icon={FiPlus as ElementType}
        variant="outline"
        size="sm"
        onClick={handleAdd}
        disabled={disabled}
      />
    </Box>
  );
}

export default BudgetPaymentsEditor;
