// src/pages/Invoices/prototype/EntryInvoicePage.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — NOTA DE ENTRADA POR CONFERÊNCIA
// (T-13, ESP-19). Rota /administrativo/doc-fiscal/novo, só com `FISCAL_PROTOTYPE`:
//   - `?documento=<uuid>` abre a conferência do documento recebido (T-12); `?ordem=<uuid>` vem do "Vincular nota"
//     da Ordem: a mesma conferência, já com a ordem escolhida (um motor só; D-26: só a nota casada baixa o saldo);
//   - sem documento, a pessoa escolhe o documento recebido (ou envia o XML); com `?ordem=`, só os do fornecedor
//     da ordem. Digitar a nota à mão sai da tela (premissa PF7-7 em `nota-de-entrada-por-conferencia.md`);
//   - cabeçalho do documento só leitura; ordem sugerida e casada por linha (C-12 + C-17); ordem exigida quando a
//     Operação pede (C-16 com atalho); divergência com decisão obrigatória ("Aceitar" ou "Pedir ajuste"; a nota
//     nunca vai à alçada, decisões do dono de 04/12/2026); memória do produto por fornecedor e, sem ela, a descrição
//     com 90% ou mais; produto a partir do XML (cadastro + etapa fiscal da F4); destino
//     pelo tipo do produto e quando entra no custo (ESP-34); armazém (vazio) só para o item de estoque; Operação de entrada
//     sugerida pela linha da ordem e editável (Q-06); impostos do documento só leitura; parcelas e rateio C-18
//     herdados e revisáveis; rascunho; bonificação fora do valor (Q-27, PR-7, PR-8);
//   - documento lançado (ou ignorado) e quem só consulta (Contador): a mesma tela em leitura, com o histórico;
//   - onda F8 (ESP-20, ESP-16): a Operação diz o efeito — entrega futura gera o título e abre o saldo (sem estoque),
//     simples remessa baixa o saldo da entrega futura escolhida (ou proposta) e entra no estoque, sem título; a seção
//     "Entrega futura" mostra o saldo (C-17) com o que esta remessa baixa; a nota lançada com saldo oferece "Devolver".
// A conferência é a regra pura `entryInvoiceCheck.ts`, a mesma do simulador. Quem abre a nota com o XML já lido
// (estado `dfeXmlDraft` da lista de produção) segue na nota de produção (`../CreateOrUpdateInvoice.tsx`).
// -----------------------------------------------------------------------------

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice, type BlockNoticeAction } from '@/components/ui/BlockNotice';
import { EventTimeline } from '@/components/ui/EventTimeline';
import { HintIcon } from '@/components/ui/HintIcon';
import { ItemBalance } from '@/components/ui/ItemBalance';
import { ItemConference, type ItemConferenceRow } from '@/components/ui/ItemConference';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { round2 } from '@/utils/apportionmentRules';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { formatDocument } from '@/utils/format-document';
import { deliveriesFor, deliveryItemBalance } from '@/utils/futureDeliveryBalance';

import type { Option } from '@/@types/option';

import {
  fetchPurchaseOrder,
  PURCHASE_ORDER_NEW_PATH,
  purchaseOrderEntityPath,
  purchaseOrderEntityQueryKey,
} from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';
import type { EntryDecision } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderReceiving';
import { OPERATIONS_ROUTE } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { payablePath } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';
import { UploadXmlDialog } from '@/pages/Fiscal/Dfe/prototype/ReceivedDocumentsDialogs';
import { documentLabel, LaunchStateTag } from '@/pages/Fiscal/Dfe/prototype/receivedDocumentsView';
import { NfeProductPanel } from '@/pages/Fiscal/NfeEmitidas/prototype/NfeProductPanel';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import { FUTURE_DELIVERY_ROUTE, futureDeliveryQueryKey } from '@/pages/Fiscal/prototype/futureDeliveryService';
import {
  entryCheck,
  type EntryProblem,
  entryProblemText,
  type EntryProblemTexts,
  initialEntryDraft,
  memoryHit,
  productCandidates,
  withOrder,
  withProduct,
} from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import {
  confirmEntry,
  type EntryDocumentDetail,
  type EntryDraft,
  type EntryDraftItem,
  type EntryFutureDelivery,
  type EntryHistoryEntry,
  entryInvoicePath,
  type EntryProductRef,
  getEntryDefaultShares,
  getEntryDocument,
  getEntryOptions,
  isLaunched,
  listReceivedDocuments,
  RECEIVED_DOCUMENTS_ROUTE,
  receivedDocumentsQueryKey,
  saveEntryDraft,
} from '@/pages/Fiscal/prototype/receivedDocumentsService';
import { returnPath } from '@/pages/Fiscal/prototype/returnRules';

import { ProductRecordModal } from '@/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordModal';
import { newRowKey } from '@/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordSections';
import type { ProductRecordOptions } from '@/pages/CadastrosBase/Produtos/Catalogo/prototype/productRecordService';
import type { EntryDocItem, ReceivedSupplier } from '@/pages/Fiscal/prototype/receivedDocumentsService';
import { EMPTY_PRODUCT_FISCAL } from '@/utils/productFiscalCompleteness';
import type { ProductRecordData } from '@/utils/productRecordRules';

import { dateBr, dateTimeBr, fill, money, quantityBr, useNfeAuthor } from '../../Fiscal/NfeEmitidas/prototype/nfeView';

import { EntryItemDetail } from './EntryItemDetail';
import { EntryPaymentSection } from './EntryPaymentSection';

