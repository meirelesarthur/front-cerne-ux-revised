// src/pages/Administrativo/Solicitacao/prototype/DuplicateOrderDialog.tsx
// -----------------------------------------------------------------------------
// Diálogo "Duplicar solicitação" (29/12/2026, front oficial): lista os itens
// (todos marcados) e, ao confirmar, abre a Nova Solicitação já preenchida
// (`buildDuplicateState`, com teste). Não grava nada: a nova nasce no "Salvar" do
// formulário. Na lista a linha não traz os itens: o diálogo busca o detalhe (mesma
// chave do formulário).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Flex, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { Checkbox } from '@/components/ui/checkbox';

import { useLanguage } from '@/hooks/useLanguage';

import { queryKey } from '@/constants/query-key';

import { getRequestPurchase } from '@/services/v2/RequestPurchases/request-purchase-service';

import type { RequestPurchaseData } from '@/@types/v2/RequestPurchases';

import { buildDuplicateState, duplicableItems } from './duplicateOrder';

interface DuplicateOrderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Solicitação de origem. */
  uuid: string | null;
  /** Detalhe já carregado (formulário); ausente na lista, o diálogo busca. */
  data?: RequestPurchaseData | null;
}

export function DuplicateOrderDialog({ isOpen, onClose, uuid, data }: DuplicateOrderDialogProps) {
  const { languageGB, languageInUse } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.requestFlow.duplicate;
  const numberLocale = languageInUse === 'US' ? 'en-US' : languageInUse === 'ES' ? 'es-ES' : 'pt-BR';
  const navigate = useNavigate();

  const detailQuery = useQuery({
    queryKey: [queryKey.requestPurchases.requestPurchase, uuid],
    queryFn: async () => (await getRequestPurchase(uuid as string)).data,
    enabled: isOpen && !!uuid && !data,
    refetchOnWindowFocus: false,
  });
  const source = data ?? detailQuery.data ?? null;
  const items = useMemo(() => (source ? duplicableItems(source) : []), [source]);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) setSelected(items.map((item) => item.uuid));
  }, [isOpen, items]);

  function toggle(itemUuid: string) {
    setSelected((current) =>
      current.includes(itemUuid) ? current.filter((id) => id !== itemUuid) : [...current, itemUuid]
    );
  }

  function confirm() {
    if (!source) return;
    const state = buildDuplicateState(source, selected, format(new Date(), 'yyyy-MM-dd'));
    onClose();
    navigate('/administrativo/solicitacao/novo', { state });
  }

  const isLoading = !source && detailQuery.isPending && detailQuery.fetchStatus !== 'idle';

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.title}
      subtitle={source?.code ? text.subtitle.replace('{code}', source.code) : undefined}
      size="md"
      scrollableBody
      footer={
        <ActionFooter>
          <Button title={text.cancel} action="cancel" variant="secondary" type="button" onClick={onClose} />
          <Button
            title={text.confirm}
            action="duplicate"
            type="button"
            onClick={confirm}
            disabled={!source || selected.length === 0}
          />
        </ActionFooter>
      }
    >
      <Text fontSize="sm" color="fg.muted" mb={4}>
        {text.description}
      </Text>
      {isLoading ? (
        <Stack gap={2}>
          <Skeleton height="48px" />
          <Skeleton height="48px" />
        </Stack>
      ) : detailQuery.isError && !source ? (
        <BlockNotice
          reason={text.loadError}
          action={{ label: languageGB.defaltStrings.tryAgain, onClick: () => void detailQuery.refetch() }}
          mt={0}
        />
      ) : items.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          {text.empty}
        </Text>
      ) : (
        <>
          <Text fontSize="sm" fontWeight="semibold" mb={2} color="strongText">
            {text.items}
          </Text>
          <Flex direction="column" gap={2} role="group" aria-label={text.items}>
            {items.map((item) => (
              // A linha inteira é o rótulo da caixinha: clicar em qualquer ponto marca ou desmarca.
              <Checkbox
                key={item.uuid}
                checked={selected.includes(item.uuid)}
                onCheckedChange={() => toggle(item.uuid)}
                alignItems="center"
                gap={3}
                px={3}
                py={2}
                w="100%"
                cursor="pointer"
                borderWidth="1px"
                borderColor="semanticNeutral.200"
                borderRadius="lg"
                css={{ '& [data-part="label"]': { flex: 1, minWidth: 0 } }}
              >
                <Flex align="center" justify="space-between" gap={3}>
                  <Text fontWeight="medium" lineClamp="1" color="strongText" minW={0}>
                    {item.product?.description ?? item.description ?? '—'}
                  </Text>
                  {item.quantity !== null && item.quantity !== undefined && (
                    <Text fontSize="sm" color="fg.muted" flexShrink={0} whiteSpace="nowrap">
                      {text.quantity} {item.quantity.toLocaleString(numberLocale)}
                    </Text>
                  )}
                </Flex>
              </Checkbox>
            ))}
          </Flex>
        </>
      )}
    </CustomDialog>
  );
}
