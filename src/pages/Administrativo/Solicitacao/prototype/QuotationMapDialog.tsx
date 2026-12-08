// src/pages/Administrativo/Solicitacao/prototype/QuotationMapDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (27/11/2026) — "Mapa de cotações" em pop-up, no lugar do Excel.
//   - Resumo: melhor total (quem cotou todos os itens), ~~"melhor de cada item"
//     (total, quantos fornecedores — uma Ordem por fornecedor — e a economia)~~
//     desde 08/12/2026 a SUGESTÃO DE MENOR CUSTO por propostas inteiras
//     (`suggestLowestCost`: a aprovação é por proposta, não por item) e quantas
//     cotações chegaram. Embaixo, também a validade e "Aceita fornecimento parcial".
//   - Tabela item × fornecedor: preço unitário e total da linha; o menor preço
//     do item em verde com a marca "Menor"; "—" quando o fornecedor não cotou.
//     Fornecedores do mais barato no geral para o mais caro (`buildQuotationMap`).
//   - Embaixo: subtotal, frete, desconto, total, prazo de entrega e condição.
// Dados: `/request-purchases/{uuid}/prototype/quotation-map` (demonstração).
// -----------------------------------------------------------------------------

import { Box, Flex, SimpleGrid, Spinner, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import api from '@/services/api';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';
import { suggestLowestCost } from '@/utils/quotationProposals';

import { mapItemUuids, proposalsFromMap } from '../../Cotacoes/prototype/quotationAward';

import { buildQuotationMap, type QuotationMapData, type QuotationMapSupplier } from './quotationMap';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Também usada pelo "Finalizar e gerar ordens" da Cotação (Onda 4). */
export async function fetchQuotationMap(uuid: string): Promise<QuotationMapData> {
  const { data } = await api.V2.get<{ data: QuotationMapData }>(`/request-purchases/${uuid}/prototype/quotation-map`);
  return data.data;
}

function SummaryCard({ label, value, detail, highlight }: { label: string; value: string; detail?: string; highlight?: boolean }) {
  return (
    <Box
      px={4}
      py={3}
      borderWidth="1px"
      borderColor={highlight ? 'green.600' : 'semanticNeutral.200'}
      borderRadius="xl"
      bg="cardBG"
    >
      <Text fontSize="xs" color="fg.muted" fontWeight="medium" textTransform="uppercase" letterSpacing="0.05em">
        {label}
      </Text>
      <Text fontSize="xl" fontWeight="bold" color={highlight ? 'green.700' : 'strongText'}>
        {value}
      </Text>
      {detail && (
        <Text fontSize="sm" color="fg.muted">
          {detail}
        </Text>
      )}
    </Box>
  );
}

interface QuotationMapDialogProps {
  isOpen: boolean;
  onClose: () => void;
  requestPurchaseUuid: string;
  requestCode?: string | null;
}

export function QuotationMapDialog({ isOpen, onClose, requestPurchaseUuid, requestCode }: QuotationMapDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationMap;

  const { data, isLoading } = useQuery({
    queryKey: ['prototype-quotation-map', requestPurchaseUuid],
    queryFn: () => fetchQuotationMap(requestPurchaseUuid),
    enabled: isOpen,
  });

  const map = data ? buildQuotationMap(data) : null;
  const received = map ? map.suppliers.filter((s) => s.received).length : 0;

  // 02/12 (dono): coluna de produto fixa, fornecedores rolando na horizontal e sem etiquetas —
  // o estado do fornecedor vira uma linha curta de texto sob o nome; o menor preço fica só em verde.
  const supplierNote = (s: QuotationMapSupplier) => {
    if (!s.received) return text.waiting;
    const notes: string[] = [];
    if (!s.complete) notes.push(text.partial.replace('{count}', String(s.quotedCount)).replace('{total}', String(map?.items.length ?? 0)));
    // 27/11: o fornecedor avisou que NÃO TEM estoque de alguns itens (resposta explícita).
    if (s.unavailableCount > 0) notes.push(text.unavailableCount.replace('{n}', String(s.unavailableCount)));
    return notes.join(' · ');
  };

  const columns: SimpleTableColumn[] = map
    ? [
        { key: 'item', header: text.item, sticky: true, minWidth: '220px' },
        ...map.suppliers.map((s) => {
          const note = supplierNote(s);
          return {
            key: s.uuid,
            align: 'right' as const,
            minWidth: '170px',
            header: (
              <Flex direction="column" align="flex-end" gap="2px">
                <Text as="span" fontWeight="semibold" textTransform="none" letterSpacing="normal" lineClamp="1" title={s.name}>
                  {s.name}
                </Text>
                {note && (
                  <Text as="span" fontWeight="normal" textTransform="none" letterSpacing="normal">
                    {note}
                  </Text>
                )}
              </Flex>
            ),
          };
        }),
      ]
    : [];

  const rows: SimpleTableRow[] = map
    ? map.items.map((item, i) => ({
        key: item.uuid,
        cells: {
          item: (
            <Box minW="200px">
              <Text fontWeight="medium">{item.product ?? item.description}</Text>
              <Text fontSize="sm" color="fg.muted">
                {text.quantity.replace('{value}', qty(item.quantity))}
              </Text>
            </Box>
          ),
          ...Object.fromEntries(
            map.suppliers.map((s) => {
              const price = s.received ? s.prices[i] : null;
              if (price === null || price === undefined) {
                // "Sem estoque" (resposta explícita do fornecedor) é diferente de "—" (não cotou).
                return s.received && s.unavailable?.[i]
                  ? [s.uuid, <Text color="fg.muted">{text.unavailable}</Text>]
                  : [s.uuid, <Text color="fg.muted">—</Text>];
              }
              const isCheapest = map.cheapest[item.uuid]?.supplierUuid === s.uuid;
              return [
                s.uuid,
                <Flex direction="column" align="flex-end">
                  <Text fontWeight="semibold" color={isCheapest ? 'green.700' : 'strongText'}>
                    {formatCurrencyBRL(price)}
                  </Text>
                  <Text fontSize="sm" color="fg.muted">
                    {formatCurrencyBRL(price * item.quantity)}
                  </Text>
                </Flex>,
              ];
            })
          ),
        },
      }))
    : [];

  if (map) {
    const suppliers = map.suppliers;
    const line = (key: string, label: string, value: (s: QuotationMapSupplier) => string, total = false) =>
      rows.push({
        key,
        kind: total ? 'total' : undefined,
        cells: {
          item: label,
          ...Object.fromEntries(suppliers.map((s) => [s.uuid, s.received ? value(s) : '—'])),
        },
      });
    line('subtotal', text.subtotal, (s) => formatCurrencyBRL(s.subtotal));
    line('freight', text.freight, (s) => formatCurrencyBRL(s.freight));
    line('discount', text.discount, (s) => (s.discount ? `− ${formatCurrencyBRL(s.discount)}` : formatCurrencyBRL(0)));
    line('total', text.total, (s) => formatCurrencyBRL(s.total), true);
    line('delivery', text.delivery, (s) => (s.delivery_days !== null ? text.days.replace('{value}', String(s.delivery_days)) : '—'));
    line('payment', text.payment, (s) => s.payment_condition ?? '—');
    // 08/12/2026 (aprovação por proposta): validade e "Aceita fornecimento parcial" de cada proposta.
    line('validUntil', text.validUntil, (s) => (s.valid_until ? formatDate(s.valid_until) : '—'));
    line('acceptsPartial', text.acceptsPartial, (s) => (s.accepts_partial ? text.yes : text.no));
  }

  const best = map?.bestComplete;
  const suggestion = map ? suggestLowestCost(mapItemUuids(map), proposalsFromMap(map)) : null;

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={requestCode ? `${text.title} · ${requestCode}` : text.title}
      subtitle={text.subtitle}
      size="form"
      footer={<Button title={text.close} action="close" variant="secondary" type="button" onClick={onClose} />}
    >
      {isLoading || !map ? (
        <Flex justify="center" py={10}>
          <Spinner />
        </Flex>
      ) : (
        <>
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={3} mb={5}>
            <SummaryCard
              label={text.bestTotal}
              value={best ? formatCurrencyBRL(best.total) : '—'}
              detail={best ? `${best.name}${best.delivery_days !== null ? ` · ${text.days.replace('{value}', String(best.delivery_days))}` : ''}${best.payment_condition ? ` · ${best.payment_condition}` : ''}` : text.noneComplete}
              highlight
            />
            {/* 08/12/2026 (decisão do dono): ~~"Melhor de cada item"~~ — a aprovação é por PROPOSTA; o resumo
                mostra a combinação de propostas inteiras de menor custo (itens + frete − desconto). */}
            <SummaryCard
              label={text.suggestion}
              value={suggestion ? formatCurrencyBRL(suggestion.total) : '—'}
              detail={
                suggestion
                  ? text.suggestionDetail
                      .replace('{count}', String(suggestion.approved.length))
                      .replace('{covered}', String(suggestion.covered))
                      .replace('{total}', String(map.items.length))
                  : text.noSuggestion
              }
            />
            <SummaryCard
              label={text.answers}
              value={`${received} / ${map.suppliers.length}`}
              detail={text.answersDetail}
            />
          </SimpleGrid>
          <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} />
          <Text fontSize="sm" color="fg.muted" mt={3}>
            {text.footnote}
          </Text>
          {map.suppliers.some((s) => s.received && s.unavailableCount > 0) && (
            <Text fontSize="sm" color="fg.muted" mt={1}>
              {text.unavailableFootnote}
            </Text>
          )}
        </>
      )}
    </CustomDialog>
  );
}
