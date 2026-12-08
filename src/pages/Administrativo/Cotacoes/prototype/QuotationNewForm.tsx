// src/pages/Administrativo/Cotacoes/prototype/QuotationNewForm.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — "Nova cotação"
// DIRETA, sem Solicitação (fluxo 2 da reunião): descrição, fazenda, Operação
// (obrigatória: as ativas de entrada, a mesma da Onda 2), prazo de resposta, os
// itens (descrição e quantidade inteira; o preço é o fornecedor quem dá) e os
// fornecedores convidados. Regra em `quotationEntityRules.ts` (com teste). Ao
// salvar, abre o detalhe da Cotação (envio, mapa e "Finalizar e gerar ordens").
// Rota `/administrativo/ordens-de-compra/cotacoes/nova`.
// Onda F1 da fila fiscal (02/12/2026, `FISCAL_PROTOTYPE`): o item é buscado no catálogo e só traz os produtos
// que o Tipo da Operação da cotação aceita (`OperationProductField`, com a mensagem de bloqueio C-16).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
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

import { listOperationOptions, operationQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { fiscalCatalogQueryKey, listPurchaseProducts } from '@/pages/Fiscal/prototype/fiscalCatalogService';

import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { notAcceptedProduct, OperationProductField } from '../../OrdensCompra/prototype/OperationProductField';
import { fetchStandaloneOrderOptions, purchaseOrderEntityQueryKey } from '../../OrdensCompra/prototype/purchaseOrderEntity';

import {
  createDirectQuotation,
  QUOTATION_ENTITY_PATH,
  quotationEntityPath,
  quotationEntityQueryKey,
} from './quotationEntity';
import {
  buildDirectQuotationPayload,
  type DirectQuotationForm,
  validateDirectQuotation,
} from './quotationEntityRules';

let itemSeq = 0;
const newItem = () => ({ key: `item-${(itemSeq += 1)}`, description: '', quantity: null });

const emptyForm = (): DirectQuotationForm => ({
  description: '',
  farm_uuid: null,
  operation_uuid: null,
  deadline: '',
  provider_uuids: [],
  items: [newItem()],
});

export default function QuotationNewForm() {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationEntity;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<DirectQuotationForm>(emptyForm);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  // Fornecedores e fazendas: as mesmas opções da Ordem avulsa.
  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
  });
  const { data: operations } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
  });

  const farmOptions = (options?.farms ?? []).map((f) => ({ label: f.description, value: f.uuid }));
  const operationOptions = (operations ?? []).map((o) => ({ label: o.name, value: o.uuid }));
  const providers = options?.providers ?? [];

  // Onda F1 da fila fiscal: catálogo de produtos filtrado pelo tipo aceito pela Operação da cotação.
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: [fiscalCatalogQueryKey.purchaseProducts],
    queryFn: listPurchaseProducts,
    enabled: FISCAL_PROTOTYPE,
  });
  const operation = (operations ?? []).find((o) => o.uuid === form.operation_uuid) ?? null;
  const productRefused =
    FISCAL_PROTOTYPE && form.items.some((item) => !!notAcceptedProduct(products ?? [], operation, item.description));

  const error = validateDirectQuotation(form);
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
      const created = await createDirectQuotation(buildDirectQuotationPayload(form));
      await queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list });
      toaster.success({ title: text.created.replace('{code}', created.code) });
      navigate(quotationEntityPath(created.uuid));
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (field: 'farm' | 'operation') => (tried && error === field ? text.newErrors[field] : undefined);

  return (
    <FormContainer
      title={text.newTitle}
      subtitle={text.newSubtitle}
      footer={
        <ActionFooter
          info={
            tried && (error === 'suppliers' || error === 'items') ? (
              <Text fontSize="sm" color="fg.error">
                {text.newErrors[error]}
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
        />
        <Select
          name="quotation_farm"
          label={text.farm}
          options={farmOptions}
          value={farmOptions.find((o) => o.value === form.farm_uuid) ?? null}
          onChange={(option) => set({ farm_uuid: option?.value ?? null })}
          error={fieldError('farm')}
          isRequired
        />
        <Select
          name="quotation_operation"
          label={text.operation}
          options={operationOptions}
          value={operationOptions.find((o) => o.value === form.operation_uuid) ?? null}
          onChange={(option) => set({ operation_uuid: option?.value ?? null })}
          error={fieldError('operation')}
          isRequired
        />
        <Input
          name="quotation_deadline"
          label={text.deadline}
          type="date"
          value={form.deadline}
          onChange={(event) => set({ deadline: event.target.value })}
        />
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
                    onChange={(productName) => setItem(item.key, { description: productName })}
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
              </SimpleGrid>
            );
          }}
        />
      </Box>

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
    </FormContainer>
  );
}