const ProductionInvoiceForm = lazy(() => import('../CreateOrUpdateInvoice'));

/** Quem abre a nota já com o XML lido (lista de produção dos DFe) segue na nota de produção. */
const hasHandoff = (state: unknown) =>
  !!state && typeof state === 'object' && (state as Record<string, unknown>).dfeXmlDraft !== undefined;

/**
 * O que o item do documento sugere ao criar o produto: descrição, unidade (se existir na lista), NCM e o vínculo
 * com o fornecedor e o código dele (D-50). A pessoa confere tudo na ficha antes de salvar.
 */
function productSuggestionFromItem(
  item: EntryDocItem,
  supplier: ReceivedSupplier,
  options: ProductRecordOptions
): Partial<ProductRecordData> {
  const unit = options.units.find((u) => u.code.toUpperCase() === item.unit.trim().toUpperCase())?.code ?? null;
  const ncmDigits = (item.ncm ?? '').replace(/\D/g, '');
  const ncm = ncmDigits.length === 8 ? `${ncmDigits.slice(0, 4)}.${ncmDigits.slice(4, 6)}.${ncmDigits.slice(6)}` : null;
  const known = options.suppliers.find(
    (s) => s.uuid === supplier.uuid || s.document.replace(/\D/g, '') === supplier.document.replace(/\D/g, '')
  );
  return {
    description: item.description.slice(0, 100),
    stock_unit: unit,
    fiscal: { ...EMPTY_PRODUCT_FISCAL, ncm },
    suppliers:
      known && item.supplier_code
        ? [
            {
              key: newRowKey('sp'),
              supplier_uuid: known.uuid,
              supplier_code: item.supplier_code,
              unit,
              conversion: 'multiply',
              factor: 1,
              is_default: true,
            },
          ]
        : [],
  };
}

/** Impedimentos que aparecem logo ao abrir (os outros, depois de tentar confirmar). */
const UPFRONT: EntryProblem['code'][] = ['supplier', 'orderCancelled', 'duplicate', 'orderRequired', 'productType'];

const HISTORY_COLOR: Record<EntryHistoryEntry['kind'], string> = {
  captured: 'semanticNeutral.400',
  uploaded: 'semanticNeutral.400',
  manifested: 'blue.600',
  draft: 'semanticNeutral.500',
  launched: 'green.600',
  linked: 'green.600',
  approval: 'orange.500',
  approved: 'green.600',
  rejected: 'red.600',
  memory_learned: 'purple.500',
  memory_corrected: 'purple.500',
  delivery_opened: 'blue.600',
  delivery_received: 'green.600',
};

/** Quantidade como a frase do simulador (até 3 casas). */
const quantityText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

type Tab = 'data' | 'history';

// ---- entrada da rota ---------------------------------------------------------------------------------------------

export default function EntryInvoicePage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const documentUuid = searchParams.get('documento');
  const orderUuid = searchParams.get('ordem');

  if (hasHandoff(location.state)) {
    return (
      <Suspense fallback={null}>
        <ProductionInvoiceForm />
      </Suspense>
    );
  }
  if (!documentUuid) return <EntryDocumentPicker orderUuid={orderUuid} />;
  return <EntryEditor key={documentUuid} documentUuid={documentUuid} orderUuid={orderUuid} />;
}

// ---- escolher o documento ----------------------------------------------------------------------------------------

function EntryDocumentPicker({ orderUuid }: { orderUuid: string | null }) {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const author = useNfeAuthor();
  const text = languageGB.receivedDocuments;
  const E = text.entry;
  const L = text.list;
  const canUpload = can('dfe_create') || can('dfe_fiscal_create') || can('nfse_create');
  const [uploadOpen, setUploadOpen] = useState(false);

  const orderQuery = useQuery({
    queryKey: purchaseOrderEntityQueryKey.detail(orderUuid ?? ''),
    queryFn: () => fetchPurchaseOrder(orderUuid as string),
    enabled: !!orderUuid,
    refetchOnWindowFocus: false,
  });
  const listQuery = useQuery({
    queryKey: [receivedDocumentsQueryKey.list, 'pending', 'all', ''],
    queryFn: () => listReceivedDocuments({ view: 'pending' }),
    refetchOnWindowFocus: false,
  });
  const order = orderQuery.data ?? null;
  const rows = (listQuery.data?.rows ?? []).filter((row) => !order || row.supplier.uuid === order.provider.uuid);
  const loading = listQuery.isLoading || (!!orderUuid && orderQuery.isLoading);

  const subtitle = order
    ? fill(E.pickOrderSubtitle, { supplier: order.provider.name, order: order.code })
    : E.pickSubtitle;
  const empty = order ? fill(E.pickOrderEmpty, { supplier: order.provider.name }) : E.pickEmpty;

  return (
    <FormContainer
      title={E.pickTitle}
      subtitle={subtitle}
      headerActions={
        canUpload ? (
          <Button title={E.actions.uploadXml} variant="secondary" type="button" onClick={() => setUploadOpen(true)} />
        ) : undefined
      }
      footer={<Button title={E.actions.back} variant="secondary" type="button" onClick={() => navigate(-1)} />}
    >
      {listQuery.isError || orderQuery.isError ? (
        <QueryErrorState
          error={listQuery.error ?? orderQuery.error}
          onRetry={() => {
            listQuery.refetch();
            if (orderUuid) orderQuery.refetch();
          }}
          isRetrying={listQuery.isFetching || orderQuery.isFetching}
        />
      ) : loading ? (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      ) : rows.length === 0 ? (
        <Text color="fg.muted" py={6}>
          {empty}
        </Text>
      ) : (
        <SimpleTable
          ariaLabel={E.pickTitle}
          columns={[
            { key: 'document', header: L.columns.document, minWidth: '180px' },
            { key: 'supplier', header: L.columns.supplier, minWidth: '200px' },
            { key: 'issued', header: E.fields.issuedAt },
            { key: 'value', header: L.columns.value, align: 'right' },
            { key: 'launch', header: L.columns.launch },
            { key: 'action', header: '', align: 'right' },
          ]}
          rows={rows.map((row) => ({
            key: row.uuid,
            cells: {
              document: documentLabel(row, text),
              supplier: row.supplier.name,
              issued: dateBr(row.issued_at),
              value: money(row.value),
              launch: <LaunchStateTag state={row.launch} text={text} />,
              action: (
                <Button
                  title={E.actions.chooseDocument}
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => navigate(entryInvoicePath({ document: row.uuid, order: orderUuid }))}
                />
              ),
            },
          }))}
        />
      )}
      <UploadXmlDialog
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        author={author}
        onUploaded={async (row) => {
          setUploadOpen(false);
          await queryClient.invalidateQueries({ queryKey: [receivedDocumentsQueryKey.list] });
          navigate(entryInvoicePath({ document: row.uuid, order: orderUuid }));
        }}
      />
    </FormContainer>
  );
}

