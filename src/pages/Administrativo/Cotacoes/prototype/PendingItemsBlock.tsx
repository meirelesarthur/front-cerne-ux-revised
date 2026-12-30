// src/pages/Administrativo/Cotacoes/prototype/PendingItemsBlock.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — "Itens pendentes": o pedido já virou Ordem de compra e sobrou item sem
// fornecedor. Mostra SÓ os pendentes, com o motivo (proposta recusada, não enviada ou ninguém cotou) e a quantidade, e
// as saídas: "Seguir com fornecedor", "Nova rodada de cotação" e "Encerrar pendentes", cada uma só quando a regra
// libera (`can`, em `@/utils/quotationPending.ts` e nos dados de demonstração). A Ordem de compra não muda.
// `PendingItemsChecklist` é a lista de marcar dos dois diálogos (encerrar e nova rodada).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Checkbox } from '@/components/ui/checkbox';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import { ClosePendingItemsDialog } from './ClosePendingItemsDialog';
import { FinishQuotationDialog } from './FinishQuotationDialog';
import type { QuotationEntity, QuotationUncoveredItem } from './quotationEntity';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

const nameOf = (item: QuotationUncoveredItem) => item.product ?? item.description;

function useFlowText() {
  const { languageGB } = useLanguage();
  return languageGB.requestPurchases.requestPurchase.form.prototype;
}

/** Motivo com o fornecedor: "Proposta recusada · Agro Sul". */
function usePendingReason() {
  const { reasons } = useFlowText().quotationFlow.pendingItems;
  return (item: QuotationUncoveredItem) => [reasons[item.reason], item.provider].filter(Boolean).join(' · ');
}

export function PendingItemsBlock({ quotation, onRequote }: { quotation: QuotationEntity; onRequote: () => void }) {
  const proto = useFlowText();
  const text = proto.quotationFlow.pendingItems;
  const reasonOf = usePendingReason();
  const [closing, setClosing] = useState(false);
  const [following, setFollowing] = useState(false);

  const pending = quotation.uncovered ?? [];
  const can = quotation.can;
  const canFollow = !!can?.follow_quoted_supplier && pending.some((item) => item.quotes.length > 0);
  // Na Cotação em andamento não aparece: ali os itens ainda estão sendo cotados.
  if (quotation.stage !== 'ordem' || pending.length === 0) return null;
  if (!can?.requote && !can?.close_pending_items && !canFollow) return null;

  const columns: SimpleTableColumn[] = [
    { key: 'item', header: proto.quotationEntity.item },
    { key: 'quantity', header: proto.quotationEntity.quantity, align: 'right' },
  ];
  const rows: SimpleTableRow[] = pending.map((item) => ({
    key: item.request_item_uuid,
    cells: {
      item: (
        <Box minW="220px">
          <Text fontWeight="medium">{nameOf(item)}</Text>
          <Text fontSize="sm" color="fg.muted">
            {reasonOf(item)}
          </Text>
        </Box>
      ),
      quantity: qty(item.quantity),
    },
  }));

  return (
    <Box
      as="section"
      aria-label={text.title}
      data-testid="pending-items-block"
      mb={8}
      px={5}
      py={4}
      borderWidth="1px"
      borderColor="semanticNeutral.200"
      borderLeftWidth="4px"
      borderLeftColor="orange.600"
      borderRadius="xl"
      bg="cardBG"
    >
      <RequestTabHeader title={text.title} count={pending.length} hint={text.subtitle} />
      <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} />
      <Flex gap={3} mt={4} justify="flex-end" wrap="wrap">
        {can?.close_pending_items && (
          <Button title={text.close} variant="outline" type="button" onClick={() => setClosing(true)} />
        )}
        {canFollow && <Button title={text.follow} variant="outline" type="button" onClick={() => setFollowing(true)} />}
        {can?.requote && <Button title={text.requote} type="button" onClick={onRequote} />}
      </Flex>

      <FinishQuotationDialog
        isOpen={following}
        onClose={() => setFollowing(false)}
        quotation={quotation}
        mode="pending"
      />
      <ClosePendingItemsDialog isOpen={closing} onClose={() => setClosing(false)} quotation={quotation} />
    </Box>
  );
}

/** Os itens pendentes para marcar, com quantidade e motivo. */
export function PendingItemsChecklist({
  label,
  items,
  selected,
  onChange,
  error,
  disabled,
}: {
  label: string;
  items: QuotationUncoveredItem[];
  selected: string[];
  onChange: (selected: string[]) => void;
  error?: string;
  disabled?: boolean;
}) {
  const { quotationFlow } = useFlowText();
  const reasonOf = usePendingReason();
  const toggle = (uuid: string) =>
    onChange(selected.includes(uuid) ? selected.filter((other) => other !== uuid) : [...selected, uuid]);

  return (
    <Box>
      <Text fontWeight="semibold" color="strongText" mb={2}>
        {label}
      </Text>
      {items.length === 0 ? (
        <Text color="fg.muted">{quotationFlow.common.empty}</Text>
      ) : (
        <Box
          role="group"
          aria-label={label}
          borderWidth="1px"
          borderColor="semanticNeutral.200"
          borderRadius="xl"
          overflow="hidden"
        >
          {items.map((item, index) => (
            <Box
              key={item.request_item_uuid}
              px={4}
              py={3}
              borderTopWidth={index === 0 ? 0 : '1px'}
              borderColor="semanticNeutral.200"
            >
              <Checkbox
                checked={selected.includes(item.request_item_uuid)}
                onCheckedChange={() => toggle(item.request_item_uuid)}
                disabled={disabled}
              >
                <Box>
                  <Text fontWeight="medium">{nameOf(item)}</Text>
                  <Text fontSize="sm" color="fg.muted">
                    {[
                      quotationFlow.pendingItems.quantity.replace('{quantity}', qty(item.quantity)),
                      reasonOf(item),
                    ].join(' · ')}
                  </Text>
                </Box>
              </Checkbox>
            </Box>
          ))}
        </Box>
      )}
      {error && (
        <Text fontSize="sm" color="fg.error" mt={1} role="alert">
          {error}
        </Text>
      )}
    </Box>
  );
}
