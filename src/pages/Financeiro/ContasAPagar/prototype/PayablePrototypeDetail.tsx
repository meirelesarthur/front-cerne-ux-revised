// src/pages/Financeiro/ContasAPagar/prototype/PayablePrototypeDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7b, 03/12/2026; não portar enquanto a API não existir) — o TÍTULO A PAGAR em leitura.
// Rota /financeiro/pagar/titulo/:uuid (`expenses_view`), só com `FISCAL_PROTOTYPE`:
//   - dados do título com a origem ligada (nota de entrada ou Ordem de compra);
//   - parcelas com a situação de cada uma;
//   - rateio pela peça única C-18 em leitura, com a conta contábil vinda da categoria (ESP-32, aceite 7) e a origem
//     de cada linha; a parte dos itens de estoque fica fora do rateio e entra no custo na saída (ESP-34);
//   - histórico (quem lançou, quem ajustou ao gerar, pagamentos).
// O título nasce da compra e não é editado aqui (premissa PF7-28 em `nota-de-entrada-por-conferencia.md`).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { CostApportionment } from '@/components/ui/CostApportionment';
import { EventTimeline } from '@/components/ui/EventTimeline';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';

import { round2 } from '@/utils/apportionmentRules';
import { payableApportionedPart } from '@/utils/payableFromPurchase';

import type { PayableHistoryKind } from '@/@types/language/module-payables';

import { dateBr, dateTimeBr, fill, money } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';

import { getPayable, PAYABLES_ROUTE, payablesQueryKey } from './payablesService';
import { PayableStatusTag, payableOriginLabel, payableOriginPath } from './payablesView';

const HISTORY_COLOR: Record<PayableHistoryKind, string> = {
  created_document: 'green.600',
  created_order: 'green.600',
  created_manual: 'green.600',
  adjusted: 'purple.500',
  paid: 'blue.600',
};

type Tab = 'data' | 'history';

const numeric = { fontVariantNumeric: 'tabular-nums' } as const;

