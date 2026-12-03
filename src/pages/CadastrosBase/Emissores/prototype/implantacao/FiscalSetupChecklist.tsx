// src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupChecklist.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — CHECKLIST DA CONFIGURAÇÃO FISCAL
// (ESP-14, regra 10, aceites 4 a 6; T-03; H-03). Rota /cadastros-base/emissores/checklist, só com
// `FISCAL_PROTOTYPE`; sem item de menu (D-14): entra por Emissores, pelo último passo do assistente e pelos Primeiros
// passos.
//   - itens por área (emissor, certificado, Operações, mensagens, produtos, estrutura gerencial), cada um com a
//     situação (feito, pendente, não se aplica), se é obrigatório e a consequência de não fazer;
//   - "Resolver" leva ao passo do assistente (com o emissor que falta) ou à tela do cadastro;
//   - "Não se aplica" com motivo, só para o administrador (premissa PF9-3) e recusado nos obrigatórios, com a mesma
//     frase do simulador (regra pura `notApplicableProblem`); "Voltar a valer" desfaz;
//   - quem não emite nota ("Não vou emitir nota agora") vê os itens de emissão como "não se aplica" sozinho
//     (aceite 5);
//   - quem não tem `issue_edit` (Contador, Faturista, consulta) só lê: sem "Resolver" nem "Não se aplica"
//     (premissa PF9-11).
// O papel de administrador vem de `hasRole('Administrador')`: ESP-14 ("Permissões") reserva o "não se aplica" ao
// administrador, sem permissão própria no catálogo (premissa PF9-3).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import {
  CHECKLIST_AREAS,
  type ChecklistItem,
  type ChecklistStatus,
  type ChecklistTarget,
  notApplicableMessage,
  notApplicableProblem,
} from '@/utils/fiscalSetupChecklist';

import {
  clearChecklistNotApplicable,
  FISCAL_SETUP_ROUTE,
  type FiscalChecklistView,
  fiscalSetupQueryKey,
  getFiscalChecklist,
  markChecklistNotApplicable,
} from '@/pages/Fiscal/prototype/fiscalSetupService';
import { notApplicableTexts } from '@/pages/Fiscal/prototype/fiscalSetupTexts';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  CATEGORIES_ROUTE,
  COST_CENTERS_ROUTE,
} from '@/pages/Fiscal/prototype/managementStructureService';
import { NOTE_MESSAGES_ROUTE } from '@/pages/Fiscal/prototype/noteMessageService';
import { PRODUCTS_ROUTE } from '@/pages/Fiscal/prototype/productFiscalService';

import { OPERATIONS_ROUTE } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { apiRefusal, fill, isoToBr } from './setupShared';

const STATUS_COLOR: Record<ChecklistStatus, string> = {
  done: 'green.600',
  pending: 'orange.500',
  not_applicable: 'semanticNeutral.400',
};

const SCREEN_ROUTE: Record<Extract<ChecklistTarget, { kind: 'screen' }>['screen'], string> = {
  operations: OPERATIONS_ROUTE,
  messages: NOTE_MESSAGES_ROUTE,
  products: PRODUCTS_ROUTE,
  categories: CATEGORIES_ROUTE,
  cost_centers: COST_CENTERS_ROUTE,
};

/** Para onde "Resolver" leva. */
function checklistTargetRoute(target: ChecklistTarget): string {
  if (target.kind === 'screen') return SCREEN_ROUTE[target.screen];
  return target.issuer_uuid
    ? `${FISCAL_SETUP_ROUTE}?emissor=${target.issuer_uuid}&passo=${target.step}`
    : `${FISCAL_SETUP_ROUTE}?novo=1`;
}

