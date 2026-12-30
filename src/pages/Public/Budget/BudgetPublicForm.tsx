// src/pages/Public/Budget/BudgetPublicForm.tsx
// -----------------------------------------------------------------------------
// Formulário PÚBLICO de resposta ao Orçamento (Budget — Operacional /
// Vendas, F-018, 97-Esteiras/054, TASK-BG-FE-06). Consumido por `index.tsx`
// quando `budget.status <= 2` — o estado "já respondido" é resolvido pelo
// PAI (`index.tsx`, mirror CB-52), este componente nunca decide sozinho se
// deve renderizar.
//
// Somente-leitura dos dados do orçamento (cliente/itens/pagamentos/totais —
// reaproveita a MESMA formatação de `BudgetItemsEditor`/`BudgetDetalhe.tsx`
// em modo leitura pura, SEM `useFieldArray`/RHF mutável para os itens, que
// são só exibição, `budgets-frontend-contract.md §5.5`). A única entrada do
// cliente é a ESCOLHA de um `payment.uuid` JÁ CADASTRADO no orçamento
// (`Select`, NUNCA cria pagamento novo, mirror `SV-02`: `Rule::exists`
// payment pertence ao budget) + a decisão Aprovar/Negar.
//
// `useMutation` DIRETO (mirror Padrão 12 — "mutations diretas com
// onSuccess/onError + toaster", NUNCA `useRequest`, que invalida
// `queryKey`/usa `languageGB.defaltStrings.*` pensado para a app
// autenticada) sobre `answerPublicBudget(hash, {answer, payment_uuid})`.
//
// Guarda de estado (SV-03, `BusinessRuleException` → 422, mensagem literal
// "Orcamento já finalizado"): tratada como QUALQUER 422 desta rota — a
// mensagem do servidor SEMPRE vence sobre qualquer texto local, e o PAI
// reconsulta o `GET` para cair no banner "já respondido" automaticamente
// (fonte da verdade de `status` é sempre o servidor, nunca um estado local
// otimista deste componente).
//
// ⚠️ ISOLAMENTO OBRIGATÓRIO (gate 6.1) — nenhum import de
// `@/contexts/AuthContext`/`@/hooks/useAuth`/`@/stores/*Farm*`/
// `@/services/api` neste arquivo nem em nenhum componente do subtree
// `src/pages/Public/**` (checável por grep/lint de import).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { formatBudgetQuantity } from '@/pages/Operacional/Budget/budget-format';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { ViewField } from '@/components/Form/ViewField';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';
import { TotalsSummary } from '@/components/ui/TotalsSummary';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { budgetPaymentMethodOptions } from '@/constants/Budgets/options';

import { answerPublicBudget } from '@/services/v2/Budgets/budget-public-service';

import type { LanguageDate } from '@/@types/language';
import type { Option } from '@/@types/option';
import type {
  PublicBudgetAnswerPayload,
  PublicBudgetData,
  PublicBudgetPaymentData,
} from '@/@types/v2/Budgets';

export interface BudgetPublicFormProps {
  hash: string;
  budget: PublicBudgetData;
  /** Acionado após PUT bem-sucedido OU 422 `BusinessRuleException`
   *  (guarda de estado, SV-03) — em AMBOS os casos o PAI (`index.tsx`)
   *  deve reconsultar o `GET`, nunca confiar num estado local otimista. */
  onAnsweredOrAlreadyAnswered: () => void;
}

function formatClientLabel(client: PublicBudgetData['client']): string {
  if (!client?.name) return '—';
  return client.nif ? `${client.name} - ${client.nif}` : client.name;
}

// Cada forma de pagamento é uma alternativa que cobre o orçamento inteiro: o rótulo mostra o total dele (oficial).
function buildPaymentOptions(budget: PublicBudgetData, languageGB: LanguageDate): Option<string>[] {
  return budget.payments.map((payment) => ({
    value: payment.uuid,
    label: `${budgetPaymentMethodOptions.getLabel(payment.payment_method, languageGB)} — ${payment.installments}x — ${formatCurrencyBRL(budget.total)}`,
  }));
}

/**
 * Condição de parcelamento da forma escolhida (front oficial, UT-000834): resumo e as parcelas que a API devolve em
 * `payment.schedule` (entrada primeiro, total no rodapé). Sem parcelas, só o resumo.
 */
