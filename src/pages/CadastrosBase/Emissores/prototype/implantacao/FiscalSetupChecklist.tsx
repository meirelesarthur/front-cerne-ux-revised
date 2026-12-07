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
//
// Leitura fácil (07/12/2026, pedido de redesenho "pensando no usuário mais de idade"): a tela deixa de listar as 6
// áreas misturando feito e pendente. Em cima, o resumo com o que falta em letra grande e a barra de progresso; depois
// o que falta, numerado na ordem sugerida (obrigatórios primeiro), com o próximo passo destacado e uma ação principal
// por item; o que já foi feito e o que não se aplica ficam recolhidos embaixo. A área segue em cada item, como
// rótulo. Peças do kit em `components/ui/SetupChecklist.tsx`.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Textarea } from '@/components/Form/Textarea';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { BlockNotice } from '@/components/ui/BlockNotice';
import {
  ChecklistDoneRow,
  ChecklistGroup,
  ChecklistProgress,
  ChecklistTaskRow,
} from '@/components/ui/SetupChecklist';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import {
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

  // O que falta, na ordem sugerida: obrigatórios primeiro, depois recomendados (cada grupo na ordem das áreas).
  const items = result?.items ?? [];
  const pending = items.filter((item) => item.status === 'pending');
  const requiredItems = pending.filter((item) => item.required);
  const recommendedItems = pending.filter((item) => !item.required);
  const ordered = [...requiredItems, ...recommendedItems];
  const doneItems = items.filter((item) => item.status === 'done');
  const skippedItems = items.filter((item) => item.status === 'not_applicable');

  const detailsOf = (item: ChecklistItem) =>
    [
      T.consequences[item.key],
      item.pending_issuers.length > 0
        ? fill(T.pendingIn, { names: item.pending_issuers.join(', ') })
        : null,
      countText(item),
    ].filter((line): line is string => !!line);

  const dataOf = (item: ChecklistItem) => ({
    'data-checklist-item': item.key,
    'data-status': item.status,
    'data-checklist-area': item.area,
  });

  const taskRow = (item: ChecklistItem) => {
    const position = ordered.indexOf(item) + 1;
    return (
      <ChecklistTaskRow
        key={item.key}
        number={position}
        title={T.items[item.key]}
        area={T.areas[item.area]}
        details={detailsOf(item)}
        highlight={position === 1}
        highlightLabel={T.nextStep}
        action={
          canEdit
            ? { label: T.resolve, onClick: () => navigate(checklistTargetRoute(item.target)) }
            : undefined
        }
        secondaryAction={
          canEdit && isAdmin
            ? { label: T.markNotApplicable, onClick: () => setDialogItem(item) }
            : undefined
        }
        dataAttributes={dataOf(item)}
      />
    );
  };

  const skippedNote = (item: ChecklistItem) => {
    if (item.manual) {
      return fill(T.manualNotApplicable, {
        reason: item.manual.reason,
        name: item.manual.by,
        date: isoToBr(item.manual.at),
      });
    }
    return item.automatic_not_applicable ? T.automaticNotApplicable : undefined;
  };

  return (
    <FormContainer
      title={T.pageTitle}
      subtitle={T.pageSubtitle}
      headerActions={
        canEdit ? (
          <Button
            title={T.openWizard}
            variant="secondary"
            type="button"
            onClick={() => navigate(FISCAL_SETUP_ROUTE)}
          />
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
          <Stack gap={8} maxW="960px" data-tour="fiscal-checklist">
            <ChecklistProgress
              done={result.done}
              total={result.applicable}
              complete={result.complete}
              title={
                result.complete
                  ? T.complete
                  : countLabel(ordered.length, T.remainingOne, T.remainingMany)
              }
              progressLabel={fill(T.progress, { done: result.done, total: result.applicable })}
              description={result.complete ? T.completeDescription : undefined}
            />

            {requiredItems.length > 0 && (
              <ChecklistGroup title={T.groups.required} count={requiredItems.length}>
                {requiredItems.map(taskRow)}
              </ChecklistGroup>
            )}

            {recommendedItems.length > 0 && (
              <ChecklistGroup title={T.groups.recommended} count={recommendedItems.length}>
                {recommendedItems.map(taskRow)}
              </ChecklistGroup>
            )}

            {doneItems.length > 0 && (
              <AdvancedSection
                title={fill(T.groups.done, { count: doneItems.length })}
                storageKey="fiscal-checklist.done"
              >
                <Stack gap={0}>
                  {doneItems.map((item) => (
                    <ChecklistDoneRow
                      key={item.key}
                      title={T.items[item.key]}
                      area={T.areas[item.area]}
                      tone="done"
                      toneLabel={statusLabel(item.status)}
                      dataAttributes={dataOf(item)}
                    />
                  ))}
                </Stack>
              </AdvancedSection>
            )}

            {skippedItems.length > 0 && (
              <AdvancedSection
                title={fill(T.groups.notApplicable, { count: skippedItems.length })}
                storageKey="fiscal-checklist.not-applicable"
              >
                <Stack gap={0}>
                  {skippedItems.map((item) => (
                    <ChecklistDoneRow
                      key={item.key}
                      title={T.items[item.key]}
                      area={T.areas[item.area]}
                      tone="skipped"
                      toneLabel={statusLabel(item.status)}
                      note={skippedNote(item)}
                      action={
                        item.manual && isAdmin && canEdit
                          ? { label: T.undoNotApplicable, onClick: () => void undo(item) }
                          : undefined
                      }
                      dataAttributes={dataOf(item)}
                    />
                  ))}
                </Stack>
              </AdvancedSection>
            )}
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
            <Text fontSize="xl" color="cardTextSecondary">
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
