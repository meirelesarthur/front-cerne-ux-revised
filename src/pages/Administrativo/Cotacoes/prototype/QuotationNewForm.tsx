// src/pages/Administrativo/Cotacoes/prototype/QuotationNewForm.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — "Nova cotação"
// DIRETA, sem Solicitação (fluxo 2 da reunião): descrição, ~~fazenda~~, Operação
// (obrigatória: as ativas de entrada, a mesma da Onda 2), prazo de resposta, os
// itens (descrição e quantidade inteira; o preço é o fornecedor quem dá) e os
// fornecedores convidados. Regra em `quotationEntityRules.ts` (com teste). Ao
// salvar, abre o detalhe da Cotação (envio, mapa e "Finalizar e gerar ordens").
// Rota `/administrativo/ordens-de-compra/cotacoes/nova`.
// Onda F1 da fila fiscal (02/12/2026, `FISCAL_PROTOTYPE`): o item é buscado no catálogo e só traz os produtos
// que o Tipo da Operação da cotação aceita (`OperationProductField`, com a mensagem de bloqueio C-16).
// 29/12/2026 (front oficial): vale a fazenda ativa (sem campo); descrição e prazo obrigatórios. No perfil Simples não
// há prazo nem convidados: cada item leva o fornecedor (começa no padrão do produto) e o preço, com a forma de
// pagamento opcional, e ao salvar o pedido já vira Ordem.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DateInput } from '@/components/DateInput';
import { Input } from '@/components/Form/Input';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { Checkbox } from '@/components/ui/checkbox';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { toaster } from '@/components/ui/toaster';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { useLanguage } from '@/hooks/useLanguage';

import { columnsForm } from '@/constants/coluns-form';
import { requestQuotationPaymentMethodOptions } from '@/constants/RequestQuotations/options/request-quotation-payment-method-options';

