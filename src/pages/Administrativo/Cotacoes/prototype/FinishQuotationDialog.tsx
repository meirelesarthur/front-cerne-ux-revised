// src/pages/Administrativo/Cotacoes/prototype/FinishQuotationDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — "Finalizar e gerar
// ordens" da Cotação. A partir do mapa de cotações (`buildQuotationMap`), cada
// item vem com o fornecedor de menor preço já escolhido (`suggestAward`); o
// comprador pode trocar (só entre quem cotou o item) ou deixar o item sem
// ordem. Nasce UMA Ordem por fornecedor escolhido, com o PREÇO COTADO
// (`buildAwardOrders`, com teste); a Cotação fica Finalizada e lista as Ordens.
// Substitui o "Gerar ordens de compra" da Solicitação (26/11).
// Onda 6 (02/12/2026): pelo total escolhido, diz o caminho — gera direto
// (Simples ou dentro da aprovação automática) ou vai para a alçada ("Enviar para
// aprovação"; a Cotação fica "Aguardando aprovação" e as Ordens nascem quando o
// número necessário de aprovadores aprovar). Sem alçada para o tipo, não finaliza.
// Fusão com Autorizadores (02/12/2026): só contam os aprovadores da faixa que
// controlam a fazenda da Cotação (sem quem possa começar, não finaliza); no
// perfil Completo, com encarregado do solicitante, a Cotação vai antes para
// "Aguardando ciência". Regra vigente de 02/12: o valor que vale é o TOTAL DAS
// ESCOLHAS (`finishPlan`) — define a faixa de cotação (mínimo), a alçada e a
// aprovação automática, recalculados a cada troca de fornecedor.
// Decisão do dono (02/12/2026, objeto único): ao gerar, o PEDIDO anda para a
// etapa Ordem com o fornecedor de maior valor (mesmo código); cada outro
// fornecedor vira um pedido-filho ("0022-2"…) — premissa `splitOrdersBySupplier`.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Select } from '@/components/Form/Select';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { queryKey } from '@/constants/query-key';

import { fetchQuotationMap } from '../../Solicitacao/prototype/QuotationMapDialog';
import { buildQuotationMap } from '../../Solicitacao/prototype/quotationMap';
import { purchaseOrderEntityQueryKey } from '../../OrdensCompra/prototype/purchaseOrderEntity';
import { ParameterNotice } from '../../OrdensCompra/parametrizacoes/ApprovalRoundPanel';
import { bandRange, finishPlan } from '../../OrdensCompra/parametrizacoes/purchaseParameters';
import {
  bandLabel,
  fetchApprovalRules,
  fetchApprovers,
  fetchQuoteBands,
  purchaseParametersQueryKey,
} from '../../OrdensCompra/parametrizacoes/purchaseParametersService';

import {
  type AwardChoices,
  awardOptions,
  awardTotal,
  buildAwardOrders,
  itemsWithoutAward,
  suggestAward,
  validateAward,
} from './quotationAward';
import { finishQuotation, quotationEntityQueryKey, type QuotationEntity } from './quotationEntity';

const NONE = '__none__';
const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

interface FinishQuotationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: QuotationEntity;
  /** Depois de gerar as Ordens (ex.: abrir a aba das Ordens). */
  onDone?: () => void;
}

const money = (value: number) => formatCurrencyBRL(value);

