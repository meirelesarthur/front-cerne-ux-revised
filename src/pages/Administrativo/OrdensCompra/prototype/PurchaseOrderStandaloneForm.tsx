// src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderStandaloneForm.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (26/11/2026) — "Nova ordem avulsa" (sem Solicitação): fornecedor (um
// só), Operação (obrigatória: as ativas de entrada do cadastro de Operações),
// previsão de entrega da ordem, os itens e, opcionais, a ENTREGA (frete, destino,
// transportadora, descarga) e as despesas. Regra em `standaloneOrder.ts` (com
// teste). Ao salvar, abre o detalhe da Ordem. Rota
// `/administrativo/ordens-de-compra/ordens/nova`.
// Onda 5 (02/12/2026): Operação por item (padrão = a da Ordem) e "Adicionar
// bonificação" (o mesmo produto em outra linha, com a operação de bonificação:
// fora do total financeiro e das parcelas).
// Decisão do dono (02/12/2026): a avulsa acima da aprovação automática passa pela
// alçada (mesma regra da Cotação). O bloco "Caminho da ordem" (`StandaloneOrderPath`)
// diz, pelo TOTAL FINANCEIRO (sem a bonificação), se ela nasce ativa ou
// "Aguardando aprovação"; sem alçada para o tipo, sem aprovador na fazenda ou
// acima da maior alçada, não cria. Sem ciência: a avulsa não tem cotação.
// Onda F1 da fila fiscal (02/12/2026, `FISCAL_PROTOTYPE`): o item da linha é buscado no catálogo e só traz os
// produtos que o Tipo da Operação da linha aceita (`OperationProductField`, com a mensagem de bloqueio C-16 e o
// atalho para a ficha do tipo); produto recusado impede o salvar, como no simulador.
// 29/12/2026 (front oficial):
//   - ~~campo Fazenda~~: vale a fazenda ativa; entra a Safra (opcional, as ativas na data da compra);
//   - a previsão nasce hoje; data passada só avisa;
//   - FORMA DE PAGAMENTO do cadastro (~~condição em texto~~) e o editor de parcelas (`OrderInstallmentsEditor`,
//     ~~`StandaloneInstallmentsTable`~~): com valor a pagar, a soma tem de fechar com o total;
//   - TOTAL A PAGAR com IBS e CBS estimados (`OrderTaxesPreview`);
//   - produto + serviço viram duas ordens (`StandaloneSplitNotice`);
//   - "Criar ordem" só habilita com tudo preenchido.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { DateInput } from '@/components/DateInput';
import { Field } from '@/components/Form/Field';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { HintIcon } from '@/components/ui/HintIcon';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { columnsForm } from '@/constants/coluns-form';
import { requestQuotationPaymentMethodOptions } from '@/constants/RequestQuotations/options/request-quotation-payment-method-options';