export default function PayablePrototypeDetail() {
  const { uuid = '' } = useParams<{ uuid: string }>();
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const text = languageGB.payables;
  const D = text.detail;
  const [tab, setTab] = useState<Tab>('data');

  const query = useQuery({
    queryKey: [payablesQueryKey.detail, uuid],
    queryFn: () => getPayable(uuid),
    enabled: !!uuid,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const detail = query.data;

  const back = <Button title={D.back} variant="secondary" type="button" onClick={() => navigate(PAYABLES_ROUTE)} />;

  if (!detail) {
    const notFound = query.isError && isAxiosError(query.error) && query.error.response?.status === 404;
    return (
      <FormContainer title={text.pageTitle} footer={back}>
        {notFound ? (
          <Text color="fg.muted" py={6}>
            {D.notFound}
          </Text>
        ) : query.isError ? (
          <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />
        ) : (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
      </FormContainer>
    );
  }

  const apportioned = payableApportionedPart(detail.value, detail.stock);
  const originPath = payableOriginPath(detail);
  const originLink =
    detail.origin === 'document' ? D.openDocument : detail.origin === 'order' ? D.openOrder : null;

  const installmentsTotal = round2(detail.installments.reduce((sum, row) => sum + row.value, 0));

  const historyItems = [...detail.history].reverse().map((entry, index) => ({
    key: `${entry.kind}-${entry.at}-${index}`,
    color: HISTORY_COLOR[entry.kind],
    header: <Text fontWeight="semibold">{fill(text.history.kinds[entry.kind], entry.params)}</Text>,
    date: dateTimeBr(entry.at),
    meta: entry.by || undefined,
  }));

  const dataView = (
    <Stack gap={2}>
      <FormSection title={D.sections.data} columns={1}>
        <DetailGrid
          columns={{ base: 1, sm: 2, lg: 3 }}
          gap={4}
          items={[
            { itemKey: 'provider', label: D.fields.provider, value: detail.provider.name },
            { itemKey: 'farm', label: D.fields.farm, value: detail.farm?.name ?? '—' },
            {
              itemKey: 'origin',
              label: D.fields.origin,
              value: (
                <Stack gap={0}>
                  <Text as="span">
                    {detail.origin === 'manual'
                      ? text.originKinds.manual
                      : `${text.originKinds[detail.origin]} · ${payableOriginLabel(detail, text)}`}
                  </Text>
                  {originPath && originLink && (
                    <RouterLink to={originPath}>
                      <Text as="span" fontSize="sm" fontWeight="semibold" textDecoration="underline" color="primary.main">
                        {originLink}
                      </Text>
                    </RouterLink>
                  )}
                </Stack>
              ),
            },
            { itemKey: 'description', label: D.fields.description, value: detail.description || '—' },
            { itemKey: 'launchedAt', label: D.fields.launchedAt, value: dateTimeBr(detail.created_at) },
            { itemKey: 'launchedBy', label: D.fields.launchedBy, value: detail.created_by || '—' },
            {
              itemKey: 'value',
              label: D.fields.value,
              value: (
                <Text as="span" css={numeric}>
                  {money(detail.value)}
                </Text>
              ),
            },
            {
              itemKey: 'balance',
              label: D.fields.balance,
              value: (
                <Text as="span" css={numeric}>
                  {money(detail.balance)}
                </Text>
              ),
            },
          ]}
        />
      </FormSection>

      <Box pt={4}>
        <FormSection title={D.sections.installments} columns={1}>
          <SimpleTable
            ariaLabel={D.sections.installments}
            columns={[
              { key: 'seq', header: D.installments.seq },
              { key: 'due', header: D.installments.due },
              { key: 'value', header: D.installments.value, align: 'right' },
              { key: 'status', header: D.installments.status },
            ]}
            rows={[
              ...detail.installments.map((row) => ({
                key: `installment-${row.seq}`,
                cells: {
                  seq: `${row.seq}/${detail.installments.length}`,
                  due: dateBr(row.due_date),
                  value: money(row.value),
                  status: (
                    <Flex align="center" gap={2}>
                      <StatusTag
                        size="sm"
                        label={D.installmentStatus[row.status]}
                        color={row.status === 'paid' ? 'green.600' : 'blue.600'}
                      />
                      {row.paid_at && (
                        <Text as="span" fontSize="sm" color="fg.muted">
                          {dateBr(row.paid_at)}
                        </Text>
                      )}
                    </Flex>
                  ),
                },
              })),
              {
                key: 'installments-total',
                kind: 'total' as const,
                cells: { seq: D.installments.total, value: money(installmentsTotal) },
              },
            ]}
          />
        </FormSection>
      </Box>

      <Box pt={4}>
        <FormSection title={D.sections.apportionment} columns={1} hint={D.apportionmentHint}>
          <Stack gap={3}>
            {detail.stock > 0 && (
              <Flex gap={4} wrap="wrap" align="center" fontSize="sm">
                <Flex align="center" gap={1}>
                  <Text as="span" css={numeric}>
                    {fill(D.stockPart, { value: money(detail.stock) })}
                  </Text>
                  <HintIcon label={D.stockHint} />
                </Flex>
                {apportioned > 0 && (
                  <Text as="span" css={numeric}>
                    {fill(D.apportionedPart, { value: money(apportioned) })}
                  </Text>
                )}
              </Flex>
            )}
            {apportioned > 0 ? (
              <CostApportionment
                total={apportioned}
                lines={detail.apportionment}
                categories={[]}
                centers={[]}
                readOnly
                adjustedBy={detail.adjusted}
                name={`payable-${detail.code}`}
              />
            ) : (
              <Text fontSize="sm" color="fg.muted">
                {D.allStock}
              </Text>
            )}
          </Stack>
        </FormSection>
      </Box>
    </Stack>
  );

  return (
    <FormContainer
      title={fill(D.title, { code: detail.code })}
      subtitle={fill(D.subtitle, { provider: detail.provider.name, value: money(detail.value) })}
      headerActions={<PayableStatusTag status={detail.status} text={text} />}
      footer={back}
    >
      <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
        <Tabs.List>
          <Tabs.Trigger value="data">{D.tabs.data}</Tabs.Trigger>
          <Tabs.Trigger value="history">{D.tabs.history}</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="data">
          <Box pt={4}>{dataView}</Box>
        </Tabs.Content>
        <Tabs.Content value="history">
          <Box pt={4}>
            {historyItems.length === 0 ? (
              <Text color="fg.muted">{text.history.empty}</Text>
            ) : (
              <EventTimeline items={historyItems} ariaLabel={text.history.ariaLabel} />
            )}
          </Box>
        </Tabs.Content>
      </Tabs.Root>
    </FormContainer>
  );
}
