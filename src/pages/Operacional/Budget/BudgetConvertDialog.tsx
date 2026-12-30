// src/pages/Operacional/Budget/BudgetConvertDialog.tsx
// -----------------------------------------------------------------------------
// UT-001229 (V-5, D15) — diálogo "Converter em pedido". UX-GAP de diálogo (sem página no DS): composição das peças já
// portadas — `CustomDialog` (casca), `ChoiceCardGroup` (escolha da forma de pagamento), `BlockNotice` (aviso e recusa).
//   - lista as formas de pagamento do orçamento (método, parcelas e valor); com uma só forma, ela já vem marcada;
//   - "Itens de produto e de serviço viram pedidos separados.";
//   - confirmar → `POST /budgets/{uuid}/convert {payment_uuid}` (permissão `budgets_convert`); sucesso invalida o
//     orçamento, a lista de orçamentos e a de pedidos, e mostra os pedidos gerados com link para o detalhe;
//   - 422 ("Orçamento já finalizado.", inclusive a corrida link × botão) → frase da API no diálogo e nova consulta do
//     orçamento (o status mudou); 404 → "Forma de pagamento não encontrada; recarregue o orçamento"; 403 fica com o
//     interceptor.
// Estados: carregando (skeleton), sem formas (aviso), escolha, enviando (botão ocupado), recusa, sucesso.
// Mutação direta (`useMutation`, Pattern 14): a recusa fica no próprio diálogo, sem toast duplicado.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Link, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Link as RouterLink } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ChoiceCardGroup } from '@/components/ui/ChoiceCardGroup';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { getBusinessMutationErrorMessage } from '@/utils/extractApiErrorMessage';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { budgetPaymentMethodOptions } from '@/constants/Budgets/options';
import { queryKey } from '@/constants/query-key';

import { convertBudget, getBudget } from '@/services/v2/Budgets/budget-service';

import type { LanguageDate } from '@/@types/language';
import type { BudgetGeneratedOrder } from '@/@types/v2/Budgets';

const orderDetailRoute = (uuid: string) => `/operacional/pedidos/${uuid}/detalhe`;

/**
 * Rótulo do grupo do pedido gerado ("Produtos"/"Serviços"); grupo desconhecido mostra o valor da API.
 * @param {string|null} group - `items_group` do pedido.
 * @param {LanguageDate} languageGB - textos.
 * @return {string} rótulo do grupo.
 */
export function budgetOrderGroupLabel(group: string | null, languageGB: LanguageDate): string {
  const text = languageGB.budgets.budget.detail.conversion;
  if (group === 'produto') return text.groupProduto;
  if (group === 'servico') return text.groupServico;
  return group ?? '';
}

/**
 * "Pedido 0012 (Produtos)".
 * @param {BudgetGeneratedOrder} order - pedido gerado.
 * @param {LanguageDate} languageGB - textos.
 * @return {string} rótulo do link.
 */
export function budgetGeneratedOrderLabel(
  order: BudgetGeneratedOrder,
  languageGB: LanguageDate
): string {
  const group = budgetOrderGroupLabel(order.items_group, languageGB);
  const label = languageGB.budgets.budget.detail.conversion.orderLabel.replace(
    '{code}',
    order.code
  );
  return group ? label.replace('{group}', group) : label.replace(' ({group})', '');
}

/**
 * Links para os pedidos gerados (diálogo e bloco "Conversão" do detalhe).
 * @param {object} props - pedidos, idioma e test id.
 * @return {JSX.Element} lista de links.
 */
export function BudgetGeneratedOrdersLinks({
  orders,
  languageGB,
  testId,
}: {
  orders: BudgetGeneratedOrder[];
  languageGB: LanguageDate;
  testId?: string;
}) {
  return (
    <Stack gap={1} data-testid={testId}>
      {orders.map((order) => (
        <Link
          key={order.uuid}
          asChild
          color="primaryMain"
          fontSize="sm"
          fontWeight="medium"
          data-testid={testId ? `${testId}-${order.uuid}` : undefined}
        >
          <RouterLink to={orderDetailRoute(order.uuid)}>
            {budgetGeneratedOrderLabel(order, languageGB)}
          </RouterLink>
        </Link>
      ))}
    </Stack>
  );
}

export interface BudgetConvertDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Orçamento a converter; `null` = diálogo fechado. */
  budgetUuid: string | null;
}