import { listOperationOptions, operationQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';
import { fiscalCatalogQueryKey, listPurchaseProducts } from '@/pages/Fiscal/prototype/fiscalCatalogService';

import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { isBlockedRoute } from '../parametrizacoes/purchaseParameters';

import { notAcceptedProduct, OperationProductField } from './OperationProductField';
import {
  followTopPaymentMethod,
  type InstallmentRow,
  installmentsProblem,
  installmentsProblemText,
  payableInstallments,
  visibleInstallmentErrors,
} from './orderInstallments';
import { OrderInstallmentsEditor } from './OrderInstallmentsEditor';
import { OrderTaxesPreview } from './OrderTaxes';
import { harvestsForDate } from './purchaseHarvest';
import {
  createStandaloneOrder,
  fetchStandaloneApprovalPreview,
  fetchStandaloneOrderOptions,
  fetchStandaloneOrderPreview,
  PURCHASE_ORDER_ENTITY_PATH,
  purchaseOrderEntityPath,
  purchaseOrderEntityQueryKey,
} from './purchaseOrderEntity';
import {
  buildStandaloneOrderPayload,
  completeStandaloneItems,
  emptyStandaloneOrder,
  type GeneratesFinancial,
  incompleteItemPosition,
  isBonusItem,
  isItemFilled,
  itemOperation,
  newStandaloneItem,
  repeatedItemPosition,
  STANDALONE_ORDER_STATUS,
  standaloneApprovalValue,
  type StandaloneOrderForm,
  type StandaloneOrderItemForm,
  standaloneOrderBonusTotal,
  standaloneOrderPayable,
  standaloneOrderTotal,
  validateStandaloneOrder,
} from './standaloneOrder';
import { StandaloneOrderPath, StandaloneSplitNotice } from './StandaloneOrderPanels';

export default function PurchaseOrderStandaloneForm() {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const flow = proto.orderFlow;
  const text = flow.standalone;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeFarmUuid } = useAuth();
  // A data da compra é a de hoje (a ordem nasce ao gravar).
  const today = todayYmd();
  const [form, setForm] = useState<StandaloneOrderForm>(() => emptyStandaloneOrder(today));
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
  });

  // A fazenda ativa; se ela não está entre as da compra, a primeira.
  const farm = options?.farms.find((row) => row.uuid === activeFarmUuid) ?? options?.farms[0] ?? null;
  useEffect(() => {
    if (farm) setForm((current) => (current.farm_uuid === farm.uuid ? current : { ...current, farm_uuid: farm.uuid }));
  }, [farm?.uuid]);

  const providerOptions = (options?.providers ?? []).map((p) => ({ label: p.name, value: p.uuid }));
  const harvests = harvestsForDate(options?.harvests ?? [], today);
  const harvestOptions = harvests.map((harvest) => ({
    label: `${harvest.description} (${fillTemplate(flow.harvest.period, {
      start: formatDate(harvest.start_date),
      end: formatDate(harvest.end_date),
    })})`,
    value: harvest.uuid,
  }));
  const paymentOptions = requestQuotationPaymentMethodOptions.options(languageGB);

  // Operação (Onda 2, 01/12): só as ativas cujo tipo é de entrada.
  const { data: operations = [] } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
  });
  const operationOptions = operations.map((o) => ({ label: o.name, value: o.uuid }));
  // Onda 5: o Tipo da operação diz se a linha gera financeiro (bonificação não gera).
  const generatesFinancial: GeneratesFinancial = (uuid) =>
    operations.find((o) => o.uuid === uuid)?.generates_financial !== false;
  const bonusOperations = operations.filter((o) => o.generates_financial === false);

  // Onda F1 da fila fiscal (`FISCAL_PROTOTYPE`): o item da linha sai do catálogo, filtrado pelo tipo de produto
  // que o Tipo da Operação da linha aceita (ESP-08, aceite 11); sem a flag, texto livre como antes.
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: [fiscalCatalogQueryKey.purchaseProducts],
    queryFn: listPurchaseProducts,
    enabled: FISCAL_PROTOTYPE,
  });
  const lineOperation = (item: StandaloneOrderItemForm) =>
    operations.find((o) => o.uuid === itemOperation(form, item)) ?? null;
  const productRefused =
    FISCAL_PROTOTYPE && form.items.some((item) => !!notAcceptedProduct(products, lineOperation(item), item.description));

  const freightOptions: { label: string; value: 'CIF' | 'FOB' }[] = [
    { label: text.delivery.cif, value: 'CIF' },
    { label: text.delivery.fob, value: 'FOB' },
  ];

  // O que falta nos itens (o mesmo motivo no caminho e no "Gerar parcelas").
  const incomplete = incompleteItemPosition(form, generatesFinancial);
  const repeated = repeatedItemPosition(
    form.items.map((item) => ({ description: item.description, operation_uuid: itemOperation(form, item) }))
  );
  const completeItems = completeStandaloneItems(form, generatesFinancial);
  const itemsReady = !!form.operation_uuid && completeItems.length > 0 && incomplete === null && repeated === null;
  const started = !!form.operation_uuid && form.items.some(isItemFilled);
  const repeatedText = repeated ? fillTemplate(flow.refusals.duplicateItem, { n: String(repeated) }) : null;
  const waitingPath =
    repeatedText ?? (started && incomplete ? fillTemplate(text.pathIncompleteItem, { n: String(incomplete) }) : text.pathWaiting);
  const waitingInstallments =
    repeatedText ??
    (started && incomplete ? fillTemplate(text.generateIncompleteItem, { n: String(incomplete) }) : flow.installments.waitingTotal);

  // 29/12/2026: IBS e CBS estimados, o total a pagar e as ordens que a compra gera (a mesma conta do simulador).
  const estimateInput = {
    operation_uuid: form.operation_uuid as string,
    items: completeItems.map((item) => ({
      description: item.description.trim(),
      quantity: item.quantity as number,
      unit_price: item.unit_price ?? 0,
      operation_uuid: itemOperation(form, item) as string,
    })),
    expenses: {
      freight: form.payment.freight ?? 0,
      insurance: form.payment.insurance ?? 0,
      other: form.payment.other ?? 0,
    },
  };
  const { data: estimateData, isPlaceholderData } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'standalone-preview', estimateInput],
    queryFn: () => fetchStandaloneOrderPreview(estimateInput),
    enabled: itemsReady,
    placeholderData: keepPreviousData,
  });
  const estimate = itemsReady ? estimateData : undefined;
  const estimating = itemsReady && (!estimateData || isPlaceholderData);
  const taxes = estimate?.payable_taxes ?? 0;
  const itemsTotal = standaloneOrderTotal(form, generatesFinancial);
  const bonusTotal = standaloneOrderBonusTotal(form, generatesFinancial);
  const payable = estimate ? standaloneOrderPayable(form, generatesFinancial, taxes) : null;
  const expenses = estimateInput.expenses.freight + estimateInput.expenses.insurance + estimateInput.expenses.other;
  const breakdown = fillTemplate(taxes > 0 ? text.payableBreakdownTaxes : text.payableBreakdown, {
    items: formatCurrencyBRL(itemsTotal),
    expenses: formatCurrencyBRL(expenses),
    taxes: formatCurrencyBRL(taxes),
  });

  // 02/12/2026 (decisão do dono): o caminho pelo total financeiro, a fazenda e o tipo da operação — a
  // mesma decisão que o servidor aplica ao criar (`finishDecision`, como na Cotação).
  const approvalValue = standaloneApprovalValue(form, generatesFinancial);
  const pathReady = itemsReady && !!form.farm_uuid;
  const { data: pathData } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'approval-preview', form.farm_uuid, form.operation_uuid, approvalValue],
    queryFn: () =>
      fetchStandaloneApprovalPreview({
        value: approvalValue,
        operation_uuid: form.operation_uuid as string,
        farm_uuid: form.farm_uuid as string,
      }),
    enabled: pathReady,
    placeholderData: keepPreviousData,
  });
  const path = pathReady ? pathData : undefined;
  const blocked = !!path && isBlockedRoute(path.route);

  const error = validateStandaloneOrder(form, generatesFinancial, taxes, today);
  const canCreate = !error && !blocked && !productRefused && !!path && !!estimate && !estimating;
  // Vencimento antes da ordem: a soma pode fechar e ainda assim a parcela não vale.
  const problem = payable === null ? null : installmentsProblem(payableInstallments(form.payment.rows, payable), payable, today);
  const installmentsReason =
    problem?.kind === 'beforeOrder' ? installmentsProblemText(problem, flow.refusals, formatCurrencyBRL) : null;

  const set = (patch: Partial<StandaloneOrderForm>) => setForm((current) => ({ ...current, ...patch }));
  const setDelivery = (patch: Partial<StandaloneOrderForm['delivery']>) =>
    setForm((current) => ({ ...current, delivery: { ...current.delivery, ...patch } }));
  const setPayment = (patch: Partial<StandaloneOrderForm['payment']>) =>
    setForm((current) => ({ ...current, payment: { ...current.payment, ...patch } }));
  const setRows = (rows: InstallmentRow[]) => setPayment({ rows });
  // A forma do topo vale para as parcelas que ainda a seguem.
  const setTopMethod = (method: number | null) =>
    setForm((current) => ({
      ...current,
      payment: {
        ...current.payment,
        payment_method: method,
        rows: followTopPaymentMethod(current.payment.rows, current.payment.payment_method, method),
      },
    }));
  const setItem = (key: string, patch: Partial<StandaloneOrderItemForm>) =>
    setForm((current) => ({
      ...current,
      items: current.items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    }));
  // Bonificação do mesmo produto: nova linha com a descrição da última linha preenchida.
  const addBonus = (operationUuid: string) => {
    const last = [...form.items].reverse().find((item) => item.description.trim());
    set({ items: [...form.items, newStandaloneItem({ description: last?.description ?? '', operation_uuid: operationUuid })] });
  };
  const singleItem = form.items.length === 1;

  async function save() {
    if (!canCreate) return;
    setBusy(true);
    setFailure(null);
    try {
      const created = await createStandaloneOrder(buildStandaloneOrderPayload(form, generatesFinancial, taxes, today));
      await queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list });
      toaster.success({
        title:
          created.status === STANDALONE_ORDER_STATUS.awaitingApproval
            ? proto.purchaseOrder.createdForApproval
                .replace('{code}', created.code)
                .replace('{required}', String(created.approval?.required ?? 0))
            : text.created,
      });
      navigate(purchaseOrderEntityPath(created.uuid));
    } catch (reason) {
      setFailure(extractApiErrorMessage(reason) ?? text.title);
    } finally {
      setBusy(false);
    }
  }

  const summary = (
    <Box textAlign="right" role="status">
      <Flex align="center" justify="flex-end" gap={1}>
        <Text fontWeight="semibold" color="strongText">
          {`${text.payableTotal}: ${payable === null ? '—' : formatCurrencyBRL(payable)}`}
        </Text>
        {payable !== null && <HintIcon label={`${breakdown}. ${text.payableHint}`} size={14} />}
      </Flex>
      {estimating ? (
        <Text fontSize="sm" color="fg.muted">
          {text.payableCalculating}
        </Text>
      ) : (
        taxes > 0 && (
          <Text fontSize="sm" color="fg.muted">
            {fillTemplate(text.payableTaxes, { taxes: formatCurrencyBRL(taxes) })}
          </Text>
        )
      )}
    </Box>
  );

  return (
    <FormContainer
      title={text.title}
      subtitle={text.subtitle}
      footer={
        <>
          <Button
            title={flow.common.cancel}
            variant="secondary"
            type="button"
            onClick={() => navigate(PURCHASE_ORDER_ENTITY_PATH)}
            disabled={busy}
          />
          {/* 02/12/2026: acima da aprovação automática, o botão já diz que vai para a aprovação. 29/12/2026: só
              habilita com tudo preenchido (o motivo no balão). */}
          <Button
            title={path?.route === 'approval' ? text.createAndSend : text.create}
            type="button"
            onClick={save}
            loading={busy}
            disabled={busy || !canCreate}
            tooltip={canCreate ? undefined : text.createDisabledHint}
          />
        </>
      }
    >
      <RequestTabHeader title={text.sections.general} />
      <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
        <Select
          name="provider"
          label={text.fields.supplier}
          options={providerOptions}
          value={providerOptions.find((o) => o.value === form.provider_uuid) ?? null}
          onChange={(option) => set({ provider_uuid: option?.value ?? null })}
          isRequired
        />
        <Select
          name="operation"
          label={text.fields.operation}
          options={operationOptions}
          value={operationOptions.find((o) => o.value === form.operation_uuid) ?? null}
          onChange={(option) => set({ operation_uuid: option?.value ?? null })}
          isRequired
        />
        <Box>
          <Field label={text.fields.forecast} tooltip={text.fields.forecastHint}>
            <DateInput value={form.delivery_forecast || null} onChange={(value) => set({ delivery_forecast: value ?? '' })} />
          </Field>
          {form.delivery_forecast && form.delivery_forecast < today && (
            <Text fontSize="sm" color="orange.600" mt={1}>
              {text.forecastPast}
            </Text>
          )}
        </Box>
        <Select
          name="harvest"
          label={flow.harvest.label}
          tooltip={flow.harvest.hint}
          placeholder={flow.harvest.placeholder}
          options={harvestOptions}
          value={harvestOptions.find((o) => o.value === form.harvest_uuid) ?? null}
          onChange={(option) => set({ harvest_uuid: option?.value ?? null })}
          isDisabled={harvestOptions.length === 0}
          helperText={
            options && harvestOptions.length === 0 ? fillTemplate(flow.harvest.noneForDate, { date: formatDate(today) }) : undefined
          }
        />
      </SimpleGrid>

      <Box mt={8}>
        <RequestTabHeader title={text.sections.items} count={form.items.length} />
        <RepeaterList
          count={form.items.length}
          rowKey={(index) => form.items[index].key}
          onAdd={() => set({ items: [...form.items, newStandaloneItem()] })}
          // Com um item só, o botão limpa a linha (a ordem precisa de ao menos um).
          onRemove={(index) => set({ items: singleItem ? [newStandaloneItem()] : form.items.filter((_, i) => i !== index) })}
          addLabel={text.addItem}
          removeLabel={singleItem ? text.clearItem : text.removeItem}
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
                      label={text.fields.product}
                      value={item.description}
                      onChange={(productName) => setItem(item.key, { description: productName })}
                      operation={lineOperation(item)}
                      products={products}
                      loading={productsLoading}
                      isRequired
                    />
                  ) : (
                    <Input
                      name={`item_description_${item.key}`}
                      label={text.fields.itemDescription}
                      value={item.description}
                      onChange={(event) => setItem(item.key, { description: event.target.value })}
                      isRequired
                    />
                  )}
                  <MaskedInput
                    kind="quantity"
                    decimalPlaces={4}
                    name={`item_quantity_${item.key}`}
                    label={text.fields.quantity}
                    value={item.quantity}
                    onValueChange={(quantity) => setItem(item.key, { quantity })}
                    min={0}
                    isRequired
                  />
                  <MaskedInput
                    kind="currency"
                    name={`item_price_${item.key}`}
                    label={text.fields.unitPrice}
                    value={item.unit_price}
                    onValueChange={(unit_price) => setItem(item.key, { unit_price })}
                    min={0}
                    isRequired={!bonus}
                  />
                  {/* Onda 5: Operação da linha; vazio = a mesma da ordem. */}
                  <Select
                    name={`item_operation_${item.key}`}
                    label={text.fields.itemOperation}
                    placeholder={text.fields.itemOperationHint}
                    options={operationOptions}
                    value={operationOptions.find((o) => o.value === item.operation_uuid) ?? null}
                    onChange={(option) => setItem(item.key, { operation_uuid: option?.value ?? null })}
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
          <Box>
            <Flex align="center" gap={1}>
              <Text fontWeight="semibold">{`${text.financialTotal}: ${formatCurrencyBRL(itemsTotal)}`}</Text>
              <HintIcon label={text.financialTotalHint} size={14} />
            </Flex>
            {bonusTotal > 0 && (
              <Text fontSize="sm" color="fg.muted">
                {`${text.bonusTotal}: ${formatCurrencyBRL(bonusTotal)}`}
              </Text>
            )}
          </Box>
          {/* 29/12/2026: nenhuma Operação de bonificação = o motivo no balão; várias = a pessoa escolhe. */}
          {bonusOperations.length > 1 ? (
            <Actions text={text.addBonus} size="sm">
              {bonusOperations.map((operation) => (
                <Actions.Item key={operation.uuid} onClick={() => addBonus(operation.uuid)}>
                  {operation.name}
                </Actions.Item>
              ))}
            </Actions>
          ) : (
            <Button
              title={text.addBonus}
              variant="outline"
              size="sm"
              type="button"
              onClick={() => addBonus(bonusOperations[0].uuid)}
              disabled={bonusOperations.length === 0}
              tooltip={bonusOperations.length === 0 ? text.addBonusUnavailable : undefined}
            />
          )}
        </Flex>
        {repeatedText && <BlockNotice reason={repeatedText} />}
        <StandaloneSplitNotice orders={estimate?.orders ?? []} itemNames={completeItems.map((item) => item.description)} />
      </Box>

      {/* Decisão do dono (02/12/2026): o caminho da ordem antes de salvar. */}
      <StandaloneOrderPath preview={path} farmName={farm?.description ?? '—'} waiting={waitingPath} />

      {/* Entrega combinada com o fornecedor (opcional: vai quando algo foi preenchido). */}
      <Box mt={8}>
        <RequestTabHeader title={text.delivery.title} hint={text.delivery.hint} />
        <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
          <Select
            name="freight_type"
            label={text.delivery.freightType}
            options={freightOptions}
            value={freightOptions.find((o) => o.value === form.delivery.freight_type) ?? null}
            onChange={(option) => setDelivery({ freight_type: option?.value ?? null })}
          />
          <Input
            name="delivery_place"
            label={text.delivery.place}
            value={form.delivery.place}
            maxLength={255}
            onChange={(event) => setDelivery({ place: event.target.value })}
          />
          <Input
            name="delivery_carrier"
            label={text.delivery.carrier}
            value={form.delivery.carrier}
            maxLength={255}
            onChange={(event) => setDelivery({ carrier: event.target.value })}
          />
          <Input
            name="delivery_note"
            label={text.delivery.note}
            value={form.delivery.note}
            maxLength={2000}
            onChange={(event) => setDelivery({ note: event.target.value })}
          />
        </SimpleGrid>
        <Box mt={4}>
          <ToggleRow
            label={text.delivery.unloading}
            checked={form.delivery.needs_unloading}
            onChange={(needs_unloading) => setDelivery({ needs_unloading })}
          />
        </Box>
      </Box>

      <Box mt={8}>
        <RequestTabHeader title={text.sections.payment} />
        <SimpleGrid columns={columnsForm.default} columnGap={5} rowGap={6} mb={6}>
          <Select
            name="payment_method"
            label={text.fields.paymentMethod}
            options={paymentOptions}
            value={paymentOptions.find((o) => o.value === form.payment.payment_method) ?? null}
            onChange={(option) => setTopMethod(option?.value ?? null)}
          />
          <MaskedInput
            kind="currency"
            name="payment_freight"
            label={text.fields.freight}
            value={form.payment.freight}
            onValueChange={(freight) => setPayment({ freight })}
            min={0}
          />
          <MaskedInput
            kind="currency"
            name="payment_insurance"
            label={text.fields.insurance}
            value={form.payment.insurance}
            onValueChange={(insurance) => setPayment({ insurance })}
            min={0}
          />
          <MaskedInput
            kind="currency"
            name="payment_other"
            label={text.fields.other}
            value={form.payment.other}
            onValueChange={(other) => setPayment({ other })}
            min={0}
          />
        </SimpleGrid>
        <OrderInstallmentsEditor
          rows={form.payment.rows}
          onChange={setRows}
          expectedTotal={payable}
          totalPending={estimating}
          disabled={busy}
          summary={summary}
          waitingHint={waitingInstallments}
          defaultPaymentMethod={form.payment.payment_method}
          errors={visibleInstallmentErrors(form.payment.rows, flow.installments)}
        />
        {installmentsReason && <BlockNotice reason={installmentsReason} />}
      </Box>

      <Box mt={8}>
        <OrderTaxesPreview taxes={estimate?.taxes} isPending={estimating} />
      </Box>
      {failure && <BlockNotice reason={failure} />}
    </FormContainer>
  );
}
