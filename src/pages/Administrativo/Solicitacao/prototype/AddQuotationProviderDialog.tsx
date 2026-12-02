// src/pages/Administrativo/Solicitacao/prototype/AddQuotationProviderDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 5 — sobra da Onda 4):
// "Adicionar fornecedor" da aba de cotações com o protótipo ligado. Antes,
// chamava a API real (`RequestQuotationFormDialog`); aqui grava nos dados de
// demonstração (`/request-purchases/{uuid}/prototype/add-provider`), com os
// fornecedores de demonstração que ainda não estão na cotação. O fornecedor
// entra "Aguardando"; o envio é o "Enviar" da linha (Onda 3). Vale para a aba
// da Solicitação e para a da Cotação (que trabalha pelo registro de apoio).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Select } from '@/components/Form/Select';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { queryKey } from '@/constants/query-key';

import { quotationEntityQueryKey } from '../../Cotacoes/prototype/quotationEntity';
import { fetchStandaloneOrderOptions, purchaseOrderEntityQueryKey } from '../../OrdensCompra/prototype/purchaseOrderEntity';

import { addPrototypeQuotationProvider } from './prototypeActions';

export interface AddQuotationProviderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Registro (Solicitação ou apoio da Cotação) cujas cotações recebem o fornecedor. */
  requestPurchaseUuid: string;
  /** Fornecedores que já estão na cotação (não aparecem para escolher). */
  existingProviderUuids: string[];
}

export function AddQuotationProviderDialog({
  isOpen,
  onClose,
  requestPurchaseUuid,
  existingProviderUuids,
}: AddQuotationProviderDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationEntity;
  const queryClient = useQueryClient();
  const [providerUuid, setProviderUuid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) setProviderUuid(null);
  }, [isOpen]);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
    enabled: isOpen,
  });
  const providerOptions = (options?.providers ?? [])
    .filter((p) => !existingProviderUuids.includes(p.uuid))
    .map((p) => ({ label: p.name, value: p.uuid }));

  async function confirm() {
    if (!providerUuid) return;
    setBusy(true);
    try {
      await addPrototypeQuotationProvider(requestPurchaseUuid, providerUuid);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [queryKey.requestQuotations.requestQuotationsByPurchase, requestPurchaseUuid],
        }),
        queryClient.invalidateQueries({ queryKey: [queryKey.requestPurchases.requestPurchasesList] }),
        // Convidados e respondidas da Cotação (lista e detalhe).
        queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
      ]);
      toaster.success({ title: text.addProviderTitle, description: text.addProviderDone });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.addProviderTitle}
      size="md"
      footer={
        <Flex gap={3}>
          <Button title={text.finishCancel} variant="secondary" type="button" onClick={onClose} />
          <Button
            title={text.addProviderConfirm}
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={!providerUuid || busy}
          />
        </Flex>
      }
    >
      <Text fontSize="sm" color="fg.muted" mb={4}>
        {options && providerOptions.length === 0 ? text.addProviderNone : text.addProviderDescription}
      </Text>
      <Select
        name="prototype_add_provider"
        label={text.addProviderLabel}
        options={providerOptions}
        value={providerOptions.find((o) => o.value === providerUuid) ?? null}
        onChange={(option) => setProviderUuid(option?.value ?? null)}
        isRequired
      />
    </CustomDialog>
  );
}
