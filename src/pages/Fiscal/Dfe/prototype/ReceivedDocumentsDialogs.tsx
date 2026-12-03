// src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsDialogs.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — diálogos da lista de
// documentos recebidos (T-12, ESP-18): manifestar (um ou em lote, até 20; justificativa no desconhecimento e na
// operação não realizada, com os limites de hoje), ignorar com motivo, salvar o filtro da pessoa e enviar o XML.
// As recusas são as mesmas do simulador (mesma frase); a explicação de cada manifestação fica na dica.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { FileUpload } from '@/components/Form/FileUpload';
import { Input } from '@/components/Form/Input';
import { Textarea } from '@/components/Form/Textarea';
import { HintIcon } from '@/components/ui/HintIcon';
import { Radio, RadioGroup } from '@/components/ui/radio';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import {
  type EntryAuthor,
  ignoreDocument,
  MANIFEST_EVENTS,
  MANIFEST_NEEDS_REASON,
  MANIFEST_REASON_MAX,
  MANIFEST_REASON_MIN,
  manifestDocuments,
  type ManifestEvent,
  type ReceivedDocumentRow,
  type ReceivedListFilter,
  saveFilter,
  type SavedReceivedFilter,
  uploadDocumentXml,
} from '@/pages/Fiscal/prototype/receivedDocumentsService';

import { fill } from '../../NfeEmitidas/prototype/nfeView';

import { documentLabel } from './receivedDocumentsView';

// ---- manifestar --------------------------------------------------------------------------------------------------

export function ManifestDialog({
  rows,
  onClose,
  onDone,
  author,
}: {
  /** Documentos a manifestar (vazio = fechado). */
  rows: ReceivedDocumentRow[];
  onClose: () => void;
  onDone: () => void | Promise<void>;
  author: EntryAuthor;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.receivedDocuments;
  const M = text.manifest;
  const [event, setEvent] = useState<ManifestEvent | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);
  const isOpen = rows.length > 0;

  useEffect(() => {
    if (!isOpen) return;
    setEvent(null);
    setReason('');
    setError(undefined);
  }, [isOpen]);

  const needsReason = !!event && MANIFEST_NEEDS_REASON.includes(event);
  const length = reason.trim().length;

  const confirm = async () => {
    if (!event) {
      setError(M.errors.event);
      return;
    }
    if (needsReason && length < MANIFEST_REASON_MIN) {
      setError(fill(M.errors.reasonMin, { min: MANIFEST_REASON_MIN }));
      return;
    }
    if (needsReason && length > MANIFEST_REASON_MAX) {
      setError(fill(M.errors.reasonMax, { max: MANIFEST_REASON_MAX }));
      return;
    }
    setSending(true);
    try {
      const done = await manifestDocuments(
        rows.map((row) => row.uuid),
        event,
        needsReason ? reason.trim() : null,
        author
      );
      toaster.success({ title: done.count === 1 ? M.doneOne : fill(M.doneMany, { count: done.count }) });
      await onDone();
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err) ?? undefined);
    } finally {
      setSending(false);
    }
  };

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={rows.length === 1 ? M.title : fill(M.titleMany, { count: rows.length })}
      subtitle={rows.length === 1 ? `${documentLabel(rows[0], text)} · ${rows[0].supplier.name}` : undefined}
      size="md"
      footer={
        <>
          <Button title={M.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={M.confirm} type="button" onClick={() => void confirm()} loading={sending} />
        </>
      }
    >
      <Stack gap={4}>
        <Stack gap={2}>
          <Text fontWeight="medium">{M.eventLabel}</Text>
          <RadioGroup
            value={event}
            onValueChange={(details: { value: string | null }) => {
              setEvent((details.value as ManifestEvent | null) ?? null);
              setError(undefined);
            }}
            aria-label={M.eventLabel}
          >
            <Stack gap={2}>
              {MANIFEST_EVENTS.map((key) => (
                <Flex key={key} align="center" gap={2}>
                  <Radio value={key}>{M.events[key]}</Radio>
                  <HintIcon label={M.eventHints[key]} />
                </Flex>
              ))}
            </Stack>
          </RadioGroup>
        </Stack>
        {needsReason && (
          <Textarea
            name="manifest.reason"
            label={M.reasonLabel}
            placeholder={M.reasonPlaceholder}
            isRequired
            maxLength={MANIFEST_REASON_MAX}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError(undefined);
            }}
            helperText={fill(M.counter, { count: length, max: MANIFEST_REASON_MAX })}
          />
        )}
        {error && (
          <Text color="feedBack.errorMain" fontSize="sm" role="alert">
            {error}
          </Text>
        )}
      </Stack>
    </CustomDialog>
  );
}

