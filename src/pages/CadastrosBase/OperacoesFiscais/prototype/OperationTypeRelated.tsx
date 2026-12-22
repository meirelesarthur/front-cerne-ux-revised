// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeRelated.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (21/12/2026; não portar enquanto a API não existir) — aba "Relacionados" da ficha do Tipo de
// operação (3ª aba). Porte de `TiposOperacao/OperationTypeRelated.tsx` do front oficial (decisão 19 = A do dono,
// 21/12/2026): relação Tipo × Tipo da empresa, espelho de TIPOS_OPERACAO_RELACIONADA do ERP. INFORMATIVA: não muda
// cálculo nem documento. Mesmo contrato (`/{uuid}/related-types`), servido pelo simulador
// (`mocks/dev-api/handlers/fiscalOperationsDemo.ts`).
//   - dica em texto (a frase é do oficial e é a que diz para que a aba serve) e a tabela: Tipo de operação ("número –
//     nome"), Situação, Motivo, Incluído em, Incluído por e Ações;
//   - "Incluir relacionado" e "Excluir" (por linha) abrem diálogo com Motivo de no mínimo 3 caracteres; a recusa do
//     servidor aparece no diálogo; inclusão e exclusão entram no Histórico do tipo;
//   - estados: carregando, erro com "Tentar de novo", vazio ("Nenhum tipo relacionado.") e, no diálogo, "Não há outro
//     tipo ativo para relacionar.";
//   - só leitura (sem `natop_edit`, ou tipo que não se edita): a mesma lista, sem botões e sem a coluna Ações. O caso
//     "modelo do Padrão Cerne já personalizado" do oficial não tem tela no protótipo: aqui o modelo não é um registro da
//     lista (a empresa edita o próprio tipo), então `can_edit` vem sempre do tipo.
// Compõe o kit: `SimpleTable`, `StatusTag`, `CustomDialog`, `Select`, `Textarea`, `Button` com ícone do registro.
// -----------------------------------------------------------------------------

import { type ReactNode, useMemo, useState } from 'react';

import { Flex, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { RELATED_REASON_MAX, relatedChoices, relatedReasonIsValid, relatedTypeLabel } from '@/utils/operationTypeModels';

import { changeLogQueryKey } from '@/pages/Fiscal/prototype/changeLogService';

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';
import type { Option } from '@/@types/option';

import {
  addOperationTypeRelated,
  listOperationTypeOptions,
  listOperationTypeRelated,
  type OperationTypeRelatedItem,
  operationTypeQueryKey,
  operationTypeRelatedQueryKey,
  removeOperationTypeRelated,
} from '../operationService';

type RelatedText = ModuleFiscalOperations['operationType']['related'];

const LOCALE_BY_LANGUAGE: Record<string, string> = { BR: 'pt-BR', US: 'en-US', ES: 'es-ES' };

function formatDate(value: string | null, language: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(LOCALE_BY_LANGUAGE[language] ?? 'pt-BR');
}

const typeText = (item: OperationTypeRelatedItem, text: RelatedText) =>
  item.related_operation_type ? relatedTypeLabel(item.related_operation_type) : text.unknownType;

/** Atualiza a aba e o Histórico (a inclusão e a exclusão entram nele). */
function useRefreshRelated(operationTypeUuid: string) {
  const queryClient = useQueryClient();
  return async () => {
    await queryClient.invalidateQueries({ queryKey: [operationTypeRelatedQueryKey, operationTypeUuid] });
    await queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] === changeLogQueryKey.list });
  };
}

// ---- Diálogo "Incluir tipo relacionado" (montado só enquanto aberto: a consulta das opções só dispara aqui) ------

