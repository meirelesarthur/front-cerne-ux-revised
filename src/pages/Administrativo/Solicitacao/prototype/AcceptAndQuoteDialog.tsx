// src/pages/Administrativo/Solicitacao/prototype/AcceptAndQuoteDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — "Aceitar e cotar":
// o comprador aceita a Solicitação e escolhe os fornecedores. Decisão do dono
// (02/12/2026, objeto único): o MESMO pedido muda para a etapa Cotação, com o
// mesmo código (sai da lista de Solicitações e aparece em Cotações); a Operação
// vem da Solicitação e pode ser trocada aqui. ~~Nascia a Cotação COT-xxxx e a
// Solicitação terminava "Convertida em cotação"~~. Substitui o "Gerar ordens de
// compra" da Solicitação (26/11): as Ordens nascem da Cotação.
// Perfil Simples (premissa da pendência 1): a Cotação é automática — um
// fornecedor só, sem link e sem mínimo, com o valor da Solicitação — e o pedido
// já anda para a Ordem. Rota simulada `/request-purchases/{uuid}/prototype/accept-and-quote`.
// Decisão do dono (08/12/2026): no Simples, o fornecedor vem do FORNECEDOR PADRÃO do
// produto; com um fornecedor e poucos itens continua este diálogo pequeno, e a partir
// de 8 itens ou de 2 grupos de fornecedor abre o painel `AcceptBySupplierPanel`
// (a escolha fica em `PrototypeOrderActions`, pela regra `acceptLayout`).
// Decisão do dono (08/12/2026): antes de aceitar, a pergunta "Tem certeza que deseja…?" (confirmação simples do
// kit, `ProportionalConfirmDialog`), com o código, a quantidade de fornecedores ou, no Simples, o fornecedor.
// 29/12/2026 (front oficial): a Operação é a da Solicitação, só para leitura (~~podia ser trocada aqui~~); o prazo de
// resposta é obrigatório; no Simples, preço por item (~~o valor da Solicitação sem conferir~~) e forma de pagamento.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DateInput } from '@/components/DateInput';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { Select } from '@/components/Form/Select';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { Checkbox } from '@/components/ui/checkbox';
import { HintIcon } from '@/components/ui/HintIcon';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import {
  acceptGroupsPayload,
  assignAll,
  groupBySupplier,
  initialPrices,
  missingPriceItems,
  pricedItems,
  type SupplierPrices,
} from '@/utils/supplierGroups';

import { queryKey } from '@/constants/query-key';
import { requestQuotationPaymentMethodOptions } from '@/constants/RequestQuotations/options/request-quotation-payment-method-options';

import { listRequestQuotationsByPurchase } from '@/services/v2/RequestQuotations/request-quotation-service';

import { acceptAndQuote, quotationEntityQueryKey } from '../../Cotacoes/prototype/quotationEntity';
import {
  fetchStandaloneOrderOptions,
  purchaseOrderEntityQueryKey,
} from '../../OrdensCompra/prototype/purchaseOrderEntity';
import { stagePath } from '../../OrdensCompra/prototype/purchaseStage';

import { groupableItemsOf } from './AcceptBySupplierPanel';
import { type PrototypePurchaseOrder, prototypeItemsOf } from './prototypeFields';
import { useStageName } from './StageNotice';

interface AcceptAndQuoteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  data: PrototypePurchaseOrder;
}

