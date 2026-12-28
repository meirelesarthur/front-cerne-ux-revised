// src/pages/Operacional/Appropriations/AppropriationDetalhe.tsx
// -----------------------------------------------------------------------------
// Tela de Visualização (somente leitura) do Apontamento — TASK-FE-2712, refeita em 07/12/2026 a pedido do dono
// ("está muito feia e não utiliza os inputs na versão de visualização que já desenhamos").
//
// Padrão canônico das visualizações (DEC-286; `DetalheEntradaInsumos.tsx`, `ProdutoDetalhe.tsx`): os MESMOS campos,
// rótulos e abas do formulário (`CreateOrUpdateAppropriation.tsx`), em `InputReadOnly` na grade `columnsForm`,
// sem `useForm`. As abas dos lançamentos ficam em `AppropriationViewSections.tsx`. Ações no rodapé, como no
// formulário: Voltar (secundária), Excluir, Voltar status, Apropriar e Editar (primária), por situação e permissão.
//
// PROTÓTIPO (não portar enquanto a API não tiver os parâmetros): com `PURCHASE_ORDER_PROTOTYPE`, a tela segue o
// Tipo de serviço (`useAppropriationLayout`): campos obrigatórios marcados, Lote e Área utilizada só quando o tipo
// pede, aba Produção só com "Gera produção" e aba "Registro de campo" (fotos e assinatura). Uma aba que o tipo não
// pede ainda aparece se o apontamento tiver lançamento nela. Sem o protótipo, a tela mostra tudo, como antes.
//
// PROTÓTIPO (07/12/2026, decisões do dono D1–D8; não portar enquanto a API não tiver as situações e as rotas) —
// validação do que vem do app: faixa no topo em Executado/Correção pedida/Recusado (`BlockNotice`), aba Execução
// (só origem `app`), previsto × realizado nos cartões e, em Executado, rodapé Recusar · Pedir correção · Validar,
// que abre o `ReviewAppropriationExecutionModal`. Ações por situação em `appropriationValidation.ts`.
// -----------------------------------------------------------------------------

import { ElementType, useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Tabs } from '@chakra-ui/react';
import { FiArrowLeft } from 'react-icons/fi';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Textarea } from '@/components/Form/Textarea';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Status } from '@/components/Status';
import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import formatDate from '@/utils/formatDate';
import { isValidGuid } from '@/utils/guid';

import { columnsForm } from '@/constants/coluns-form';
import { queryKey } from '@/constants/query-key';

import { requestPurchaseType } from '@/constants/RequestPurchases/request-purchase-type';
import { requestPurchaseTypeOptions } from '@/constants/RequestPurchases/options/request-purchase-type-options';

import { deleteAppropriation } from '@/services/v2/Appropriations/appropriation-service';

import type { AppropriationDetail } from '@/@types/v2/Appropriations';

import { blockingOccurrence, buildAppropriationRequestState, canRequestPurchase } from './appropriationOccurrence';
import { APPROPRIATION_STATUS_META, getAppropriationStatusLegend } from './appropriationStatus';
import {
  type AppropriationTabKey,
  type PrototypeAppropriationExtras,
  visibleAppropriationTabs,
} from './appropriationServiceTypeLayout';
import {
  availableAppropriationActions,
  latestReview,
  plannedEntries,
  type ReviewMode,
  reviewItemKey,
} from './appropriationValidation';
import {
  EquipmentView,
  ExecutionView,
  FieldRecordView,
  LaborView,
  MovementsView,
  OccurrencesView,
  ProductionView,
  StockView,
} from './AppropriationViewSections';
import { ReviewAppropriationExecutionModal, type ReviewItemOption } from './ReviewAppropriationExecutionModal';
import { ResolveOccurrenceModal } from './ResolveOccurrenceModal';
import { RevertAppropriationStatusModal } from './RevertAppropriationStatusModal';
import { useAppropriationLayout } from './useAppropriationLayout';
import { useAppropriationForm } from './useAppropriations';

const APPROPRIATIONS_LIST_ROUTE = '/operacional/apontamentos';
const NO_DATA = '—';

const areaNumber = (value: number | null | undefined) =>
  value === null || value === undefined
    ? NO_DATA
    : `${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha`;

