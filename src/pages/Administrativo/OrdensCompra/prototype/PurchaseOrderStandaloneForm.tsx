// src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderStandaloneForm.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (26/11/2026) — "Nova ordem de compra" AVULSA (sem Solicitação):
// fornecedor (um só), fazenda, Operação (obrigatória: as ativas de entrada do
// cadastro de Operações; no lugar da categoria e da marcação, reunião de
// 01/12/2026), previsão de entrega da ordem, os itens (descrição, quantidade inteira e
// valor unitário) e, opcionais, a ENTREGA (frete, local, transportadora,
// descarga) e o PAGAMENTO (condição, parcelas a partir do 1º vencimento,
// despesas de frete/seguro/outras). Regra em `standaloneOrder.ts` (com teste). Ao salvar, abre o
// detalhe da Ordem. Rota `/administrativo/ordens-de-compra/ordens/nova`.
// Onda 5 (02/12/2026): Operação por item (padrão = a da Ordem) e "Adicionar
// bonificação" (o mesmo produto em outra linha, com a operação de bonificação:
// fora do total financeiro e das parcelas); parcelas em TABELA editável com a
// conferência "soma × total" (`StandaloneInstallmentsTable`), no lugar da frase de prévia.
// Decisão do dono (02/12/2026): a avulsa acima da aprovação automática passa pela
// alçada (mesma regra da Cotação). Antes de salvar, o bloco "Caminho da ordem"
// diz, pelo TOTAL FINANCEIRO (sem a bonificação), se ela nasce ativa (Simples ou
// dentro da aprovação automática) ou "Aguardando aprovação" (alçada, faixa e
// aprovadores na fazenda); sem alçada para o tipo ou sem aprovador na fazenda,
// não cria. Sem ciência: a avulsa não tem cotação.
// Onda F1 da fila fiscal (02/12/2026, `FISCAL_PROTOTYPE`): o item da linha é buscado no catálogo e só traz os
// produtos que o Tipo da Operação da linha aceita (`OperationProductField`, com a mensagem de bloqueio C-16 e o
// atalho para a ficha do tipo); produto recusado impede o salvar, como no simulador.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { toaster } from '@/components/ui/toaster';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { columnsForm } from '@/constants/coluns-form';