export function AcceptAndQuoteDialog({ isOpen, onClose, data }: AcceptAndQuoteDialogProps) {
  const { languageGB } = useLanguage();
  const prototype = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = prototype.quotationEntity;
  const simpleText = prototype.quotationFlow.simple;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const stageName = useStageName();
  const simple = (data.flow_profile ?? 'padrao') === 'simples';

  const [providers, setProviders] = useState<string[]>([]);
  const items = useMemo(() => groupableItemsOf(data), [data]);
  const [prices, setPrices] = useState<SupplierPrices>({});
  const [payment, setPayment] = useState<number | null>(null);
  const [deadline, setDeadline] = useState<string | null>(null);
  const operation = data.operation?.uuid ?? null;
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
    enabled: isOpen,
  });
  // Fornecedores que já estavam na aba de cotações da Solicitação vêm marcados.
  const { data: existing } = useQuery({
    queryKey: [queryKey.requestQuotations.requestQuotationsByPurchase, data.uuid],
    queryFn: async () => (await listRequestQuotationsByPurchase(data.uuid)).data ?? [],
    enabled: isOpen,
  });

  useEffect(() => {
    if (!isOpen) return;
    const already = (existing ?? []).map((q) => q.provider?.uuid).filter(Boolean) as string[];
    // 08/12/2026 (perfil Simples): sem cotação anterior, vem o fornecedor padrão do produto (ficha, D-50).
    const standard = prototypeItemsOf(data)
      .map((item) => item.default_provider?.uuid)
      .find(Boolean);
    setProviders(
      simple ? (already.length ? already.slice(0, 1) : standard ? [standard] : []) : already
    );
    setPrices(initialPrices(items));
    setPayment(null);
    setDeadline(null);
    setTried(false);
  }, [isOpen, existing, simple]);

  const providerOptions = (options?.providers ?? []).map((p) => ({ label: p.name, value: p.uuid }));
  const paymentOptions = requestQuotationPaymentMethodOptions.options(languageGB);
  const errorTexts = {
    operation: text.acceptErrors.operation,
    suppliers: text.acceptErrors.suppliers,
    deadline: prototype.quotationFlow.requote.errors.deadline,
    price: simpleText.itemsWithoutPrice,
  };
  const error: keyof typeof errorTexts | null = !operation
    ? 'operation'
    : !simple && !deadline
      ? 'deadline'
      : providers.length === 0
        ? 'suppliers'
        : simple && missingPriceItems(items, prices).length > 0
          ? 'price'
          : null;

  // 1º clique: valida e pergunta. A pergunta confirmada é que aceita.
  function confirm() {
    setTried(true);
    if (error || !operation) return;
    setAsking(true);
  }

  const supplierName = providerOptions.find((o) => o.value === providers[0])?.label ?? '';
  const askText = (simple ? text.acceptAskSimple : text.acceptAsk)
    .replace('{code}', data.code ?? '')
    .replace('{count}', String(providers.length))
    .replace('{supplier}', supplierName);

  async function accept() {
    if (error || !operation) return;
    setBusy(true);
    try {
      const moved = await acceptAndQuote(data.uuid, {
        provider_uuids: providers,
        operation_uuid: operation,
        deadline: simple ? null : deadline,
        // Um fornecedor só: um grupo com todos os itens e o preço de cada um.
        ...(simple
          ? {
              groups: acceptGroupsPayload(
                groupBySupplier(items, assignAll(items, providers[0]), data.code ?? ''),
                prices
              ),
              ...(payment !== null ? { payment_method: payment } : {}),
            }
          : {}),
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [queryKey.requestPurchases.requestPurchase, data.uuid],
        }),
        queryClient.invalidateQueries({
          queryKey: [queryKey.requestPurchases.requestPurchasesList],
        }),
        // As respostas mudam (fornecedores escolhidos; no Simples, a resposta automática).
        queryClient.invalidateQueries({
          queryKey: [queryKey.requestQuotations.requestQuotationsByPurchase, data.uuid],
        }),
        queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
        queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
      ]);
      setAsking(false);
      onClose();
      // 02/12/2026 (objeto único): o mesmo pedido, agora na Cotação (no Simples, já na Ordem): abre a tela
      // da etapa atual, com o mesmo uuid.
      if (moved?.stage && moved.stage !== 'solicitacao') {
        toaster.success({
          title: text.acceptDone
            .replace('{code}', moved.code)
            .replace('{stage}', stageName(moved.stage)),
        });
        navigate(stagePath(moved.stage, moved.uuid));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ProportionalConfirmDialog
        isOpen={isOpen && asking}
        onClose={() => setAsking(false)}
        onConfirm={accept}
        action="accept_quote"
        title={text.acceptAskTitle}
        description={askText}
        confirmLabel={text.acceptAskYes}
        loading={busy}
      />
      <CustomDialog
        isOpen={isOpen}
        onClose={onClose}
        title={text.acceptTitle}
        size={simple ? 'form' : 'md'}
        scrollableBody
        footer={
          <ActionFooter
            info={
              tried && error ? (
                <Text fontSize="sm" color="fg.error">
                  {errorTexts[error]}
                </Text>
              ) : null
            }
          >
            <Button
              title={text.finishCancel}
              action="cancel"
              variant="secondary"
              type="button"
              onClick={onClose}
            />
            <Button
              title={text.acceptConfirm}
              action="accept-quote"
              type="button"
              onClick={confirm}
              loading={busy}
              disabled={busy}
            />
          </ActionFooter>
        }
      >
        <Text fontSize="sm" color="fg.muted" mb={4}>
          {simple ? text.acceptSimple : text.acceptDescription}
        </Text>
        <Flex direction="column" gap={4}>
          <InputReadOnly
            label={text.operation}
            value={data.operation?.name ?? '—'}
            error={tried && error === 'operation' ? errorTexts.operation : undefined}
          />
          {simple ? (
            <>
              <Select
                name="accept_provider"
                label={text.finishSupplier}
                options={providerOptions}
                value={providerOptions.find((o) => o.value === providers[0]) ?? null}
                onChange={(option) => setProviders(option ? [option.value] : [])}
                error={tried && error === 'suppliers' ? errorTexts.suppliers : undefined}
                isRequired
              />
              <Select
                name="accept_payment"
                label={simpleText.paymentMethod}
                options={paymentOptions}
                value={paymentOptions.find((o) => o.value === payment) ?? null}
                onChange={(option) => setPayment(option?.value ?? null)}
              />
              <SimpleTable
                ariaLabel={text.itemsTitle}
                columns={[
                  { key: 'item', header: text.item },
                  { key: 'quantity', header: text.quantity, align: 'right' },
                  { key: 'price', header: simpleText.unitPrice },
                  { key: 'total', header: text.acceptGroups.total, align: 'right' },
                ]}
                rows={pricedItems(items, prices).map((item) => ({
                  key: item.uuid,
                  cells: {
                    item: item.name,
                    quantity: item.quantity.toLocaleString('pt-BR', { maximumFractionDigits: 3 }),
                    price: (
                      <Box w="150px">
                        <MoneyInput
                          name={`accept_price_${item.uuid}`}
                          aria-label={`${simpleText.unitPrice}: ${item.name}`}
                          value={prices[item.uuid] ?? null}
                          onValueChange={(value) =>
                            setPrices((current) => ({ ...current, [item.uuid]: value }))
                          }
                          error={
                            tried && !((prices[item.uuid] ?? 0) > 0) ? simpleText.noPrice : undefined
                          }
                          disabled={busy}
                        />
                      </Box>
                    ),
                    total: formatCurrencyBRL(item.amount),
                  },
                }))}
              />
            </>
          ) : (
            <>
              <DateInput
                label={text.deadline}
                value={deadline}
                onChange={setDeadline}
                minDate={new Date()}
                isRequired
                disablePortal
                error={tried && !deadline ? errorTexts.deadline : undefined}
              />
              <Box>
                {/* 02/12 (alta fidelidade): a explicação vai no hint do rótulo. */}
                <Flex align="center" gap={1} mb={2}>
                  <Text fontSize="sm" fontWeight="semibold">
                    {text.suppliers}
                  </Text>
                  <HintIcon label={text.suppliersHint} />
                </Flex>
                <Flex direction="column" gap={2}>
                  {providerOptions.map((option) => (
                    <Checkbox
                      key={option.value}
                      checked={providers.includes(option.value)}
                      onCheckedChange={() =>
                        setProviders((current) =>
                          current.includes(option.value)
                            ? current.filter((uuid) => uuid !== option.value)
                            : [...current, option.value]
                        )
                      }
                    >
                      {option.label}
                    </Checkbox>
                  ))}
                </Flex>
              </Box>
            </>
          )}
        </Flex>
      </CustomDialog>
    </>
  );
}