export function FiscalSetupChecklist() {
  const { languageGB } = useLanguage();
  const setup = languageGB.fiscalSetup;
  const T = setup.checklist;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can, hasRole } = usePermissions();
  const canEdit = can('issue_edit');
  const isAdmin = hasRole('Administrador');
  const texts = useMemo(() => notApplicableTexts(setup), [setup]);

  const queryKey = [fiscalSetupQueryKey.checklist];
  // A situação muda em outras telas (Operações, produtos, categorias): ao abrir, sempre lê de novo.
  const query = useQuery({
    queryKey,
    queryFn: getFiscalChecklist,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });

  const [dialogItem, setDialogItem] = useState<ChecklistItem | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setReason('');
    setReasonError(undefined);
  }, [dialogItem]);

  const result = query.data?.result;
  const facts = query.data?.facts;

  // O que impede marcar, antes do motivo (administrador e obrigatório): a mesma regra do simulador.
  const blocked =
    dialogItem && facts
      ? notApplicableProblem({ key: dialogItem.key, reason: '-', is_admin: isAdmin }, facts)
      : null;

  const update = (view: FiscalChecklistView) => queryClient.setQueryData(queryKey, view);

  async function confirmNotApplicable() {
    if (!dialogItem || !facts) return;
    const problem = notApplicableProblem({ key: dialogItem.key, reason, is_admin: isAdmin }, facts);
    if (problem) {
      setReasonError(notApplicableMessage(problem, texts));
      return;
    }
    setBusy(true);
    try {
      update(await markChecklistNotApplicable(dialogItem.key, reason.trim()));
      toaster.success({ title: T.markedToast });
      setDialogItem(null);
    } catch (error) {
      setReasonError(apiRefusal(error).message ?? undefined);
    } finally {
      setBusy(false);
    }
  }

  async function undo(item: ChecklistItem) {
    try {
      update(await clearChecklistNotApplicable(item.key));
      toaster.success({ title: T.undoneToast });
    } catch (error) {
      toaster.error({ title: apiRefusal(error).message ?? T.loadError });
    }
  }

  const statusLabel = (status: ChecklistStatus) =>
    status === 'done'
      ? T.status.done
      : status === 'pending'
        ? T.status.pending
        : T.status.notApplicable;

  const countText = (item: ChecklistItem) => {
    if (!item.pending_count) return null;
    if (item.key === 'operations_complete')
      return countLabel(item.pending_count, T.counts.operationsOne, T.counts.operationsMany);
    if (item.key === 'products')
      return countLabel(item.pending_count, T.counts.productsOne, T.counts.productsMany);
    if (item.key === 'categories')
      return countLabel(item.pending_count, T.counts.categoriesOne, T.counts.categoriesMany);
    return null;
  };

  const row = (item: ChecklistItem) => {
    const count = countText(item);
    return (
      <Flex
        key={item.key}
        justify="space-between"
        align={{ base: 'flex-start', md: 'center' }}
        direction={{ base: 'column', md: 'row' }}
        gap={3}
        py={3}
        borderBottomWidth="1px"
        borderColor="semanticNeutral.200"
        _last={{ borderBottomWidth: 0 }}
        data-checklist-item={item.key}
        data-status={item.status}
      >
        <Stack gap={1} minW={0}>
          <Flex align="center" gap={2} wrap="wrap">
            <Text fontSize="md" fontWeight="semibold" color="strongText">
              {T.items[item.key]}
            </Text>
            <StatusTag
              size="sm"
              label={statusLabel(item.status)}
              color={STATUS_COLOR[item.status]}
            />
            <Badge
              label={item.required ? T.required : T.recommended}
              variant={item.required ? 'info' : 'neutral'}
            />
          </Flex>
          {item.status === 'pending' && (
            <Text fontSize="sm" color="fg.muted">
              {T.consequences[item.key]}
            </Text>
          )}
          {item.pending_issuers.length > 0 && (
            <Text fontSize="sm" color="fg.muted">
              {fill(T.pendingIn, { names: item.pending_issuers.join(', ') })}
            </Text>
          )}
          {count && (
            <Text fontSize="sm" color="fg.muted">
              {count}
            </Text>
          )}
          {item.automatic_not_applicable && (
            <Text fontSize="sm" color="fg.muted">
              {T.automaticNotApplicable}
            </Text>
          )}
          {item.manual && (
            <Text fontSize="sm" color="fg.muted">
              {fill(T.manualNotApplicable, {
                reason: item.manual.reason,
                name: item.manual.by,
                date: isoToBr(item.manual.at),
              })}
            </Text>
          )}
        </Stack>
        {canEdit && (
          <Flex gap={2} flexShrink={0}>
            {item.status === 'pending' && isAdmin && (
              <Button
                title={T.markNotApplicable}
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setDialogItem(item)}
              />
            )}
            {item.manual && isAdmin && (
              <Button
                title={T.undoNotApplicable}
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => void undo(item)}
              />
            )}
            {item.status === 'pending' && (
              <Button
                title={T.resolve}
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => navigate(checklistTargetRoute(item.target))}
              />
            )}
          </Flex>
        )}
      </Flex>
    );
  };

  return (
    <FormContainer
      title={T.pageTitle}
      subtitle={T.pageSubtitle}
      headerActions={
        canEdit ? (
          <Button title={T.openWizard} type="button" onClick={() => navigate(FISCAL_SETUP_ROUTE)} />
        ) : undefined
      }
    >
      {/* Sem rodapé, o FormContainer não dá respiro ao corpo: o mesmo das outras telas sem rodapé. */}
      <Box px={5} pb={5}>
        {query.isError ? (
          <QueryErrorState
            error={query.error}
            message={T.loadError}
            onRetry={() => query.refetch()}
            isRetrying={query.isFetching}
            retryLabel={setup.actions.retry}
          />
        ) : !result ? (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        ) : (
          <Stack gap={6} data-tour="fiscal-checklist">
            <Flex
              align="center"
              gap={4}
              bg="cardBG"
              borderWidth="1px"
              borderColor="border.muted"
              borderRadius="2xl"
              px={{ base: 4, md: 6 }}
              py={4}
            >
              <ProgressRing
                value={result.percent}
                size={56}
                label={fill(T.progress, { done: result.done, total: result.applicable })}
              />
              <Stack gap={0}>
                <Text
                  fontSize="xl"
                  fontWeight="bold"
                  color="strongText"
                  data-testid="checklist-progress"
                >
                  {fill(T.progress, { done: result.done, total: result.applicable })}
                </Text>
                {result.complete && (
                  <Text fontSize="sm" color="fg.muted">
                    {T.completeDescription}
                  </Text>
                )}
              </Stack>
              {result.complete && (
                <Box ml="auto">
                  <StatusTag label={T.complete} color="green.600" />
                </Box>
              )}
            </Flex>

            {CHECKLIST_AREAS.map((area) => {
              const items = result.items.filter((item) => item.area === area);
              if (!items.length) return null;
              return (
                <FormSection key={area} title={T.areas[area]} columns={1}>
                  <Stack gap={0} data-checklist-area={area}>
                    {items.map(row)}
                  </Stack>
                </FormSection>
              );
            })}
          </Stack>
        )}
      </Box>

      <CustomDialog
        isOpen={!!dialogItem}
        onClose={() => setDialogItem(null)}
        title={T.notApplicable.title}
        subtitle={dialogItem ? T.items[dialogItem.key] : undefined}
        size="md"
        footer={
          <Flex gap={3}>
            <Button
              title={T.notApplicable.cancel}
              variant="secondary"
              type="button"
              onClick={() => setDialogItem(null)}
              disabled={busy}
            />
            {!blocked && (
              <Button
                title={T.notApplicable.confirm}
                type="button"
                onClick={() => void confirmNotApplicable()}
                loading={busy}
              />
            )}
          </Flex>
        }
      >
        {dialogItem && blocked && blocked !== 'reason' ? (
          <BlockNotice
            mt={0}
            reason={notApplicableMessage(blocked, texts)}
            nextStep={blocked === 'required' ? T.notApplicable.requiredNextStep : undefined}
            action={
              blocked === 'required'
                ? { label: T.resolve, to: checklistTargetRoute(dialogItem.target) }
                : undefined
            }
          />
        ) : (
          <Stack gap={4}>
            <Text fontSize="sm" color="fg.muted">
              {T.notApplicable.description}
            </Text>
            <Textarea
              name="not_applicable_reason"
              label={T.notApplicable.reason}
              placeholder={T.notApplicable.reasonPlaceholder}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError(undefined);
              }}
              isRequired
              error={reasonError}
              rows={3}
              maxLength={300}
            />
          </Stack>
        )}
      </CustomDialog>
    </FormContainer>
  );
}

export default FiscalSetupChecklist;