import { listOperationOptions, operationQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import {
  fiscalCatalogQueryKey,
  listPurchaseProducts,
  type PurchaseProduct,
} from '@/pages/Fiscal/prototype/fiscalCatalogService';

import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import {
  fetchFlowParameters,
  purchaseParametersQueryKey,
} from '../../OrdensCompra/parametrizacoes/purchaseParametersService';
import { notAcceptedProduct, OperationProductField } from '../../OrdensCompra/prototype/OperationProductField';
import { fetchStandaloneOrderOptions, purchaseOrderEntityQueryKey } from '../../OrdensCompra/prototype/purchaseOrderEntity';
import { stagePath } from '../../OrdensCompra/prototype/purchaseStage';

import { createDirectQuotation, QUOTATION_ENTITY_PATH, quotationEntityQueryKey } from './quotationEntity';
import {
  buildDirectQuotationPayload,
  type DirectQuotationForm,
  validateDirectQuotation,
} from './quotationEntityRules';

let itemSeq = 0;
const newItem = () => ({
  key: `item-${(itemSeq += 1)}`,
  description: '',
  quantity: null,
  provider_uuid: null,
  unit_price: null,
});

const emptyForm = (): DirectQuotationForm => ({
  description: '',
  operation_uuid: null,
  deadline: '',
  provider_uuids: [],
  payment_method: null,
  items: [newItem()],
});

/** O catálogo de compra traz o fornecedor padrão da ficha do produto. */
const defaultProviderOf = (products: PurchaseProduct[], name: string): string | null => {
  const product = products.find((p) => p.name === name) as
    | (PurchaseProduct & { default_provider?: { uuid: string } | null })
    | undefined;
  return product?.default_provider?.uuid ?? null;
};

export default function QuotationNewForm() {
  const { languageGB } = useLanguage();
  const prototype = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = prototype.quotationEntity;
  const { common, simple: simpleText } = prototype.quotationFlow;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<DirectQuotationForm>(emptyForm);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  // Fornecedores: as mesmas opções da Ordem avulsa.
  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
  });
  const { data: flowParameters } = useQuery({
    queryKey: purchaseParametersQueryKey.flow,
    queryFn: fetchFlowParameters,
  });
  const isSimple = flowParameters?.profile === 'simples';
  const { data: operations } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
  });

  const operationOptions = (operations ?? []).map((o) => ({ label: o.name, value: o.uuid }));
  const providers = options?.providers ?? [];
  const providerOptions = providers.map((p) => ({ label: p.name, value: p.uuid }));
  const paymentOptions = requestQuotationPaymentMethodOptions.options(languageGB);

  // Onda F1 da fila fiscal: catálogo de produtos filtrado pelo tipo aceito pela Operação da cotação.
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: [fiscalCatalogQueryKey.purchaseProducts],
    queryFn: listPurchaseProducts,
    enabled: FISCAL_PROTOTYPE,
  });
  const operation = (operations ?? []).find((o) => o.uuid === form.operation_uuid) ?? null;
  const productRefused =
    FISCAL_PROTOTYPE && form.items.some((item) => !!notAcceptedProduct(products ?? [], operation, item.description));

  const error = validateDirectQuotation(form, isSimple);
  const set = (patch: Partial<DirectQuotationForm>) => setForm((current) => ({ ...current, ...patch }));
  const setItem = (key: string, patch: Partial<DirectQuotationForm['items'][number]>) =>
    setForm((current) => ({
      ...current,
      items: current.items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    }));
  const toggleProvider = (uuid: string) =>
    setForm((current) => ({
      ...current,
      provider_uuids: current.provider_uuids.includes(uuid)
        ? current.provider_uuids.filter((id) => id !== uuid)
        : [...current.provider_uuids, uuid],
    }));

  async function save() {
    setTried(true);
    if (error || productRefused) return;
    setBusy(true);
    try {
      const created = await createDirectQuotation(buildDirectQuotationPayload(form, isSimple));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
        queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
      ]);
      toaster.success({ title: text.created.replace('{code}', created.code) });
      // No perfil Simples o pedido já anda para a Ordem.
      navigate(stagePath(created.stage, created.uuid));
    } finally {
      setBusy(false);
    }
  }

  // Item com fornecedor escolhido precisa de preço (perfil Simples).
  const priceMissing = (item: DirectQuotationForm['items'][number]) =>
    isSimple && tried && !!item.provider_uuid && !((item.unit_price ?? 0) > 0);

  return (
    <FormContainer
      title={text.newTitle}
      subtitle={text.newSubtitle}
      footer={
        <ActionFooter
          info={
            tried && (error === 'suppliers' || error === 'items' || error === 'price') ? (
              <Text fontSize="sm" color="fg.error">
                {error === 'price' ? simpleText.itemsWithoutPrice : text.newErrors[error]}
              </Text>
            ) : null
          }
        >
          <Button
            title={text.finishCancel}
            action="cancel"
            variant="secondary"
            type="button"
            onClick={() => navigate(QUOTATION_ENTITY_PATH)}
          />
          <Button title={text.create} action="save" type="button" onClick={save} loading={busy} disabled={busy} />
        </ActionFooter>
      }
    >
      <RequestTabHeader title={text.generalTitle} />
      <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
        <Input
          name="quotation_description"
          label={text.description}
          placeholder={text.descriptionPlaceholder}
          value={form.description}
          onChange={(event) => set({ description: event.target.value })}
          error={tried && !form.description.trim() ? common.requiredField : undefined}
          isRequired
        />
        <Select
          name="quotation_operation"
          label={text.operation}
          options={operationOptions}
          value={operationOptions.find((o) => o.value === form.operation_uuid) ?? null}
          onChange={(option) => set({ operation_uuid: option?.value ?? null })}
          error={tried && !form.operation_uuid ? text.newErrors.operation : undefined}
          isRequired
        />
        {isSimple ? (
          <Select
            name="quotation_payment_method"
            label={simpleText.paymentMethod}
            options={paymentOptions}
            value={paymentOptions.find((o) => o.value === form.payment_method) ?? null}
            onChange={(option) => set({ payment_method: option?.value ?? null })}
          />
        ) : (
          <DateInput
            label={text.deadline}
            value={form.deadline || null}
            onChange={(deadline) => set({ deadline: deadline ?? '' })}
            minDate={new Date()}
            error={tried && !form.deadline ? common.requiredField : undefined}
            isRequired
          />
        )}
      </SimpleGrid>

      <Box mt={8}>
        <RequestTabHeader title={text.itemsTitle} count={form.items.length} />
        <RepeaterList
          count={form.items.length}
          rowKey={(index) => form.items[index].key}
          onAdd={() => set({ items: [...form.items, newItem()] })}
          onRemove={(index) => set({ items: form.items.filter((_, i) => i !== index) })}
          addLabel={text.addItem}
          removeLabel={text.removeItem}
          renderRow={(index) => {
            const item = form.items[index];
            return (
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} w="full" gridAutoFlow="row dense">
                {FISCAL_PROTOTYPE ? (
                  <OperationProductField
                    name={`quotation_item_${item.key}`}
                    label={text.item}
                    value={item.description}
                    onChange={(productName) =>
                      setItem(item.key, {
                        description: productName,
                        ...(isSimple ? { provider_uuid: defaultProviderOf(products ?? [], productName) } : {}),
                      })
                    }
                    operation={operation}
                    products={products ?? []}
                    loading={productsLoading}
                    isRequired
                  />
                ) : (
                  <Input
                    name={`quotation_item_${item.key}`}
                    label={text.item}
                    value={item.description}
                    onChange={(event) => setItem(item.key, { description: event.target.value })}
                    isRequired
                  />
                )}
                <NumberInput
                  name={`quotation_quantity_${item.key}`}
                  label={text.quantity}
                  value={item.quantity}
                  onValueChange={(q) => setItem(item.key, { quantity: q })}
                  min={0}
                />
                {isSimple && (
                  <>
                    <Select
                      name={`quotation_provider_${item.key}`}
                      label={text.acceptGroups.supplier}
                      options={providerOptions}
                      value={providerOptions.find((o) => o.value === item.provider_uuid) ?? null}
                      onChange={(option) => setItem(item.key, { provider_uuid: option?.value ?? null })}
                    />
                    <MoneyInput
                      name={`quotation_price_${item.key}`}
                      label={simpleText.unitPrice}
                      value={item.unit_price}
                      onValueChange={(unit_price) => setItem(item.key, { unit_price })}
                      error={priceMissing(item) ? simpleText.noPrice : undefined}
                      isRequired={!!item.provider_uuid}
                    />
                  </>
                )}
              </SimpleGrid>
            );
          }}
        />
      </Box>

      {!isSimple && (
        <Box mt={8}>
          <RequestTabHeader title={text.suppliers} count={form.provider_uuids.length} hint={text.suppliersHint} />
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={3}>
            {providers.map((provider) => (
              <Checkbox
                key={provider.uuid}
                checked={form.provider_uuids.includes(provider.uuid)}
                onCheckedChange={() => toggleProvider(provider.uuid)}
              >
                {provider.name}
              </Checkbox>
            ))}
          </SimpleGrid>
          {tried && error === 'suppliers' && (
            <Flex mt={2}>
              <Text fontSize="sm" color="fg.error">
                {text.newErrors.suppliers}
              </Text>
            </Flex>
          )}
        </Box>
      )}
    </FormContainer>
  );
}
