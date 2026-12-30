// src/pages/Administrativo/Cotacoes/prototype/EditItemOperationDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — "Corrigir operação do item": com a cotação aberta, o comprador troca a
// operação de UM item antes de gerar a ordem. Vazio = "Mesma da solicitação". Item que um fornecedor já cotou com preço
// não passa de produto para serviço nem de compra para bonificação (nem o contrário): o campo avisa e não salva. Quando
// a troca deixa todos os itens com a mesma operação, ela passa para o topo da cotação (e quem aprova pode mudar).
// ~~A operação trocava no cabeçalho (02/12/2026)~~. Regras em `@/utils/quotationItemOperation.ts` (com teste), as
// mesmas dos dados de demonstração.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Select } from '@/components/Form/Select';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { itemOperationLock, topOperationAfter } from '@/utils/quotationItemOperation';

import { listOperationOptions, operationQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { useRefresh } from './QuotationApprovalPanel';
import { changeQuotationItemOperation, type QuotationEntity, type QuotationEntityItem } from './quotationEntity';

export function EditItemOperationDialog({
  quotation,
  item,
  onClose,
}: {
  quotation: QuotationEntity;
  /** Item em edição; `null` = fechado. */
  item: QuotationEntityItem | null;
  onClose: () => void;
}) {
  const { languageGB } = useLanguage();
  const flow = languageGB.requestPurchases.requestPurchase.form.prototype.quotationFlow;
  const text = flow.detail.editItemOperation;
  const refresh = useRefresh();
  const [operationUuid, setOperationUuid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: operations = [] } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
    enabled: !!item,
  });

  useEffect(() => {
    setOperationUuid(item?.operation?.uuid ?? null);
  }, [item]);

  const topUuid = quotation.operation?.uuid ?? null;
  const optionOf = (uuid: string | null) => operations.find((o) => o.uuid === uuid);
  const options = operations.map((o) => ({ label: o.name, value: o.uuid }));
  const lock = itemOperationLock(
    !!item?.priced,
    optionOf(item?.operation?.uuid ?? topUuid) ?? {},
    optionOf(operationUuid ?? topUuid) ?? {}
  );
  const nextTop = topOperationAfter(
    topUuid,
    quotation.items.map((row) => (row.uuid === item?.uuid ? operationUuid : (row.operation?.uuid ?? null)))
  );

  async function save() {
    if (!item || lock) return;
    setBusy(true);
    try {
      await changeQuotationItemOperation(quotation.uuid, item.uuid, operationUuid);
      await refresh();
      onClose();
      toaster.success({ title: text.success });
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={!!item}
      onClose={onClose}
      title={text.title}
      subtitle={item?.product ?? item?.description ?? ''}
      size="md"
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
          <Button
            title={text.confirm}
            action="save"
            type="button"
            onClick={save}
            loading={busy}
            disabled={busy || !!lock}
          />
        </ActionFooter>
      }
    >
      <Select
        name="quotation_item_operation"
        label={text.operation}
        placeholder={text.sameOperation}
        options={options}
        value={options.find((o) => o.value === operationUuid) ?? null}
        onChange={(option) => setOperationUuid(option?.value ?? null)}
        isDisabled={busy}
        error={lock ? (lock === 'priced' ? text.pricedLock : text.bonusLock) : undefined}
      />
      {!lock && nextTop && (
        <BlockNotice tone="info" reason={text.movesTop.replace('{operation}', optionOf(nextTop)?.name ?? '')} />
      )}
    </CustomDialog>
  );
}
