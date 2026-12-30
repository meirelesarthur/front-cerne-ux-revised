// src/pages/Administrativo/Solicitacao/prototype/AcceptBySupplierPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisão do dono de 08/12/2026) — perfil Simples, "Aceitar e cotar"
// por FORNECEDOR. O sistema agrupa os itens da Solicitação pelo fornecedor padrão
// de cada produto (ficha do produto, D-50) e mostra só os grupos: fornecedor, nº
// de itens e total, mais o grupo "Sem fornecedor definido".
//   - Cada grupo abre com busca e seleção múltipla e a ação "Mover para outro
//     fornecedor"; o grupo sem fornecedor tem "Atribuir todos a um fornecedor";
//     o atalho "Mesmo fornecedor para todos" põe tudo numa Ordem só.
//   - 29/12/2026 (front oficial): PREÇO unitário por item (começa pelo da
//     Solicitação) e forma de pagamento opcional; o rodapé diz o que falta e
//     "Aceitar e gerar N ordens" só libera com fornecedor e preço em todos.
//   - 29/12/2026: a Operação é a da Solicitação, só para leitura. ~~"Ordem
//     prevista" e a escolha da Operação de cada Ordem~~ saíram.
//   - Depois de aceitar, abre a Ordem principal (a de maior valor mantém o
//     código), com o aviso das Ordens geradas.
// Abre em `SidePanel` largo a partir de 8 itens ou de 2 grupos (`acceptLayout`);
// com um fornecedor e poucos itens continua o diálogo pequeno
// (`AcceptAndQuoteDialog`). Regras puras em `@/utils/supplierGroups.ts` (com
// teste). Rota simulada `/request-purchases/{uuid}/prototype/accept-and-quote`
// (`groups` e `payment_method`).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { Select } from '@/components/Form/Select';
import { BulkActionBar } from '@/components/ui/BulkActionBar';
import { Checkbox } from '@/components/ui/checkbox';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { SidePanel } from '@/components/ui/SidePanel';
import {
  SimpleTable,
  type SimpleTableColumn,
  type SimpleTableRow,
} from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import {
  acceptGroupsPayload,
  assignAll,
  assignPending,
  canAcceptGroups,
  defaultAssignment,
  type GroupableItem,
  groupBySupplier,
  initialPrices,
  missingPriceItems,
  moveItems,
  ordersCount,
  pendingCount,
  pricedItems,
  searchGroupItems,
  type SupplierAssignment,
  type SupplierPrices,
} from '@/utils/supplierGroups';

import { queryKey } from '@/constants/query-key';
import { requestQuotationPaymentMethodOptions } from '@/constants/RequestQuotations/options/request-quotation-payment-method-options';

import { acceptAndQuote, quotationEntityQueryKey } from '../../Cotacoes/prototype/quotationEntity';
import {
  fetchStandaloneOrderOptions,
  purchaseOrderEntityQueryKey,
} from '../../OrdensCompra/prototype/purchaseOrderEntity';
import { stagePath } from '../../OrdensCompra/prototype/purchaseStage';
import { RequestTabHeader } from '../RequestTabParts';

import { type PrototypePurchaseOrder, prototypeItemsOf } from './prototypeFields';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Chave do grupo "Sem fornecedor definido" na tela. */
const NO_SUPPLIER = '__none__';

/** Itens da Solicitação como as regras de agrupamento leem (sem os cancelados e os sem quantidade). */
export function groupableItemsOf(data: PrototypePurchaseOrder): GroupableItem[] {
  return prototypeItemsOf(data)
    .filter((item) => !item.cancelled && (item.quantity ?? 0) > 0)
    .map((item) => ({
      uuid: item.uuid,
      name: item.product?.description ?? item.description ?? '',
      quantity: item.quantity ?? 0,
      amount: item.amount ?? 0,
      defaultSupplierUuid: item.default_provider?.uuid ?? null,
    }));
}

interface AcceptBySupplierPanelProps {
  isOpen: boolean;
  onClose: () => void;
  data: PrototypePurchaseOrder;
}

