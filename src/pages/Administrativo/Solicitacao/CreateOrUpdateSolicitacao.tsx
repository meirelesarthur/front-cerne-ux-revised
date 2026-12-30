// src/pages/Administrativo/Solicitacao/CreateOrUpdateSolicitacao.tsx
// -----------------------------------------------------------------------------
// Tela ÚNICA de criação, edição e visualização da Solicitação de compra
// (`/administrativo/solicitacao/novo`, `/:id` e `/:id/visualizar`).
//
// Dados Gerais fica FIXO acima das abas (25/11): linha 1, o que o sistema preenche
// (Código, Data do Pedido, Solicitante); linha 2, as decisões da pessoa (Operação,
// Encarregado, Safra; NF-e só na visualização); depois Descrição, Justificativa e
// Observação. Abas (valores mantidos para não quebrar `?tab=`): 1 Itens, 2 Anexos,
// 3 Histórico, 4 Cotações (só com cotação ou na etapa Cotação) e, na visualização,
// as seções extras. Histórico e Cotações não existem na criação.
//
// 29/12/2026 (front oficial):
//   - a OPERAÇÃO é o tipo da Solicitação e faz parte do formulário; travada na edição.
//     Trocar a Operação mantém os itens e só tira o produto que ela não aceita, com
//     aviso. Registro anterior à Operação abre só para leitura;
//   - rodapé: "Mais ações" (Transferir, Voltar Etapa, Justificativa de Cotação,
//     Finalizar com confirmação e Duplicar), "Assumir compra" só quando "Aceitar e
//     cotar" não está disponível, "Editar" na visualização, "Aceitar e cotar" e
//     "Salvar". ~~"Reabrir" e o envio para autorização~~ saíram;
//   - "Aceitar e cotar" usa os dados salvos: com alteração pendente, oferece "Salvar e
//     continuar"; com item sem produto, avisa e não abre;
//   - sair da criação sem salvar pede confirmação (a cópia do Duplicar, sempre).
//
// Regras que continuam: a edição só vale na situação inicial "Solicitação"; o Código é
// somente leitura (na criação, o previsto por `next-code`; o definitivo vem no toast);
// `parent_uuid` e `nfe` não vão no payload; `onInvalid` leva à primeira aba com erro;
// "editar sem alterar nada" equivale a Cancelar. `isEmpty()` devolve `true` quando HÁ
// chaves: o `!` é obrigatório.
// -----------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Box, Flex, SimpleGrid, Tabs, Text, useDisclosure } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Controller, useForm, type FieldErrors } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ConfirmLeaveDialog } from '@/components/ConfirmLeaveDialog';
import { CustomDialog } from '@/components/CustomDialog';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { Form } from '@/components/Form';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormContainer } from '@/components/Layout/FormContainer';
import { findRejectedProducts, isRejectedPair } from '@/components/Suprimentos/productByOperation';
import { PurchaseHarvestField } from '@/components/Suprimentos/PurchaseHarvestField';
import { RequestOperationSelect } from '@/components/Suprimentos/RequestOperationSelect';
import { StepBackDialog } from '@/components/Suprimentos/StepBackDialog';
import {
  canEdit as canEditRule,
  canReceive as canReceiveRule,
  canStepBack,
  canTransfer as canTransferRule,
  isResponsible,
} from '@/components/Suprimentos/supplyActionRules';
import { TransferResponsibleDialog } from '@/components/Suprimentos/TransferResponsibleDialog';
import { useSupplyActionContext } from '@/components/Suprimentos/useSupplyActionContext';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useAuth } from '@/hooks/useAuth';
import { useCustomFormQueryByGuid } from '@/hooks/useCustomFormQueryByGuid';
import { useCustomSearch } from '@/hooks/useCustomSearch';
import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useRequest } from '@/hooks/useRequest';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';
import formatDate from '@/utils/formatDate';
import { isValidGuid } from '@/utils/guid';
import { isEmpty } from '@/utils/isEmpty';

import { columnsForm } from '@/constants/coluns-form';
import { queryKey } from '@/constants/query-key';
import { requestPurchasePriorityOptions } from '@/constants/RequestPurchases/options';
import { requestPurchasePriority } from '@/constants/RequestPurchases/request-purchase-priority';
import {
  requestPurchaseStatus,
  requestPurchaseStatusDotToken,
} from '@/constants/RequestPurchases/request-purchase-status';
import type { RequestPurchaseStatus } from '@/constants/RequestPurchases/request-purchase-status';

import { requestPurchaseSchemaResolver } from '@/validations/schemas/RequestPurchases/request-purchase-schema';

import {
  addQuotationJustification,
  createRequestPurchase,
  finishRequestPurchase,
  getNextRequestPurchaseCode,
  getRequestPurchase,
  listAuthorizerOptions,
  receiveRequestPurchase,
  updateRequestPurchase,
} from '@/services/v2/RequestPurchases/request-purchase-service';
import type { AddQuotationJustificationPayload } from '@/services/v2/RequestPurchases/request-purchase-service';

import type { Option } from '@/@types/option';
import type {
  RequestItemFormRow,
  RequestOperationOption,
  RequestPurchaseData,
  RequestPurchaseForm as RequestPurchaseFormType,
} from '@/@types/v2/RequestPurchases';

import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';