function InstallmentConditionPanel({
  payment,
  budgetTotal,
}: {
  payment: PublicBudgetPaymentData;
  budgetTotal: number;
}) {
  const { languageGB } = useLanguage();
  const panelText = languageGB.budgets.budget.publicForm.paymentSelection.installmentCondition;
  const rows = payment.schedule?.rows ?? [];
  const scheduleTotal =
    payment.schedule?.total ?? rows.reduce((sum, row) => sum + (Number(row.value) || 0), 0);

  return (
    <Box mt={4} data-testid="installment-condition-panel">
      <Text fontSize="base" fontWeight="semibold" mb={3}>
        {panelText.title}
      </Text>
      <SimpleGrid columns={{ base: 2, md: 4 }} gap={4} mb={rows.length > 0 ? 4 : 0}>
        <ViewField label={panelText.summaryInterval} value={`${payment.interval} ${panelText.days}`} />
        <ViewField
          label={panelText.summaryDueDate}
          value={payment.due_date ? formatDate(payment.due_date, 'dd/MM/yyyy') : '—'}
        />
        <ViewField label={panelText.summaryInstallments} value={String(payment.installments)} />
        <Box data-testid="installment-summary-total">
          <ViewField
            label={panelText.total}
            value={formatCurrencyBRL(rows.length > 0 ? scheduleTotal : budgetTotal)}
          />
        </Box>
      </SimpleGrid>

      {rows.length > 0 && (
        <SimpleTable
          ariaLabel={panelText.title}
          density="compact"
          columns={[
            { key: 'installment', header: panelText.installment },
            { key: 'due_date', header: panelText.dueDate },
            { key: 'value', header: panelText.value, align: 'right' },
          ]}
          rows={[
            ...rows.map((row, index) => ({
              key: `${row.kind}-${row.number ?? index}-${index}`,
              cells: {
                installment: row.kind === 'entry' ? panelText.entry : String(row.number ?? index + 1),
                due_date: row.date ? formatDate(row.date, 'dd/MM/yyyy') : '—',
                value: formatCurrencyBRL(row.value),
              },
            })),
            {
              key: 'total',
              cells: {
                installment: (
                  <Text as="span" fontSize="inherit" fontWeight="semibold">
                    {panelText.total}
                  </Text>
                ),
                due_date: '',
                value: (
                  <Text as="span" fontSize="inherit" fontWeight="semibold" data-testid="installment-total">
                    {formatCurrencyBRL(scheduleTotal)}
                  </Text>
                ),
              },
            },
          ]}
        />
      )}
    </Box>
  );
}