function AddRelatedDialog({
  operationTypeUuid,
  related,
  text,
  onClose,
}: {
  operationTypeUuid: string;
  related: OperationTypeRelatedItem[];
  text: RelatedText;
  onClose: () => void;
}) {
  const dialogText = text.addDialog;
  const refresh = useRefreshRelated(operationTypeUuid);
  const optionsQuery = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
    refetchOnWindowFocus: false,
  });
  const [selected, setSelected] = useState<Option | null>(null);
  const [reason, setReason] = useState('');
  const [typeError, setTypeError] = useState<string | undefined>();
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const choices: Option[] = useMemo(
    () =>
      relatedChoices(
        (optionsQuery.data ?? []).filter((option) => option.is_active !== false),
        operationTypeUuid,
        related.map((item) => item.related_operation_type?.uuid)
      ).map((option) => ({ value: option.uuid, label: relatedTypeLabel({ number: option.number ?? 0, name: option.name }) })),
    [optionsQuery.data, operationTypeUuid, related]
  );
  const noChoices = optionsQuery.isSuccess && choices.length === 0;

  async function confirm() {
    const missingType = !selected;
    const badReason = !relatedReasonIsValid(reason);
    setTypeError(missingType ? text.errors.typeRequired : undefined);
    setReasonError(badReason ? text.errors.reasonMin : undefined);
    setProblem(null);
    if (missingType || badReason || !selected) return;
    setSaving(true);
    try {
      await addOperationTypeRelated(operationTypeUuid, { related_operation_type_uuid: String(selected.value), reason: reason.trim() });
      toaster.success({ title: text.addedToast });
      await refresh();
      onClose();
    } catch (error) {
      setProblem(extractApiErrorMessage(error) ?? text.errors.generic);
    } finally {
      setSaving(false);
    }
  }

  return (
    <CustomDialog
      isOpen
      onClose={onClose}
      title={dialogText.title}
      size="md"
      preventCloseOnOutside
      callout={{ tone: 'info', children: text.hint }}
      footer={
        <Flex gap={3}>
          <Button title={dialogText.cancel} variant="secondary" type="button" onClick={onClose} disabled={saving} />
          <Button
            title={dialogText.confirm}
            type="button"
            onClick={() => void confirm()}
            loading={saving}
            disabled={saving || noChoices || optionsQuery.isError}
          />
        </Flex>
      }
    >
      <Stack gap={4}>
        {optionsQuery.isError ? (
          <Flex align="center" gap={3} role="alert">
            <Text fontSize="sm" color="fg.error">
              {dialogText.optionsError}
            </Text>
            <Button title={text.retry} variant="secondary" size="sm" type="button" onClick={() => void optionsQuery.refetch()} />
          </Flex>
        ) : noChoices ? (
          <Text fontSize="sm" color="fg.muted">
            {dialogText.noOptions}
          </Text>
        ) : (
          <Select
            name="related_operation_type_uuid"
            label={dialogText.typeLabel}
            ariaLabel={dialogText.typeLabel}
            placeholder={dialogText.typePlaceholder}
            options={choices}
            value={selected}
            onChange={(option) => {
              setSelected((option as Option | null) ?? null);
              setTypeError(undefined);
              setProblem(null);
            }}
            loading={optionsQuery.isLoading}
            isDisabled={saving}
            error={typeError}
            isRequired
            disablePortal
          />
        )}
        <Textarea
          name="related_reason"
          label={dialogText.reasonLabel}
          placeholder={dialogText.reasonPlaceholder}
          value={reason}
          maxLength={RELATED_REASON_MAX}
          onChange={(event) => {
            setReason(event.target.value);
            setReasonError(undefined);
            setProblem(null);
          }}
          isRequired
          error={reasonError}
          disabled={saving}
        />
        {problem && (
          <Text color="fg.error" fontSize="sm" role="alert">
            {problem}
          </Text>
        )}
      </Stack>
    </CustomDialog>
  );
}

// ---- Diálogo "Excluir tipo relacionado" (motivo obrigatório) ------------------------------------------------

function RemoveRelatedDialog({
  operationTypeUuid,
  relation,
  text,
  onClose,
}: {
  operationTypeUuid: string;
  relation: OperationTypeRelatedItem;
  text: RelatedText;
  onClose: () => void;
}) {
  const dialogText = text.removeDialog;
  const refresh = useRefreshRelated(operationTypeUuid);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function confirm() {
    const badReason = !relatedReasonIsValid(reason);
    setReasonError(badReason ? text.errors.reasonMin : undefined);
    setProblem(null);
    if (badReason) return;
    setSaving(true);
    try {
      await removeOperationTypeRelated(operationTypeUuid, relation.uuid, reason.trim());
      toaster.success({ title: text.removedToast });
      await refresh();
      onClose();
    } catch (error) {
      setProblem(extractApiErrorMessage(error) ?? text.errors.generic);
    } finally {
      setSaving(false);
    }
  }

  return (
    <CustomDialog
      isOpen
      onClose={onClose}
      title={dialogText.title}
      size="md"
      preventCloseOnOutside
      footer={
        <Flex gap={3}>
          <Button title={dialogText.cancel} variant="secondary" type="button" onClick={onClose} disabled={saving} />
          <Button
            title={dialogText.confirm}
            variant="outline_danger"
            type="button"
            onClick={() => void confirm()}
            loading={saving}
            disabled={saving}
          />
        </Flex>
      }
    >
      <Stack gap={4}>
        <Text>{dialogText.description.replace('{type}', typeText(relation, text))}</Text>
        <Textarea
          name="related_remove_reason"
          label={dialogText.reasonLabel}
          placeholder={dialogText.reasonPlaceholder}
          value={reason}
          maxLength={RELATED_REASON_MAX}
          onChange={(event) => {
            setReason(event.target.value);
            setReasonError(undefined);
            setProblem(null);
          }}
          isRequired
          error={reasonError}
          disabled={saving}
        />
        {problem && (
          <Text color="fg.error" fontSize="sm" role="alert">
            {problem}
          </Text>
        )}
      </Stack>
    </CustomDialog>
  );
}