export function FinishQuotationDialog({ isOpen, onClose, quotation, onDone }: FinishQuotationDialogProps) {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = proto.quotationEntity;
  const templates = { ...proto.parameters, any: proto.parameters.anyValue };
  const queryClient = useQueryClient();
  const [choices, setChoices] = useState<AwardChoices>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  // 02/12/2026 (objeto único): o mapa é o do próprio pedido (~~registro de apoio `support_uuid`~~).
  const { data, isLoading } = useQuery({
    queryKey: ['prototype-quotation-map', quotation.uuid],
    queryFn: () => fetchQuotationMap(quotation.uuid),
    enabled: isOpen,
  });
  const map = useMemo(() => (data ? buildQuotationMap(data) : null), [data]);

  useEffect(() => {
    if (isOpen && map) {
      setChoices(suggestAward(map));
      setTried(false);
    }
  }, [isOpen, map]);

  const orders = map ? buildAwardOrders(map, choices) : [];
  const error = map ? validateAward(map, choices) : 'empty';
  const without = map ? itemsWithoutAward(map, choices) : 0;

  // Onda 6 (02/12): pelo total escolhido, gera direto (Simples ou dentro da aprovação automática) ou vai
  // para a alçada do tipo de operação; sem alçada para o tipo, não finaliza. Mesma regra do servidor.
  const { data: rules = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvalRules,
    queryFn: fetchApprovalRules,
    enabled: isOpen,
  });
  // 02/12: o aprovador só vale nas fazendas que controla (cadastro de Aprovadores).
  const { data: approvers = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvers,
    queryFn: fetchApprovers,
    enabled: isOpen,
  });
  const { data: quoteBands = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.quoteBands,
    queryFn: fetchQuoteBands,
    enabled: isOpen,
  });
  // Regra vigente (02/12): vale o TOTAL DAS ESCOLHAS — ele define a faixa de cotação (mínimo), a alçada
  // e a aprovação automática; recalcula a cada troca de fornecedor. Mesma regra do servidor.
  const parameters = quotation.parameters;
  const plan = parameters
    ? finishPlan({
        profile: quotation.flow_profile,
        value: awardTotal(orders),
        approvedInWindow: parameters.auto.used,
        auto: parameters.auto,
        rules,
        operationTypeUuid: parameters.approval.operation_type?.uuid,
        farmUuid: quotation.farm.uuid,
        approvers,
        quoteBands,
        answered: quotation.answered,
        supervisorUuids: parameters.science.supervisors.map((p) => p.uuid),
      })
    : null;
  const decision = plan?.decision ?? null;
  const blocked = plan?.path === 'quotes' || plan?.path === 'noRule' || plan?.path === 'noApprover';
  const quoteBandText = plan
    ? plan.quote.required === 0
      ? text.quoteNoMinimum
      : text.finishChosenBand
          .replace('{band}', plan.quote.bandIndex >= 0 ? bandLabel(bandRange(quoteBands, plan.quote.bandIndex), templates, money) : '—')
          .replace('{required}', String(plan.quote.required))
          .replace('{answered}', String(quotation.answered))
    : '';
  const routeTemplate = plan
    ? {
        direct: text.finishRoutes.direct,
        auto: text.finishRoutes.auto,
        science: text.finishScience,
        approval: text.finishRoutes.approval,
        quotes: text.finishQuotes,
        noRule: text.finishRoutes.noRule,
        noApprover: text.finishRoutes.noApprover,
      }[plan.path]
    : '';
  const routeText = plan
    ? routeTemplate
        .replace('{names}', (parameters?.science.supervisors ?? []).map((p) => p.name).join(', '))
        .replace('{required}', String(plan.path === 'quotes' ? plan.quote.required : plan.decision.required))
        .replace('{missing}', String(plan.quote.missing))
        .replace('{band}', plan.quote.bandIndex >= 0 ? bandLabel(bandRange(quoteBands, plan.quote.bandIndex), templates, money) : '—')
    : '';

  async function confirm() {
    setTried(true);
    if (error || blocked) return;
    setBusy(true);
    try {
      const result = await finishQuotation(quotation.uuid, orders);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
        queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
        // 02/12/2026: o pedido mudou de etapa ("Criadas por mim" mostra a etapa).
        queryClient.invalidateQueries({ queryKey: [queryKey.requestPurchases.requestPurchasesList] }),
      ]);
      onClose();
      if (result.status === 'aguardando_ciencia') {
        toaster.success({ title: text.finishSentToScience });
        return;
      }
      if (result.status === 'aguardando_aprovacao') {
        toaster.success({
          title: text.finishSentToApproval.replace('{required}', String(result.approval?.required ?? 0)),
        });
        return;
      }
      toaster.success({ title: text.finishDone.replace('{count}', String(result.orders.length || orders.length)) });
      onDone?.();
    } finally {
      setBusy(false);
    }
  }

  const columns: SimpleTableColumn[] = [
    { key: 'item', header: text.item },
    { key: 'quantity', header: text.quantity, align: 'right' },
    { key: 'supplier', header: text.finishSupplier },
    { key: 'total', header: text.orderTotal, align: 'right' },
  ];

  const rows: SimpleTableRow[] = (map?.items ?? []).map((item) => {
    const options = map ? awardOptions(map, item.uuid) : [];
    const selectOptions = [
      ...options.map((option) => ({
        value: option.uuid,
        label: `${option.name} — ${text.finishPrice.replace('{price}', formatCurrencyBRL(option.price))}`,
      })),
      { value: NONE, label: text.finishNone },
    ];
    const chosen = options.find((option) => option.uuid === choices[item.uuid]);
    return {
      key: item.uuid,
      cells: {
        item: (
          <Box minW="200px">
            <Text fontWeight="medium" lineClamp="1">
              {item.product ?? item.description}
            </Text>
            {item.product && (
              <Text fontSize="sm" color="fg.muted" lineClamp="1">
                {item.description}
              </Text>
            )}
          </Box>
        ),
        quantity: qty(item.quantity),
        supplier: options.length ? (
          <Box minW="280px">
            <Select
              name={`award_${item.uuid}`}
              options={selectOptions}
              value={selectOptions.find((option) => option.value === (choices[item.uuid] ?? NONE)) ?? null}
              onChange={(option) =>
                setChoices((current) => ({
                  ...current,
                  [item.uuid]: !option || option.value === NONE ? null : option.value,
                }))
              }
              noClearable
            />
          </Box>
        ) : (
          <Text color="fg.muted">{text.finishNoOne}</Text>
        ),
        total: chosen ? formatCurrencyBRL(item.quantity * chosen.price) : '—',
      },
    };
  });

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.finishTitle}
      subtitle={quotation.code}
      size="xl"
      footer={
        <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
          {tried && error && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {text.finishErrors[error]}
            </Text>
          )}
          <Button title={text.finishCancel} variant="secondary" type="button" onClick={onClose} />
          <Button
            title={
              decision?.route === 'approval'
                ? text.finishConfirmApproval
                : text.finishConfirm.replace('{count}', String(orders.length))
            }
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={busy || !map || blocked}
          />
        </Flex>
      }
    >
      <Text fontSize="sm" color="fg.muted" mb={4}>
        {text.finishDescription}
      </Text>
      {isLoading || !map ? (
        <Flex justify="center" py={8}>
          <Spinner />
        </Flex>
      ) : (
        <>
          <SimpleTable columns={columns} rows={rows} ariaLabel={text.finishTitle} />
          <Flex mt={4} justify="space-between" align="baseline" gap={3} wrap="wrap">
            <Text fontSize="sm" color={without > 0 ? 'orange.600' : 'fg.muted'}>
              {without > 0 ? text.finishWithout.replace('{count}', String(without)) : ''}
            </Text>
            <Text fontWeight="semibold">
              {text.finishSummary
                .replace('{count}', String(orders.length))
                .replace('{total}', formatCurrencyBRL(awardTotal(orders)))}
            </Text>
          </Flex>
          {routeText && orders.length > 0 && (
            // 02/12: faixa de cotação e caminho pelo TOTAL ESCOLHIDO (recalcula a cada troca). Aviso comum
            // com a Ordem avulsa (`ParameterNotice`).
            <ParameterNotice tone={blocked ? 'warn' : 'ok'}>
              <Text fontSize="sm" mb={1}>
                {quoteBandText}
              </Text>
              <Text fontSize="sm" fontWeight="medium">
                {routeText}
              </Text>
            </ParameterNotice>
          )}
        </>
      )}
    </CustomDialog>
  );
}
