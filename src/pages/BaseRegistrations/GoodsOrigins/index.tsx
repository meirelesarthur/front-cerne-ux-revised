// src/pages/BaseRegistrations/GoodsOrigins/index.tsx
// -----------------------------------------------------------------------------
// Origem da mercadoria (ajustes fiscais 18-21/12/2026; porte do front oficial, decisão do dono de 21/12 "B": o fiscal
// do Cerne o mais próximo possível do ERP) — a tabela ORIGEM_MERCADORIA do ERP. Rota
// /cadastros-base/origem-da-mercadoria, item `cad-fis-ori` (Fiscal › Configuração). Entra com `tax-rules_view`;
// `tax-rules_edit` libera "Alterar" e "Restaurar padrão".
//   - tabela: Código, Descrição, Marca (Nacional/Importado) e Ações; quando a empresa trocou a marca, o selo
//     "Alterado pela empresa" e, embaixo, "Padrão: {marca}";
//   - "Alterar" abre o diálogo com a marca (controle segmentado) e o Motivo (obrigatório); "Restaurar padrão" pede só
//     o Motivo. A recusa do servidor volta no campo certo (`goodsOriginErrors.ts`);
//   - a frase "Ainda não entra no cálculo do ICMS (o ICMS está por item)." fica na descrição do título, como no
//     oficial (a tela mostra ao usuário);
//   - estados: carregando, erro com "Tentar de novo", vazio, sem acesso (403) e só leitura (sem a coluna Ações).
// Apresentação reescrita com o kit do ux-revised: `PageHeader`, `SimpleTable`, `Badge`, `SegmentedControl`,
// `CustomDialog`, `Textarea`, `BlockNotice`, `QueryErrorState`. Serviço e contrato iguais aos do oficial.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { CustomDialog } from '@/components/CustomDialog';
import { Textarea } from '@/components/Form/Textarea';
import { HeaderGrid } from '@/components/HeaderGrid';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { queryKey } from '@/constants/query-key';

import { listGoodsOrigins, restoreGoodsOrigin, updateGoodsOriginFlag } from '@/services/v2/GoodsOrigins/goods-origin-service';

import type { ModuleGoodsOrigins } from '@/@types/language/module-goods-origins';
import type { GoodsOrigin, GoodsOriginFlag } from '@/@types/v2/GoodsOrigins';

import { type GoodsOriginProblem, readGoodsOriginError } from './goodsOriginErrors';

type DialogMode = 'edit' | 'restore';

interface DialogState {
  mode: DialogMode;
  row: GoodsOrigin;
}

interface ConfirmInput {
  mode: DialogMode;
  row: GoodsOrigin;
  flag: GoodsOriginFlag;
  reason: string;
}

