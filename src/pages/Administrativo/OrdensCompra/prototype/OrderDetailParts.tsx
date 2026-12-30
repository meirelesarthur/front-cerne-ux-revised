// src/pages/Administrativo/OrdensCompra/prototype/OrderDetailParts.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidades do front oficial) — peças de leitura do detalhe
// da Ordem:
//   - `LineGroupTag`: o selo da linha de serviço (NFS-e) ou de frete (CT-e);
//   - `OrderGroupBalance`: saldo por tipo de documento (só com serviço ou frete);
//   - `OrderPaymentStatus`: a situação de cada parcela dos títulos a pagar;
//   - `LinkedCtesSection`: os CT-e que baixaram o frete (aba Notas fiscais);
//   - `OrderHistoryPanel`: as decisões (aba "Histórico (n)").
// -----------------------------------------------------------------------------

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { format } from 'date-fns';

import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';

import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';
import { payablePath } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';

import { CodeLink } from '../../Solicitacao/prototype/PurchaseOrderProcessBar';
import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import type { ApprovalLogEntryView } from '../parametrizacoes/purchaseParameters';

import { GROUP_DOCUMENT, type OrderLineGroup, orderGroupSummaries, showGroupBalance } from './orderGroups';
import { installmentPaymentStatus, type InstallmentPaymentStatus } from './orderInstallments';
import type { PurchaseOrderCte, PurchaseOrderEntityItem, PurchaseOrderPayable } from './purchaseOrderEntity';

function useOrderFlow() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  return { languageGB, proto, flow: proto.orderFlow };
}

export function LineGroupTag({ group }: { group: OrderLineGroup | undefined }) {
  const text = useOrderFlow().flow.serviceInPurchase.lineGroup;
  if (group !== 'service' && group !== 'freight') return null;
  return (
    <Flex as="span" display="inline-flex" align="center" gap={1} mt={1}>
      <Badge label={text[group]} variant={group === 'service' ? 'info' : 'neutral'} />
      <HintIcon label={group === 'service' ? text.serviceHint : text.freightHint} />
    </Flex>
  );
}

export function OrderGroupBalance({ items }: { items: PurchaseOrderEntityItem[] }) {
  const { flow } = useOrderFlow();
  const text = flow.serviceInPurchase.groups;
  const groups = orderGroupSummaries(items);
  if (!showGroupBalance(groups)) return null;

  const columns: SimpleTableColumn[] = [
    { key: 'group', header: text.group },
    { key: 'document', header: text.document },
    { key: 'ordered', header: text.ordered, align: 'right' },
    { key: 'received', header: text.received, align: 'right' },
    { key: 'canceled', header: text.canceled, align: 'right' },
    { key: 'balance', header: text.balance, align: 'right' },
  ];
  const rows: SimpleTableRow[] = groups.map((row) => ({
    key: row.group,
    cells: {
      group: text.names[row.group],
      document: GROUP_DOCUMENT[row.group],
      ordered: formatCurrencyBRL(row.ordered),
      received: formatCurrencyBRL(row.received),
      canceled: formatCurrencyBRL(row.canceled),
      balance: (
        <Text as="span" fontWeight="semibold" color={row.balance > 0 ? 'orange.600' : undefined}>
          {formatCurrencyBRL(row.balance)}
        </Text>
      ),
    },
  }));
  return (
    <Box mt={8} data-testid="order-group-balance">
      <RequestTabHeader title={text.title} hint={text.hint} />
      <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} />
    </Box>
  );
}

const PAYMENT_COLOR: Record<InstallmentPaymentStatus, string> = {
  paid: 'green.600',
  partial: 'orange.500',
  overdue: 'red.600',
  open: 'semanticNeutral.400',
};