export function BudgetConvertDialog({ isOpen, onClose, budgetUuid }: BudgetConvertDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.budgets.budget;
  const convertText = text.convert;
  const queryClient = useQueryClient();

  const [paymentUuid, setPaymentUuid] = useState('');
  const [refusal, setRefusal] = useState<string | null>(null);
  const [generated, setGenerated] = useState<BudgetGeneratedOrder[] | null>(null);

  // Mesma chave do detalhe/formulário: o detalhe aberto já traz as formas sem nova chamada.
  const budgetQuery = useQuery({
    queryKey: [queryKey.budgets.budget, budgetUuid],
    queryFn: async () => (await getBudget(budgetUuid as string)).data,
    enabled: isOpen && !!budgetUuid,
    retry: false,
  });
  const budget = budgetQuery.data;
  const payments = budget?.payments ?? [];

  // Abrir de novo limpa a escolha e a recusa; uma só forma já vem marcada.
  useEffect(() => {
    if (!isOpen) {
      setPaymentUuid('');
      setRefusal(null);
      setGenerated(null);
    }
  }, [isOpen]);
  useEffect(() => {
    if (isOpen && !paymentUuid && payments.length === 1) setPaymentUuid(payments[0].uuid);
  }, [isOpen, payments.length]);

  const convertMutation = useMutation({
    mutationFn: async () =>
      (await convertBudget(budgetUuid as string, { payment_uuid: paymentUuid })).data,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [queryKey.budgets.budget] });
      queryClient.invalidateQueries({ queryKey: [queryKey.budgets.budgets] });
      queryClient.invalidateQueries({ queryKey: [queryKey.orders.orders] });
      setRefusal(null);
      setGenerated(data?.orders ?? []);
      toaster.success({ title: text.singularLabel, description: convertText.successToast });
    },
    onError: (error) => {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 403) return; // o interceptor já avisou
      if (status === 404) {
        setRefusal(convertText.paymentNotFound);
        return;
      }
      setRefusal(getBusinessMutationErrorMessage(error, languageGB));
      // O status mudou (já finalizado): o orçamento é consultado de novo.
      if (status === 422) budgetQuery.refetch();
    },
  });

  const isBusy = convertMutation.isPending;
  const isDone = generated !== null;
  const canConfirm = !!paymentUuid && !isBusy && !isDone && !budgetQuery.isLoading;

  const options = payments.map((payment) => ({
    key: payment.uuid,
    title: budgetPaymentMethodOptions.getLabel(payment.payment_method, languageGB),
    value: formatCurrencyBRL(payment.total),
    description: `${text.form.fields.payment.installments}: ${payment.installments}`,
  }));

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={convertText.title.replace('{code}', budget?.code ?? '')}
      size="lg"
      preventCloseOnOutside={isBusy}
      footer={
        <Flex gap={3}>
          <Button
            title={isDone ? convertText.close : convertText.cancel}
            variant="secondary"
            type="button"
            onClick={onClose}
            disabled={isBusy}
          />
          {!isDone && (
            <Button
              title={convertText.confirm}
              type="button"
              onClick={() => convertMutation.mutate()}
              loading={isBusy}
              disabled={!canConfirm}
              data-testid="budget-convert-confirm"
            />
          )}
        </Flex>
      }
    >
      <Stack gap={4} data-testid="budget-convert-dialog">
        <BlockNotice tone="info" mt={0} reason={convertText.splitNote} />

        {refusal && (
          <Box data-testid="budget-convert-refusal">
            <BlockNotice mt={0} reason={refusal} />
          </Box>
        )}

        {isDone ? (
          <Box data-testid="budget-convert-result">
            <Text fontSize="sm" fontWeight="semibold" mb={2}>
              {convertText.generatedOrders}
            </Text>
            <BudgetGeneratedOrdersLinks
              orders={generated ?? []}
              languageGB={languageGB}
              testId="budget-convert-orders"
            />
          </Box>
        ) : budgetQuery.isLoading ? (
          <Stack gap={2}>
            <Skeleton height="72px" />
            <Skeleton height="72px" />
          </Stack>
        ) : payments.length === 0 ? (
          <BlockNotice mt={0} reason={convertText.noPayments} />
        ) : (
          <Box>
            <Text fontSize="sm" fontWeight="medium" mb={2}>
              {convertText.paymentLabel}
            </Text>
            <ChoiceCardGroup
              options={options}
              value={paymentUuid}
              onChange={setPaymentUuid}
              ariaLabel={convertText.paymentLabel}
            />
          </Box>
        )}
      </Stack>
    </CustomDialog>
  );
}

export default BudgetConvertDialog;
