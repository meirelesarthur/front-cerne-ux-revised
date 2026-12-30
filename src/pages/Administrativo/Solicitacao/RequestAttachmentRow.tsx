// src/pages/Administrativo/Solicitacao/RequestAttachmentRow.tsx
// -----------------------------------------------------------------------------
// Aba "Anexos" do formulário da Solicitação (`useFieldArray` de `attachments`).
//
// O front sempre envia a lista completa: linha removida some do array e a API
// entende a ausência do `attachment_uuid` como remoção. O `file_url` do anexo já
// gravado vem do detalhe (`requestPurchaseData.attachments`), por `attachment_uuid`.
//
// 29/12/2026 (front oficial): anexo é opcional em qualquer Operação (sem `*`). A
// aba já abre com uma linha para preencher; a linha única vazia não tem botão, a
// linha única preenchida tem "Limpar" e, com duas ou mais, "Remover" pede
// confirmação. Só leitura e sem nenhum anexo mostra o estado vazio.
// O contador conta só os anexos que têm arquivo.
//
// Extensões aceitas: a mesma amplitude de `EquipamentoAnexosTab`; a validação
// definitiva é do backend. Tamanho máximo: o padrão do `FileUpload` (10 MB).
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Text } from '@chakra-ui/react';
import { Controller, useFieldArray } from 'react-hook-form';

import { Button } from '@/components/Button';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { FileUpload } from '@/components/Form/FileUpload';
import { Input } from '@/components/Form/Input';
import { IconButtonTable } from '@/components/IconButtonTable';
import { Icon } from '@/components/ui/Icon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { ATTACHMENT_NAME_MAX } from '@/validations/schemas/RequestPurchases/request-purchase-schema';

import type {
  RequestAttachmentRow as RequestAttachmentRowData,
  RequestPurchaseData,
  RequestPurchaseForm,
} from '@/@types/v2/RequestPurchases';

import {
  countAttachmentsWithFile,
  emptyAttachmentRow,
  isAttachmentRowFilled,
  isAttachmentRowIncomplete,
  rowActionFor,
} from './itemRowGuards';
import { RequestTabEmpty, RequestTabHeader } from './RequestTabParts';

import type { Control, FieldErrors, UseFormWatch } from 'react-hook-form';

export interface RequestAttachmentRowProps {
  control: Control<RequestPurchaseForm>;
  errors: FieldErrors<RequestPurchaseForm>;
  watch: UseFormWatch<RequestPurchaseForm>;
  isLoading: boolean;
  canSave: boolean;
  requestPurchaseData?: RequestPurchaseData;
}

const ATTACHMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,.gif,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.rar';

