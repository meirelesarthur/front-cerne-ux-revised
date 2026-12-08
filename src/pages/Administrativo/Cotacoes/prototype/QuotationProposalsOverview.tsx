// src/pages/Administrativo/Cotacoes/prototype/QuotationProposalsOverview.tsx
// -----------------------------------------------------------------------------
// "Propostas recebidas" (decisão do dono, 08/12/2026): enquanto a Cotação está Aberta ou Em análise, as propostas
// lado a lado, como no "Finalizar e gerar ordens", só para leitura — uma coluna por proposta com itens cotados,
// total dos itens, frete, desconto, total, prazo, pagamento, validade e "aceita parcial"; abaixo,
// o preço por item em cada proposta, com o menor preço do item marcado. Mesma fonte e mesmo cálculo do modal
// (`fetchQuotationMap` → `proposalsFromMap`), para os números baterem com o que se escolhe ao finalizar.
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import {
  SimpleTable,
  type SimpleTableColumn,
  type SimpleTableRow,
} from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';
import { proposalItemsTotal, proposalTotal } from '@/utils/quotationProposals';

import { fetchQuotationMap } from '../../Solicitacao/prototype/QuotationMapDialog';
import { buildQuotationMap } from '../../Solicitacao/prototype/quotationMap';
import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import { mapItemUuids, proposalsFromMap } from './quotationAward';

import type { QuotationEntity } from './quotationEntity';

const money = (value: number) => formatCurrencyBRL(value);

/** Marca curta ("menor preço", "menor total") ao lado do valor. */
function Best({ value, label }: { value: string; label: string }) {
  return (
    <Flex direction="column" align="flex-start" gap="2px">
      <Text as="span" fontWeight="semibold" color="feedBack.successMain">
        {value}
      </Text>
      <Text as="span" fontSize="xs" fontWeight="semibold" color="feedBack.successMain">
        {label}
      </Text>
    </Flex>
  );
}

export function QuotationProposalsOverview({ quotation }: { quotation: QuotationEntity }) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationEntity;
  const labels = text.proposals;
  const cotando = quotation.status === 'aberta' || quotation.status === 'em_analise';

  // Mesma chave do modal: abrir o "Finalizar" depois não busca de novo.
  const { data, isLoading } = useQuery({
    queryKey: ['prototype-quotation-map', quotation.uuid],
    queryFn: () => fetchQuotationMap(quotation.uuid),
    enabled: cotando,
  });
  const map = useMemo(() => (data ? buildQuotationMap(data) : null), [data]);
  const proposals = useMemo(
    () => (map ? proposalsFromMap(map).filter((p) => p.items.length > 0) : []),
    [map]
  );
  const itemUuids = useMemo(() => (map ? mapItemUuids(map) : []), [map]);

  if (!cotando) return null;

  const supplierOf = (uuid: string) => map?.suppliers.find((s) => s.uuid === uuid);
  const itemOf = (uuid: string) => map?.items.find((item) => item.uuid === uuid);
  const itemName = (uuid: string) => itemOf(uuid)?.product ?? itemOf(uuid)?.description ?? '';
  const proposalOf = (uuid: string) => proposals.find((p) => p.uuid === uuid)!;

  // Sem "menor total": as propostas cobrem itens diferentes (7 de 30 × 15 de 30), então o menor total engana. A
  // comparação justa é o preço do mesmo item, na tabela de baixo.

  const columns: SimpleTableColumn[] = [
    { key: 'attribute', header: labels.attribute, sticky: true, minWidth: '200px' },
    ...proposals.map((proposal) => ({
      key: proposal.uuid,
      minWidth: '180px',
      header: (
        <Text
          as="span"
          fontWeight="semibold"
          textTransform="none"
          letterSpacing="normal"
          fontSize="sm"
          color="strongText"
        >
          {proposal.supplier}
        </Text>
      ),
    })),
  ];
  const line = (
    key: string,
    label: string,
    cell: (uuid: string) => React.ReactNode,
    total = false
  ): SimpleTableRow => ({
    key,
    kind: total ? 'total' : undefined,
    cells: {
      attribute: label,
      ...Object.fromEntries(proposals.map((p) => [p.uuid, cell(p.uuid)])),
    },
  });
  const rows: SimpleTableRow[] = [
    line('quoted', labels.quotedItems, (uuid) =>
      labels.quotedOf
        .replace('{quoted}', String(proposalOf(uuid).items.length))
        .replace('{total}', String(itemUuids.length))
    ),
    line('itemsTotal', labels.itemsTotal, (uuid) => money(proposalItemsTotal(proposalOf(uuid)))),
    line('freight', labels.freight, (uuid) => money(proposalOf(uuid).freight)),
    line('discount', labels.discount, (uuid) =>
      proposalOf(uuid).discount ? `− ${money(proposalOf(uuid).discount)}` : money(0)
    ),
    line('total', labels.total, (uuid) => money(proposalTotal(proposalOf(uuid))), true),
    line('delivery', labels.delivery, (uuid) => {
      const days = supplierOf(uuid)?.delivery_days;
      return days !== null && days !== undefined
        ? labels.days.replace('{value}', String(days))
        : '—';
    }),
    line('payment', labels.payment, (uuid) => supplierOf(uuid)?.payment_condition ?? '—'),
    line('validUntil', labels.validUntil, (uuid) => {
      const until = supplierOf(uuid)?.valid_until;
      return until ? formatDate(until) : '—';
    }),
    line('partial', labels.acceptsPartial, (uuid) =>
      proposalOf(uuid).acceptsPartial ? labels.yes : labels.no
    ),
  ];

  // Preço por item: uma linha por item, o preço unitário em cada proposta; o menor do item marcado.
  const priceRows: SimpleTableRow[] = itemUuids.map((itemUuid) => {
    const prices = proposals
      .map((p) => p.items.find((row) => row.itemUuid === itemUuid)?.unitPrice)
      .filter((v): v is number => v !== undefined);
    const lowest = prices.length > 1 ? Math.min(...prices) : null;
    return {
      key: itemUuid,
      cells: {
        attribute: itemName(itemUuid),
        ...Object.fromEntries(
          proposals.map((p) => {
            const price = p.items.find((row) => row.itemUuid === itemUuid)?.unitPrice;
            if (price === undefined) {
              return [
                p.uuid,
                <Text as="span" color="fg.muted">
                  {labels.overviewNotQuoted}
                </Text>,
              ];
            }
            return [
              p.uuid,
              price === lowest ? (
                <Best value={money(price)} label={labels.overviewLowest} />
              ) : (
                money(price)
              ),
            ];
          })
        ),
      },
    };
  });

  return (
    <Box mt={8} data-testid="quotation-proposals-overview">
      <RequestTabHeader title={labels.overviewTitle} />
      {isLoading ? (
        <Spinner size="sm" />
      ) : proposals.length === 0 ? (
        <RequestTabEmpty>{labels.overviewEmpty}</RequestTabEmpty>
      ) : (
        <Flex direction="column" gap={6}>
          <SimpleTable columns={columns} rows={rows} ariaLabel={labels.overviewTitle} />
          <Box>
            <Text fontWeight="semibold" mb={2}>
              {labels.overviewPriceTitle}
            </Text>
            <SimpleTable
              columns={[{ ...columns[0], header: text.item }, ...columns.slice(1)]}
              rows={priceRows}
              ariaLabel={labels.overviewPriceTitle}
            />
          </Box>
        </Flex>
      )}
    </Box>
  );
}

export default QuotationProposalsOverview;
