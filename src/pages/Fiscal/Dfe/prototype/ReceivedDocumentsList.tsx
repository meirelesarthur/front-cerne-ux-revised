// src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — DOCUMENTOS RECEBIDOS (T-12,
// ESP-18). Rota /fiscal/dfes, só com `FISCAL_PROTOTYPE`; sem a flag, a lista de produção (`../index.tsx`).
//   - lista única de NF-e e NFS-e, com a manifestação e a situação do lançamento (regras 1 e 2); "NFSe
//     Recebidas" abre esta lista já no tipo NFS-e (`?tipo=nfse`), e os itens de menu de hoje continuam (D-14);
//   - 04/12/2026 (decisões do dono): o CT-e recebido fica fora (está em Gestão Fiscal › CT-e › Manifestar CTe) e a lista
//     filtra pelo emissor da fazenda que recebeu o documento (uma fazenda pode ter vários emissores), com a coluna
//     Emissor. Como hoje, o filtro é de um emissor só; aqui ele é opcional ("Todos os emissores") para as visões
//     contarem a fila inteira (no Cerne de hoje a lista só abre depois de escolher o emissor);
//   - visões prontas ("A lançar", "Com divergência", ...) e os filtros salvos da pessoa (regra 6);
//   - manifestação de um ou em lote (até 20; só NF-e), lançar pela nota de entrada por conferência (T-13), lançar
//     retorno e animal pelos fluxos de hoje, baixar e enviar o XML (desde 04/12/2026, decisão do dono, presunção 13:
//     sem "Ignorar" nem "Ignorados"; todo documento fica na fila até ser lançado);
//   - a ordem de compra sugerida (ou a vinculada) aparece na linha (regra 4);
//   - onda F8: a nota lançada com saldo oferece "Devolver" (devolução a partir do documento, ESP-16);
//   - 07/12/2026 (decisões do dono): "Todos os emissores" é opção explícita do filtro (substitui a PF7-32); "Nota sem
//     XML" é o caminho secundário, com motivo obrigatório (substitui a PF7-7; o documento digitado aparece com a
//     etiqueta "Digitada", sem XML para baixar e sem manifestação); a fila vazia sem filtro mostra o vazio guiado
//     com a próxima ação ("Enviar XML" e "Nota sem XML");
//   - 29/12/2026 (front oficial): "Aguardando aprovação" sai; visão "Digitadas"; 20 por página; "Baixar DANFE" e
//     "Excluir nota digitada" (só a não lançada, `invoices_delete`); "Nota sem XML" pede `invoices_create`; a ordem
//     abre pelo código e a que foi escolhida no rascunho aparece como "Escolhida"; a falha da captura diz o emissor
//     (`CaptureFailureNotice`); excluir o filtro salvo pede confirmação.
// Quem só consulta (Contador) vê tudo e abre o documento em leitura; as ações seguem as permissões de hoje.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Icon, Link, Spinner, Stack, Text } from '@chakra-ui/react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { FiCheckSquare, FiCornerUpLeft, FiDownload, FiEye, FiFileText, FiTrash2 } from 'react-icons/fi';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { Select } from '@/components/Form/Select';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge } from '@/components/ui/Badge';
import { BulkActionBar } from '@/components/ui/BulkActionBar';
import { Checkbox } from '@/components/ui/checkbox';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { HintIcon } from '@/components/ui/HintIcon';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';
import { ViewSelect } from '@/components/ui/ViewSelect';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import type { Option } from '@/@types/option';

import { downloadBlob } from '@/utils/downloadBlob';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { purchaseOrderEntityPath } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';
import {
  deleteManualDocument,
  deleteSavedFilter,
  entryInvoicePath,
  getDocumentDanfe,
  getDocumentXml,
  isPendingLaunch,
  listReceivedDocuments,
  listSavedFilters,
  MANIFEST_BATCH_MAX,
  RECEIVED_VIEWS,
  receivedDocumentsQueryKey,
  type ReceivedDocumentRow,
  type ReceivedKind,
  type ReceivedView,
  type SavedReceivedFilter,
} from '@/pages/Fiscal/prototype/receivedDocumentsService';
import { returnPath } from '@/pages/Fiscal/prototype/returnRules';

