// src/pages/Administrativo/Cotacoes/prototype/RequoteDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — "Nova rodada de cotação" com os itens sem cobertura: itens (todos marcados),
// prazo de resposta e fornecedores convidados. Nasce outra Cotação, ligada a esta, que é aberta em seguida; as Ordens
// já aprovadas não esperam. ~~A rodada nascia sozinha ao finalizar (08/12/2026)~~. Regra em
// `@/utils/quotationPending.ts` (`validateRequote`), a mesma dos dados de demonstração.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DateInput } from '@/components/DateInput';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { Checkbox } from '@/components/ui/checkbox';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { validateRequote } from '@/utils/quotationPending';

import {
  fetchStandaloneOrderOptions,
  purchaseOrderEntityQueryKey,
} from '../../OrdensCompra/prototype/purchaseOrderEntity';

import { PendingItemsChecklist } from './PendingItemsBlock';
import { useRefresh } from './QuotationApprovalPanel';
import { type QuotationEntity, quotationEntityPath, requoteItems } from './quotationEntity';

export function RequoteDialog({
  isOpen,
  onClose,
  quotation,
}: {
  isOpen: boolean;
  onClose: () => void;
  quotation: QuotationEntity;
}) {
  const { languageGB } = useLanguage();
  const flow = languageGB.requestPurchases.requestPurchase.form.prototype.quotationFlow;
  const text = flow.requote;
  const navigate = useNavigate();
  const refresh = useRefresh();
  const [selected, setSelected] = useState<string[]>([]);
  const [deadline, setDeadline] = useState<string | null>(null);
  const [providerUuids, setProviderUuids] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
    enabled: isOpen,
  });

  const items = quotation.uncovered ?? [];
  const pendingKey = items.map((item) => item.request_item_uuid).join('|');
  useEffect(() => {
    if (!isOpen) return;
    setSelected(pendingKey ? pendingKey.split('|') : []);
    setDeadline(null);
    setProviderUuids([]);
    setTried(false);
  }, [isOpen, pendingKey]);

  const error = validateRequote({
    itemUuids: selected,
    pendingUuids: items.map((item) => item.request_item_uuid),
    deadline,
    providerUuids,
    today: format(new Date(), 'yyyy-MM-dd'),
  });

  const toggleProvider = (uuid: string) =>
    setProviderUuids((current) =>
      current.includes(uuid) ? current.filter((other) => other !== uuid) : [...current, uuid]
    );

  async function confirm() {
    setTried(true);
    if (error || !deadline) return;
    setBusy(true);
    try {
      const created = await requoteItems(quotation.uuid, {
        item_uuids: selected,
        deadline,
        provider_uuids: providerUuids,
      });
      await refresh();
      onClose();
      toaster.success({ title: text.success });
      navigate(quotationEntityPath(created.uuid));
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.title}
      subtitle={text.description}
      size="form"
      scrollableBody
      footer={
        <ActionFooter>
          <Button
            title={flow.common.cancel}
            action="cancel"
            variant="secondary"
            type="button"
            onClick={onClose}
            disabled={busy}
          />
          <Button title={text.confirm} type="button" onClick={confirm} loading={busy} disabled={busy} />
        </ActionFooter>
      }
    >
      <Flex direction="column" gap={5}>
        <PendingItemsChecklist
          label={text.items}
          items={items}
          selected={selected}
          onChange={setSelected}
          disabled={busy}
          error={tried && error === 'items' ? text.errors.items : undefined}
        />
        <Box maxW="280px">
          <DateInput
            label={text.deadline}
            value={deadline}
            onChange={setDeadline}
            minDate={new Date()}
            isRequired
            disabled={busy}
            disablePortal
            error={tried && (error === 'deadline' || error === 'deadlinePast') ? text.errors[error] : undefined}
          />
        </Box>
        <Box role="group" aria-label={text.providers}>
          <Text fontWeight="semibold" color="strongText" mb={2}>
            {text.providers}
          </Text>
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={3}>
            {(options?.providers ?? []).map((provider) => (
              <Checkbox
                key={provider.uuid}
                checked={providerUuids.includes(provider.uuid)}
                onCheckedChange={() => toggleProvider(provider.uuid)}
                disabled={busy}
              >
                {provider.name}
              </Checkbox>
            ))}
          </SimpleGrid>
          {tried && error === 'providers' && (
            <Text fontSize="sm" color="fg.error" mt={2} role="alert">
              {text.errors.providers}
            </Text>
          )}
        </Box>
      </Flex>
    </CustomDialog>
  );
}
