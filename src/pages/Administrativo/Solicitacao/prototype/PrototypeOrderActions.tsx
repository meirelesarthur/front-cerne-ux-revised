// src/pages/Administrativo/Solicitacao/prototype/PrototypeOrderActions.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (lote 4 — F4) — diálogos e ações de protótipo da Solicitação e da
// Ordem:
//   - `PrototypeReceiptDialog` "Registrar recebimento" (NF + quantidade por
//     item; padrão = saldo) e `PrototypeJustifyDialog` (cancelar saldo,
//     cancelar item, reabrir), usados pela tela da Ordem;
//   - `PrototypeOrderActions`, no rodapé da Solicitação: "Aceitar e cotar"
//     (decisão do dono de 02/12/2026: o MESMO pedido muda para a etapa Cotação;
//     ~~nascia a Cotação e a Solicitação terminava "Convertida em cotação"~~) e
//     "Reabrir". ~~"Gerar ordens de compra" (26/11)~~ saiu da Solicitação na Onda
//     4: as Ordens nascem da Cotação.
// As ações chamam rotas que só existem nos dados de demonstração
// (`prototypeActions.ts`) e recarregam a tela; cada uma vai para a linha do tempo.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { NumberInput } from '@/components/Form/NumberInput';
import { Textarea } from '@/components/Form/Textarea';
import { Badge } from '@/components/ui/Badge';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { queryKey } from '@/constants/query-key';
import { requestPurchaseStatus } from '@/constants/RequestPurchases/request-purchase-status';

import { AcceptAndQuoteDialog } from './AcceptAndQuoteDialog';
import { type PrototypeReceiptPayload, reopenPrototypeOrder } from './prototypeActions';
import type { PrototypePurchaseOrder } from './prototypeFields';

/** Recarrega a ordem depois de uma ação simulada. */
export function useRefreshPurchaseOrder(uuid: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: [queryKey.requestPurchases.requestPurchase, uuid] });
}

interface JustifyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  onConfirm: (justify: string) => Promise<unknown>;
}

/** Diálogo com justificativa obrigatória (cancelar saldo, cancelar item, reabrir). */
export function PrototypeJustifyDialog({ isOpen, onClose, title, description, onConfirm }: JustifyDialogProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.actions;
  const [justify, setJustify] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) setJustify('');
  }, [isOpen]);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm(justify.trim());
      toaster.success({ title, description: text.toastDone });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <Flex gap={3}>
          <Button title={text.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={text.confirm} type="button" onClick={confirm} loading={busy} disabled={!justify.trim() || busy} />
        </Flex>
      }
    >
      <Text fontSize="sm" color="fg.muted" mb={4}>
        {description}
      </Text>
      <Textarea
        name="prototype_justify"
        label={text.justification}
        placeholder={text.justificationPlaceholder}
        value={justify}
        onChange={(event) => setJustify(event.target.value)}
        rows={3}
        isRequired
      />
    </CustomDialog>
  );
}

/** Item que ainda tem saldo a receber (nome e saldo já calculados por quem chama). */
export interface PrototypeReceiptItem {
  uuid: string;
  name: string;
  balance: number;
  /** Onda 5 (02/12/2026): a Operação da linha, abaixo do nome. */
  detail?: string;
  /** Onda 5: etiqueta da linha (ex.: "Bonificação"); compra e bonificação são recebidas separadas. */
  tag?: string;
}