import { getInitialRequestType } from './initialRequestType';
import { operationOption, ownOperation } from './itemOperation';
import { followOperation, withInitialAttachmentRow } from './itemRowGuards';
import {
  AcceptRequestDialog,
  canAcceptRequest,
  isAcceptBlocked,
  isSimpleFlow,
} from './prototype/AcceptRequestDialog';
import { DuplicateOrderDialog } from './prototype/DuplicateOrderDialog';
import { isDuplicateOrderState } from './prototype/duplicateOrder';
import { PrototypeApprovalsTable } from './prototype/PrototypeApprovalsTable';
import type { PrototypePurchaseOrder } from './prototype/prototypeFields';
import { PrototypeItemsTable } from './prototype/PrototypeItemsTable';
import { PurchaseOrderProcessBar } from './prototype/PurchaseOrderProcessBar';
import { operationMatchesType, prototypeInitialRequestType } from './prototype/requestItemKind';
import { StageNotice } from './prototype/StageNotice';
import { RequestAttachmentRow } from './RequestAttachmentRow';
import { RequestItemRow } from './RequestItemRow';
import { RequestMovementHistory } from './RequestMovementHistory';
import { buildAuthorizerOption } from './requestPurchaseLabels';
import { buildRequestPurchasePayload } from './requestPurchasePayload';
import {
  availableViewSections,
  RequestPurchaseViewSections,
  type RequestPurchaseViewSection,
} from './RequestPurchaseViewSections';
import { canFinishRequest, isLegacyWithoutOperation, showQuotationsTab } from './requestPurchaseViewRules';
import { RequestQuotationTab } from './RequestQuotationTab';

const QUOTATIONS_TAB = 4;

// Abas extras da visualização (depois de Cotações = 4).
const VIEW_SECTION_TAB: Record<RequestPurchaseViewSection, number> = {
  authorization: 5,
  receipt: 6,
  ratio: 7,
  children: 8,
  delivery: 9, // protótipo
  links: 10, // protótipo
  payment: 11, // protótipo
  invoices: 12, // protótipo
};

// Campo → aba (0 = Dados Gerais, fixo acima delas), usado pelo `onInvalid`.
const FIELD_TAB_MAP: Partial<Record<keyof RequestPurchaseFormType, number>> = {
  operation: 0,
  request_date: 0,
  justification: 0,
  description: 0,
  priority: 0,
  authorizer_uuid: 0,
  harvest_uuid: 0,
  observation: 0,
  items: 1,
  attachments: 2,
};

/**
 * Cada solicitação (e a criação) monta o próprio formulário: sem a `key`, "Duplicar" abriria a Nova
 * Solicitação com o estado da original, porque a rota reaproveita a tela.
 */
export default function CreateOrUpdateSolicitacao() {
  const { requestPurchaseId } = useParams<{ requestPurchaseId: string }>();
  return <SolicitacaoForm key={requestPurchaseId ?? 'novo'} />;
}