export function RequestAttachmentRow({
  control,
  errors,
  watch,
  isLoading,
  canSave,
  requestPurchaseData,
}: RequestAttachmentRowProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form;
  const attachmentText = text.attachmentsSection;
  const flowText = text.prototype.requestFlow.attachments;
  const fileUploadText = attachmentText.fileUpload;
  const guardText = text.guards;

  const { fields, append, remove, update } = useFieldArray({ control, name: 'attachments' });

  const isDisabled = !canSave || isLoading;

  const currentRows = watch('attachments') ?? [];
  const hasAnyFilled = currentRows.some((row) => isAttachmentRowFilled(row));
  const [indexToRemove, setIndexToRemove] = useState<number | null>(null);

  // `attachment_uuid → file_url` do detalhe: a linha do formulário não carrega o endereço do arquivo.
  const persistedFileUrlByUuid = useMemo(() => {
    const map: Record<string, string | null> = {};
    (requestPurchaseData?.attachments ?? []).forEach((row: RequestAttachmentRowData) => {
      map[row.uuid] = row.file_url;
    });
    return map;
  }, [requestPurchaseData]);

  // "Adicionar" fica bloqueado com a última linha incompleta.
  function handleAdd() {
    const rows = watch('attachments') ?? [];
    if (rows.length > 0 && isAttachmentRowIncomplete(rows[rows.length - 1])) {
      toaster.warning({
        title: guardText.addBlockedTitle,
        description: guardText.addBlockedDescription,
      });
      return;
    }
    append(emptyAttachmentRow());
  }

  // Remover confirma e só existe com duas ou mais linhas (a última nunca some).
  function handleRemoveConfirm() {
    if (indexToRemove !== null && fields.length > 1) remove(indexToRemove);
    setIndexToRemove(null);
  }

  const columns: SimpleTableColumn[] = [
    { key: 'file', header: attachmentText.fields.file, minWidth: '320px' },
    { key: 'name', header: attachmentText.fields.name, minWidth: '240px' },
    { key: 'remove', header: '', align: 'right', minWidth: '56px' },
  ];

  const rows: SimpleTableRow[] = fields.map((field, index) => {
    // Lidos por `watch` para refletir a edição do nome no arquivo já gravado.
    const rowAttachmentUuid = watch(`attachments.${index}.attachment_uuid`);
    const rowName = watch(`attachments.${index}.name`);
    const currentFileUrl = rowAttachmentUuid
      ? (persistedFileUrlByUuid[rowAttachmentUuid] ?? null)
      : null;
    const action = rowActionFor(fields.length, isAttachmentRowFilled(currentRows[index]));

    return {
      key: field.id,
      cells: {
        file: (
          <Controller
            name={`attachments.${index}.file`}
            control={control}
            render={({ field: fileField, fieldState: fileState }) => (
              <FileUpload
                compact
                error={fileState.error?.message}
                file={fileField.value ?? null}
                onFileSelected={(file) => fileField.onChange(file)}
                onRemove={() => fileField.onChange(null)}
                currentFileUrl={currentFileUrl}
                currentFileName={rowName || undefined}
                accept={ATTACHMENT_ACCEPT}
                disabled={isDisabled}
                dropzoneTitle={fileUploadText.dropzoneTitle}
                dropzoneDraggingTitle={fileUploadText.dropzoneDraggingTitle}
                changeLabel={fileUploadText.changeFileLabel}
                removeLabel={fileUploadText.removeFileLabel}
                replaceLabel={fileUploadText.replaceFileLabel}
                existingFileLabel={fileUploadText.existingFileLabel}
                errorTypeMessage={fileUploadText.errorTypeMessage}
                errorSizeMessage={fileUploadText.errorSizeMessage}
              />
            )}
          />
        ),
        name: (
          <Controller
            name={`attachments.${index}.name`}
            control={control}
            render={({ field: nameField, fieldState }) => (
              <Input
                aria-label={attachmentText.fields.name}
                name={nameField.name}
                maxLength={ATTACHMENT_NAME_MAX}
                value={nameField.value ?? ''}
                onChange={(event) => nameField.onChange(event.target.value)}
                error={fieldState.error?.message}
                disabled={isDisabled}
              />
            )}
          />
        ),
        remove:
          action === 'none' ? null : (
            <IconButtonTable
              aria-label={action === 'remove' ? attachmentText.removeButton : flowText.clearButton}
              mensegerTooltip={action === 'remove' ? attachmentText.removeButton : flowText.clearButton}
              size="sm"
              color={action === 'remove' ? 'fg.error' : undefined}
              variant="ghost"
              type="button"
              disabled={isDisabled}
              onClick={() =>
                action === 'remove' ? setIndexToRemove(index) : update(index, emptyAttachmentRow())
              }
            >
              <Icon name={action === 'remove' ? 'delete' : 'undo'} />
            </IconButtonTable>
          ),
      },
    };
  });

  const attachmentsError = errors.attachments?.message as string | undefined;

  return (
    <Box pt={4}>
      <RequestTabHeader
        title={text.tabs.attachments}
        count={countAttachmentsWithFile(currentRows)}
        hint={flowText.hint}
      >
        <Button
          title={attachmentText.addButton}
          iconName="add"
          variant="outline"
          size="sm"
          type="button"
          onClick={handleAdd}
          disabled={isDisabled}
        />
      </RequestTabHeader>

      {attachmentsError && (
        <Text fontSize="xs" color="fg.error" mb={4} role="alert">
          {attachmentsError}
        </Text>
      )}

      {fields.length === 0 || (isDisabled && !hasAnyFilled) ? (
        <RequestTabEmpty>{attachmentText.emptyLabel}</RequestTabEmpty>
      ) : (
        <SimpleTable columns={columns} rows={rows} ariaLabel={flowText.tableLabel} />
      )}

      <DeleteConfirmDialog
        isOpen={indexToRemove !== null}
        onClose={() => setIndexToRemove(null)}
        onConfirm={handleRemoveConfirm}
        title={guardText.removeConfirmTitle}
        description={guardText.removeConfirmDescription}
        confirmButtonText={guardText.removeConfirm}
        cancelButtonText={guardText.removeCancel}
        warningText=""
        hideQuestionMark
        tone="warning"
      />
    </Box>
  );
}