/** Só aparece depois que o financeiro é gerado (as parcelas previstas ficam na tabela de cima). */
export function OrderPaymentStatus({ payables }: { payables: PurchaseOrderPayable[] }) {
  const { flow, languageGB } = useOrderFlow();
  const text = flow.orderDetail.paymentStatus;
  if (payables.length === 0) return null;
  const today = todayYmd();
  const columns: SimpleTableColumn[] = [
    { key: 'installment', header: text.installment },
    { key: 'due', header: text.dueDate },
    { key: 'value', header: text.value, align: 'right' },
    { key: 'balance', header: text.balance, align: 'right' },
    { key: 'status', header: text.status },
  ];
  return (
    <Box pt={6} data-testid="order-payment-status">
      <RequestTabHeader title={text.title} hint={text.hint} />
      <Stack gap={5}>
        {payables.map((payable) => {
          const installments = payable.installments ?? [];
          const [before, after = ''] = text.payable.split('{code}');
          return (
            <Box key={payable.uuid}>
              <Flex mb={2} gap={2} align="baseline" wrap="wrap">
                <Text fontWeight="semibold">
                  {before}
                  <CodeLink to={payablePath(payable.uuid)}>{payable.code}</CodeLink>
                  {after}
                </Text>
                <Text fontSize="sm" color="fg.muted">
                  {`${languageGB.payables.originKinds[payable.origin]} · ${payable.label}`}
                </Text>
              </Flex>
              {installments.length > 0 && (
                <SimpleTable
                  columns={columns}
                  rows={installments.map((row) => {
                    const status = installmentPaymentStatus(row, today);
                    return {
                      key: String(row.seq),
                      cells: {
                        installment: `${row.seq}/${installments.length}`,
                        due: formatDate(row.due_date),
                        value: formatCurrencyBRL(row.value),
                        balance: formatCurrencyBRL(Math.max(row.balance, 0)),
                        status: <StatusTag size="sm" label={text[status]} color={PAYMENT_COLOR[status]} />,
                      },
                    };
                  })}
                  ariaLabel={text.title}
                />
              )}
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}

export function LinkedCtesSection({ ctes = [] }: { ctes: PurchaseOrderCte[] | undefined }) {
  const text = useOrderFlow().flow.serviceInPurchase.cte;
  if (ctes.length === 0) return null;
  const columns: SimpleTableColumn[] = [
    { key: 'number', header: text.columns.number },
    { key: 'carrier', header: text.carrier, minWidth: '180px' },
    { key: 'issued', header: text.columns.issued },
    { key: 'value', header: text.columns.value, align: 'right' },
    { key: 'linked', header: text.linkedValue, align: 'right' },
    { key: 'at', header: text.linkedAt },
  ];
  const rows: SimpleTableRow[] = ctes.map((cte) => ({
    key: cte.uuid,
    cells: {
      number: fillTemplate(text.label, { number: cte.number, series: cte.series }),
      carrier: cte.carrier,
      issued: formatDate(cte.issued_at),
      value: formatCurrencyBRL(cte.value),
      linked: formatCurrencyBRL(cte.linked_value),
      at: format(new Date(cte.linked_at), 'dd/MM/yyyy HH:mm'),
    },
  }));
  return (
    <Box mt={8} data-testid="linked-ctes">
      <RequestTabHeader title={text.linkedTitle} count={ctes.length} hint={text.linkedHint} />
      <SimpleTable columns={columns} rows={rows} ariaLabel={text.linkedTitle} />
    </Box>
  );
}

/** Decisões da Ordem, a mais nova primeiro (saíram de cima das abas em 29/12/2026). */
export function OrderHistoryPanel({ log }: { log: ApprovalLogEntryView[] }) {
  const { proto, flow } = useOrderFlow();
  const text = proto.approvalRound;
  const decisionText = {
    approved: text.decisionApproved,
    rejected: text.decisionRejected,
    acknowledged: text.decisionAcknowledged,
    returned: text.decisionReturned,
  };
  const columns: SimpleTableColumn[] = [
    { key: 'at', header: flow.common.historyWhen },
    { key: 'who', header: text.approver },
    { key: 'decision', header: text.decision },
    { key: 'note', header: text.decisionNote },
  ];
  const rows: SimpleTableRow[] = [...log].reverse().map((entry, index) => ({
    key: `${entry.user_uuid}-${entry.at}-${index}`,
    cells: {
      at: format(new Date(entry.at), 'dd/MM/yyyy HH:mm'),
      who: entry.user.name,
      decision: <Text fontWeight="medium">{decisionText[entry.decision]}</Text>,
      note: <Text color="fg.muted">{entry.note || '—'}</Text>,
    },
  }));
  return (
    <Box pt={4}>
      <RequestTabHeader title={flow.common.historyTitle} count={log.length} />
      <SimpleTable columns={columns} rows={rows} ariaLabel={flow.common.historyTitle} />
    </Box>
  );
}