export function BudgetPublicForm({
  hash,
  budget,
  onAnsweredOrAlreadyAnswered,
}: BudgetPublicFormProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.budgets.budget;
  const publicText = text.publicForm;
  const itemText = text.form.fields.item;
  const footerText = text.form.fields.footer;
  const taxText = publicText.taxes;
  const noData = '—';
  // Decisão "A" (19/12/2026), como no oficial: só com o contrato novo (a API manda `taxes_total` no orçamento).
  const hasTaxes = typeof budget.taxes_total === 'number';
  const totalWithTaxes =
    budget.total_with_taxes ?? Math.round((budget.total + (budget.taxes_total ?? 0)) * 100) / 100;
  // Chave do ano "Soma no total" (front oficial, 29/12/2026): Sim = destaque no "Total a pagar"; Não = informativo.
  const taxesInTotal = hasTaxes && !!budget.taxes_in_total;
  const totalPayable = typeof budget.total_payable === 'number' ? budget.total_payable : totalWithTaxes;
  // O aviso vem da API; o texto do idioma é só a reserva.
  const taxNotice = budget.tax_notice?.trim() ? budget.tax_notice : taxText.taxNoticeFallback;

  const [selectedPayment, setSelectedPayment] = useState<Option<string> | null>(null);
  const [paymentError, setPaymentError] = useState<string | undefined>(undefined);

  const paymentOptions = buildPaymentOptions(budget, languageGB);
  const selectedPaymentData = selectedPayment
    ? budget.payments.find((payment) => payment.uuid === selectedPayment.value)
    : undefined;

  const answerMutation = useMutation({
    mutationFn: (payload: PublicBudgetAnswerPayload) => answerPublicBudget(hash, payload),
    onSuccess: (_, variables) => {
      toaster.success({
        title: publicText.pageTitle,
        description: variables.answer
          ? publicText.approveSuccessToast
          : publicText.denySuccessToast,
        duration: 7000,
      });
      onAnsweredOrAlreadyAnswered();
    },
    onError: (error: unknown) => {
      if (isAxiosError(error)) {
        const status = error.response?.status;
        const body = error.response?.data as { message?: string } | undefined;

        // 429 — rate limit defensivo (`## 7` do contrato de tela). NUNCA
        // decidir um cooldown/retry automático aqui.
        if (status === 429) {
          toaster.error({
            title: publicText.pageTitle,
            description: publicText.rateLimitedError,
            duration: 9000,
          });
          return;
        }

        // 422 — `BusinessRuleException` (SV-03, guarda de estado: orçamento
        // já finalizado por outra resposta entre o GET e este PUT). A
        // mensagem literal do backend SEMPRE vence — o servidor é a
        // autoridade sobre `status`, o PAI reconsulta e troca para o banner
        // "já respondido" a partir do dado real, nunca um texto fixo aqui.
        if (status === 422) {
          toaster.error({
            title: publicText.pageTitle,
            description: body?.message || publicText.errorFallback,
            duration: 9000,
          });
          onAnsweredOrAlreadyAnswered();
          return;
        }

        toaster.error({
          title: publicText.pageTitle,
          description: body?.message || publicText.errorFallback,
          duration: 9000,
        });
        return;
      }

      toaster.error({
        title: publicText.pageTitle,
        description: publicText.errorFallback,
        duration: 9000,
      });
    },
  });

  const isSubmitting = answerMutation.isPending;

  function handleApprove() {
    if (!selectedPayment) {
      setPaymentError(publicText.paymentSelection.requiredError);
      return;
    }
    setPaymentError(undefined);
    answerMutation.mutate({ answer: true, payment_uuid: selectedPayment.value });
  }

  function handleDeny() {
    setPaymentError(undefined);
    answerMutation.mutate({ answer: false, payment_uuid: selectedPayment?.value ?? '' });
  }

  return (
    <Flex direction="column" gap={6}>
      {/* ---- Cabeçalho — cliente/código/data (mirror farmLabel/purchaseCodeLabel
          de `RequestQuotationPublicPage`) ---- */}
      {/* Refino de 22/12/2026 (cliente final leigo): dados do orçamento em `ViewField`, itens na `SimpleTable` do
          kit com números à direita e formatados, e o resumo em `TotalsSummary` — Total em destaque e os tributos só
          como estimativa, num bloco à parte. Sem CST, classe nem Operação. */}
      <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
        <ViewField label={publicText.clientLabel} value={formatClientLabel(budget.client)} />
        <ViewField label={text.list.columns.code} value={budget.code} />
        <ViewField label={text.list.columns.date} value={formatDate(budget.date, 'dd/MM/yyyy')} />
      </SimpleGrid>

      {/* ---- Itens — somente leitura ---- */}
      <Box>
        <Text fontSize="md" fontWeight="semibold" mb={3}>
          {itemText.sectionTitle}
        </Text>
        <SimpleTable
          ariaLabel={itemText.sectionTitle}
          columns={[
            { key: 'product', header: itemText.product, minWidth: '200px' },
            { key: 'unit', header: itemText.unit },
            { key: 'quantity', header: itemText.quantity, align: 'right' },
            { key: 'amount', header: itemText.amount, align: 'right' },
            { key: 'discount', header: itemText.discount, align: 'right' },
            { key: 'total', header: itemText.total, align: 'right' },
            ...(hasTaxes ? [{ key: 'taxes', header: taxText.itemColumn, align: 'right' as const }] : []),
          ]}
          rows={budget.items.map((row) => ({
            key: row.uuid,
            cells: {
              product: (
                <Text as="span" fontSize="inherit" fontWeight="medium">
                  {row.product?.description ?? noData}
                </Text>
              ),
              unit: row.product?.unit ?? noData,
              quantity: formatBudgetQuantity(row.quantity),
              amount: formatCurrencyBRL(row.amount),
              discount: formatCurrencyBRL(row.discount ?? 0),
              total: (
                <Text as="span" fontSize="inherit" fontWeight="semibold">
                  {formatCurrencyBRL(row.total)}
                </Text>
              ),
              taxes: (
                <Text as="span" fontSize="inherit" color="fg.muted" data-testid={`public-item-taxes-${row.uuid}`}>
                  {typeof row.taxes_total === 'number' ? formatCurrencyBRL(row.taxes_total) : noData}
                </Text>
              ),
            },
          }))}
        />
      </Box>

      {/* ---- Totais — SEMPRE valores persistidos do servidor (sem recalcular no cliente, CV-02/03/04). Com a chave do
          ano Sim, o destaque é o "Total a pagar"; sem ela, os tributos ficam no bloco informativo. ---- */}
      <Flex direction="column" align="flex-end" gap={2}>
        <TotalsSummary
          testId="public-budget-totals"
          lines={[
            { key: 'subtotal', label: footerText.subtotal, value: formatCurrencyBRL(budget.subtotal) },
            { key: 'discount', label: footerText.discount, value: formatCurrencyBRL(budget.discount) },
            { key: 'freight', label: footerText.freight, value: formatCurrencyBRL(budget.freight) },
            ...(taxesInTotal
              ? [
                  { key: 'total', label: footerText.total, value: formatCurrencyBRL(budget.total) },
                  {
                    key: 'taxes',
                    label: taxText.taxesTotal,
                    value: formatCurrencyBRL(budget.taxes_total ?? 0),
                    testId: 'public-budget-taxes-total',
                  },
                ]
              : []),
          ]}
          total={
            taxesInTotal
              ? {
                  key: 'payable',
                  label: taxText.totalPayable,
                  value: formatCurrencyBRL(totalPayable),
                  testId: 'public-budget-total-payable',
                }
              : { key: 'total', label: footerText.total, value: formatCurrencyBRL(budget.total) }
          }
          info={
            hasTaxes && !taxesInTotal
              ? {
                  testId: 'public-budget-taxes',
                  lines: [
                    {
                      key: 'taxes',
                      label: taxText.taxesTotal,
                      value: formatCurrencyBRL(budget.taxes_total ?? 0),
                      testId: 'public-budget-taxes-total',
                    },
                    {
                      key: 'total-with-taxes',
                      label: taxText.totalWithTaxesInformative,
                      value: formatCurrencyBRL(totalWithTaxes),
                      testId: 'public-budget-total-with-taxes',
                    },
                  ],
                }
              : undefined
          }
        />
        {hasTaxes && (
          <Text
            fontSize="xs"
            color="fg.muted"
            w={{ base: '100%', md: '380px' }}
            data-testid="public-budget-tax-notice"
          >
            {taxNotice}
          </Text>
        )}
      </Flex>

      {/* ---- Seção de resposta — escolha de UM pagamento já cadastrado
          (mirror SV-02, `Rule::exists` payment pertence ao budget — NUNCA
          cria pagamento novo) + Aprovar/Negar. ---- */}
      <Box pt={4} borderTop="1px solid" borderColor="border.subtle">
        <Text fontSize="md" fontWeight="semibold" mb={3}>
          {publicText.paymentSelection.title}
        </Text>
        <Select
          name="payment_uuid"
          label={publicText.paymentSelection.label}
          placeholder={publicText.paymentSelection.placeholder}
          options={paymentOptions}
          value={selectedPayment}
          onChange={(value) => {
            setSelectedPayment(value as Option<string> | null);
            setPaymentError(undefined);
          }}
          error={paymentError}
          isDisabled={isSubmitting}
          noClearable
        />

        {selectedPaymentData && (
          <InstallmentConditionPanel payment={selectedPaymentData} budgetTotal={budget.total} />
        )}

        <Flex justify="flex-end" gap={3} mt={6}>
          <Button
            title={publicText.denyButton}
            variant="outline"
            colorPalette="red"
            onClick={handleDeny}
            loading={isSubmitting}
            disabled={isSubmitting}
          />
          <Button
            title={publicText.approveButton}
            onClick={handleApprove}
            loading={isSubmitting}
            disabled={isSubmitting}
          />
        </Flex>
      </Box>
    </Flex>
  );
}
