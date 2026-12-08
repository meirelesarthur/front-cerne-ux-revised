// src/pages/Administrativo/Solicitacao/prototype/AcceptBySupplierPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisão do dono de 08/12/2026) — perfil Simples, "Aceitar e cotar"
// por FORNECEDOR. O sistema agrupa os itens da Solicitação pelo fornecedor padrão
// de cada produto (ficha do produto, D-50) e mostra só os grupos: ordem prevista,
// fornecedor, nº de itens e total, mais o grupo "Sem fornecedor definido".
//   - Cada grupo abre com busca e seleção múltipla e a ação "Mover para outro
//     fornecedor"; o grupo sem fornecedor tem "Atribuir todos a um fornecedor";
//     o atalho "Mesmo fornecedor para todos" põe tudo numa Ordem só.
//   - "Aceitar e gerar N ordens" só libera sem item pendente.
//   - A Operação é UMA para a Solicitação; quando ela não aceita algum item, a
//     tela pede a Operação de cada Ordem.
//   - Depois de aceitar, abre a Ordem principal (a de maior valor mantém o
//     código), com o aviso das Ordens geradas.
// Abre em `SidePanel` largo a partir de 8 itens ou de 2 grupos (`acceptLayout`);
// com um fornecedor e poucos itens continua o diálogo pequeno
// (`AcceptAndQuoteDialog`). Regras puras em `@/utils/supplierGroups.ts` (com
// teste). Rota simulada `/request-purchases/{uuid}/prototype/accept-and-quote`
// (`groups`).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { BlockNotice } from '@/components/ui/BlockNotice';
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
  assignAll,
  assignPending,
  canAcceptGroups,
  defaultAssignment,
  type GroupableItem,
  groupBySupplier,
  groupsNeedingOperation,
  moveItems,
  ordersCount,
  pendingCount,
  searchGroupItems,
  type SupplierAssignment,
} from '@/utils/supplierGroups';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { queryKey } from '@/constants/query-key';