export function AcceptBySupplierPanel({ isOpen, onClose, data }: AcceptBySupplierPanelProps) {
  const { languageGB } = useLanguage();
  const prototype = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = prototype.quotationEntity;
  const labels = text.acceptGroups;
  const simple = prototype.quotationFlow.simple;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const items = useMemo(() => groupableItemsOf(data), [data]);
  const [assignment, setAssignment] = useState<SupplierAssignment>({});
  const [prices, setPrices] = useState<SupplierPrices>({});
  const [payment, setPayment] = useState<number | null>(null);
  const [sameSupplier, setSameSupplier] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // 08/12/2026 (dono): antes de gerar as Ordens, "Tem certeza que deseja…?".
  const [asking, setAsking] = useState(false);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
    enabled: isOpen,
  });

  useEffect(() => {
    if (!isOpen) return;
    setAssignment(defaultAssignment(items));
    setPrices(initialPrices(items));
    setPayment(null);
    setSameSupplier(null);
    setExpanded(null);
    setSearch('');
    setSelected([]);
    setTarget(null);
    // Só ao abrir: uma recarga dos dados com o painel aberto não pode desfazer o que a pessoa já moveu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const providerOptions = (options?.providers ?? []).map((p) => ({ label: p.name, value: p.uuid }));
  const paymentOptions = requestQuotationPaymentMethodOptions.options(languageGB);
  const providerName = (uuid: string | null) =>
    uuid
      ? (providerOptions.find((o) => o.value === uuid)?.label ??
        prototypeItemsOf(data).find((item) => item.default_provider?.uuid === uuid)
          ?.default_provider?.name ??
        '')
      : labels.noSupplier;

  const operation = data.operation?.uuid ?? null;
  const groups = groupBySupplier(pricedItems(items, prices), assignment, data.code ?? '');
  const pending = pendingCount(items, assignment);
  const orders = ordersCount(items, assignment);
  const withoutPrice = missingPriceItems(items, prices);
  const canAccept = !!operation && canAcceptGroups(items, assignment) && withoutPrice.length === 0;

  function change(next: SupplierAssignment) {
    setAssignment(next);
    setSelected([]);
    setTarget(null);
  }

  function openGroup(key: string | null) {
    setExpanded(key);
    setSearch('');
    setSelected([]);
    setTarget(null);
  }

  // A pergunta confirmada é que gera as Ordens.
  async function accept() {
    if (!canAccept || !operation) return;
    setBusy(true);
    try {
      const payload = acceptGroupsPayload(groups, prices);
      const moved = await acceptAndQuote(data.uuid, {
        provider_uuids: payload.map((group) => group.provider_uuid),
        operation_uuid: operation,
        deadline: null,
        groups: payload,
        ...(payment !== null ? { payment_method: payment } : {}),
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [queryKey.requestPurchases.requestPurchase, data.uuid],
        }),
        queryClient.invalidateQueries({
          queryKey: [queryKey.requestPurchases.requestPurchasesList],
        }),
        queryClient.invalidateQueries({
          queryKey: [queryKey.requestQuotations.requestQuotationsByPurchase, data.uuid],
        }),
        queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
        queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
      ]);
      setAsking(false);
      onClose();
      // A Ordem principal (a de maior valor mantém o código) abre com o aviso das Ordens geradas.
      if (moved?.stage && moved.stage !== 'solicitacao') {
        toaster.success({
          title: labels.done
            .replace('{code}', moved.code)
            .replace('{count}', String(payload.length)),
        });
        navigate(stagePath(moved.stage, moved.uuid));
      }
    } finally {
      setBusy(false);
    }
  }

  // ---- Grupos: fornecedor, nº de itens e total -----------------------------------------------------
  const keyOf = (supplierUuid: string | null) => supplierUuid ?? NO_SUPPLIER;
  const groupColumns: SimpleTableColumn[] = [
    { key: 'supplier', header: labels.supplier },
    { key: 'items', header: labels.items, align: 'right' },
    { key: 'total', header: labels.total, align: 'right' },
    { key: 'action', header: '', align: 'right' },
  ];
  const groupRows: SimpleTableRow[] = groups.map((group) => {
    const key = keyOf(group.supplierUuid);
    const missing = missingPriceItems(group.items, prices).length;
    return {
      key,
      cells: {
        supplier: (
          <Box>
            <Text fontWeight="medium" color={group.supplierUuid ? 'strongText' : 'orange.600'}>
              {providerName(group.supplierUuid)}
            </Text>
            {missing > 0 && (
              <Text fontSize="sm" color="orange.600">
                {simple.blockedNoPrice.replace('{n}', String(missing))}
              </Text>
            )}
          </Box>
        ),
        items: group.items.length,
        total: <Text fontWeight="semibold">{formatCurrencyBRL(group.total)}</Text>,
        action: (
          <Button
            title={expanded === key ? labels.hideItems : labels.viewItems}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => openGroup(expanded === key ? null : key)}
          />
        ),
      },
    };
  });

  // ---- Grupo aberto: busca, preço, seleção múltipla e "Mover para outro fornecedor" -----------------
  const open = groups.find((group) => keyOf(group.supplierUuid) === expanded);
  const visible = open ? searchGroupItems(open.items, search) : [];
  const allSelected = visible.length > 0 && visible.every((item) => selected.includes(item.uuid));
  const toggle = (uuid: string) =>
    setSelected((current) =>
      current.includes(uuid) ? current.filter((other) => other !== uuid) : [...current, uuid]
    );
  const itemColumns: SimpleTableColumn[] = [
    {
      key: 'select',
      header: (
        <Checkbox
          checked={allSelected}
          onCheckedChange={() => setSelected(allSelected ? [] : visible.map((item) => item.uuid))}
          aria-label={labels.selectAll}
        />
      ),
    },
    { key: 'item', header: text.item },
    { key: 'quantity', header: text.quantity, align: 'right' },
    { key: 'price', header: simple.unitPrice },
    { key: 'total', header: labels.total, align: 'right' },
  ];
  const itemRows: SimpleTableRow[] = visible.map((item) => ({
    key: item.uuid,
    cells: {
      select: (
        <Checkbox
          checked={selected.includes(item.uuid)}
          onCheckedChange={() => toggle(item.uuid)}
          aria-label={item.name}
        />
      ),
      item: <Text fontWeight="medium">{item.name}</Text>,
      quantity: qty(item.quantity),
      price: (
        <Box w="150px">
          <MoneyInput
            name={`accept_groups_price_${item.uuid}`}
            aria-label={`${simple.unitPrice}: ${item.name}`}
            value={prices[item.uuid] ?? null}
            onValueChange={(value) => setPrices((current) => ({ ...current, [item.uuid]: value }))}
            disabled={busy}
          />
        </Box>
      ),
      total: formatCurrencyBRL(item.amount),
    },
  }));
  // Para onde mover: qualquer fornecedor, menos o do próprio grupo.
  const moveOptions = providerOptions.filter((option) => option.value !== open?.supplierUuid);

  // "Falta: …": cada pendência abre o grupo dela.
  const priceGroup = groups.find((group) => missingPriceItems(group.items, prices).length > 0);
  const missingLinks = [
    ...(pending > 0
      ? [{ label: simple.blockedNoSupplier.replace('{n}', String(pending)), key: NO_SUPPLIER }]
      : []),
    ...(priceGroup
      ? [
          {
            label: simple.blockedNoPrice.replace('{n}', String(withoutPrice.length)),
            key: keyOf(priceGroup.supplierUuid),
          },
        ]
      : []),
  ];

  return (
    <>
      <ProportionalConfirmDialog
        isOpen={isOpen && asking}
        onClose={() => setAsking(false)}
        onConfirm={accept}
        action="accept_quote"
        title={text.acceptAskTitle}
        description={text.acceptAskGroups
          .replace('{code}', data.code ?? '')
          .replace('{count}', String(orders))}
        confirmLabel={text.acceptAskYes}
        loading={busy}
      />
      <SidePanel
        isOpen={isOpen}
        onClose={onClose}
        title={labels.title}
        subtitle={`${data.code} · ${data.description ?? ''}`}
        size="xl"
        footer={
          <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
            {!operation ? (
              <Text fontSize="sm" color="fg.error" mr="auto">
                {labels.errors.operation}
              </Text>
            ) : (
              missingLinks.length > 0 && (
                <Flex align="center" gap={2} wrap="wrap" mr="auto" role="status">
                  <Text fontSize="sm" fontWeight="semibold" color="orange.600">
                    {simple.footerMissing}
                  </Text>
                  {missingLinks.map((link) => (
                    <Button
                      key={link.key + link.label}
                      title={link.label}
                      variant="ghost"
                      size="sm"
                      type="button"
                      onClick={() => openGroup(link.key)}
                    />
                  ))}
                </Flex>
              )
            )}
            <Button title={text.finishCancel} variant="secondary" type="button" onClick={onClose} />
            <Button
              title={labels.confirm.replace('{count}', String(orders))}
              type="button"
              onClick={() => setAsking(true)}
              loading={busy}
              disabled={busy || !canAccept}
            />
          </Flex>
        }
      >
        <SimpleGrid columns={{ base: 1, md: 2 }} columnGap={5} rowGap={4} alignItems="end">
          <InputReadOnly label={text.operation} value={data.operation?.name ?? '—'} />
          <Select
            name="accept_groups_payment"
            label={simple.paymentMethod}
            options={paymentOptions}
            value={paymentOptions.find((o) => o.value === payment) ?? null}
            onChange={(option) => setPayment(option?.value ?? null)}
            disablePortal
          />
          <Flex gap={2} align="flex-end">
            <Box flex="1" minW={0}>
              <Select
                name="accept_groups_same"
                label={labels.sameSupplier}
                placeholder={labels.supplierPlaceholder}
                options={providerOptions}
                value={providerOptions.find((o) => o.value === sameSupplier) ?? null}
                onChange={(option) => setSameSupplier(option?.value ?? null)}
                disablePortal
              />
            </Box>
            <Button
              title={labels.apply}
              variant="outline"
              type="button"
              disabled={!sameSupplier}
              onClick={() => sameSupplier && change(assignAll(items, sameSupplier))}
            />
          </Flex>
        </SimpleGrid>

        <Box mt={6}>
          <SimpleTable columns={groupColumns} rows={groupRows} ariaLabel={labels.title} />
        </Box>

        {open && (
          <Box mt={6}>
            <RequestTabHeader title={providerName(open.supplierUuid)} count={open.items.length} />
            {/* Grupo sem fornecedor: "Atribuir todos a um fornecedor". */}
            {open.supplierUuid === null && (
              <Flex gap={2} align="flex-end" mb={2}>
                <Box flex="1" minW={0} maxW="420px">
                  <Select
                    name="accept_groups_assign"
                    label={labels.assignAll}
                    placeholder={labels.supplierPlaceholder}
                    options={providerOptions}
                    value={
                      selected.length === 0
                        ? (providerOptions.find((o) => o.value === target) ?? null)
                        : null
                    }
                    onChange={(option) => setTarget(option?.value ?? null)}
                    isDisabled={selected.length > 0}
                    disablePortal
                  />
                </Box>
                <Button
                  title={labels.assign}
                  variant="outline"
                  type="button"
                  disabled={!target || selected.length > 0}
                  onClick={() => target && change(assignPending(items, assignment, target))}
                />
              </Flex>
            )}
            <ListToolbar search={search} onSearch={setSearch} searchPlaceholder={labels.search} />
            {selected.length > 0 && (
              <BulkActionBar label={labels.selected.replace('{count}', String(selected.length))}>
                <Box minW="320px">
                  <Select
                    name="accept_groups_move"
                    placeholder={labels.moveTo}
                    options={moveOptions}
                    value={moveOptions.find((o) => o.value === target) ?? null}
                    onChange={(option) => setTarget(option?.value ?? null)}
                    disablePortal
                  />
                </Box>
                <Button
                  title={labels.move}
                  type="button"
                  disabled={!target}
                  onClick={() => target && change(moveItems(assignment, selected, target))}
                />
              </BulkActionBar>
            )}
            {itemRows.length ? (
              <SimpleTable
                columns={itemColumns}
                rows={itemRows}
                ariaLabel={providerName(open.supplierUuid)}
              />
            ) : (
              <Text color="fg.muted">{labels.itemsEmpty}</Text>
            )}
          </Box>
        )}
      </SidePanel>
    </>
  );
}