import {
  listOperationOptions,
  operationQueryKey,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import {
  fiscalCatalogQueryKey,
  listPurchaseProducts,
} from '@/pages/Fiscal/prototype/fiscalCatalogService';
import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { ParameterNotice } from '../parametrizacoes/ApprovalRoundPanel';
import { bandLabel } from '../parametrizacoes/purchaseParametersService';

import {
  createStandaloneOrder,
  fetchStandaloneApprovalPreview,
  fetchStandaloneOrderOptions,
  PURCHASE_ORDER_ENTITY_PATH,
  purchaseOrderEntityPath,
  purchaseOrderEntityQueryKey,
  type StandaloneApprovalPreview,
} from './purchaseOrderEntity';
import {
  buildStandaloneOrderPayload,
  emptyStandaloneOrder,
  type GeneratesFinancial,
  isBonusItem,
  newStandaloneItem,
  STANDALONE_ORDER_STATUS,
  standaloneApprovalValue,
  type StandaloneOrderForm,
  type StandaloneOrderItemForm,
  type StandalonePaymentForm,
  standaloneInstallments,
  standaloneInstallmentsCheck,
  standaloneOrderBonusTotal,
  standaloneOrderTotal,
  validateStandaloneOrder,
} from './standaloneOrder';
import { notAcceptedProduct, OperationProductField } from './OperationProductField';
import { StandaloneInstallmentsTable } from './StandaloneInstallmentsTable';

/** Caminho bloqueado: sem alçada para o tipo ou sem aprovador da faixa que possa começar na fazenda. */
const isBlocked = (preview: StandaloneApprovalPreview | undefined) =>
  preview?.route === 'noRule' || preview?.route === 'noApprover';

/**
 * "Caminho da ordem" (decisão do dono de 02/12/2026): antes de salvar, pelo total financeiro sem a
 * bonificação, se a ordem nasce ativa ou vai para a alçada (mesma regra da Cotação), ou se não pode ser
 * criada. No perfil Completo, lembra que a avulsa não tem a ciência do encarregado.
 */
function StandaloneOrderPath({
  preview,
  blocked,
  pathText,
}: {
  preview: StandaloneApprovalPreview | undefined;
  blocked: boolean;
  pathText: string;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.purchaseOrder;
  return (
    <Box mt={8}>
      {/* 02/12 (alta fidelidade): "a avulsa não passa pela ciência" (perfil Completo) no hint do título. */}
      <RequestTabHeader
        title={text.pathTitle}
        hint={
          preview?.route === 'approval' && preview.profile === 'completo'
            ? text.pathNoScience
            : undefined
        }
      />
      {preview ? (
        <>
          <ParameterNotice tone={blocked ? 'warn' : 'ok'}>
            <Text fontSize="sm" mb={1}>
              {text.pathValue.replace('{value}', formatCurrencyBRL(preview.value))}
            </Text>
            <Text fontSize="sm" fontWeight="medium">
              {pathText}
            </Text>
          </ParameterNotice>
        </>
      ) : (
        <Text fontSize="sm" color="fg.muted">
          {text.pathPending}
        </Text>
      )}
    </Box>
  );
}

/** Mudar o nº de parcelas, o 1º vencimento, o intervalo ou as despesas gera as parcelas de novo. */
const INSTALLMENT_GENERATORS: (keyof StandalonePaymentForm)[] = [
  'installments',
  'first_due',
  'interval_days',
  'freight',
  'insurance',
  'other',
];

export default function PurchaseOrderStandaloneForm() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = proto.purchaseOrder;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<StandaloneOrderForm>(emptyStandaloneOrder);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
  });

  const providerOptions = (options?.providers ?? []).map((p) => ({ label: p.name, value: p.uuid }));
  const farmOptions = (options?.farms ?? []).map((f) => ({ label: f.description, value: f.uuid }));
  // Operação (Onda 2, 01/12): só as ativas cujo tipo é de entrada.
  const { data: operations } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
  });
  const operationOptions = (operations ?? []).map((o) => ({ label: o.name, value: o.uuid }));
  // Onda 5: o Tipo da operação diz se a linha gera financeiro (bonificação não gera).
  const generatesFinancial: GeneratesFinancial = (uuid) =>
    (operations ?? []).find((o) => o.uuid === uuid)?.generates_financial !== false;
  // "Adicionar bonificação" já vem com a primeira operação que não gera financeiro.
  const bonusOperation =
    (operations ?? []).find((o) => o.generates_financial === false)?.uuid ?? null;

  // Onda F1 da fila fiscal (`FISCAL_PROTOTYPE`): o item da linha sai do catálogo, filtrado pelo tipo de produto
  // que o Tipo da Operação da linha aceita (ESP-08, aceite 11); sem a flag, texto livre como antes.
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: [fiscalCatalogQueryKey.purchaseProducts],
    queryFn: listPurchaseProducts,
    enabled: FISCAL_PROTOTYPE,
  });
  const lineOperation = (item: StandaloneOrderItemForm) =>
    (operations ?? []).find((o) => o.uuid === (item.operation_uuid ?? form.operation_uuid)) ?? null;
  const productRefused =
    FISCAL_PROTOTYPE &&
    form.items.some(
      (item) => !!notAcceptedProduct(products ?? [], lineOperation(item), item.description)
    );

  const freightOptions = [
    { label: proto.delivery.cif, value: 'CIF' },
    { label: proto.delivery.fob, value: 'FOB' },
  ];

  const error = validateStandaloneOrder(form, generatesFinancial);
  const installments = standaloneInstallments(form, generatesFinancial);
  const installmentsCheck = standaloneInstallmentsCheck(form, generatesFinancial);
  const bonusTotal = standaloneOrderBonusTotal(form, generatesFinancial);

  // 02/12/2026 (decisão do dono): o caminho pelo total financeiro, a fazenda e o tipo da operação — a
  // mesma decisão que o servidor aplica ao criar (`finishDecision`, como na Cotação).
  const approvalValue = standaloneApprovalValue(form, generatesFinancial);
  const previewReady = !!form.farm_uuid && !!form.operation_uuid && approvalValue > 0;
  const { data: preview } = useQuery({
    queryKey: [
      ...purchaseOrderEntityQueryKey.list,
      'approval-preview',
      form.farm_uuid,
      form.operation_uuid,
      approvalValue,
    ],
    queryFn: () =>
      fetchStandaloneApprovalPreview({
        value: approvalValue,
        operation_uuid: form.operation_uuid as string,
        farm_uuid: form.farm_uuid as string,
      }),
    enabled: previewReady,
    placeholderData: keepPreviousData,
  });
  const shownPreview = previewReady ? preview : undefined;
  const blocked = isBlocked(shownPreview);
  const farmName = farmOptions.find((o) => o.value === form.farm_uuid)?.label ?? '—';
  const bandTemplates = { ...proto.parameters, any: proto.parameters.anyValue };
  const pathText = shownPreview
    ? text.pathRoutes[shownPreview.route]
        .replace('{limit}', formatCurrencyBRL(shownPreview.auto.value ?? 0))
        .replace('{used}', formatCurrencyBRL(shownPreview.auto.used))
        .replace('{type}', shownPreview.operation_type?.name ?? '—')
        .replace(
          '{band}',
          shownPreview.band ? bandLabel(shownPreview.band, bandTemplates, formatCurrencyBRL) : '—'
        )
        .replace('{required}', String(shownPreview.required))
        .replace('{names}', shownPreview.approvers.map((p) => p.name).join(', ') || '—')
        .replace('{farm}', farmName)
    : '';
  const set = (patch: Partial<StandaloneOrderForm>) =>
    setForm((current) => ({ ...current, ...patch }));
  const setDelivery = (patch: Partial<StandaloneOrderForm['delivery']>) =>
    setForm((current) => ({ ...current, delivery: { ...current.delivery, ...patch } }));
  const setPayment = (patch: Partial<StandaloneOrderForm['payment']>) =>
    setForm((current) => {
      const regenerate = INSTALLMENT_GENERATORS.some((key) => key in patch);
      return {
        ...current,
        payment: { ...current.payment, ...patch, ...(regenerate ? { rows: null } : {}) },
      };
    });
  // Bonificação do mesmo produto: nova linha com a descrição da última linha preenchida.
  const addBonus = () => {
    const last = [...form.items].reverse().find((item) => item.description.trim());
    set({
      items: [
        ...form.items,
        newStandaloneItem({ description: last?.description ?? '', operation_uuid: bonusOperation }),
      ],
    });
  };
  const setItem = (key: string, patch: Partial<StandaloneOrderItemForm>) =>
    setForm((current) => ({
      ...current,
      items: current.items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    }));

  async function save() {
    setTried(true);
    // Produto que a Operação da linha não aceita: a linha já mostra o motivo (C-16); não grava.
    if (error || blocked || productRefused) return;
    setBusy(true);
    try {
      const created = await createStandaloneOrder(
        buildStandaloneOrderPayload(form, generatesFinancial)
      );
      await queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list });
      toaster.success({
        title:
          created.status === STANDALONE_ORDER_STATUS.awaitingApproval
            ? text.createdForApproval
                .replace('{code}', created.code)
                .replace('{required}', String(created.approval?.required ?? 0))
            : text.created.replace('{code}', created.code),
      });
      navigate(purchaseOrderEntityPath(created.uuid));
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (field: 'provider' | 'farm' | 'operation') =>
    tried && error === field ? text.errors[field] : undefined;

  return (
    <FormContainer
      title={text.newTitle}
      subtitle={text.newSubtitle}
      footer={
        <>
          {tried && error && !['provider', 'farm', 'operation'].includes(error) && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {text.errors[error]}
            </Text>
          )}
          <Button
            title={text.cancel}
            variant="secondary"
            type="button"
            onClick={() => navigate(PURCHASE_ORDER_ENTITY_PATH)}
          />
          {/* 02/12/2026: acima da aprovação automática, o botão já diz que vai para a aprovação; sem
              alçada ou sem aprovador na fazenda, não cria (o bloco "Caminho da ordem" explica). */}
          <Button
            title={shownPreview?.route === 'approval' ? text.createForApproval : text.create}
            type="button"
            onClick={save}
            loading={busy}
            disabled={busy || blocked}
          />
        </>
      }
    >
      <RequestTabHeader title={text.generalTitle} />
      <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
        <Select
          name="provider"
          label={text.provider}
          options={providerOptions}
          value={providerOptions.find((o) => o.value === form.provider_uuid) ?? null}
          onChange={(option) => set({ provider_uuid: option?.value ?? null })}
          error={fieldError('provider')}
          isRequired
        />
        <Select
          name="farm"
          label={text.farm}
          options={farmOptions}
          value={farmOptions.find((o) => o.value === form.farm_uuid) ?? null}
          onChange={(option) => set({ farm_uuid: option?.value ?? null })}
          error={fieldError('farm')}
          isRequired
        />
        <Input
          label={text.forecast}
          type="date"
          value={form.delivery_forecast}
          onChange={(event) => set({ delivery_forecast: event.target.value })}
          tooltip={text.forecastHint}
        />
        <Select
          name="operation"
          label={text.operation}
          options={operationOptions}
          value={operationOptions.find((o) => o.value === form.operation_uuid) ?? null}
          onChange={(option) => set({ operation_uuid: option?.value ?? null })}
          error={fieldError('operation')}
          isRequired
        />
      </SimpleGrid>

      <Box mt={8}>
        <RequestTabHeader title={text.itemsTitle} count={form.items.length} />
        <RepeaterList
          count={form.items.length}
          rowKey={(index) => form.items[index].key}
          onAdd={() => set({ items: [...form.items, newStandaloneItem()] })}
          onRemove={(index) => set({ items: form.items.filter((_, i) => i !== index) })}
          addLabel={text.addItem}
          removeLabel={text.removeItem}
          align="start"
          renderRow={(index) => {
            const item = form.items[index];
            const bonus = isBonusItem(form, item, generatesFinancial);
            return (
              <Box w="full">
                <SimpleGrid columns={{ base: 1, md: 4 }} gap={4} w="full" gridAutoFlow="row dense">
                  {FISCAL_PROTOTYPE ? (
                    <OperationProductField
                      name={`item_description_${item.key}`}
                      label={text.item}
                      value={item.description}
                      onChange={(productName) => setItem(item.key, { description: productName })}
                      operation={lineOperation(item)}
                      products={products ?? []}
                      loading={productsLoading}
                      isRequired
                    />
                  ) : (
                    <Input
                      name={`item_description_${item.key}`}
                      label={text.item}
                      value={item.description}
                      onChange={(event) => setItem(item.key, { description: event.target.value })}
                      isRequired
                    />
                  )}
                  <NumberInput
                    name={`item_quantity_${item.key}`}
                    label={text.quantity}
                    value={item.quantity}
                    onValueChange={(q) => setItem(item.key, { quantity: q })}
                    min={0}
                  />
                  <MaskedInput
                    kind="currency"
                    name={`item_price_${item.key}`}
                    label={text.unitPrice}
                    value={item.unit_price}
                    onValueChange={(v) => setItem(item.key, { unit_price: v })}
                    min={0}
                  />
                  {/* Onda 5: Operação da linha; vazio = a mesma da ordem. */}
                  <Select
                    name={`item_operation_${item.key}`}
                    label={text.itemOperation}
                    placeholder={text.itemOperationSame}
                    options={operationOptions}
                    value={operationOptions.find((o) => o.value === item.operation_uuid) ?? null}
                    onChange={(option) =>
                      setItem(item.key, { operation_uuid: option?.value ?? null })
                    }
                  />
                </SimpleGrid>
                {/* 02/12 (alta fidelidade): a regra da bonificação no hint ao lado da etiqueta. */}
                {bonus && (
                  <Flex gap={2} align="center" mt={2} wrap="wrap">
                    <Badge label={text.bonusTag} variant="info" />
                    <HintIcon label={text.bonusHint} />
                  </Flex>
                )}
              </Box>
            );
          }}
        />
        <Flex justify="space-between" align="center" mt={4} gap={4} wrap="wrap">
          <Button
            title={text.addBonus}
            variant="outline"
            size="sm"
            type="button"
            onClick={addBonus}
            disabled={!bonusOperation}
          />
          <Flex direction="column" align="flex-end">
            <Text fontWeight="semibold">
              {text.financialTotal}:{' '}
              {formatCurrencyBRL(standaloneOrderTotal(form, generatesFinancial))}
            </Text>
            {bonusTotal > 0 && (
              <Text fontSize="sm" color="fg.muted">
                {text.bonusTotal}: {formatCurrencyBRL(bonusTotal)}
              </Text>
            )}
          </Flex>
        </Flex>
      </Box>

      {/* Decisão do dono (02/12/2026): o caminho da ordem antes de salvar. */}
      <StandaloneOrderPath preview={shownPreview} blocked={blocked} pathText={pathText} />

      {/* Entrega combinada com o fornecedor (opcional: vai se tiver o local). */}
      <Box mt={8}>
        <RequestTabHeader title={proto.delivery.tab} hint={text.deliveryHint} />
        <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
          <Select
            name="freight_type"
            label={proto.delivery.freightType}
            options={freightOptions}
            value={freightOptions.find((o) => o.value === form.delivery.freight_type) ?? null}
            onChange={(option) =>
              setDelivery({ freight_type: (option?.value as 'CIF' | 'FOB') ?? 'CIF' })
            }
            noClearable
          />
          <Input
            name="delivery_place"
            label={proto.delivery.place}
            value={form.delivery.place}
            onChange={(event) => setDelivery({ place: event.target.value })}
          />
          <Input
            name="delivery_carrier"
            label={proto.delivery.carrier}
            value={form.delivery.carrier}
            onChange={(event) => setDelivery({ carrier: event.target.value })}
          />
          <Input
            name="delivery_note"
            label={proto.delivery.note}
            value={form.delivery.note}
            onChange={(event) => setDelivery({ note: event.target.value })}
          />
        </SimpleGrid>
        <Box mt={4}>
          <ToggleRow
            label={proto.delivery.unloading}
            checked={form.delivery.needs_unloading}
            onChange={(value) => setDelivery({ needs_unloading: value })}
          />
        </Box>
      </Box>

      {/* Pagamento (opcional: vai se tiver a condição); parcelas iguais sobre itens + despesas. */}
      <Box mt={8}>
        <RequestTabHeader title={proto.payment.tab} hint={text.paymentHint} />
        <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
          <Input
            name="payment_condition"
            label={proto.payment.condition}
            value={form.payment.condition}
            onChange={(event) => setPayment({ condition: event.target.value })}
          />
          <NumberInput
            name="payment_installments"
            label={text.installmentsCount}
            value={form.payment.installments}
            onValueChange={(v) => setPayment({ installments: v })}
            min={1}
          />
          <Input
            name="payment_first_due"
            label={text.firstDue}
            type="date"
            value={form.payment.first_due}
            onChange={(event) => setPayment({ first_due: event.target.value })}
          />
          <NumberInput
            name="payment_interval"
            label={text.intervalDays}
            value={form.payment.interval_days}
            onValueChange={(v) => setPayment({ interval_days: v })}
            min={0}
          />
          <MaskedInput
            kind="currency"
            name="payment_freight"
            label={proto.payment.freight}
            value={form.payment.freight}
            onValueChange={(v) => setPayment({ freight: v })}
            min={0}
          />
          <MaskedInput
            kind="currency"
            name="payment_insurance"
            label={proto.payment.insurance}
            value={form.payment.insurance}
            onValueChange={(v) => setPayment({ insurance: v })}
            min={0}
          />
          <MaskedInput
            kind="currency"
            name="payment_other"
            label={proto.payment.other}
            value={form.payment.other}
            onValueChange={(v) => setPayment({ other: v })}
            min={0}
          />
        </SimpleGrid>
        {/* Onda 5: parcelas em tabela (vencimento e valor editáveis), com a conferência × total. */}
        {form.payment.condition.trim() && (
          <StandaloneInstallmentsTable
            rows={installments}
            edited={!!form.payment.rows}
            check={installmentsCheck}
            onChange={(rows) =>
              setForm((current) => ({ ...current, payment: { ...current.payment, rows } }))
            }
            onRecalculate={() =>
              setForm((current) => ({ ...current, payment: { ...current.payment, rows: null } }))
            }
          />
        )}
      </Box>
    </FormContainer>
  );
}