/** "Registrar recebimento": NF + quantidade por item (padrão = saldo). Desde 26/11 é ação da ORDEM. */
export function PrototypeReceiptDialog({
  isOpen,
  onClose,
  items,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  items: PrototypeReceiptItem[];
  onSubmit: (payload: PrototypeReceiptPayload) => Promise<unknown>;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.receipt;
  const pending = items.filter((item) => item.balance > 0);

  const [number, setNumber] = useState('');
  const [series, setSeries] = useState('1');
  const [issuedAt, setIssuedAt] = useState('');
  const [value, setValue] = useState<number | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number | null>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNumber('');
    setSeries('1');
    setIssuedAt(format(new Date(), 'yyyy-MM-dd'));
    setValue(null);
    setQuantities(Object.fromEntries(pending.map((item) => [item.uuid, item.balance])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const anyQuantity = Object.values(quantities).some((q) => (q ?? 0) > 0);

  async function confirm() {
    setBusy(true);
    try {
      await onSubmit({
        invoice: { number, series, issued_at: issuedAt, value: value ?? 0 },
        items: pending.map((item) => ({ item_uuid: item.uuid, quantity: quantities[item.uuid] ?? 0 })),
      });
      toaster.success({ title: text.toastTitle });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.dialogTitle}
      size="lg"
      footer={
        <Flex gap={3}>
          <Button title={text.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button
            title={text.confirm}
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={!number.trim() || !anyQuantity || busy}
          />
        </Flex>
      }
    >
      <Text fontSize="sm" color="fg.muted" mb={4}>
        {text.description}
      </Text>
      <SimpleGrid columns={{ base: 1, md: 4 }} gap={4} mb={5}>
        <Input name="nf_number" label={text.invoiceNumber} value={number} onChange={(e) => setNumber(e.target.value)} isRequired />
        <Input name="nf_series" label={text.series} value={series} onChange={(e) => setSeries(e.target.value)} />
        <Input name="nf_issued" label={text.issuedAt} type="date" value={issuedAt} onChange={(e) => setIssuedAt(e.target.value)} />
        <MaskedInput kind="currency" name="nf_value" label={text.value} value={value} onValueChange={setValue} min={0} />
      </SimpleGrid>
      <Text fontSize="sm" fontWeight="semibold" mb={2}>
        {text.items}
      </Text>
      <Flex direction="column" gap={2}>
        {pending.map((item) => {
          return (
            <Flex
              key={item.uuid}
              align="center"
              gap={3}
              px={3}
              py={2}
              borderWidth="1px"
              borderColor="semanticNeutral.200"
              borderRadius="lg"
            >
              <Box flex="1" minW={0}>
                <Flex gap={2} align="center" minW={0}>
                  <Text fontWeight="medium" lineClamp="1">
                    {item.name}
                  </Text>
                  {/* Onda 6: etiqueta (ex.: Bonificação) com variante própria do kit. */}
                  {item.tag && <Badge label={item.tag} variant="info" />}
                </Flex>
                <Text fontSize="sm" color="fg.muted">
                  {[item.detail, `${text.balance}: ${item.balance.toLocaleString('pt-BR')}`].filter(Boolean).join(' · ')}
                </Text>
              </Box>
              <Box w="140px">
                {/* Inteiro: digitar "200" dá 200 (com casas decimais a máscara enche da direita). */}
                <NumberInput
                  name={`receive_${item.uuid}`}
                  aria-label={text.items}
                  value={quantities[item.uuid] ?? null}
                  onValueChange={(q) =>
                    setQuantities((current) => ({ ...current, [item.uuid]: Math.min(q ?? 0, item.balance) }))
                  }
                  min={0}
                />
              </Box>
            </Flex>
          );
        })}
      </Flex>
    </CustomDialog>
  );
}

/** Situações em que o comprador ainda pode aceitar a Solicitação e cotar (pedido, cotação, analisar). */
const ACCEPTABLE_STATUS = new Set<number>([
  requestPurchaseStatus.solicitacao,
  requestPurchaseStatus.cotacaoEmAndamento,
  requestPurchaseStatus.analisarProcesso,
]);

/** Botões do rodapé da Solicitação (protótipo) e seus diálogos. */
export function PrototypeOrderActions({ data }: { data: PrototypePurchaseOrder }) {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const { can } = usePermissions();
  const refresh = useRefreshPurchaseOrder(data.uuid);
  const [open, setOpen] = useState<'reopen' | 'accept' | null>(null);

  // Onda 4: "Aceitar e cotar" para quem pode cotar. 02/12/2026 (objeto único): só enquanto o pedido está
  // na etapa Solicitação (~~enquanto não virou cotação~~ — ele muda de etapa, `nextStage`).
  const inRequestStage = (data.stage ?? 'solicitacao') === 'solicitacao';
  const canAccept = inRequestStage && ACCEPTABLE_STATUS.has(data.status) && can('request-quotation_create');

  // Reabrir só na etapa Solicitação (depois, o processo segue na Cotação e na Ordem).
  const canReopen =
    inRequestStage &&
    (data.status === requestPurchaseStatus.pedidoFinalizado ||
      data.status === requestPurchaseStatus.pedidoCancelado);

  return (
    <>
      {canReopen && <Button title={proto.actions.reopen} variant="outline" type="button" onClick={() => setOpen('reopen')} />}
      {canAccept && (
        <Button title={proto.quotationEntity.acceptButton} type="button" onClick={() => setOpen('accept')} />
      )}

      <AcceptAndQuoteDialog isOpen={open === 'accept'} onClose={() => setOpen(null)} data={data} />

      <PrototypeJustifyDialog
        isOpen={open === 'reopen'}
        onClose={() => setOpen(null)}
        title={proto.actions.reopenTitle}
        description={proto.actions.reopenDescription}
        onConfirm={async (justify) => {
          await reopenPrototypeOrder(data.uuid, justify);
          await refresh();
        }}
      />
    </>
  );
}