function SolicitacaoForm() {
  const { requestPurchaseId } = useParams<{ requestPurchaseId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const isViewRoute = location.pathname.replace(/\/+$/, '').endsWith('/visualizar');
  const { languageGB } = useLanguage();
  const { can } = usePermissions();

  // É edição quando existe um GUID válido na rota.
  const isEditing = isValidGuid(requestPurchaseId);

  // Endereço adulterado (id que não é GUID): volta para a lista.
  useEffect(() => {
    if (requestPurchaseId && !isValidGuid(requestPurchaseId)) {
      navigate('/administrativo/solicitacao', { replace: true });
    }
  }, [requestPurchaseId, navigate]);

  const text = languageGB.requestPurchases.requestPurchase;
  const proto = text.form.prototype;
  const flowText = proto.requestFlow;

  // O atalho antigo `?tipo=` só restringe as Operações às de mesmo produto ou serviço.
  const initialRequestType = prototypeInitialRequestType(getInitialRequestType(location.search, isEditing));
  const acceptsOperation = useCallback(
    (operation: { item_kind?: 'produto' | 'servico' | 'ambos' | null }) =>
      operationMatchesType(operation.item_kind, initialRequestType),
    [initialRequestType]
  );

  const canCreate = can('request-purchases_create');
  const canEdit = can('request-purchases_edit');
  const { user: loggedUser } = useAuth();
  const supplyContext = useSupplyActionContext();

  // Encarregados permitidos ao solicitante: `requires_authorizer` diz se o campo é obrigatório. Sem
  // consulta na visualização (campo só leitura).
  const authorizerOptionsQuery = useQuery({
    queryKey: [queryKey.requestPurchases.authorizerOptions],
    queryFn: listAuthorizerOptions,
    enabled: !isViewRoute,
    refetchOnWindowFocus: false,
  });
  const requiresAuthorizer = authorizerOptionsQuery.data?.requiresAuthorizer ?? false;

  // Código PREVISTO (só na criação, sem reserva): nunca entra no payload; falha não bloqueia o salvar.
  const nextCodeQuery = useQuery({
    queryKey: [queryKey.requestPurchases.nextCode],
    queryFn: getNextRequestPurchaseCode,
    enabled: !isEditing && !isViewRoute && canCreate,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });

  // Duplicar: o estado de navegação montado pelo `DuplicateOrderDialog` é lido uma vez, na criação.
  const [duplicateState] = useState(() =>
    !isEditing && isDuplicateOrderState(location.state) ? location.state : null
  );
  const duplicateDisclosure = useDisclosure();

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<RequestPurchaseFormType>({
    mode: 'onChange',
    resolver: requestPurchaseSchemaResolver(languageGB, { requiresAuthorizer }) as any,
    reValidateMode: 'onChange',
    defaultValues: {
      operation: null,
      // "Data do Pedido" somente leitura, hoje na criação.
      request_date: format(new Date(), 'yyyy-MM-dd'),
      justification: '',
      description: '',
      // Prioridade está fora da tela: nasce Média e segue no envio, porque a API a pede.
      priority:
        requestPurchasePriorityOptions
          .options(languageGB)
          .find((option) => option.value === requestPurchasePriority.media) ?? null,
      authorizer_uuid: null,
      observation: '',
      harvest_uuid: null,
      items: [],
      ...duplicateState?.values,
      attachments: withInitialAttachmentRow(duplicateState?.values.attachments),
    },
  });

  // O Encarregado salvo pode não estar entre as opções (chefes de quem está logado agora): entra na
  // lista para o campo não abrir vazio.
  const selectedAuthorizerOption = watch('authorizer_uuid');
  const authorizerSelectOptions: Option<string>[] = useMemo(() => {
    const baseOptions: Option<string>[] = (authorizerOptionsQuery.data?.options ?? []).map((item) => ({
      label: item.name,
      value: item.uuid,
    }));
    if (
      selectedAuthorizerOption &&
      !baseOptions.some((option) => option.value === selectedAuthorizerOption.value)
    ) {
      return [selectedAuthorizerOption, ...baseOptions];
    }
    return baseOptions;
  }, [authorizerOptionsQuery.data, selectedAuthorizerOption]);

  const { tabIndex, handleTabsChange } = useCustomSearch(1);
  const generalRef = useRef<HTMLDivElement>(null);

  function fillForm(data: RequestPurchaseData, resetForce?: boolean) {
    if (!isEmpty(dirtyFields) || resetForce) {
      reset({
        operation: operationOption(data.operation),
        request_date: data.request_date,
        justification: data.justification,
        description: data.description,
        priority:
          data.priority !== null && data.priority !== undefined
            ? { label: data.priority_label, value: data.priority }
            : null,
        authorizer_uuid: buildAuthorizerOption(data),
        observation: data.observation ?? '',
        harvest_uuid: data.harvest?.uuid ?? null,
        items: (data.items ?? []).map((row) => ({
          item_uuid: row.uuid,
          product_uuid: row.product
            ? { label: row.product.description, value: row.product.uuid }
            : null,
          operation: operationOption(ownOperation(row, data.operation?.uuid)),
          quantity: row.quantity ?? null,
          description: row.description ?? null,
          brand: row.brand ?? null,
          observation: row.observation ?? null,
          delivery_date: row.delivery_date ?? null,
        })),
        // A edição reenvia as linhas mantidas por `attachment_uuid`.
        attachments: withInitialAttachmentRow(
          (data.attachments ?? []).map((row) => ({
            attachment_uuid: row.uuid,
            name: row.name ?? null,
            file: null,
          }))
        ),
      });
    }
  }

  const requestPurchaseQuery = useCustomFormQueryByGuid<RequestPurchaseData>({
    registrationId: isEditing ? requestPurchaseId : undefined,
    queryKey: queryKey.requestPurchases.requestPurchase,
    asyncFunction: getRequestPurchase,
    fillForm,
  });

  const isLoading = isEditing && checkLoadingStatus([requestPurchaseQuery as any]);
  const requestPurchaseData = (requestPurchaseQuery as any)?.data as RequestPurchaseData | undefined;
  // Objeto único (02/12/2026): a etapa atual do pedido.
  const prototypeData = requestPurchaseData as PrototypePurchaseOrder | undefined;
  const currentStage = prototypeData?.stage ?? 'solicitacao';
  const movedOn = isEditing && !!prototypeData && currentStage !== 'solicitacao';

  // A edição só vale na situação inicial "Solicitação". Registro anterior à Operação abre só para leitura.
  const isEditableStatus =
    !isEditing || requestPurchaseData?.status === requestPurchaseStatus.solicitacao;
  const isLegacy = isEditing && !isLoading && isLegacyWithoutOperation(requestPurchaseData);
  const canSave =
    (isEditing ? canEdit : canCreate) && isEditableStatus && !isViewRoute && !isLegacy;

  // Aba Cotações só com cotação ou na etapa Cotação; `?tab=` de aba que não aparece abre Itens.
  const hasQuotationsTab =
    isEditing && showQuotationsTab(prototypeData ? { ...prototypeData, stage: currentStage } : null);
  const activeTab =
    tabIndex === 0 || (tabIndex === QUOTATIONS_TAB && !hasQuotationsTab) ? 1 : tabIndex;

  // ---- Persistência (multipart montado no serviço) ----
  async function tryPersistRequestPurchase(data: RequestPurchaseFormType) {
    const payload = buildRequestPurchasePayload(data, {
      isEditing,
      persistedType: requestPurchaseData?.type,
      persistedOperationUuid: requestPurchaseData?.operation?.uuid,
    });
    return isEditing && requestPurchaseId
      ? updateRequestPurchase(requestPurchaseId, payload)
      : createRequestPurchase(payload);
  }

  const requestPurchaseMutation = useRequest({
    asyncFunction: tryPersistRequestPurchase,
    entityName: text.singularLabel,
    queryKey: queryKey.requestPurchases.requestPurchasesList,
    queryKey2: queryKey.requestPurchases.requestPurchase,
    typesRequest: isEditing ? 'update' : 'create',
    // Na criação, o toast informa o código DEFINITIVO (o previsto pode divergir).
    resolveSuccessToast: (created) =>
      !isEditing && created?.code
        ? {
            type: 'success',
            description: text.actions.createdWithCodeToast.replace('{code}', created.code),
          }
        : undefined,
    actionSuccess: () => {
      navigate(-1);
    },
  });

  async function onSubmit(data: RequestPurchaseFormType) {
    if (isEditing && !isEmpty(dirtyFields)) {
      navigate(-1);
    } else {
      await requestPurchaseMutation.mutateAsync(data);
    }
  }

  // Leva até o primeiro erro (Dados Gerais ou a aba dele) e mostra a mensagem real.
  function onInvalid(formErrors: FieldErrors<RequestPurchaseFormType>) {
    const erroredFieldNames = Object.keys(formErrors) as (keyof RequestPurchaseFormType)[];
    if (erroredFieldNames.length === 0) return;

    const erroredTabs = erroredFieldNames.map((field) => FIELD_TAB_MAP[field]);
    if (erroredTabs.includes(0)) {
      generalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const erroredTab = erroredTabs.find(
        (tab): tab is number => tab !== undefined && tab !== activeTab
      );
      if (erroredTab !== undefined) handleTabsChange(erroredTab);
    }

    const firstErrorMessage = Object.values(formErrors).find(
      (fieldError): fieldError is { message?: string } =>
        !!fieldError && typeof fieldError === 'object' && 'message' in fieldError
    )?.message;

    toaster.error({
      title: isEditing ? text.form.title.edit : text.form.title.create,
      description: firstErrorMessage,
      duration: 6000,
    });
  }

  // Trocar a Operação (só na criação): os itens ficam; o item sem Operação própria passa a seguir a nova
  // e só perde o produto que ela não aceita. Linha ainda vazia recomeça no formato novo.
  async function handleOperationChange(option: RequestOperationOption | null) {
    setValue('operation', option, { shouldDirty: true, shouldValidate: true });
    if (!option) return;
    const previousItems = getValues('items') ?? [];
    setValue('items', followOperation(previousItems, option.item_kind), { shouldDirty: true });

    const rejected = await findRejectedProducts(
      previousItems.flatMap((row) =>
        row.product_uuid && !row.operation
          ? [{ operationUuid: option.value, product: row.product_uuid }]
          : []
      )
    );
    // As linhas são relidas: a pessoa pode ter mexido nelas enquanto a API respondia.
    const topUuid = getValues('operation')?.value;
    const isRejected = (row: RequestItemFormRow) =>
      isRejectedPair(rejected, row.operation?.value ?? topUuid, row.product_uuid);
    const currentItems = getValues('items') ?? [];
    if (!currentItems.some(isRejected)) return;
    setValue(
      'items',
      currentItems.map((row) => (isRejected(row) ? { ...row, product_uuid: null } : row)),
      { shouldDirty: true }
    );
    toaster.warning({
      title: text.form.itemsSection.fields.product,
      description: proto.orderFlow.standalone.incompatibleProduct,
    });
  }

  const isSubmitting = requestPurchaseMutation.isPending;

  // ---- Ações de trâmite ----
  const transferDisclosure = useDisclosure();
  const changeStatusDisclosure = useDisclosure();
  const quotationJustificationDisclosure = useDisclosure();
  const finishDisclosure = useDisclosure();
  const acceptDisclosure = useDisclosure();
  const unsavedDisclosure = useDisclosure();
  const leaveDisclosure = useDisclosure();

  const acceptTitle = isSimpleFlow(prototypeData)
    ? flowText.accept.generateOrders
    : proto.quotationEntity.acceptButton;

  // Item sem produto barra o aceite, com os dados SALVOS. `true` = barrou (e avisou).
  function blockedByItemsWithoutProduct(purchase: RequestPurchaseData | undefined): boolean {
    if (!purchase || !isAcceptBlocked(purchase)) return false;
    toaster.warning({
      title: acceptTitle,
      description: languageGB.requestQuotations.requestQuotation.stage.itemsBlock.blockedNotice,
    });
    return true;
  }

  function handleAccept() {
    // O aceite usa os dados salvos: com alteração pendente, avisa antes.
    if (isEditing && canSave && isDirty) {
      unsavedDisclosure.onOpen();
      return;
    }
    if (!blockedByItemsWithoutProduct(requestPurchaseData)) acceptDisclosure.onOpen();
  }

  // "Salvar e continuar": grava, recarrega o detalhe e só então abre o aceite, sem voltar à lista.
  const saveAndContinueMutation = useRequest({
    asyncFunction: tryPersistRequestPurchase,
    entityName: text.singularLabel,
    queryKey: queryKey.requestPurchases.requestPurchasesList,
    queryKey2: queryKey.requestPurchases.requestPurchase,
    typesRequest: 'update',
    actionSuccess: async () => {
      try {
        const fresh = await queryClient.fetchQuery({
          queryKey: [queryKey.requestPurchases.requestPurchase, requestPurchaseId],
          queryFn: async () => (await getRequestPurchase(requestPurchaseId as string)).data,
          staleTime: 0,
        });
        fillForm(fresh, true);
        unsavedDisclosure.onClose();
        if (blockedByItemsWithoutProduct(fresh)) return;
        // Espera o aviso sair: abrir junto fazia o foco devolvido fechar o diálogo novo.
        window.setTimeout(acceptDisclosure.onOpen, 150);
      } catch {
        unsavedDisclosure.onClose();
        toaster.error({ title: acceptTitle, description: flowText.duplicate.loadError });
      }
    },
  });

  // Erro de validação no "Salvar e continuar": fecha o aviso e mostra o erro como no "Salvar".
  const handleSaveAndContinue = handleSubmit(
    (data) => saveAndContinueMutation.mutate(data),
    (formErrors) => {
      unsavedDisclosure.onClose();
      onInvalid(formErrors);
    }
  );

  const [quotationJustificationText, setQuotationJustificationText] = useState('');

  const receiveMutation = useRequest({
    asyncFunction: async () => receiveRequestPurchase(requestPurchaseId as string),
    entityName: text.singularLabel,
    queryKey: queryKey.requestPurchases.requestPurchasesList,
    queryKey2: queryKey.requestPurchases.requestPurchase,
    typesRequest: 'update',
    personalizedMessage: text.actions.receiveToast,
    actionSuccess: () => {},
  });

  const finishMutation = useRequest({
    asyncFunction: async () => finishRequestPurchase(requestPurchaseId as string),
    entityName: text.singularLabel,
    queryKey: queryKey.requestPurchases.requestPurchasesList,
    queryKey2: queryKey.requestPurchases.requestPurchase,
    typesRequest: 'update',
    personalizedMessage: text.actions.finishToast,
    actionSuccess: finishDisclosure.onClose,
  });

  const quotationJustificationMutation = useRequest({
    asyncFunction: async (payload: AddQuotationJustificationPayload) =>
      addQuotationJustification(requestPurchaseId as string, payload),
    entityName: text.singularLabel,
    queryKey: queryKey.requestPurchases.requestPurchasesList,
    queryKey2: queryKey.requestPurchases.requestPurchase,
    typesRequest: 'update',
    personalizedMessage: text.actions.quotationJustificationToast,
    actionSuccess: () => {
      quotationJustificationDisclosure.onClose();
      setQuotationJustificationText('');
    },
  });

  const anyActionPending =
    receiveMutation.isPending ||
    finishMutation.isPending ||
    quotationJustificationMutation.isPending;

  const isTerminalStatus =
    requestPurchaseData?.status === requestPurchaseStatus.pedidoFinalizado ||
    requestPurchaseData?.status === requestPurchaseStatus.pedidoCancelado;

  // Regras de exibição (`supplyActionRules`): Assumir compra sem gate; Transferir com
  // `request-purchases_edit` + (responsável ou `_transfer`); Voltar Etapa só o responsável; a
  // justificativa segue `request-quotation_view` + responsável.
  const ruleRow = requestPurchaseData
    ? {
        status: requestPurchaseData.status,
        type: requestPurchaseData.type,
        responsible: requestPurchaseData.responsible,
        stage: currentStage,
      }
    : undefined;
  const showTramite = isEditing && !isViewRoute && !!ruleRow && !isTerminalStatus;
  const acceptAvailable = isEditing && !isLegacy && canAcceptRequest(prototypeData, can);
  const showReceive = showTramite && canReceiveRule(ruleRow) && !acceptAvailable;
  const showTransfer = showTramite && canTransferRule(ruleRow, supplyContext);
  const showStepBack =
    showTramite &&
    canStepBack(ruleRow, supplyContext) &&
    (requestPurchaseData?.available_status_transitions ?? []).length > 0;
  const showQuotationJustification =
    showTramite && isResponsible(ruleRow, supplyContext) && can('request-quotation_view');
  const showFinish = showTramite && canEdit && canFinishRequest(requestPurchaseData);
  const showDuplicate = isEditing && !!requestPurchaseData && canCreate;
  const showEdit = isViewRoute && !!ruleRow && canEditRule(ruleRow, supplyContext) && !isLegacy;
  const hasMoreActions =
    showTransfer || showStepBack || showQuotationJustification || showFinish || showDuplicate;

  function handleQuotationJustificationConfirm() {
    quotationJustificationMutation.mutate({
      quotation_justification: quotationJustificationText.trim(),
    });
  }

  // Sair da criação sem salvar: a cópia sempre confirma (ela ainda não existe); a comum, só com alterações.
  const copyCode = duplicateState?.duplicateOf.code ?? null;
  const needsLeaveConfirm = !isEditing && !isViewRoute && (!!duplicateState || isDirty);

  function requestLeave() {
    if (needsLeaveConfirm) {
      leaveDisclosure.onOpen();
      return;
    }
    navigate(-1);
  }

  const viewSections: RequestPurchaseViewSection[] =
    isViewRoute && requestPurchaseData ? availableViewSections(requestPurchaseData) : [];
  const viewSectionText = text.form.viewSections;
  const viewSectionLabel: Record<RequestPurchaseViewSection, string> = {
    delivery: proto.delivery.tab,
    links: proto.links.tab,
    payment: proto.payment.tab,
    invoices: proto.invoices.tab,
    authorization: viewSectionText.authorizationTitle,
    receipt: viewSectionText.receiptTitle,
    ratio: viewSectionText.ratioTitle,
    children: viewSectionText.childrenTitle,
  };

  return (
    <FormContainer
      title={
        isViewRoute
          ? text.form.title.view
          : isEditing
            ? text.form.title.edit
            : text.form.title.create
      }
      subtitle={
        isViewRoute
          ? text.form.subtitle.view
          : isEditing
            ? text.form.subtitle.edit
            : text.form.subtitle.create
      }
      // Responsável, código e situação na linha do título (sem faixa própria).
      headerActions={
        isEditing && requestPurchaseData ? (
          <Flex gap={3} align="center" wrap="wrap" justify="flex-end">
            {requestPurchaseData.responsible?.name && (
              <Text fontSize="sm" color="fg.muted" display={{ base: 'none', md: 'block' }}>
                {text.form.statusBar.responsible}:{' '}
                <Text as="span" color="strongText" fontWeight="medium">
                  {requestPurchaseData.responsible.name}
                </Text>
              </Text>
            )}
            {requestPurchaseData.code && (
              <Text fontFamily="mono" fontSize="sm" fontWeight="medium" color="strongText">
                {requestPurchaseData.code}
              </Text>
            )}
            <StatusTag
              label={requestPurchaseData.status_label}
              color={requestPurchaseStatusDotToken[requestPurchaseData.status as RequestPurchaseStatus]}
            />
          </Flex>
        ) : undefined
      }
      footer={
        <>
          <Button
            title={languageGB.defaltStrings.cancel}
            action="cancel"
            variant="secondary"
            type="button"
            onClick={requestLeave}
            disabled={isSubmitting}
          />
          <Flex gap={2} wrap="wrap" justify="flex-end" align="center">
            {hasMoreActions && (
              <Actions text={flowText.moreActions} size="sm">
                {showTransfer && (
                  <Actions.Item onClick={transferDisclosure.onOpen} disabled={anyActionPending}>
                    {text.actions.transferButton}
                  </Actions.Item>
                )}
                {showStepBack && (
                  <Actions.Item onClick={changeStatusDisclosure.onOpen} disabled={anyActionPending}>
                    {text.actions.changeStatusButton}
                  </Actions.Item>
                )}
                {showQuotationJustification && (
                  <Actions.Item
                    onClick={quotationJustificationDisclosure.onOpen}
                    disabled={anyActionPending}
                  >
                    {text.actions.quotationJustificationButton}
                  </Actions.Item>
                )}
                {showFinish && (
                  <Actions.Item onClick={finishDisclosure.onOpen} disabled={anyActionPending}>
                    {text.actions.finishButton}
                  </Actions.Item>
                )}
                {showDuplicate && (
                  <Actions.Item onClick={duplicateDisclosure.onOpen} disabled={isSubmitting}>
                    {flowText.duplicate.action}
                  </Actions.Item>
                )}
              </Actions>
            )}
            {showReceive && (
              <Button
                title={text.actions.receiveButton}
                action="receive"
                variant="outline"
                type="button"
                onClick={() => receiveMutation.mutate(undefined)}
                loading={receiveMutation.isPending}
                disabled={anyActionPending}
              />
            )}
            {showEdit && (
              <Button
                title={text.list.table.actions.edit}
                action="edit"
                variant="outline"
                type="button"
                onClick={() => navigate(`/administrativo/solicitacao/${requestPurchaseId}`)}
                disabled={isSubmitting}
              />
            )}
            {acceptAvailable && (
              <Button title={acceptTitle} action="accept-quote" type="button" onClick={handleAccept} />
            )}
            {canSave && (
              <Button
                title={languageGB.defaltStrings.save}
                action="save"
                type="submit"
                form="request-purchase-form"
                loading={isSubmitting}
                disabled={isSubmitting || isLoading}
              />
            )}
          </Flex>
        </>
      }
    >
      {/* Objeto único: o pedido já andou para a Cotação ou a Ordem — esta tela fica para leitura. */}
      {movedOn && prototypeData && <StageNotice stage={currentStage} uuid={prototypeData.uuid} />}
      {PURCHASE_ORDER_PROTOTYPE && isEditing && requestPurchaseData && (
        <PurchaseOrderProcessBar data={requestPurchaseData} canChangeForecast={!isViewRoute} />
      )}

      {copyCode && (
        <Box mb={6}>
          <BlockNotice tone="info" reason={flowText.duplicate.sourceNotice.replace('{code}', copyCode)} mt={0} />
        </Box>
      )}

      {isLegacy && (
        <Box mb={6}>
          <BlockNotice reason={flowText.legacy.reason} nextStep={flowText.legacy.nextStep} mt={0} />
        </Box>
      )}

      <Form id="request-purchase-form" onSubmit={handleSubmit(onSubmit, onInvalid)} noPadding>
        <Box ref={generalRef} mb={6}>
          {/* Linha 1: o que o sistema preenche. */}
          <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6} mb={6}>
            <InputReadOnly
              label={text.form.fields.code}
              value={
                isEditing ? (requestPurchaseData?.code ?? '—') : (nextCodeQuery.data?.code ?? '—')
              }
              tooltip={isEditing || nextCodeQuery.isError ? undefined : text.form.hints.codePreview}
              helperText={
                !isEditing && nextCodeQuery.isError ? text.form.hints.codePreviewUnavailable : undefined
              }
              loading={
                isEditing
                  ? isLoading
                  : nextCodeQuery.isPending && nextCodeQuery.fetchStatus !== 'idle'
              }
            />

            <InputReadOnly
              label={text.form.fields.requestDate}
              value={formatDate(watch('request_date') ?? '')}
              loading={isLoading}
            />

            {/* O logado na criação, o autor na edição. */}
            <InputReadOnly
              label={text.form.fields.requester}
              value={(isEditing ? requestPurchaseData?.user?.name : loggedUser?.username) ?? '—'}
              loading={isLoading}
            />
          </SimpleGrid>

          {/* Linha 2: as decisões da pessoa. */}
          <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6} mb={6}>
            <Controller
              name="operation"
              control={control}
              render={({ field, fieldState }) => (
                <RequestOperationSelect
                  name={field.name}
                  label={proto.operation.label}
                  placeholder={isLegacy ? '—' : proto.operation.placeholder}
                  value={field.value ?? null}
                  onChange={(option) => void handleOperationChange(option)}
                  accepts={acceptsOperation}
                  error={fieldState.error?.message}
                  tooltip={isEditing ? proto.operation.lockedOnEdit : undefined}
                  isRequired
                  isDisabled={isEditing || !canSave || isLoading}
                />
              )}
            />

            <Controller
              name="authorizer_uuid"
              control={control}
              render={({ field, fieldState }) => (
                <Select
                  label={text.form.fields.authorizer}
                  placeholder={text.form.placeholders.authorizer}
                  name={field.name}
                  value={field.value ?? null}
                  onChange={(option: Option<string> | null) => field.onChange(option ?? null)}
                  options={authorizerSelectOptions}
                  error={
                    fieldState.error?.message ??
                    (authorizerOptionsQuery.isError ? text.form.hints.authorizerLoadError : undefined)
                  }
                  isRequired={requiresAuthorizer}
                  isDisabled={!canSave || isLoading}
                  loading={isLoading || (!isViewRoute && authorizerOptionsQuery.isPending)}
                />
              )}
            />

            <Controller
              name="harvest_uuid"
              control={control}
              render={({ field, fieldState }) => (
                <PurchaseHarvestField
                  name={field.name}
                  purchaseDate={watch('request_date') ?? null}
                  value={field.value ?? null}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                  isDisabled={!canSave || isLoading}
                  isLoading={isLoading}
                  selectedLabel={requestPurchaseData?.harvest?.description ?? null}
                />
              )}
            />

            {/* NF-e: só na visualização; o PUT preserva o valor gravado. */}
            {isViewRoute && (
              <InputReadOnly
                label={text.form.fields.nfe}
                value={requestPurchaseData?.nfe || '—'}
                loading={isLoading}
              />
            )}
          </SimpleGrid>

          {/* O que é pedido, por quê, e observações. */}
          <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
            <Textarea
              label={text.form.fields.description}
              placeholder={text.form.placeholders.description}
              maxLength={800}
              rows={isViewRoute ? 2 : 3}
              {...register('description')}
              error={errors.description?.message}
              isRequired
              loading={isLoading}
              disabled={!canSave}
            />

            <Textarea
              label={text.form.fields.justification}
              placeholder={text.form.placeholders.justification}
              maxLength={800}
              rows={isViewRoute ? 2 : 3}
              {...register('justification')}
              error={errors.justification?.message}
              isRequired
              loading={isLoading}
              disabled={!canSave}
            />

            <Textarea
              label={text.form.fields.observation}
              placeholder={text.form.placeholders.observation}
              maxLength={800}
              rows={isViewRoute ? 2 : 3}
              {...register('observation')}
              error={errors.observation?.message}
              loading={isLoading}
              disabled={!canSave}
            />
          </SimpleGrid>
        </Box>

        {/* @ts-ignore - custom variant */}
        <Tabs.Root
          value={String(activeTab)}
          onValueChange={(details: { value: string }) => handleTabsChange(Number(details.value))}
          variant="outline"
        >
          {/* @ts-ignore - abas fixas no topo do corpo: só o conteúdo rola. */}
          <Tabs.List position="sticky" top="0" zIndex={1} bg="formBG">
            {/* @ts-ignore */}
            <Tabs.Trigger value="1">{text.form.tabs.items}</Tabs.Trigger>
            {/* @ts-ignore */}
            <Tabs.Trigger value="2">{text.form.tabs.attachments}</Tabs.Trigger>
            {isEditing && (
              // @ts-ignore
              <Tabs.Trigger value="3">{text.form.tabs.history}</Tabs.Trigger>
            )}
            {hasQuotationsTab && (
              // @ts-ignore
              <Tabs.Trigger value={String(QUOTATIONS_TAB)}>{text.form.tabs.quotations}</Tabs.Trigger>
            )}
            {viewSections.map((section) => (
              // @ts-ignore
              <Tabs.Trigger key={section} value={String(VIEW_SECTION_TAB[section])}>
                {viewSectionLabel[section]}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          {/* @ts-ignore */}
          <Tabs.Content value="1">
            {/* Na visualização, itens com unitário, recebido e saldo. */}
            {PURCHASE_ORDER_PROTOTYPE && isViewRoute && requestPurchaseData ? (
              <PrototypeItemsTable data={requestPurchaseData as PrototypePurchaseOrder} />
            ) : (
              <RequestItemRow
                control={control}
                errors={errors}
                watch={watch}
                isLoading={!!isLoading}
                canSave={canSave}
              />
            )}
          </Tabs.Content>

          {/* @ts-ignore */}
          <Tabs.Content value="2">
            <RequestAttachmentRow
              control={control}
              errors={errors}
              watch={watch}
              isLoading={!!isLoading}
              canSave={canSave}
              requestPurchaseData={requestPurchaseData}
            />
          </Tabs.Content>

          {isEditing && (
            // @ts-ignore
            <Tabs.Content value="3">
              {/* Aprovações por nível de alçada, acima da linha do tempo. */}
              {PURCHASE_ORDER_PROTOTYPE && !!prototypeData?.approvals?.length && (
                <PrototypeApprovalsTable approvals={prototypeData.approvals} />
              )}
              <RequestMovementHistory movements={requestPurchaseData?.movements ?? []} />
            </Tabs.Content>
          )}

          {hasQuotationsTab && (
            // @ts-ignore
            <Tabs.Content value={String(QUOTATIONS_TAB)}>
              {/* Objeto único (02/12/2026): o mapa, o envio e as respostas ficam na tela da etapa atual. */}
              {movedOn && prototypeData ? (
                <StageNotice stage={currentStage} uuid={prototypeData.uuid} inTab />
              ) : (
                <RequestQuotationTab
                  requestPurchaseUuid={requestPurchaseId as string}
                  requestPurchaseStatus={requestPurchaseData?.status}
                  requestPurchaseCode={requestPurchaseData?.code ?? null}
                  requestPurchaseDescription={requestPurchaseData?.description ?? null}
                  requestPurchaseFarmDescription={requestPurchaseData?.farm?.description ?? null}
                />
              )}
            </Tabs.Content>
          )}

          {requestPurchaseData &&
            viewSections.map((section) => (
              // @ts-ignore
              <Tabs.Content key={section} value={String(VIEW_SECTION_TAB[section])}>
                <RequestPurchaseViewSections data={requestPurchaseData} section={section} />
              </Tabs.Content>
            ))}
        </Tabs.Root>
      </Form>

      {/* "Finalizar" encerra a solicitação: confirma antes. */}
      <DeleteConfirmDialog
        isOpen={finishDisclosure.open}
        onClose={finishDisclosure.onClose}
        onConfirm={() => finishMutation.mutate(undefined)}
        isLoading={finishMutation.isPending}
        title={flowText.finish.title}
        description={flowText.finish.description}
        confirmButtonText={flowText.finish.confirm}
        cancelButtonText={flowText.finish.keep}
        warningText=""
        hideQuestionMark
        tone="warning"
      />

      <TransferResponsibleDialog
        isOpen={transferDisclosure.open}
        onClose={transferDisclosure.onClose}
        requestPurchaseUuid={requestPurchaseId ?? null}
      />

      <StepBackDialog
        isOpen={changeStatusDisclosure.open}
        onClose={changeStatusDisclosure.onClose}
        requestPurchaseUuid={requestPurchaseId ?? null}
        onSuccess={changeStatusDisclosure.onClose}
      />

      {/* Justificativa de Cotação. */}
      <CustomDialog
        isOpen={quotationJustificationDisclosure.open}
        onClose={quotationJustificationDisclosure.onClose}
        title={text.actions.quotationJustificationDialogTitle}
        footer={
          <ActionFooter>
            <Button
              title={languageGB.defaltStrings.cancel}
              action="cancel"
              variant="secondary"
              type="button"
              onClick={quotationJustificationDisclosure.onClose}
              disabled={quotationJustificationMutation.isPending}
            />
            <Button
              title={languageGB.defaltStrings.confirm}
              action="confirm"
              type="button"
              onClick={handleQuotationJustificationConfirm}
              loading={quotationJustificationMutation.isPending}
              disabled={quotationJustificationMutation.isPending}
            />
          </ActionFooter>
        }
      >
        <Textarea
          name="quotation-justification"
          label={text.actions.quotationJustificationLabel}
          maxLength={800}
          value={quotationJustificationText}
          onChange={(event) => setQuotationJustificationText(event.target.value)}
          disabled={quotationJustificationMutation.isPending}
        />
      </CustomDialog>

      {isEditing && prototypeData && (
        <>
          <AcceptRequestDialog
            isOpen={acceptDisclosure.open}
            onClose={acceptDisclosure.onClose}
            data={prototypeData}
          />
          <DuplicateOrderDialog
            isOpen={duplicateDisclosure.open}
            onClose={duplicateDisclosure.onClose}
            uuid={prototypeData.uuid}
            data={prototypeData}
          />
          {/* Aceitar com alterações não salvas. */}
          <CustomDialog
            isOpen={unsavedDisclosure.open}
            onClose={unsavedDisclosure.onClose}
            title={flowText.accept.unsavedTitle}
            size="md"
            preventCloseOnOutside={saveAndContinueMutation.isPending}
            footer={
              <ActionFooter>
                <Button
                  title={flowText.accept.backToEditing}
                  action="none"
                  variant="secondary"
                  type="button"
                  onClick={unsavedDisclosure.onClose}
                  disabled={saveAndContinueMutation.isPending}
                />
                <Button
                  title={flowText.accept.saveAndContinue}
                  action="save"
                  type="button"
                  onClick={() => void handleSaveAndContinue()}
                  loading={saveAndContinueMutation.isPending}
                  disabled={saveAndContinueMutation.isPending}
                />
              </ActionFooter>
            }
          >
            <Text fontSize="sm" color="fg.muted">
              {flowText.accept.unsavedDescription}
            </Text>
          </CustomDialog>
        </>
      )}

      {/* "Sair sem salvar?" (criação com alterações ou cópia do Duplicar). */}
      {!isEditing && !isViewRoute && (
        <ConfirmLeaveDialog
          isOpen={leaveDisclosure.open}
          onStay={leaveDisclosure.onClose}
          onLeave={() => {
            leaveDisclosure.onClose();
            navigate(-1);
          }}
          title={duplicateState ? flowText.duplicate.leaveTitle : flowText.leave.title}
          description={
            duplicateState
              ? flowText.duplicate.leaveDescription.replace('{code}', copyCode ?? '—')
              : flowText.leave.description
          }
          stayLabel={flowText.leave.stay}
          leaveLabel={flowText.leave.discard}
        />
      )}
    </FormContainer>
  );
}
