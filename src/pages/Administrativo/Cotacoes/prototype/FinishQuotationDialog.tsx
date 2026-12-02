// src/pages/Administrativo/Cotacoes/prototype/FinishQuotationDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — "Finalizar e gerar
// ordens" da Cotação. A partir do mapa de cotações (`buildQuotationMap`), cada
// item vem com o fornecedor de menor preço já escolhido (`suggestAward`); o
// comprador pode trocar (só entre quem cotou o item) ou deixar o item sem
// ordem. Nasce UMA Ordem por fornecedor escolhido, com o PREÇO COTADO
// (`buildAwardOrders`, com teste); a Cotação fica Finalizada e lista as Ordens.
// Substitui o "Gerar ordens de compra" da Solicitação (26/11).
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

import { fetchQuotationMap } from '../../Solicitacao/prototype/QuotationMapDialog';
import { buildQuotationMap } from '../../Solicitacao/prototype/quotationMap';
import { purchaseOrderEntityQueryKey } from '../../OrdensCompra/prototype/purchaseOrderEntity';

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

export function FinishQuotationDialog({ isOpen, onClose, quotation, onDone }: FinishQuotationDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationEntity;
  const queryClient = useQueryClient();
  const [choices, setChoices] = useState<AwardChoices>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['prototype-quotation-map', quotation.support_uuid],
    queryFn: () => fetchQuotationMap(quotation.support_uuid),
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

  async function confirm() {
    setTried(true);
    if (error) return;
    setBusy(true);
    try {
      await finishQuotation(quotation.uuid, orders);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
        queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
      ]);
      toaster.success({ title: text.finishDone.replace('{count}', String(orders.length)) });
      onClose();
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
            title={text.finishConfirm.replace('{count}', String(orders.length))}
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={busy || !map}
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
        </>
      )}
    </CustomDialog>
  );
}