// ---- Aba ----------------------------------------------------------------------------------------------------

interface OperationTypeRelatedProps {
  operationTypeUuid: string;
  /** O tipo se edita? Com `false`, a aba é só leitura (como o "Editar"). */
  typeCanEdit: boolean;
}

export function OperationTypeRelated({ operationTypeUuid, typeCanEdit }: OperationTypeRelatedProps) {
  const { languageGB, languageInUse } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.fiscalOperations.operationType.related;
  // Mesma regra do "Editar" da ficha: o tipo editável E a permissão de editar Tipos.
  const canChange = typeCanEdit && can('natop_edit');
  const relatedQuery = useQuery({
    queryKey: [operationTypeRelatedQueryKey, operationTypeUuid],
    queryFn: () => listOperationTypeRelated(operationTypeUuid),
    refetchOnWindowFocus: false,
  });
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<OperationTypeRelatedItem | null>(null);
  const items = relatedQuery.data ?? [];

  let body: ReactNode;
  if (relatedQuery.isPending) {
    body = (
      <Stack gap={2} aria-busy="true">
        <Skeleton height="36px" />
        <Skeleton height="36px" />
      </Stack>
    );
  } else if (relatedQuery.isError) {
    body = (
      <Flex align="center" gap={3} role="alert">
        <Text fontSize="sm" color="fg.error">
          {text.loadError}
        </Text>
        <Button title={text.retry} variant="secondary" size="sm" type="button" onClick={() => void relatedQuery.refetch()} />
      </Flex>
    );
  } else if (items.length === 0) {
    body = (
      <Text fontSize="sm" color="fg.muted">
        {text.empty}
      </Text>
    );
  } else {
    body = (
      <SimpleTable
        ariaLabel={text.tableLabel}
        columns={[
          // Ao rolar na horizontal, o tipo fica fixo à esquerda.
          // 22/12/2026 (refino R1): mínimos menores para a coluna Ações caber em 1280px (antes ficava fora da tela).
          { key: 'type', header: text.columns.type, minWidth: '180px', sticky: true },
          { key: 'status', header: text.columns.status },
          { key: 'reason', header: text.columns.reason, minWidth: '160px' },
          { key: 'createdAt', header: text.columns.createdAt },
          { key: 'createdBy', header: text.columns.createdBy },
          ...(canChange ? [{ key: 'actions', header: text.columns.actions, align: 'right' as const }] : []),
        ]}
        rows={items.map((item) => {
          const label = typeText(item, text);
          const active = !!item.related_operation_type?.is_active;
          return {
            key: item.uuid,
            cells: {
              type: label,
              status: (
                <StatusTag
                  label={active ? text.active : text.inactive}
                  color={active ? 'feedBack.successMain' : 'semanticNeutral.500'}
                  size="sm"
                />
              ),
              reason: item.reason ?? '—',
              createdAt: formatDate(item.created_at, languageInUse),
              createdBy: item.created_by?.name ?? '—',
              actions: (
                <Button
                  title={text.remove}
                  iconName="delete"
                  variant="outline_danger"
                  size="xs"
                  type="button"
                  aria-label={text.removeAria.replace('{type}', label)}
                  onClick={() => setRemoving(item)}
                />
              ),
            },
          };
        })}
      />
    );
  }

  // Grade de uma coluna `minmax(0, 1fr)`: a largura mínima da tabela não alarga a ficha; ela rola dentro do quadro.
  return (
    <Stack display="grid" gridTemplateColumns="minmax(0, 1fr)" gap={3} w="full" minW={0}>
      <Flex align="center" justify="space-between" gap={3} wrap="wrap" minW={0}>
        <Text fontSize="sm" color="fg.muted">
          {text.hint}
        </Text>
        {canChange && (
          <Button
            title={text.add}
            iconName="add"
            size="sm"
            type="button"
            onClick={() => setAdding(true)}
            disabled={relatedQuery.isPending || relatedQuery.isError}
          />
        )}
      </Flex>
      {body}

      {adding && canChange && (
        <AddRelatedDialog operationTypeUuid={operationTypeUuid} related={items} text={text} onClose={() => setAdding(false)} />
      )}
      {removing && canChange && (
        <RemoveRelatedDialog operationTypeUuid={operationTypeUuid} relation={removing} text={text} onClose={() => setRemoving(null)} />
      )}
    </Stack>
  );
}

export default OperationTypeRelated;