// ---- a conferência -----------------------------------------------------------------------------------------------

function EntryEditor({ documentUuid, orderUuid }: { documentUuid: string; orderUuid: string | null }) {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const author = useNfeAuthor();
  const text = languageGB.receivedDocuments;
  const E = text.entry;
  const F = E.fields;
  const S = E.sections;

  const canEdit = can('invoices_create') || can('invoices_edit');
  const canCreateProduct = can('products_create');
  const canCompleteProduct = can('products_edit');

  const detailKey = [receivedDocumentsQueryKey.detail, documentUuid];
  const detailQuery = useQuery({
    queryKey: detailKey,
    queryFn: () => getEntryDocument(documentUuid),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const optionsQuery = useQuery({
    queryKey: [receivedDocumentsQueryKey.options],
    queryFn: getEntryOptions,
    refetchOnWindowFocus: false,
  });
  const detail = detailQuery.data;
  const options = optionsQuery.data;

  const [draft, setDraft] = useState<EntryDraft | null>(null);
  const [tab, setTab] = useState<Tab>('data');
  const [attempted, setAttempted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState<'draft' | 'confirm' | null>(null);
  const [createFor, setCreateFor] = useState<string | null>(null);
  const [completing, setCompleting] = useState<{ uuid: string; name: string } | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const launched = detail ? isLaunched(detail.launch) : false;
  // Sem "Ignorar" desde 04/12/2026 (decisão do dono, presunção 13): todo documento fica na fila até ser lançado.
  const editable = !!detail && canEdit && !launched;
  const record = detail?.launch_record ?? null;

  // O rascunho nasce do documento (ordem sugerida ou a da Ordem, memória, Operação e armazém) ou do salvo.
  useEffect(() => {
    if (!detail || !options || draft) return;
    setDraft(detail.draft ?? initialEntryDraft(detail, options, orderUuid ?? record?.order?.uuid ?? null));
  }, [detail, options, draft, orderUuid, record]);

  // Lançado: a conferência como foi confirmada (e as ordens como estavam).
  const viewDraft: EntryDraft | null = launched && record && record.draft.items.length > 0 ? record.draft : draft;
  const viewOrders = useMemo(
    () => (launched && record?.orders ? record.orders : (detail?.orders ?? [])),
    [launched, record, detail]
  );

  const shareItems = useMemo(
    () =>
      (viewDraft?.items ?? []).map((item) => ({
        key: item.key,
        operation_uuid: item.operation_uuid,
        product: item.product?.name ?? null,
      })),
    [viewDraft]
  );
  const sharesQuery = useQuery({
    queryKey: [receivedDocumentsQueryKey.shares, documentUuid, shareItems],
    queryFn: () => getEntryDefaultShares(documentUuid, shareItems),
    enabled: shareItems.length > 0,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });

  const check = useMemo(
    () =>
      detail && options && viewDraft
        ? entryCheck({
            document: detail.document,
            launched: false,
            draft: viewDraft,
            orders: viewOrders,
            options,
            shares: sharesQuery.data ?? {},
            deliveries: detail.future_deliveries ?? [],
          })
        : null,
    [detail, options, viewDraft, viewOrders, sharesQuery.data]
  );

  const problemTexts: EntryProblemTexts = {
    blocks: E.blocks,
    fiscalOperations: languageGB.fiscalOperations,
    apportionment: languageGB.fiscalKit.apportionment.errors,
    money,
    futureDelivery: {
      ...languageGB.futureDelivery.blocks,
      close: languageGB.futureDelivery.close.errors,
    },
    quantity: quantityText,
  };

  // ---- carregando / erro ----
  if (!detail || !options || !viewDraft || !check) {
    const notFound =
      detailQuery.isError && isAxiosError(detailQuery.error) && detailQuery.error.response?.status === 404;
    const failed = detailQuery.isError ? detailQuery : optionsQuery.isError ? optionsQuery : null;
    return (
      <FormContainer
        title={E.pageTitle}
        footer={
          <Button
            title={E.actions.back}
            variant="secondary"
            type="button"
            onClick={() => navigate(RECEIVED_DOCUMENTS_ROUTE)}
          />
        }
      >
        {notFound ? (
          <Text color="fg.muted" py={6}>
            {E.errors.notFound}
          </Text>
        ) : failed ? (
          <QueryErrorState error={failed.error} onRetry={() => failed.refetch()} isRetrying={failed.isFetching} />
        ) : (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
      </FormContainer>
    );
  }

  const doc = detail.document;
  const farmUuid = doc.farm?.uuid ?? null;
  const order = check.order;
  const candidates = productCandidates(options.products, order);
  const farmWarehouses = options.warehouses.filter((warehouse) => !farmUuid || warehouse.farm_uuid === farmUuid);
  const title = documentLabel(doc, text);
  const subtitle = fill(E.subtitle, { supplier: doc.supplier.name, date: dateBr(doc.issued_at) });

  // ---- mudanças no rascunho ----
  const update = (fn: (current: EntryDraft) => EntryDraft) => setDraft((current) => (current ? fn(current) : current));
  const patchItem = (key: string, changes: Partial<EntryDraftItem>, resetInstallments = true) =>
    update((current) => ({
      ...current,
      items: current.items.map((item) => (item.key === key ? { ...item, ...changes } : item)),
      installments: resetInstallments ? null : current.installments,
    }));
  const chooseOrder = (uuid: string | null) => update((current) => withOrder(current, detail, options, uuid));
  const chooseProduct = (key: string, product: EntryProductRef | null) =>
    update((current) => withProduct(current, detail, options, key, product));

  // ---- avisos ----
  const visibleProblems = editable
    ? check.problems.filter((problem) => attempted || UPFRONT.includes(problem.code))
    : [];
  const firstProblem = visibleProblems[0] ?? null;
  const problemAction = (
    problem: EntryProblem
  ): { action?: BlockNoticeAction; secondaryAction?: BlockNoticeAction } => {
    if (problem.code === 'orderRequired')
      return {
        action: { label: E.actions.createOrder, to: PURCHASE_ORDER_NEW_PATH, newTab: true },
        secondaryAction: {
          label: E.actions.openOperation,
          to: `${OPERATIONS_ROUTE}/${problem.operation.uuid}`,
          newTab: true,
        },
      };
    if (problem.code === 'productType')
      return {
        action: {
          label: E.actions.openOperation,
          to: `${OPERATIONS_ROUTE}/${problem.operation.uuid}`,
          newTab: true,
        },
      };
    return {};
  };
  const typeErrorOf = (key: string) => {
    const problem = check.problems.find((candidate) => candidate.code === 'productType' && candidate.key === key);
    return problem ? entryProblemText(problem, problemTexts).reason : null;
  };

  // ---- entrega futura e simples remessa (onda F8, ESP-20) ----
  const D = E.delivery;
  const futureDeliveries = detail.future_deliveries ?? [];
  const deliveryByUuid = (uuid: string | null) => futureDeliveries.find((delivery) => delivery.uuid === uuid) ?? null;
  const itemProduct = (item: (typeof check.items)[number]) => item.product?.name ?? item.draft.product?.name ?? null;
  const sameName = (a: string | null, b: string | null) =>
    !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  const balanceOf = (delivery: EntryFutureDelivery, product: string | null) => {
    const line = delivery.items.find((candidate) => sameName(candidate.product, product));
    return line ? { line, balance: deliveryItemBalance(line) } : null;
  };
  const deliveryOptionsFor = (item: (typeof check.items)[number]) => {
    const product = itemProduct(item);
    const serving = deliveriesFor(futureDeliveries, doc.supplier.uuid, product) as EntryFutureDelivery[];
    const chosen = deliveryByUuid(item.future_delivery_uuid);
    const list = chosen && !serving.some((delivery) => delivery.uuid === chosen.uuid) ? [chosen, ...serving] : serving;
    return list.map((delivery) => {
      const found = balanceOf(delivery, product);
      return {
        uuid: delivery.uuid,
        label: fill(D.option, {
          document: delivery.label,
          date: dateBr(delivery.issued_at),
          balance: quantityText(found?.balance ?? 0),
          unit: found?.line.unit ?? item.doc.unit,
        }),
      };
    });
  };
  const shipmentItems = check.items.filter(
    (item) => item.row.enters && item.delivery === 'shipment' && !!item.future_delivery_uuid
  );
  const ownDelivery = futureDeliveries.find((delivery) => delivery.document_uuid === documentUuid) ?? null;
  const shownDeliveries = [
    ...(ownDelivery ? [ownDelivery] : []),
    ...futureDeliveries.filter(
      (delivery) =>
        delivery.uuid !== ownDelivery?.uuid && shipmentItems.some((item) => item.future_delivery_uuid === delivery.uuid)
    ),
  ];
  /** Quanto esta remessa baixa de cada item da entrega futura. */
  const thisShipment = (deliveryUuid: string, product: string) =>
    shipmentItems
      .filter((item) => item.future_delivery_uuid === deliveryUuid && sameName(itemProduct(item), product))
      .reduce((sum, item) => sum + item.doc.quantity, 0);

  const launchNotice = (() => {
    if (!launched || !record) return null;
    const lines = [fill(E.launchInfo.launched, { date: dateTimeBr(record.at), name: record.by })];
    if (detail.launch === 'linked' && record.order) lines.push(fill(E.launchInfo.linked, { code: record.order.code }));
    if (detail.launch === 'awaitingApproval' && record.order)
      lines.push(fill(E.launchInfo.awaitingApproval, { code: record.order.code }));
    // F8: o saldo de entrega futura aberto pela nota, ou a entrega futura baixada pela remessa.
    if (ownDelivery) lines.push(D.launchedFuture);
    shownDeliveries
      .filter((delivery) => delivery.uuid !== ownDelivery?.uuid)
      .forEach((delivery) => lines.push(fill(D.launchedShipment, { document: delivery.label })));
    // F7b: o título a pagar nascido da nota (ESP-19, aceite 6), com o atalho para ele.
    const payable = detail.payable ?? null;
    if (payable) lines.push(fill(languageGB.payables.links.entryLaunched, { code: payable.code }));
    const action: BlockNoticeAction | undefined = payable
      ? { label: languageGB.payables.links.viewPayable, to: payablePath(payable.uuid) }
      : undefined;
    return { tone: 'ok' as const, reason: lines.join(' '), action };
  })();

  // ---- itens ----
  const conferenceRows: ItemConferenceRow[] = check.items.map((item) => ({
    key: item.key,
    label: item.doc.description,
    sublabel: fill(F.supplierCode, { code: item.doc.supplier_code }),
    name: item.doc.description,
    invoice: { quantity: item.doc.quantity, unit_price: item.doc.unit_price },
    order: item.line ? { quantity: item.line.quantity, unit_price: item.line.unit_price } : null,
    received: item.line ? item.line.received_quantity : null,
    balance: item.line ? item.row.balance : null,
    unit: item.doc.unit,
    state: item.row.status,
    divergences: item.row.divergences,
    price_diff_percent: item.row.price_diff_percent,
    options: item.row.options,
    decision: item.row.decision,
    detail: (
      <EntryItemDetail
        item={item}
        candidates={candidates}
        operations={options.operations}
        warehouses={farmWarehouses}
        memory={memoryHit(detail.memory, item.doc.supplier_code)}
        editable={editable}
        canCreateProduct={canCreateProduct}
        canCompleteProduct={canCompleteProduct}
        showErrors={attempted}
        typeError={typeErrorOf(item.key)}
        onProduct={(product) => chooseProduct(item.key, product)}
        onOperation={(uuid) =>
          patchItem(item.key, {
            operation_uuid: uuid,
            operation_origin: uuid ? 'changed' : null,
            decision: null,
          })
        }
        onWarehouse={(uuid) => patchItem(item.key, { warehouse_uuid: uuid, warehouse_origin: 'changed' }, false)}
        onCreateProduct={() => setCreateFor(item.key)}
        onCompleteProduct={(product) => setCompleting(product)}
        deliveryOptions={item.delivery === 'shipment' ? deliveryOptionsFor(item) : undefined}
        deliveryLabel={deliveryByUuid(item.future_delivery_uuid)?.label ?? null}
        onDelivery={(uuid) => patchItem(item.key, { future_delivery_uuid: uuid }, false)}
        text={text}
      />
    ),
  }));

  // ---- ordem ----
  const selectableOrders = detail.orders.filter(
    (candidate) => (candidate.open && !candidate.cancelled) || candidate.uuid === viewDraft.order_uuid
  );
  const orderOptions: Option<string>[] = [
    { value: '', label: E.noOrder },
    ...selectableOrders.map((candidate) => ({
      value: candidate.uuid,
      label: fill(E.orderOption, {
        code: candidate.code,
        farm: candidate.farm.description,
        total: money(candidate.total),
      }),
    })),
  ];
  const suggested = !!order && viewDraft.order_origin === 'suggested' && order.uuid === detail.suggested_order_uuid;

  // ---- impostos ----
  const taxTotals = doc.items.reduce(
    (sum, item) => ({
      icms: sum.icms + item.taxes.icms,
      ipi: sum.ipi + item.taxes.ipi,
      pis: sum.pis + item.taxes.pis,
      cofins: sum.cofins + item.taxes.cofins,
    }),
    { icms: 0, ipi: 0, pis: 0, cofins: 0 }
  );

  // ---- salvar e confirmar ----
  const afterChange = async (next: EntryDocumentDetail) => {
    queryClient.setQueryData(detailKey, next);
    await queryClient.invalidateQueries({ queryKey: [receivedDocumentsQueryKey.list] });
  };

  const saveDraft = async () => {
    if (!draft) return;
    setBusy('draft');
    try {
      await afterChange(await saveEntryDraft(documentUuid, draft, author));
      toaster.success({ title: E.toasts.draftSaved });
    } catch (error) {
      toaster.error({ title: E.actions.saveDraft, description: extractApiErrorMessage(error) });
    } finally {
      setBusy(null);
    }
  };

  const askConfirm = () => {
    if (check.blocked) {
      // O aviso (C-16) aparece no topo com o motivo e o próximo passo; a tela vai até ele.
      setAttempted(true);
      window.setTimeout(() => noticeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
      return;
    }
    setConfirmOpen(true);
  };

  const confirm = async () => {
    if (!draft) return;
    setBusy('confirm');
    try {
      const result = await confirmEntry(documentUuid, draft, author);
      await afterChange(result.detail);
      await queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list });
      await queryClient.invalidateQueries({ queryKey: [futureDeliveryQueryKey.list] });
      setConfirmOpen(false);
      const code = result.order_code ?? '';
      toaster.success({
        title:
          result.result === 'linked'
            ? fill(E.toasts.linked, { code })
            : result.result === 'awaiting_approval'
              ? fill(E.toasts.awaitingApproval, { code })
              : E.toasts.launched,
      });
    } catch (error) {
      toaster.error({ title: E.actions.confirm, description: extractApiErrorMessage(error) });
    } finally {
      setBusy(null);
    }
  };

  const confirmLines = (() => {
    const CD = E.confirmDialog;
    // Onda F8: a entrega futura não entra no estoque agora (linha própria abaixo).
    const entering = check.items.filter((item) => item.row.enters && item.delivery !== 'future');
    const lines: string[] = [];
    const sumOf = (list: typeof entering) =>
      money(round2(list.reduce((sum, item) => sum + item.doc.quantity * item.doc.unit_price, 0)));
    const part = (destination: 'stock' | 'expense' | 'asset', one: string, many: string) => {
      const list = entering.filter((item) => item.destination === destination);
      if (list.length === 0) return;
      lines.push(fill(countLabel(list.length, one, many), { value: sumOf(list) }));
    };
    part('stock', CD.stockOne, CD.stockMany);
    part('expense', CD.expenseOne, CD.expenseMany);
    part('asset', CD.assetOne, CD.assetMany);
    if (check.future_items.length > 0)
      lines.push(
        fill(countLabel(check.future_items.length, CD.futureOne, CD.futureMany), {
          value: sumOf(check.future_items),
        })
      );
    shipmentItems.forEach((item) =>
      lines.push(
        fill(CD.shipment, {
          quantity: quantityText(item.doc.quantity),
          unit: item.doc.unit,
          product: itemProduct(item) ?? item.doc.description,
          document: deliveryByUuid(item.future_delivery_uuid)?.label ?? '',
        })
      )
    );
    // Decisão do dono (04/12/2026, presunções 9 e 11): a nota de entrada nunca vai à alçada; o saldo baixa agora.
    if (order && check.receive.length > 0) lines.push(fill(CD.order, { code: order.code }));
    return lines;
  })();

  // ---- histórico ----
  const historyItems = [...detail.history].reverse().map((entry, index) => {
    const params: Record<string, string> = { ...entry.params };
    if (entry.kind === 'manifested' && params.event) {
      params.event = text.manifest.events[params.event as keyof typeof text.manifest.events] ?? params.event;
    }
    return {
      key: `${entry.kind}-${entry.at}-${index}`,
      color: HISTORY_COLOR[entry.kind],
      header: <Text fontWeight="semibold">{fill(E.history.kinds[entry.kind], params)}</Text>,
      date: dateTimeBr(entry.at),
      meta: entry.by || undefined,
      description: entry.kind === 'manifested' && entry.params.reason ? entry.params.reason : undefined,
    };
  });

  // ---- entrega futura (onda F8): o saldo que a nota abre ou baixa (C-17) ----
  const FDB = languageGB.futureDelivery.balance;
  const futurePreview = !ownDelivery && check.future_items.length > 0;
  // Presunção 16 (04/12/2026): a safra da entrega futura é escolhida por quem confere, como na NF-e (FE-40).
  const showHarvest = !!ownDelivery || check.future_items.length > 0;
  const harvestOptions: Option<string>[] = (options.harvests ?? []).map((item) => ({
    value: item,
    label: item,
  }));
  const deliverySection =
    shownDeliveries.length > 0 || futurePreview ? (
      <FormSection title={D.field} hint={shipmentItems.length > 0 ? D.shipmentHint : D.futureHint} columns={1}>
        <Stack gap={4}>
          {showHarvest &&
            (editable ? (
              <Box maxW="320px">
                <Select
                  name="harvest"
                  label={D.harvest}
                  placeholder={D.harvestPlaceholder}
                  options={harvestOptions}
                  value={harvestOptions.find((option) => option.value === (viewDraft.harvest ?? '')) ?? null}
                  onChange={(selected) =>
                    update((current) => ({
                      ...current,
                      harvest: (selected as Option<string> | null)?.value || null,
                    }))
                  }
                />
              </Box>
            ) : (
              <DetailGrid items={[{ itemKey: 'harvest', label: D.harvest, value: viewDraft.harvest ?? '—' }]} />
            ))}
          {futurePreview && (
            <ItemBalance
              ariaLabel={fill(D.balanceAria, { document: title })}
              labels={{
                item: FDB.item,
                original: FDB.purchased,
                moved: FDB.received,
                balance: FDB.balance,
              }}
              formatQuantity={quantityText}
              rows={check.future_items.map((item) => ({
                key: item.key,
                label: itemProduct(item) ?? item.doc.description,
                original: item.doc.quantity,
                moved: 0,
                unit: item.doc.unit,
              }))}
            />
          )}
          {shownDeliveries.map((delivery) => {
            const touched = delivery.uuid !== ownDelivery?.uuid;
            return (
              <Stack key={delivery.uuid} gap={2}>
                {shownDeliveries.length > 1 || touched ? <Text fontWeight="semibold">{delivery.label}</Text> : null}
                <ItemBalance
                  ariaLabel={fill(D.balanceAria, { document: delivery.label })}
                  labels={{
                    item: FDB.item,
                    original: FDB.purchased,
                    moved: FDB.received,
                    balance: FDB.balance,
                  }}
                  formatQuantity={quantityText}
                  rows={delivery.items.map((line) => ({
                    key: line.key,
                    label: line.product,
                    original: line.purchased,
                    moved: line.received,
                    unit: line.unit,
                  }))}
                  entry={
                    touched
                      ? {
                          header: D.thisShipment,
                          minWidth: '120px',
                          render: (row) => {
                            const quantity = thisShipment(delivery.uuid, String(row.label));
                            return (
                              <Text css={{ fontVariantNumeric: 'tabular-nums' }}>
                                {quantity > 0 ? `${quantityText(quantity)} ${row.unit ?? ''}`.trim() : '—'}
                              </Text>
                            );
                          },
                        }
                      : undefined
                  }
                />
              </Stack>
            );
          })}
          {shownDeliveries.length > 0 && (
            <Flex>
              <Button
                title={D.openPanel}
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => navigate(FUTURE_DELIVERY_ROUTE)}
              />
            </Flex>
          )}
        </Stack>
      </FormSection>
    ) : null;

  // ---- a tela ----
  const dataView = (
    <Stack gap={2}>
      {launchNotice && (
        <BlockNotice
          tone={launchNotice.tone}
          reason={launchNotice.reason}
          action={'action' in launchNotice ? launchNotice.action : undefined}
          mt={0}
        />
      )}
      {editable && detail.band_rejected_at && (
        <BlockNotice reason={fill(E.launchInfo.rejectedBand, { date: dateTimeBr(detail.band_rejected_at) })} mt={0} />
      )}
      {firstProblem && (
        <Box ref={noticeRef}>
          <BlockNotice
            mt={0}
            reason={entryProblemText(firstProblem, problemTexts).reason}
            nextStep={entryProblemText(firstProblem, problemTexts).nextStep}
            items={
              visibleProblems.length > 1
                ? visibleProblems.slice(1).map((problem, index) => ({
                    key: `${problem.code}-${index}`,
                    text: entryProblemText(problem, problemTexts).reason,
                    action: problemAction(problem).action,
                  }))
                : undefined
            }
            {...problemAction(firstProblem)}
          />
        </Box>
      )}

      <Box pt={2}>
        <FormSection title={S.document} columns={1}>
          <Stack gap={4}>
            <DetailGrid
              columns={{ base: 1, sm: 2, lg: 3 }}
              gap={4}
              items={[
                {
                  itemKey: 'supplier',
                  label: F.supplier,
                  value: doc.supplier.document
                    ? `${doc.supplier.name} · ${formatDocument(doc.supplier.document)}`
                    : doc.supplier.name,
                },
                { itemKey: 'number', label: F.number, value: title },
                { itemKey: 'issued', label: F.issuedAt, value: dateBr(doc.issued_at) },
                { itemKey: 'farm', label: F.farm, value: doc.farm?.name },
                { itemKey: 'value', label: F.value, value: money(doc.value) },
              ]}
            />
            {doc.access_key && (
              <DetailGrid
                columns={1}
                items={[
                  {
                    itemKey: 'key',
                    label: F.key,
                    // Em grupos de 4, como no DANFE.
                    value: (
                      <Text as="span" css={{ fontVariantNumeric: 'tabular-nums' }}>
                        {doc.access_key.replace(/(\d{4})(?=\d)/g, '$1 ')}
                      </Text>
                    ),
                  },
                ]}
              />
            )}
          </Stack>
        </FormSection>
      </Box>

      <FormSection title={S.order} columns={1}>
        <Stack gap={4}>
          {editable ? (
            <Flex gap={3} align="flex-end" wrap="wrap">
              <Box flex="1" minW="260px" maxW="560px">
                <Select
                  name="order_uuid"
                  label={F.order}
                  options={orderOptions}
                  noClearable
                  value={orderOptions.find((option) => option.value === (viewDraft.order_uuid ?? '')) ?? null}
                  onChange={(selected) => chooseOrder((selected as Option<string> | null)?.value || null)}
                />
              </Box>
              {suggested && (
                <Flex align="center" gap={1} pb="9px">
                  <Badge label={E.orderSuggested} variant="info" />
                  <HintIcon label={E.orderSuggestedHint} />
                </Flex>
              )}
              {order && (
                <Box pb="9px">
                  <RouterLink to={purchaseOrderEntityPath(order.uuid)} target="_blank" rel="noopener noreferrer">
                    <Text as="span" fontSize="sm" fontWeight="semibold" textDecoration="underline" color="primary.main">
                      {E.openOrder}
                    </Text>
                  </RouterLink>
                </Box>
              )}
            </Flex>
          ) : (
            <DetailGrid
              items={[
                {
                  itemKey: 'order',
                  label: F.order,
                  value: order ? (
                    <RouterLink to={purchaseOrderEntityPath(order.uuid)} target="_blank" rel="noopener noreferrer">
                      <Text as="span" textDecoration="underline">
                        {order.code}
                      </Text>
                    </RouterLink>
                  ) : (
                    E.noOrder
                  ),
                },
              ]}
            />
          )}
          {order && (
            <ItemBalance
              ariaLabel={fill(E.orderBalanceAria, { code: order.code })}
              formatQuantity={quantityBr}
              rows={order.lines
                .filter((line) => !line.cancelled)
                .map((line) => ({
                  key: line.uuid,
                  label: line.product,
                  sublabel: line.operation?.name,
                  original: line.quantity,
                  moved: line.received_quantity,
                }))}
            />
          )}
        </Stack>
      </FormSection>

      {deliverySection}

      <FormSection title={S.items} columns={1}>
        <ItemConference
          rows={conferenceRows}
          ariaLabel={E.conferenceAria}
          readOnly={!editable}
          withOrder={!!order}
          formatQuantity={quantityBr}
          formatMoney={money}
          onDecision={(key, decision) => patchItem(key, { decision: decision as EntryDecision })}
        />
      </FormSection>

      <AdvancedSection title={S.taxes} hint={E.taxes.hint} storageKey="nota-entrada.impostos">
        <SimpleTable
          ariaLabel={S.taxes}
          columns={[
            { key: 'item', header: E.taxes.columns.item, minWidth: '200px' },
            { key: 'icms', header: E.taxes.columns.icms, align: 'right' },
            { key: 'ipi', header: E.taxes.columns.ipi, align: 'right' },
            { key: 'pis', header: E.taxes.columns.pis, align: 'right' },
            { key: 'cofins', header: E.taxes.columns.cofins, align: 'right' },
          ]}
          rows={[
            ...doc.items.map((item) => ({
              key: item.key,
              cells: {
                item: item.description,
                icms: money(item.taxes.icms),
                ipi: money(item.taxes.ipi),
                pis: money(item.taxes.pis),
                cofins: money(item.taxes.cofins),
              },
            })),
            {
              key: 'total',
              cells: {
                item: <Text fontWeight="semibold">{E.taxes.total}</Text>,
                icms: <Text fontWeight="semibold">{money(taxTotals.icms)}</Text>,
                ipi: <Text fontWeight="semibold">{money(taxTotals.ipi)}</Text>,
                pis: <Text fontWeight="semibold">{money(taxTotals.pis)}</Text>,
                cofins: <Text fontWeight="semibold">{money(taxTotals.cofins)}</Text>,
              },
            },
          ]}
        />
      </AdvancedSection>

      <Box pt={4}>
        <FormSection title={S.payment} columns={1}>
          <EntryPaymentSection
            check={check}
            draft={viewDraft}
            farmUuid={farmUuid}
            editable={editable}
            author={author}
            onChange={(patch) => update((current) => ({ ...current, ...patch }))}
            text={text}
          />
        </FormSection>
      </Box>
    </Stack>
  );

  const footer = (
    <>
      <Button
        title={E.actions.back}
        variant="secondary"
        type="button"
        onClick={() => navigate(RECEIVED_DOCUMENTS_ROUTE)}
      />
      {/* Onda F8 (ESP-16; premissa PF8-1): a nota lançada com saldo oferece a devolução a partir do documento. */}
      {detail.returnable && can('nfe_create') && (
        <Button
          title={E.actions.returnDocument}
          variant="secondary"
          type="button"
          onClick={() => navigate(returnPath('entry', documentUuid))}
        />
      )}
      {editable && (
        <>
          <Button
            title={E.actions.saveDraft}
            variant="secondary"
            type="button"
            onClick={saveDraft}
            loading={busy === 'draft'}
            disabled={busy !== null}
          />
          <Button title={E.actions.confirm} type="button" onClick={askConfirm} disabled={busy !== null} />
        </>
      )}
    </>
  );

  const createItem = createFor ? (doc.items.find((item) => item.key === createFor) ?? null) : null;

  return (
    <FormContainer
      title={title}
      subtitle={subtitle}
      headerActions={<LaunchStateTag state={detail.launch} text={text} />}
      footer={footer}
    >
      <Tabs.Root
        value={tab}
        onValueChange={(details: { value: string }) => setTab(details.value as Tab)}
        variant="outline"
      >
        <Tabs.List>
          <Tabs.Trigger value="data">{E.tabs.data}</Tabs.Trigger>
          <Tabs.Trigger value="history">{E.tabs.history}</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="data">
          <Box pt={4}>{dataView}</Box>
        </Tabs.Content>
        <Tabs.Content value="history">
          <Box pt={4}>
            {historyItems.length === 0 ? (
              <Text color="fg.muted">{E.history.empty}</Text>
            ) : (
              <EventTimeline items={historyItems} ariaLabel={E.history.ariaLabel} />
            )}
          </Box>
        </Tabs.Content>
      </Tabs.Root>

      <ProportionalConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirm}
        action="confirm_entry"
        title={E.confirmDialog.title}
        size="md"
        description={
          <Stack gap={2}>
            {confirmLines.map((line) => (
              <Text key={line}>{line}</Text>
            ))}
          </Stack>
        }
        confirmLabel={E.confirmDialog.confirm}
        loading={busy === 'confirm'}
      />

      {createItem && (
        // Pedido do dono (07/12/2026): criar o produto é a mesma ficha com abas, num passo só (a etapa Fiscal já vem
        // dentro dela; não abre mais o painel de completar depois). O documento sugere descrição, unidade, NCM e o
        // vínculo com o fornecedor e o código dele (D-50), para o próximo documento já reconhecer o item.
        <ProductRecordModal
          isOpen
          onClose={() => setCreateFor(null)}
          initial={(options) => productSuggestionFromItem(createItem, doc.supplier, options)}
          onCreated={async (product) => {
            const key = createItem.key;
            setCreateFor(null);
            // O produto novo já entra nas opções (tipo e armazém padrão) antes de ir para o item.
            const fresh = await queryClient.fetchQuery({
              queryKey: [receivedDocumentsQueryKey.options],
              queryFn: getEntryOptions,
              staleTime: 0,
            });
            update((current) =>
              withProduct(current, detail, fresh, key, {
                uuid: product.uuid,
                name: product.description,
              })
            );
          }}
        />
      )}

      <NfeProductPanel
        product={completing}
        onClose={() => setCompleting(null)}
        nfeUuid={null}
        canEdit={canCompleteProduct}
        author={author}
        onSaved={async () => {
          await queryClient.invalidateQueries({ queryKey: [receivedDocumentsQueryKey.options] });
        }}
      />
    </FormContainer>
  );
}