import { dateBr, dateTimeBr, fill, money, useNfeAuthor } from '../../NfeEmitidas/prototype/nfeView';

import { CaptureFailureNotice } from './CaptureFailureNotice';
import { ManifestDialog, ManualEntryDialog, SaveFilterDialog, UploadXmlDialog } from './ReceivedDocumentsDialogs';
import { documentLabel, LaunchStateTag, ManifestCell } from './receivedDocumentsView';

type KindFilter = 'all' | ReceivedKind;
const KINDS: KindFilter[] = ['all', 'nfe', 'nfse'];
const SAVED_PREFIX = 'saved:';

const kindFromQuery = (value: string | null): KindFilter =>
  value === 'nfe' || value === 'nfse' ? value : 'all';

export default function ReceivedDocumentsList() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { can } = usePermissions();
  const author = useNfeAuthor();
  const text = languageGB.receivedDocuments;
  const L = text.list;

  const canManifest = can('dfe_manifest') || can('dfe_fiscal_manifest');
  const canLaunch = can('dfe_launch') || can('dfe_fiscal_launch') || can('nfse_launch');
  const canXml = can('dfe_xml') || can('dfe_fiscal_xml') || can('nfse_xml');
  const canDanfeNfe = can('dfe_danfe') || can('dfe_fiscal_danfe');
  const canDanfeNfse = can('nfse_danfe');
  const canUpload = can('dfe_create') || can('dfe_fiscal_create') || can('nfse_create');
  const canManual = can('invoices_create');
  const canDeleteManual = can('invoices_delete');
  // Devolução a partir do documento (onda F8, premissa PF8-1): quem emite NF-e devolve.
  const canReturn = can('nfe_create');

  // ---- filtros ----
  const [view, setView] = useState<ReceivedView>('pending');
  const [kind, setKind] = useState<KindFilter>(() => kindFromQuery(searchParams.get('tipo')));
  const [issuer, setIssuer] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeSaved, setActiveSaved] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const resetSelection = () => setSelected([]);
  /** Todo filtro que muda volta à primeira página, sem seleção. */
  const restart = () => {
    setPage(1);
    resetSelection();
  };
  // O tipo fica no endereço (`?tipo=`): recarregar a página ou voltar mantém o que a pessoa escolheu.
  const chooseKind = (next: KindFilter) => {
    setKind(next);
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        if (next === 'all') params.delete('tipo');
        else params.set('tipo', next);
        return params;
      },
      { replace: true }
    );
  };
  const changeView = (next: ReceivedView) => {
    setView(next);
    setActiveSaved(null);
    restart();
  };

  const listQuery = useQuery({
    queryKey: [receivedDocumentsQueryKey.list, view, kind, issuer, search, page],
    queryFn: () =>
      listReceivedDocuments({ view, kind: kind === 'all' ? undefined : kind, issuer: issuer ?? undefined, search, page }),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
  const savedQuery = useQuery({
    queryKey: [receivedDocumentsQueryKey.filters, author.name],
    queryFn: () => listSavedFilters(author),
    refetchOnWindowFocus: false,
  });
  const rows = listQuery.data?.rows ?? [];
  const counts = listQuery.data?.counts;
  const capture = listQuery.data?.capture;
  const pages = listQuery.data?.pages ?? 1;
  // Excluir a última nota da última página leva para a página que sobrou.
  const currentPage = Math.min(page, pages);
  const saved = savedQuery.data ?? [];
  // 07/12/2026 (decisão do dono): "Todos os emissores" é opção explícita, a primeira da lista (valor vazio).
  const issuerOptions: Option[] = [
    { value: '', label: L.issuerAll },
    ...(listQuery.data?.issuers ?? []).map((item) => ({ value: item.uuid, label: item.name })),
  ];
  const issuerValue = issuerOptions.find((option) => option.value === (issuer ?? '')) ?? issuerOptions[0];

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: [receivedDocumentsQueryKey.list] });
  };

  const applySaved = (filter: SavedReceivedFilter) => {
    setView(filter.filter.view ?? 'pending');
    chooseKind(filter.filter.kind ?? 'all');
    setIssuer(filter.filter.issuer ?? null);
    setSearch(filter.filter.search ?? '');
    setActiveSaved(filter.uuid);
    restart();
  };

  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const removeSaved = async () => {
    if (!activeSaved) return;
    setRemoving(true);
    try {
      await deleteSavedFilter(activeSaved, author);
      setActiveSaved(null);
      setConfirmRemove(false);
      toaster.success({ title: L.toasts.filterDeleted });
      await queryClient.invalidateQueries({ queryKey: [receivedDocumentsQueryKey.filters] });
    } catch (error) {
      toaster.error({ title: L.deleteFilter, description: extractApiErrorMessage(error) });
    } finally {
      setRemoving(false);
    }
  };

  // ---- seleção (manifestação em lote: só NF-e, até 20) ----
  // A nota digitada (sem XML) não tem manifestação.
  const canBeManifested = (row: ReceivedDocumentRow) => row.kind === 'nfe' && row.source !== 'manual';
  const selectable = rows.filter(canBeManifested);
  const selectedRows = rows.filter((row) => selected.includes(row.uuid));
  const toggle = (row: ReceivedDocumentRow) => {
    if (selected.includes(row.uuid)) {
      setSelected(selected.filter((uuid) => uuid !== row.uuid));
      return;
    }
    if (selected.length >= MANIFEST_BATCH_MAX) {
      toaster.warning({ title: fill(L.selectionLimit, { max: MANIFEST_BATCH_MAX }) });
      return;
    }
    setSelected([...selected, row.uuid]);
  };
  const pageSelected = selectable.length > 0 && selectable.every((row) => selected.includes(row.uuid));
  const pagePartly = !pageSelected && selectable.some((row) => selected.includes(row.uuid));
  const togglePage = () => {
    if (pageSelected || pagePartly) {
      resetSelection();
      return;
    }
    if (selectable.length > MANIFEST_BATCH_MAX) toaster.warning({ title: fill(L.selectionLimit, { max: MANIFEST_BATCH_MAX }) });
    setSelected(selectable.slice(0, MANIFEST_BATCH_MAX).map((row) => row.uuid));
  };

  // ---- ações da linha ----
  const [manifestRows, setManifestRows] = useState<ReceivedDocumentRow[]>([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);

  const download = async (row: ReceivedDocumentRow) => {
    try {
      const file = await getDocumentXml(row.uuid);
      downloadBlob(new Blob([file.xml], { type: 'application/xml' }), file.file_name);
    } catch (error) {
      toaster.error({ title: L.actions.downloadXml, description: extractApiErrorMessage(error) });
    }
  };

  const downloadDanfe = async (row: ReceivedDocumentRow) => {
    try {
      const file = await getDocumentDanfe(row.uuid);
      downloadBlob(new Blob([file.pdf], { type: 'application/pdf' }), file.file_name);
    } catch (error) {
      toaster.error({ title: L.actions.downloadDanfe, description: extractApiErrorMessage(error) });
    }
  };

  // Nota digitada ainda não lançada: a recusa (ex.: já lançada) aparece com a frase do servidor.
  const [toDelete, setToDelete] = useState<ReceivedDocumentRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const removeManual = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteManualDocument(toDelete.uuid);
      setToDelete(null);
      toaster.success({ title: L.toasts.manualDeleted });
      await refresh();
    } catch (error) {
      toaster.error({ title: L.actions.deleteManual, description: extractApiErrorMessage(error) });
    } finally {
      setDeleting(false);
    }
  };

  const openEntry = (row: ReceivedDocumentRow) => navigate(entryInvoicePath({ document: row.uuid }));

  const actionsFor = (row: ReceivedDocumentRow) => {
    const pending = isPendingLaunch(row.launch);
    const isNfe = row.kind === 'nfe';
    const typed = row.source === 'manual';
    return (
      <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
        <Actions size="sm" aria-label={fill(L.actionsLabel, { document: documentLabel(row, text) })}>
          {pending && canLaunch ? (
            <Actions.Item icon={<Icon as={FiCheckSquare} />} onClick={() => openEntry(row)}>
              {L.actions.launch}
            </Actions.Item>
          ) : (
            <Actions.Item icon={<Icon as={FiEye} />} onClick={() => openEntry(row)}>
              {L.actions.viewLaunch}
            </Actions.Item>
          )}
          {pending && canLaunch && isNfe && (
            <Actions.Item icon={<Icon as={FiCheckSquare} />} onClick={() => navigate(`/fiscal/dfes/${row.uuid}/retorno`)}>
              {L.actions.launchReturn}
            </Actions.Item>
          )}
          {pending && canLaunch && isNfe && (
            <Actions.Item icon={<Icon as={FiCheckSquare} />} onClick={() => navigate('/operacional/compra-animais/novo')}>
              {L.actions.launchAnimal}
            </Actions.Item>
          )}
          {row.returnable && canReturn && (
            <Actions.Item icon={<Icon as={FiCornerUpLeft} />} onClick={() => navigate(returnPath('entry', row.uuid))}>
              {L.actions.returnDocument}
            </Actions.Item>
          )}
          {canManifest && isNfe && !typed && (
            <Actions.Item icon={<Icon as={FiFileText} />} onClick={() => setManifestRows([row])}>
              {L.actions.manifest}
            </Actions.Item>
          )}
          {canXml && !typed && (
            <Actions.Item icon={<Icon as={FiDownload} />} onClick={() => void download(row)}>
              {L.actions.downloadXml}
            </Actions.Item>
          )}
          {!typed && (isNfe ? canDanfeNfe : canDanfeNfse) && (
            <Actions.Item icon={<Icon as={FiFileText} />} onClick={() => void downloadDanfe(row)}>
              {L.actions.downloadDanfe}
            </Actions.Item>
          )}
          {typed && pending && canDeleteManual && (
            <>
              <Actions.Separator />
              <Actions.Item icon={<Icon as={FiTrash2} />} tone="danger" onClick={() => setToDelete(row)}>
                {L.actions.deleteManual}
              </Actions.Item>
            </>
          )}
        </Actions>
      </Flex>
    );
  };

  // ---- tabela ----
  const columns: SimpleTableColumn[] = [
    ...(canManifest
      ? [
          {
            key: 'select',
            header: (
              <Checkbox
                size="sm"
                checked={pageSelected ? true : pagePartly ? 'indeterminate' : false}
                onCheckedChange={togglePage}
                disabled={selectable.length === 0}
                aria-label={L.selectPage}
              />
            ),
          },
        ]
      : []),
    { key: 'document', header: L.columns.document, minWidth: '150px' },
    { key: 'supplier', header: L.columns.supplier, minWidth: '190px' },
    { key: 'issuer', header: L.columns.issuer, minWidth: '160px' },
    { key: 'value', header: L.columns.value, align: 'right' },
    { key: 'manifest', header: L.columns.manifest },
    // A ordem (sugerida, escolhida ou vinculada) fica sob a situação do lançamento: uma coluna a menos em 1366 px.
    { key: 'launch', header: L.columns.launch },
    { key: 'actions', header: '' },
  ];

  const orderLine = (row: ReceivedDocumentRow) => {
    if (!row.order) return null;
    const { relation, uuid, code } = row.order;
    const tag = relation === 'linked' ? L.orderLinked : relation === 'chosen' ? L.orderChosen : L.orderSuggested;
    return (
      <Flex gap={1} align="center" wrap="nowrap">
        <Link asChild fontSize="sm" whiteSpace="nowrap">
          <RouterLink
            to={purchaseOrderEntityPath(uuid)}
            aria-label={`${L.columns.order}: ${code}`}
            onClick={(event) => event.stopPropagation()}
          >
            {code}
          </RouterLink>
        </Link>
        <Badge label={tag} variant={relation === 'linked' ? 'success' : relation === 'chosen' ? 'neutral' : 'info'} />
      </Flex>
    );
  };

  const tableRows: SimpleTableRow[] = rows.map((row) => ({
    key: row.uuid,
    cells: {
      select: (
        <Box onClick={(event) => event.stopPropagation()}>
          <Checkbox
            size="sm"
            checked={selected.includes(row.uuid)}
            onCheckedChange={() => toggle(row)}
            disabled={!canBeManifested(row)}
            aria-label={fill(L.selectRow, { document: documentLabel(row, text) })}
          />
        </Box>
      ),
      document: (
        <Stack gap={0}>
          <Text fontWeight="medium" whiteSpace="nowrap">
            {documentLabel(row, text)}
          </Text>
          <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap">
            {dateBr(row.issued_at)}
          </Text>
          {row.source === 'manual' && (
            <Flex mt={1} gap={1} align="center">
              <Badge label={text.manual.sources.manual} variant="neutral" />
              {row.manual_reason && (
                <HintIcon
                  label={fill(text.manual.sourceReason, {
                    reason: row.manual_reason_text ?? text.manual.reasons[row.manual_reason],
                  })}
                />
              )}
            </Flex>
          )}
        </Stack>
      ),
      supplier: (
        <Stack gap={0} minW={0}>
          <Text fontWeight="medium" lineClamp="1">
            {row.supplier.name}
          </Text>
          <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap">
            {row.supplier.document || '—'}
          </Text>
        </Stack>
      ),
      issuer: row.issuer ? (
        <Stack gap={0} minW={0}>
          <Text lineClamp="1">{row.issuer.name}</Text>
          {row.issuer.ie && (
            <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap">
              {fill(L.issuerIe, { ie: row.issuer.ie })}
            </Text>
          )}
        </Stack>
      ) : (
        <Text color="fg.muted">—</Text>
      ),
      value: (
        <Text whiteSpace="nowrap" css={{ fontVariantNumeric: 'tabular-nums' }}>
          {money(row.value)}
        </Text>
      ),
      manifest: <ManifestCell state={row.manifest} text={text} />,
      launch: (
        <Stack gap={1} align="flex-start">
          <LaunchStateTag state={row.launch} text={text} />
          {orderLine(row)}
        </Stack>
      ),
      actions: actionsFor(row),
    },
  }));

  const viewOptions = [
    // "Digitadas" corta a lista pela origem, não pela situação: aparece sem contagem, como no front oficial.
    ...RECEIVED_VIEWS.map((key) => ({
      key: key as string,
      label: L.views[key],
      count: key === 'manual' ? undefined : counts?.[key],
    })),
    ...saved.map((filter) => ({ key: `${SAVED_PREFIX}${filter.uuid}`, label: filter.name, icon: 'star' as const })),
  ];
  // A visão de abertura ("A lançar") e "Todos" não contam como filtro: vazias, mostram o vazio guiado (07/12/2026).
  const filtered = !!search || kind !== 'all' || !!issuer || !!activeSaved || (view !== 'all' && view !== 'pending');

  return (
    <ContainerGrid>
      <Flex mb={1} justify="space-between" align="flex-start" gap={4} wrap="wrap">
        <PageHeader title={L.pageTitle} description={L.pageSubtitle} count={listQuery.data?.total} />
        <Flex gap={2} wrap="wrap">
          {/* O XML é o caminho principal; a nota sem XML é o secundário, com motivo (07/12/2026). */}
          {canManual && <Button title={L.manual} action="add" variant="ghost" type="button" onClick={() => setManualOpen(true)} />}
          {canUpload && (
            <Button title={L.upload} action="upload" variant="secondary" type="button" onClick={() => setUploadOpen(true)} />
          )}
        </Flex>
      </Flex>
      {capture && capture.failing_issuers.length > 0 && (
        <Box mb={3}>
          <CaptureFailureNotice capture={capture} canEditIssuer={can('issue_edit')} text={text} />
        </Box>
      )}
      {capture && capture.failing_issuers.length === 0 && (
        <Flex align="center" gap={1} mb={3} color={capture.failed_at ? 'feedBack.warnMain' : 'fg.muted'} fontSize="sm">
          <Text as="span">
            {capture.failed_at
              ? fill(L.captureFailed, { date: dateTimeBr(capture.failed_at), next: dateTimeBr(capture.next_at) })
              : fill(L.captureLast, { date: dateTimeBr(capture.last_at) })}
          </Text>
          <HintIcon label={L.captureHint} />
        </Flex>
      )}

      {/* 22/12/2026: busca, visão, tipo, emissor e "Salvar filtro" numa barra só (antes eram duas linhas). */}
      <ListToolbar
        search={search}
        onSearch={(value) => {
          setSearch(value);
          setActiveSaved(null);
          restart();
        }}
        searchPlaceholder={L.searchPlaceholder}
        quickFilters={
          <>
        <ViewSelect
          options={viewOptions}
          value={activeSaved ? `${SAVED_PREFIX}${activeSaved}` : view}
          onChange={(key) => {
            if (key.startsWith(SAVED_PREFIX)) {
              const found = saved.find((filter) => `${SAVED_PREFIX}${filter.uuid}` === key);
              if (found) applySaved(found);
              return;
            }
            changeView(key as ReceivedView);
          }}
          ariaLabel={L.viewsLabel}
        />
        <SegmentedControl<KindFilter>
          ariaLabel={L.kindLabel}
          options={KINDS.map((key) => ({ key, label: key === 'all' ? L.kindAll : text.kinds[key] }))}
          value={kind}
          onChange={(key) => {
            chooseKind(key);
            setActiveSaved(null);
            restart();
          }}
        />
        <Box role="group" aria-label={L.issuerLabel} w={{ base: 'full', md: '18rem' }}>
          <Select
            name="issuer"
            placeholder={L.issuerAll}
            noClearable
            options={issuerOptions}
            value={issuerValue}
            onChange={(picked) => {
              setIssuer(((picked as Option | null)?.value as string | undefined) || null);
              setActiveSaved(null);
              restart();
            }}
          />
        </Box>
          </>
        }
        actions={
          activeSaved ? (
            <Button title={L.deleteFilter} variant="ghost_danger" size="sm" type="button" onClick={() => setConfirmRemove(true)} />
          ) : (
            <Button title={L.saveFilter} variant="ghost" size="sm" type="button" onClick={() => setSaveOpen(true)} />
          )
        }
      />

      {selected.length > 0 && (
        <Box mt={3}>
          <BulkActionBar label={selected.length === 1 ? L.selectedOne : fill(L.selectedMany, { count: selected.length })}>
            <Button title={L.clearSelection} variant="ghost" size="sm" type="button" onClick={resetSelection} />
            <Button title={L.actions.manifest} size="sm" type="button" onClick={() => setManifestRows(selectedRows)} />
          </BulkActionBar>
        </Box>
      )}

      <Box mt={3}>
        {listQuery.isError ? (
          <QueryErrorState error={listQuery.error} onRetry={() => listQuery.refetch()} isRetrying={listQuery.isFetching} />
        ) : listQuery.isLoading ? (
          <Flex justify="center" py={10}>
            <Spinner />
          </Flex>
        ) : tableRows.length ? (
          <>
            <SimpleTable
              columns={columns}
              rows={tableRows}
              ariaLabel={L.pageTitle}
              onRowClick={(uuid) => navigate(entryInvoicePath({ document: uuid }))}
            />
            {pages > 1 && (
              <Flex mt={4} gap={3} justify="flex-end" align="center">
                <Text fontSize="sm" color="fg.muted" aria-live="polite">
                  {fill(L.pageInfo, { page: currentPage, pages })}
                </Text>
                <Button
                  title={L.previousPage}
                  action="previous"
                  variant="outline"
                  size="sm"
                  type="button"
                  disabled={currentPage <= 1 || listQuery.isFetching}
                  onClick={() => {
                    setPage(currentPage - 1);
                    resetSelection();
                  }}
                />
                <Button
                  title={L.nextPage}
                  action="next"
                  variant="outline"
                  size="sm"
                  type="button"
                  disabled={currentPage >= pages || listQuery.isFetching}
                  onClick={() => {
                    setPage(currentPage + 1);
                    resetSelection();
                  }}
                />
              </Flex>
            )}
          </>
        ) : filtered ? (
          <Stack align="center" gap={1} py={10} textAlign="center">
            <Text fontWeight="semibold">{L.empty.filteredTitle}</Text>
            <Text color="fg.muted">{L.empty.filteredDescription}</Text>
          </Stack>
        ) : (
          // Fila vazia sem filtro (07/12/2026): o vazio guiado diz o que a lista guarda e oferece a próxima ação.
          <GuidedEmptyState
            icon="inbox"
            title={L.empty.title}
            description={L.empty.description}
            action={
              canUpload || !canManual
                ? { label: L.upload, onClick: () => setUploadOpen(true) }
                : { label: L.manual, onClick: () => setManualOpen(true) }
            }
            secondaryAction={canUpload && canManual ? { label: L.manual, onClick: () => setManualOpen(true) } : undefined}
            disabledReason={canUpload || canManual ? undefined : L.empty.noPermission}
          />
        )}
      </Box>

      <DeleteConfirmDialog
        isOpen={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        onConfirm={() => void removeSaved()}
        isLoading={removing}
        title={fill(L.deleteFilterTitle, { name: saved.find((filter) => filter.uuid === activeSaved)?.name ?? '' })}
        description={L.deleteFilterDescription}
        confirmButtonText={L.deleteFilter}
        hideQuestionMark
      />
      <DeleteConfirmDialog
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => void removeManual()}
        isLoading={deleting}
        title={fill(L.deleteManualTitle, { document: toDelete ? documentLabel(toDelete, text) : '' })}
        description={L.deleteManualDescription}
        confirmButtonText={L.actions.deleteManual}
        hideQuestionMark
      />

      <ManifestDialog
        rows={manifestRows}
        onClose={() => setManifestRows([])}
        onDone={async () => {
          resetSelection();
          await refresh();
        }}
        author={author}
      />
      <SaveFilterDialog
        isOpen={saveOpen}
        filter={{ view, kind: kind === 'all' ? undefined : kind, issuer: issuer ?? undefined, search: search || undefined }}
        onClose={() => setSaveOpen(false)}
        onSaved={async (filter) => {
          await queryClient.invalidateQueries({ queryKey: [receivedDocumentsQueryKey.filters] });
          setActiveSaved(filter.uuid);
        }}
        author={author}
      />
      <UploadXmlDialog
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={async () => {
          changeView('pending');
          await refresh();
        }}
        author={author}
      />
      <ManualEntryDialog
        isOpen={manualOpen}
        onClose={() => setManualOpen(false)}
        issuers={listQuery.data?.issuers ?? []}
        onCreated={async (row) => {
          await refresh();
          // A nota digitada segue direto para a conferência, na mesma ficha.
          navigate(entryInvoicePath({ document: row.uuid }));
        }}
        onOpenExisting={(uuid) => navigate(entryInvoicePath({ document: uuid }))}
        author={author}
      />
    </ContainerGrid>
  );
}