const fill = (template: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{${key}}`, String(value)), template);

function flagText(text: ModuleGoodsOrigins, flag: GoodsOriginFlag, fallback?: string): string {
  return text.flags[flag] ?? fallback ?? flag;
}

interface GoodsOriginDialogProps {
  state: DialogState | null;
  text: ModuleGoodsOrigins;
  onClose: () => void;
  /** Devolve a recusa do servidor (já lida) ou `null` quando gravou. */
  onConfirm: (input: ConfirmInput) => Promise<GoodsOriginProblem | null>;
}

// Diálogo único: "Alterar" (marca + motivo) ou "Restaurar padrão" (só motivo). O motivo é obrigatório nos dois.
function GoodsOriginDialog({ state, text, onClose, onConfirm }: GoodsOriginDialogProps) {
  const [flag, setFlag] = useState<GoodsOriginFlag>('N');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [flagError, setFlagError] = useState<string | undefined>();
  const [generalError, setGeneralError] = useState<string | undefined>();

  useEffect(() => {
    if (!state) return;
    setFlag(state.row.flag);
    setReason('');
    setReasonError(undefined);
    setFlagError(undefined);
    setGeneralError(undefined);
  }, [state]);

  if (!state) return null;
  const { mode, row } = state;
  const isEdit = mode === 'edit';
  const unchanged = isEdit && flag === row.flag;
  const defaultText = fill(text.defaultHint, { flag: flagText(text, row.default_flag) });

  async function confirm() {
    if (!state) return;
    setFlagError(undefined);
    setGeneralError(undefined);
    if (!reason.trim()) {
      setReasonError(text.errors.reasonRequired);
      return;
    }
    setReasonError(undefined);
    setBusy(true);
    try {
      const problem = await onConfirm({ mode, row, flag, reason: reason.trim() });
      if (!problem) return;
      if (problem.target === 'reason') setReasonError(problem.message);
      else if (problem.target === 'flag') setFlagError(problem.message);
      else setGeneralError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen
      onClose={onClose}
      title={fill(isEdit ? text.dialog.editTitle : text.dialog.restoreTitle, { code: row.code })}
      subtitle={row.description}
      size="md"
      preventCloseOnOutside
      footer={
        <Flex gap={3}>
          <Button title={text.dialog.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button
            title={isEdit ? text.dialog.confirmEdit : text.dialog.confirmRestore}
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={busy || unchanged}
            data-testid="goods-origin-confirm"
          />
        </Flex>
      }
    >
      <Stack gap={5} data-testid={`goods-origin-dialog-${mode}`}>
        {isEdit ? (
          <Stack gap={2}>
            <Text fontSize="md" fontWeight="medium" color="strongText">
              {text.dialog.flagLabel}
            </Text>
            <Box>
              <SegmentedControl<GoodsOriginFlag>
                ariaLabel={text.dialog.flagLabel}
                value={flag}
                onChange={setFlag}
                options={[
                  { key: 'N', label: text.flags.N },
                  { key: 'I', label: text.flags.I },
                ]}
              />
            </Box>
            <Text fontSize="sm" color="fg.muted">
              {defaultText}
            </Text>
            {flagError && (
              <Text fontSize="sm" color="fg.error" role="alert" data-testid="goods-origin-flag-error">
                {flagError}
              </Text>
            )}
          </Stack>
        ) : (
          <BlockNotice tone="ok" reason={fill(text.dialog.restoreInfo, { flag: flagText(text, row.default_flag) })} mt={0} />
        )}
        <Textarea
          name="goods-origin-reason"
          label={text.dialog.reasonLabel}
          placeholder={text.dialog.reasonPlaceholder}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          isRequired
          error={reasonError}
          rows={3}
          maxLength={500}
          data-testid="goods-origin-reason"
        />
        {generalError && (
          <Text color="fg.error" fontSize="sm" role="alert" data-testid="goods-origin-error">
            {generalError}
          </Text>
        )}
      </Stack>
    </CustomDialog>
  );
}

export default function GoodsOrigins() {
  const queryClient = useQueryClient();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.goodsOrigins;
  const canView = can('tax-rules_view');
  const canEdit = can('tax-rules_edit');
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const listQuery = useQuery({
    queryKey: [queryKey.goodsOrigins.list],
    queryFn: listGoodsOrigins,
    enabled: canView,
    refetchOnWindowFocus: false,
  });

  const saveMutation = useMutation({
    mutationFn: ({ mode, row, flag, reason }: ConfirmInput) =>
      mode === 'edit' ? updateGoodsOriginFlag(row.code, { flag, reason }) : restoreGoodsOrigin(row.code, { reason }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [queryKey.goodsOrigins.list] }),
  });

  async function confirm(input: ConfirmInput): Promise<GoodsOriginProblem | null> {
    try {
      await saveMutation.mutateAsync(input);
      toaster.success({
        title: text.title,
        description: fill(input.mode === 'edit' ? text.toast.saved : text.toast.restored, { code: input.row.code }),
      });
      setDialog(null);
      return null;
    } catch (error) {
      return readGoodsOriginError(error, text);
    }
  }

  const forbidden = !canView || (isAxiosError(listQuery.error) && listQuery.error.response?.status === 403);
  const rows = useMemo(() => listQuery.data ?? [], [listQuery.data]);

  const tableRows = useMemo(
    () =>
      rows.map((row) => ({
        key: String(row.code),
        cells: {
          code: (
            <Text fontWeight="medium" data-testid="cell-code">
              {row.code}
            </Text>
          ),
          description: (
            <Text whiteSpace="normal" wordBreak="break-word" maxW="560px" data-testid="cell-description">
              {row.description}
            </Text>
          ),
          flag: (
            <Stack gap={1} align="flex-start" data-testid={`goods-origin-flag-${row.code}`}>
              <Flex align="center" gap={2} wrap="wrap">
                <Text as="span" data-testid="cell-flag">
                  {flagText(text, row.flag, row.flag_label)}
                </Text>
                {row.is_override && <Badge label={text.overrideBadge} variant="info" />}
              </Flex>
              {row.is_override && (
                <Text fontSize="sm" color="fg.muted" data-testid="goods-origin-default">
                  {fill(text.defaultHint, { flag: flagText(text, row.default_flag) })}
                </Text>
              )}
            </Stack>
          ),
          actions: (
            <Flex justify="flex-end" gap={2}>
              <Button
                title={text.actions.edit}
                iconName="edit"
                variant="outline"
                size="sm"
                type="button"
                aria-label={fill(text.actions.editAria, { code: row.code })}
                onClick={() => setDialog({ mode: 'edit', row })}
                data-testid={`goods-origin-edit-${row.code}`}
              />
              {row.is_override && (
                <Button
                  title={text.actions.restore}
                  iconName="undo"
                  variant="outline"
                  size="sm"
                  type="button"
                  aria-label={fill(text.actions.restoreAria, { code: row.code })}
                  onClick={() => setDialog({ mode: 'restore', row })}
                  data-testid={`goods-origin-restore-${row.code}`}
                />
              )}
            </Flex>
          ),
        },
      })),
    [rows, text]
  );

  const columns = [
    { key: 'code', header: text.columns.code },
    { key: 'description', header: text.columns.description, minWidth: '280px' },
    { key: 'flag', header: text.columns.flag, minWidth: '200px' },
    ...(canEdit ? [{ key: 'actions', header: text.columns.actions, align: 'right' as const }] : []),
  ];

  let body;
  if (forbidden) {
    body = (
      <Box data-testid="goods-origins-no-access">
        <BlockNotice reason={text.noAccess.title} nextStep={text.noAccess.reason} mt={0} />
      </Box>
    );
  } else if (listQuery.isLoading) {
    body = (
      <Flex justify="center" py={16} aria-busy="true" aria-label={text.loading} data-testid="goods-origins-loading">
        <Spinner />
      </Flex>
    );
  } else if (listQuery.isError) {
    body = (
      <Box data-testid="goods-origins-error">
        <QueryErrorState
          message={text.loadError}
          onRetry={() => listQuery.refetch()}
          isRetrying={listQuery.isFetching}
          retryLabel={text.retry}
        />
      </Box>
    );
  } else if (rows.length === 0) {
    body = (
      <Stack gap={1} py={10} align="center" textAlign="center" data-testid="goods-origins-empty">
        <Text fontWeight="medium">{text.empty}</Text>
      </Stack>
    );
  } else {
    body = <SimpleTable ariaLabel={text.tableLabel} columns={columns} rows={tableRows} />;
  }

  return (
    <ContainerGrid>
      <HeaderGrid>
        <PageHeader title={text.title} description={text.help} count={listQuery.data ? rows.length : undefined} />
      </HeaderGrid>

      <Stack gap={4}>
        {!forbidden && !canEdit && (
          <Flex align="center" gap={2} color="fg.muted" data-testid="goods-origins-read-only">
            <Icon name="lock" size={14} />
            <Text fontSize="sm">{text.readOnly}</Text>
          </Flex>
        )}
        {body}
      </Stack>

      {canEdit && <GoodsOriginDialog state={dialog} text={text} onClose={() => setDialog(null)} onConfirm={confirm} />}
    </ContainerGrid>
  );
}