export default function AppropriationDetalhe() {
  const { appropriationId } = useParams<{ appropriationId: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();

  const text = languageGB.appropriations.appropriation;
  const formText = text.form;
  const detailText = text.detail;

  useEffect(() => {
    if (!isValidGuid(appropriationId)) {
      navigate(APPROPRIATIONS_LIST_ROUTE, { replace: true });
    }
  }, [appropriationId, navigate]);

  const [tab, setTab] = useState<string>('header');
  const [isRevertModalOpen, setIsRevertModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [reviewMode, setReviewMode] = useState<ReviewMode | null>(null);
  const [isResolveOpen, setIsResolveOpen] = useState(false);

  const detailQuery = useAppropriationForm({
    registrationId: isValidGuid(appropriationId) ? appropriationId : undefined,
    fillForm: () => undefined,
  });

  const isLoading = checkLoadingStatus([detailQuery as any]);
  const item = detailQuery.data as (AppropriationDetail & PrototypeAppropriationExtras) | undefined;
  const notFound = !isLoading && (detailQuery as any).isError;

  const { layout, asksText } = useAppropriationLayout(item?.service_type?.uuid);

  const canEdit = can('appropriations_edit');
  const canDelete = can('appropriations_delete');
  // D1 (07/12/2026): a permissão própria é `appropriations_validate`. PROTÓTIPO: o usuário de demonstração ainda
  // não tem a chave nova, então quem pode editar também valida. Na API real, deixar só `appropriations_validate`.
  const canValidate = can('appropriations_validate') || canEdit;

  const deleteMutation = useRequest({
    asyncFunction: async ({ uuid }: { uuid: string }) => deleteAppropriation(uuid),
    queryKey: queryKey.appropriations.appropriations,
    queryKey2: queryKey.appropriations.appropriation,
    typesRequest: 'update',
    entityName: text.singularLabel,
    personalizedMessage: text.list.deletedToast,
    actionSuccess: () => {
      navigate(APPROPRIATIONS_LIST_ROUTE);
    },
  });

  if (!isValidGuid(appropriationId)) {
    return null;
  }

  if (notFound) {
    return (
      <FormContainer title={text.singularLabel}>
        <Flex direction="column" align="center" justify="center" py={16} px={4}>
          <QueryErrorState
            message={detailText.notFound.title}
            description={detailText.notFound.description}
            onBack={() => navigate(APPROPRIATIONS_LIST_ROUTE)}
            backLabel={detailText.notFound.back}
            backIcon={FiArrowLeft as ElementType}
          />
        </Flex>
      </FormContainer>
    );
  }

  const legend = getAppropriationStatusLegend(languageGB);
  const currentStatusLabel = item
    ? legend.find((entry) => entry.status === item.status)?.label
    : undefined;
  const actions = availableAppropriationActions(item?.status, { canEdit, canDelete, canValidate });
  const showEdit = actions.includes('edit');
  const showAppropriate = actions.includes('appropriate');
  const showRevertStatus = actions.includes('revertStatus');
  const showDelete = actions.includes('delete');
  const fromApp = item?.origin === 'app';
  const planned = plannedEntries(item?.planned);

  // ---- abas conforme o Tipo de serviço --------------------------------------------------------------------
  const counts: Record<AppropriationTabKey, number> = {
    labor: item?.labor_items?.length ?? 0,
    equipment: item?.equipment_items?.length ?? 0,
    stock: item?.stock_items?.length ?? 0,
    occurrences: item?.occurrences?.length ?? 0,
    production: item?.production_items?.length ?? 0,
    fieldRecord: (item?.field_photos?.length ?? 0) + (item?.signature ? 1 : 0),
  };
  const tabs = visibleAppropriationTabs(layout, counts, 'view');
  const tabLabel: Record<AppropriationTabKey, string> = {
    labor: formText.tabs.labor,
    equipment: formText.tabs.equipment,
    stock: formText.tabs.stock,
    occurrences: formText.tabs.occurrences,
    production: formText.tabs.production,
    fieldRecord: formText.tabs.fieldRecord,
  };
  const activeTab =
    tab === 'header' || tab === 'history' || (tab === 'execution' && fromApp) || tabs.includes(tab as AppropriationTabKey)
      ? tab
      : 'header';
  const trigger = (key: AppropriationTabKey) => {
    const required = layout.tabs[key].required && key !== 'production' && key !== 'fieldRecord';
    const count = key === 'fieldRecord' ? item?.field_photos?.length ?? 0 : counts[key];
    return `${tabLabel[key]}${required ? ' *' : ''}${count > 0 ? ` (${count})` : ''}`;
  };

  const showUsedArea = layout.fields.usedArea.show || (item?.used_area ?? null) !== null;
  const showBatch = layout.fields.batch.show || !!item?.batch;

  // ---- validação do que vem do app (protótipo, 07/12/2026) -----------------------------------------------
  const day = (iso: string) => formatDate(iso, 'dd/MM/yyyy');
  const hour = (iso: string) => formatDate(iso, 'HH:mm');
  // ---- execução interrompida por ocorrência (protótipo, 28/12/2026) ---------------------------------------
  const blocking = item?.status === 'I' ? blockingOccurrence(item.occurrences) : null;
  const canOpenRequest = canRequestPurchase(blocking) && can('request-purchases_create');
  const openPurchaseRequest = () => {
    if (!item || !blocking) return;
    navigate('/administrativo/solicitacao/novo', {
      state: buildAppropriationRequestState(item, blocking, {
        productType: requestPurchaseTypeOptions.getOption(requestPurchaseType.produto, languageGB),
        description: detailText.occurrence.requestDescription,
        justification: detailText.occurrence.requestJustification,
      }),
    });
  };

  const noticeText = (() => {
    if (!item) return null;
    if (item.status === 'I') {
      const cause = blocking ?? [...item.occurrences].reverse().find((o) => o.type?.interrupts_execution);
      if (!cause) return null;
      const template = !blocking
        ? detailText.notice.released
        : blocking.purchase_request
          ? detailText.notice.interruptedRequested
          : detailText.notice.interrupted;
      const when = blocking ? cause.registered_at : cause.resolved_at;
      return template
        .replace('{type}', cause.type?.name ?? NO_DATA)
        .replace('{date}', when ? day(when) : NO_DATA)
        .replace('{name}', cause.registered_by?.name ?? NO_DATA)
        .replace('{code}', cause.purchase_request?.code ?? NO_DATA)
        .replace('{resolution}', (cause.resolution ?? NO_DATA).replace(/\.$/, ''));
    }
    if (item.status === 'E' && item.execution?.ended_at) {
      const sentAt = item.execution.ended_at;
      return detailText.notice.executed
        .replace('{name}', item.execution.executed_by.name)
        .replace('{date}', day(sentAt))
        .replace('{time}', hour(sentAt));
    }
    const last = latestReview(item.reviews, item.status === 'C' ? 'correction' : item.status === 'R' ? 'rejected' : undefined);
    if (item.status === 'C' && last) {
      return detailText.notice.correction.replace('{date}', day(last.at)).replace('{reason}', last.reason ?? NO_DATA);
    }
    if (item.status === 'R' && last) {
      return detailText.notice.rejected.replace('{date}', day(last.at)).replace('{reason}', last.reason ?? NO_DATA);
    }
    return null;
  })();

  // Lançamentos que podem ser marcados ao pedir correção (e o rótulo de cada um no histórico).
  const reviewItems: ReviewItemOption[] = item
    ? [
        { key: reviewItemKey('header'), label: detailText.reviewItems.header },
        ...(fromApp ? [{ key: reviewItemKey('execution'), label: detailText.reviewItems.execution }] : []),
        ...(item.labor_items ?? []).map((row) => ({
          key: reviewItemKey('labor', row.person?.uuid),
          label: `${formText.tabs.labor} · ${row.person?.name ?? NO_DATA}`,
        })),
        ...(item.equipment_items ?? []).map((row) => ({
          key: reviewItemKey('equipment', row.equipment?.uuid),
          label: `${formText.tabs.equipment} · ${row.equipment?.description ?? NO_DATA}`,
        })),
        ...(item.stock_items ?? []).map((row) => ({
          key: reviewItemKey('stock', row.product?.uuid),
          label: `${formText.tabs.stock} · ${row.product?.description ?? NO_DATA}`,
        })),
        ...(tabs.includes('fieldRecord') ? [{ key: reviewItemKey('fieldRecord'), label: detailText.reviewItems.fieldRecord }] : []),
      ]
    : [];
  const itemLabels = Object.fromEntries(reviewItems.map((o) => [o.key, o.label]));
  // O rótulo de "Registro de campo" vale no histórico mesmo quando a aba não aparece.
  itemLabels[reviewItemKey('fieldRecord')] = detailText.reviewItems.fieldRecord;

  return (
    <FormContainer
      title={item?.code ? `${detailText.title} ${item.code}` : detailText.title}
      subtitle={item ? [item.service_type?.name, item.service?.name].filter(Boolean).join(' · ') : undefined}
      showDivider
      headerActions={
        item && currentStatusLabel ? (
          <Status
            text={currentStatusLabel}
            backgroundColor={APPROPRIATION_STATUS_META[item.status].badgeColor}
          />
        ) : undefined
      }
      footer={
        <>
          {/* Padrão de rodapé (08/12/2026): perigo · Voltar · secundárias · principal, tudo junto à direita. */}
          {showDelete && (
            <Button
              title={detailText.actions.delete}
              action="delete"
              variant="outline_danger"
              type="button"
              onClick={() => setIsDeleteDialogOpen(true)}
            />
          )}
          <Button
            title={detailText.actions.back}
            action="back"
            variant="secondary"
            type="button"
            onClick={() => navigate(APPROPRIATIONS_LIST_ROUTE)}
          />
          {actions.includes('reject') && (
            <Button
              title={detailText.actions.reject}
              action="reject"
              variant="outline"
              type="button"
              onClick={() => setReviewMode('reject')}
            />
          )}
          {actions.includes('requestCorrection') && (
            <Button
              title={detailText.actions.requestCorrection}
              action="reopen"
              variant="outline"
              type="button"
              onClick={() => setReviewMode('correction')}
            />
          )}
          {blocking && canEdit && (
            <Button
              title={detailText.occurrence.resolve}
              action="confirm"
              variant={canOpenRequest ? 'outline' : undefined}
              type="button"
              onClick={() => setIsResolveOpen(true)}
            />
          )}
          {canOpenRequest && (
            <Button title={detailText.occurrence.requestPurchase} iconName="cart" type="button" onClick={openPurchaseRequest} />
          )}
          {showRevertStatus && (
            <Button
              title={detailText.actions.revertStatus}
              action="undo"
              variant="outline"
              type="button"
              onClick={() => setIsRevertModalOpen(true)}
            />
          )}
          {showAppropriate && (
            <Button
              title={detailText.actions.appropriate}
              action="confirm"
              variant="outline"
              type="button"
              onClick={() => navigate(`${APPROPRIATIONS_LIST_ROUTE}/${appropriationId}/apropriar`)}
            />
          )}
          {actions.includes('validate') && (
            <Button
              title={detailText.actions.validate}
              action="approve"
              type="button"
              onClick={() => setReviewMode('validate')}
            />
          )}
          {showEdit && (
            <Button
              title={detailText.actions.edit}
              action="edit"
              type="button"
              onClick={() => navigate(`${APPROPRIATIONS_LIST_ROUTE}/${appropriationId}`)}
            />
          )}
        </>
      }
    >
      {noticeText && (
        <Box mb={4}>
          <BlockNotice
            mt={0}
            tone={item?.status === 'I' && !blocking ? 'ok' : 'warn'}
            reason={noticeText}
            action={
              blocking?.purchase_request
                ? {
                    label: detailText.notice.viewRequest,
                    to: `/administrativo/solicitacao/${blocking.purchase_request.uuid}/visualizar`,
                  }
                : undefined
            }
          />
        </Box>
      )}
      {/* @ts-ignore - custom variant */}
      <Tabs.Root value={activeTab} onValueChange={(details: { value: string }) => setTab(details.value)} variant="outline">
        {/* @ts-ignore - abas fixas no topo do corpo, como no formulário */}
        <Tabs.List position="sticky" top="0" zIndex={1} bg="formBG">
          {/* @ts-ignore */}
          <Tabs.Trigger value="header">{formText.tabs.header}</Tabs.Trigger>
          {fromApp && (
            // @ts-ignore
            <Tabs.Trigger value="execution">{formText.tabs.execution}</Tabs.Trigger>
          )}
          {tabs.map((key) => (
            // @ts-ignore
            <Tabs.Trigger key={key} value={key}>
              {trigger(key)}
            </Tabs.Trigger>
          ))}
          {/* @ts-ignore */}
          <Tabs.Trigger value="history">{detailText.sections.movements}</Tabs.Trigger>
        </Tabs.List>

        {/* ---- Identificação: mesma grade e ordem do formulário ---- */}
        {/* @ts-ignore */}
        <Tabs.Content value="header">
          <SimpleGrid columns={columnsForm.default} gap={6} pt={4}>
            <InputReadOnly fontSize="md" label={formText.fields.code} value={item?.code ?? NO_DATA} loading={isLoading} />
            <InputReadOnly fontSize="md"
              label={formText.fields.date}
              value={item?.date ? formatDate(item.date) : NO_DATA}
              loading={isLoading}
            />
            <InputReadOnly fontSize="md" label={formText.fields.area} value={item?.area?.description ?? NO_DATA} loading={isLoading} />
            <InputReadOnly fontSize="md"
              label={formText.fields.operation}
              value={item?.service_type?.name ?? NO_DATA}
              tooltip={asksText || undefined}
              loading={isLoading}
            />
            <InputReadOnly fontSize="md" label={formText.fields.activity} value={item?.service?.name ?? NO_DATA} loading={isLoading} />
            <InputReadOnly fontSize="md"
              label={formText.fields.cultivation}
              value={item?.cultivation?.name ?? NO_DATA}
              isRequired={layout.fields.cultivation.required}
              loading={isLoading}
            />
            <InputReadOnly fontSize="md"
              label={formText.fields.harvest}
              value={item?.harvest?.description ?? NO_DATA}
              isRequired={layout.fields.harvest.required}
              loading={isLoading}
            />
            {showBatch && (
              <InputReadOnly fontSize="md"
                label={formText.fields.batch}
                value={item?.batch?.description ?? NO_DATA}
                isRequired={layout.fields.batch.required}
                loading={isLoading}
              />
            )}
            {showUsedArea && (
              <InputReadOnly fontSize="md"
                label={formText.fields.usedArea}
                value={areaNumber(item?.used_area)}
                isRequired={layout.fields.usedArea.required}
                loading={isLoading}
              />
            )}
            <InputReadOnly fontSize="md"
              label={formText.fields.responsible}
              value={item?.employee?.name ?? item?.user?.name ?? NO_DATA}
              loading={isLoading}
            />
          </SimpleGrid>
          <Box pt={6}>
            <Textarea
              name="description"
              label={formText.fields.description}
              value={item?.description ?? ''}
              rows={3}
              disabled
              readOnly
              loading={isLoading}
            />
          </Box>
        </Tabs.Content>

        {/* @ts-ignore */}
        <Tabs.Content value="execution">
          <ExecutionView execution={item?.execution} />
        </Tabs.Content>
        {/* @ts-ignore */}
        <Tabs.Content value="labor">
          <LaborView items={item?.labor_items ?? []} planned={planned.labor} />
        </Tabs.Content>
        {/* @ts-ignore */}
        <Tabs.Content value="equipment">
          <EquipmentView items={item?.equipment_items ?? []} planned={planned.equipment} />
        </Tabs.Content>
        {/* @ts-ignore */}
        <Tabs.Content value="stock">
          <StockView items={item?.stock_items ?? []} planned={planned.stock} />
        </Tabs.Content>
        {/* @ts-ignore */}
        <Tabs.Content value="occurrences">
          <OccurrencesView items={item?.occurrences ?? []} />
        </Tabs.Content>
        {/* @ts-ignore */}
        <Tabs.Content value="production">
          <ProductionView
            items={item?.production_items ?? []}
            warehouse={item?.warehouse_production?.description}
          />
        </Tabs.Content>
        {/* @ts-ignore */}
        <Tabs.Content value="fieldRecord">
          <FieldRecordView
            extras={item ?? {}}
            minPhotos={layout.minPhotos}
            requiresSignature={layout.requiresSignature}
          />
        </Tabs.Content>
        {/* @ts-ignore */}
        <Tabs.Content value="history">
          <MovementsView movements={item?.movements ?? []} reviews={item?.reviews} itemLabels={itemLabels} />
        </Tabs.Content>
      </Tabs.Root>

      <ReviewAppropriationExecutionModal
        mode={reviewMode}
        onClose={() => setReviewMode(null)}
        appropriationUuid={appropriationId}
        itemOptions={reviewItems}
      />

      <ResolveOccurrenceModal
        isOpen={isResolveOpen}
        onClose={() => setIsResolveOpen(false)}
        appropriationUuid={appropriationId}
        occurrenceUuid={blocking?.uuid}
      />

      <RevertAppropriationStatusModal
        isOpen={isRevertModalOpen}
        onClose={() => setIsRevertModalOpen(false)}
        appropriationUuid={appropriationId}
        currentStatus={item?.status}
      />

      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={() => appropriationId && deleteMutation.mutate({ uuid: appropriationId })}
        isLoading={deleteMutation.isPending}
        itemName={item?.code}
        tone="danger"
      />
    </FormContainer>
  );
}