import {
  acceptsProductType,
  type FiscalProductType,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import {
  listOperationOptions,
  type OperationOption,
  operationQueryKey,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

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
export function groupableItemsOf(
  data: PrototypePurchaseOrder
): (GroupableItem & { productType: string | null })[] {
  return prototypeItemsOf(data)
    .filter((item) => !item.cancelled && (item.quantity ?? 0) > 0)
    .map((item) => ({
      uuid: item.uuid,
      name: item.product?.description ?? item.description ?? '',
      quantity: item.quantity ?? 0,
      amount: item.amount ?? 0,
      defaultSupplierUuid: item.default_provider?.uuid ?? null,
      productType: item.product_type ?? null,
    }));
}

interface AcceptBySupplierPanelProps {
  isOpen: boolean;
  onClose: () => void;
  data: PrototypePurchaseOrder;
}

export function AcceptBySupplierPanel({ isOpen, onClose, data }: AcceptBySupplierPanelProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.quotationEntity;
  const labels = text.acceptGroups;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const items = useMemo(() => groupableItemsOf(data), [data]);
  const [assignment, setAssignment] = useState<SupplierAssignment>({});
  const [operation, setOperation] = useState<string | null>(null);
  /** Operação escolhida para a Ordem de cada fornecedor (só quando a da Solicitação não aceita algum item). */
  const [orderOperations, setOrderOperations] = useState<Record<string, string>>({});
  const [sameSupplier, setSameSupplier] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  // 08/12/2026 (dono): antes de gerar as Ordens, "Tem certeza que deseja…?".
  const [asking, setAsking] = useState(false);

  const { data: options } = useQuery({
    queryKey: [...purchaseOrderEntityQueryKey.list, 'options'],
    queryFn: fetchStandaloneOrderOptions,
    enabled: isOpen,
  });
  const { data: operations } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
    enabled: isOpen,
  });

  useEffect(() => {
    if (!isOpen) return;
    setAssignment(defaultAssignment(items));
    setOperation(data.operation?.uuid ?? null);
    setOrderOperations({});
    setSameSupplier(null);
    setExpanded(null);
    setSearch('');
    setSelected([]);
    setTarget(null);
    setTried(false);
    // Só ao abrir: uma recarga dos dados com o painel aberto não pode desfazer o que a pessoa já moveu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const providerOptions = (options?.providers ?? []).map((p) => ({ label: p.name, value: p.uuid }));
  const operationOptions = (operations ?? []).map((o) => ({ label: o.name, value: o.uuid }));
  const providerName = (uuid: string | null) =>
    uuid
      ? (providerOptions.find((o) => o.value === uuid)?.label ??
        prototypeItemsOf(data).find((item) => item.default_provider?.uuid === uuid)
          ?.default_provider?.name ??
        '')
      : labels.noSupplier;

  const groups = groupBySupplier(items, assignment, data.code ?? '');
  const pending = pendingCount(items, assignment);
  const orders = ordersCount(items, assignment);

  // Operação por Ordem: a Solicitação tem UMA Operação; se ela não aceita algum item (tipo de produto fiscal,
  // só com a flag fiscal), cada Ordem pede a sua. Item sem tipo conhecido passa, como no simulador.
  const operationOf = (uuid: string | null | undefined): OperationOption | undefined =>
    (operations ?? []).find((o) => o.uuid === uuid);
  const accepts = (option: OperationOption | undefined, item: GroupableItem) => {
    const type = (item as GroupableItem & { productType?: string | null }).productType;
    if (!FISCAL_PROTOTYPE || !option || !type) return true;
    return acceptsProductType(
      { accepted_product_types: option.accepted_product_types ?? [] },
      type as FiscalProductType
    );
  };
  const requestOperation = operationOf(operation);
  const notAccepted = items.filter((item) => !accepts(requestOperation, item)).length;
  const perOrder = !!requestOperation && notAccepted > 0;
  const needing = groupsNeedingOperation(groups, (item) => accepts(requestOperation, item));
  /** Operação que vale para a Ordem do fornecedor: a escolhida, ou a da Solicitação quando ela aceita o grupo. */
  const orderOperation = (supplierUuid: string) =>
    orderOperations[supplierUuid] ?? (needing.includes(supplierUuid) ? null : operation);
  const orderGroups = groups.filter((group) => group.supplierUuid !== null);
  const badGroup = perOrder
    ? orderGroups.find((group) => {
        const option = operationOf(orderOperation(group.supplierUuid as string));
        return !!option && group.items.some((item) => !accepts(option, item));
      })
    : undefined;
  const error: 'operation' | 'groupOperation' | 'notAccepted' | null = !operation
    ? 'operation'
    : perOrder && orderGroups.some((group) => !orderOperation(group.supplierUuid as string))
      ? 'groupOperation'
      : badGroup
        ? 'notAccepted'
        : null;

  function change(next: SupplierAssignment) {
    setAssignment(next);
    setSelected([]);
    setTarget(null);
  }

  // 1º clique: valida e pergunta. A pergunta confirmada é que gera as Ordens.
  function confirm() {
    setTried(true);
    if (error || !operation || !canAcceptGroups(items, assignment)) return;
    setAsking(true);
  }

  async function accept() {
    if (error || !operation || !canAcceptGroups(items, assignment)) return;
    setBusy(true);
    try {
      const moved = await acceptAndQuote(data.uuid, {
        provider_uuids: orderGroups.map((group) => group.supplierUuid as string),
        operation_uuid: operation,
        deadline: null,
        groups: orderGroups.map((group) => ({
          provider_uuid: group.supplierUuid as string,
          operation_uuid: perOrder ? orderOperation(group.supplierUuid as string) : null,
          item_uuids: group.items.map((item) => item.uuid),
        })),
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
            .replace('{count}', String(orderGroups.length)),
        });
        navigate(stagePath(moved.stage, moved.uuid));
      }
    } finally {
      setBusy(false);
    }
  }

  // ---- Grupos: ordem prevista, fornecedor, nº de itens e total -------------------------------------
  const keyOf = (supplierUuid: string | null) => supplierUuid ?? NO_SUPPLIER;
  const groupColumns: SimpleTableColumn[] = [
    { key: 'order', header: labels.order },
    { key: 'supplier', header: labels.supplier },
    { key: 'items', header: labels.items, align: 'right' },
    { key: 'total', header: labels.total, align: 'right' },
    { key: 'action', header: '', align: 'right' },
  ];
  const groupRows: SimpleTableRow[] = groups.map((group) => {
    const key = keyOf(group.supplierUuid);
    return {
      key,
      cells: {
        order: group.code ?? '—',
        supplier: (
          <Text fontWeight="medium" color={group.supplierUuid ? 'strongText' : 'orange.600'}>
            {providerName(group.supplierUuid)}
          </Text>
        ),
        items: group.items.length,
        total: <Text fontWeight="semibold">{formatCurrencyBRL(group.total)}</Text>,
        action: (
          <Button
            title={expanded === key ? labels.hideItems : labels.viewItems}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => {
              setExpanded(expanded === key ? null : key);
              setSearch('');
              setSelected([]);
              setTarget(null);
            }}
          />
        ),
      },
    };
  });

  // ---- Grupo aberto: busca, seleção múltipla e "Mover para outro fornecedor" ------------------------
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
      total: formatCurrencyBRL(item.amount),
    },
  }));
  // Para onde mover: qualquer fornecedor, menos o do próprio grupo.
  const moveOptions = providerOptions.filter((option) => option.value !== open?.supplierUuid);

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
            {pending > 0 ? (
              <Text fontSize="sm" color="orange.600" mr="auto">
                {labels.pending.replace('{count}', String(pending))}
              </Text>
            ) : (
              tried &&
              error && (
                <Text fontSize="sm" color="fg.error" mr="auto">
                  {labels.errors[error].replace('{code}', badGroup?.code ?? '')}
                </Text>
              )
            )}
            <Button title={text.finishCancel} variant="secondary" type="button" onClick={onClose} />
            <Button
              title={labels.confirm.replace('{count}', String(orders))}
              type="button"
              onClick={confirm}
              loading={busy}
              disabled={busy || !canAcceptGroups(items, assignment)}
            />
          </Flex>
        }
      >
        <SimpleGrid columns={{ base: 1, md: 2 }} columnGap={5} rowGap={4} alignItems="end">
          <Select
            name="accept_groups_operation"
            label={text.operation}
            options={operationOptions}
            value={operationOptions.find((o) => o.value === operation) ?? null}
            onChange={(option) => {
              setOperation(option?.value ?? null);
              setOrderOperations({});
            }}
            error={tried && error === 'operation' ? labels.errors.operation : undefined}
            isRequired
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

        {/* A Operação da Solicitação não aceita algum item: cada Ordem pede a sua. */}
        {perOrder && (
          <>
            <BlockNotice
              reason={labels.operationNotAccepted
                .replace('{operation}', requestOperation?.name ?? '')
                .replace('{count}', String(notAccepted))}
            />
            <SimpleGrid columns={{ base: 1, md: 2 }} columnGap={5} rowGap={4} mt={4}>
              {orderGroups.map((group) => {
                const supplierUuid = group.supplierUuid as string;
                const chosen = orderOperation(supplierUuid);
                const refused =
                  !!chosen && group.items.some((item) => !accepts(operationOf(chosen), item));
                return (
                  <Select
                    key={supplierUuid}
                    name={`accept_groups_operation_${supplierUuid}`}
                    label={`${labels.operationOf.replace('{code}', group.code ?? '')} · ${providerName(supplierUuid)}`}
                    options={operationOptions}
                    value={operationOptions.find((o) => o.value === chosen) ?? null}
                    onChange={(option) =>
                      setOrderOperations((current) => {
                        const next = { ...current };
                        if (option) next[supplierUuid] = option.value;
                        else delete next[supplierUuid];
                        return next;
                      })
                    }
                    error={
                      refused
                        ? labels.errors.notAccepted.replace('{code}', group.code ?? '')
                        : tried && !chosen
                          ? labels.errors.groupOperation
                          : undefined
                    }
                    isRequired
                    disablePortal
                  />
                );
              })}
            </SimpleGrid>
          </>
        )}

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