// ---- ignorar -----------------------------------------------------------------------------------------------------

export function IgnoreDialog({
  row,
  onClose,
  onDone,
  author,
}: {
  row: ReceivedDocumentRow | null;
  onClose: () => void;
  onDone: () => void | Promise<void>;
  author: EntryAuthor;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.receivedDocuments;
  const I = text.ignore;
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setReason('');
    setError(undefined);
  }, [row?.uuid]);

  const confirm = async () => {
    if (!row) return;
    if (!reason.trim()) {
      setError(I.errors.reason);
      return;
    }
    setSending(true);
    try {
      await ignoreDocument(row.uuid, reason.trim(), author);
      toaster.success({ title: I.done });
      await onDone();
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err) ?? undefined);
    } finally {
      setSending(false);
    }
  };

  return (
    <CustomDialog
      isOpen={!!row}
      onClose={onClose}
      title={I.title}
      subtitle={row ? `${documentLabel(row, text)} · ${row.supplier.name}` : undefined}
      size="md"
      footer={
        <>
          <Button title={text.manifest.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={I.confirm} variant="solid_danger" type="button" onClick={() => void confirm()} loading={sending} />
        </>
      }
    >
      <Textarea
        name="ignore.reason"
        label={I.reasonLabel}
        placeholder={I.reasonPlaceholder}
        isRequired
        maxLength={255}
        value={reason}
        onChange={(e) => {
          setReason(e.target.value);
          setError(undefined);
        }}
        error={error}
      />
    </CustomDialog>
  );
}

// ---- salvar o filtro ---------------------------------------------------------------------------------------------

export function SaveFilterDialog({
  isOpen,
  filter,
  onClose,
  onSaved,
  author,
}: {
  isOpen: boolean;
  filter: ReceivedListFilter;
  onClose: () => void;
  onSaved: (saved: SavedReceivedFilter) => void | Promise<void>;
  author: EntryAuthor;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.receivedDocuments;
  const F = text.saveFilter;
  const [name, setName] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setError(undefined);
  }, [isOpen]);

  const confirm = async () => {
    if (!name.trim()) {
      setError(F.errors.name);
      return;
    }
    setSending(true);
    try {
      const saved = await saveFilter(name.trim(), filter, author);
      toaster.success({ title: text.list.toasts.filterSaved });
      await onSaved(saved);
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err) ?? undefined);
    } finally {
      setSending(false);
    }
  };

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={F.title}
      size="sm"
      footer={
        <>
          <Button title={text.manifest.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={F.confirm} type="button" onClick={() => void confirm()} loading={sending} />
        </>
      }
    >
      <Input
        name="filter.name"
        label={F.nameLabel}
        placeholder={F.namePlaceholder}
        isRequired
        maxLength={60}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setError(undefined);
        }}
        error={error}
      />
    </CustomDialog>
  );
}

// ---- enviar o XML ------------------------------------------------------------------------------------------------

export function UploadXmlDialog({
  isOpen,
  onClose,
  onUploaded,
  author,
}: {
  isOpen: boolean;
  onClose: () => void;
  onUploaded: (row: ReceivedDocumentRow) => void | Promise<void>;
  author: EntryAuthor;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.receivedDocuments;
  const U = text.upload;
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFile(null);
    setError(undefined);
  }, [isOpen]);

  const confirm = async () => {
    if (!file) {
      setError(U.errors.file);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.xml')) {
      setError(U.errors.type);
      return;
    }
    setSending(true);
    try {
      const row = await uploadDocumentXml(file.name, await file.text(), author);
      toaster.success({ title: fill(U.done, { document: documentLabel(row, text), supplier: row.supplier.name }) });
      await onUploaded(row);
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err) ?? undefined);
    } finally {
      setSending(false);
    }
  };

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={U.title}
      size="md"
      footer={
        <>
          <Button title={text.manifest.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={U.confirm} type="button" onClick={() => void confirm()} loading={sending} />
        </>
      }
    >
      <FileUpload
        label={U.fileLabel}
        accept=".xml"
        file={file}
        onFileSelected={(next) => {
          setFile(next);
          setError(undefined);
        }}
        onRemove={() => setFile(null)}
        dropzoneTitle={U.dropzone}
        dropzoneDraggingTitle={U.dropzoneDragging}
        changeLabel={U.changeFile}
        removeLabel={U.removeFile}
        errorTypeMessage={U.errors.type}
        error={error}
      />
    </CustomDialog>
  );
}
