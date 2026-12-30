// src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsDialogs.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — diálogos da lista de
// documentos recebidos (T-12, ESP-18): manifestar (um ou em lote, até 20; justificativa no desconhecimento e na
// operação não realizada, com os limites de hoje), salvar o filtro da pessoa e enviar o XML. "Ignorar" saiu em
// 04/12/2026 (decisão do dono, presunção 13).
// As recusas são as mesmas do simulador (mesma frase); a explicação de cada manifestação fica na dica.
// 07/12/2026 (decisão do dono; substitui a PF7-7): "Nota sem XML" (`ManualEntryDialog`), caminho secundário com
// motivo obrigatório; a conferência dos campos é a regra pura `manualEntryRules.ts`, a mesma do simulador.
// 29/12/2026 (front oficial): a ordem dos campos é fornecedor, emissor, tipo, número, série, emissão, motivo e itens;
// "Cadastrar fornecedor" abre em outra aba; o total aparece; a nota repetida oferece "Abrir a nota digitada".
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Link, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { FileUpload } from '@/components/Form/FileUpload';
import { Input } from '@/components/Form/Input';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { HintIcon } from '@/components/ui/HintIcon';
import { Radio, RadioGroup } from '@/components/ui/radio';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';

import type { Option } from '@/@types/option';

import {
  EMPTY_MANUAL_ITEM,
  MANUAL_DESCRIPTION_MAX,
  MANUAL_DOCUMENT_TYPES,
  MANUAL_ENTRY_REASONS,
  MANUAL_NUMBER_MAX,
  MANUAL_REASON_TEXT_MAX,
  MANUAL_SERIES_MAX,
  MANUAL_UNIT_MAX,
  type ManualDocumentType,
  type ManualEntryItemInput,
  type ManualEntryProblem,
  manualEntryProblems,
  manualEntryProblemText,
  type ManualEntryReason,
  manualNoteItemTotal,
  NEW_SUPPLIER_PATH,
} from '@/pages/Fiscal/prototype/manualEntryRules';
import {
  createManualDocument,
  type EntryAuthor,
  getEntryOptions,
  type ReceivedIssuer,
  receivedDocumentsQueryKey,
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

import { fill, money } from '../../NfeEmitidas/prototype/nfeView';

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

// ---- nota sem XML (07/12/2026) -----------------------------------------------------------------------------------

/** A nota que já existe, quando a recusa é de nota repetida. */
function duplicateOf(error: unknown): string | null {
  const data = (error as { response?: { data?: { code?: string; data?: { document_uuid?: string } } } })?.response?.data;
  return data?.code === 'received.duplicate' ? (data.data?.document_uuid ?? null) : null;
}

/**
 * Nota de entrada sem XML: os dados do documento digitados e o motivo, obrigatório. O documento criado entra na fila
 * a lançar com a origem "Digitada" e segue pela mesma conferência (a tela que chama abre a ficha em `onCreated`).
 */
export function ManualEntryDialog({
  isOpen,
  onClose,
  onCreated,
  onOpenExisting,
  issuers,
  supplierUuid,
  author,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (row: ReceivedDocumentRow) => void | Promise<void>;
  /** Abre a nota que já existe (recusa de nota repetida). */
  onOpenExisting: (documentUuid: string) => void;
  /** Os emissores do contratante (quem recebeu a nota). */
  issuers: ReceivedIssuer[];
  /** Fornecedor já escolhido (ex.: o da ordem, quando a nota vem do "Vincular nota"). */
  supplierUuid?: string | null;
  author: EntryAuthor;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.receivedDocuments;
  const M = text.manual;
  const today = todayYmd();

  const optionsQuery = useQuery({
    queryKey: [receivedDocumentsQueryKey.options],
    queryFn: getEntryOptions,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });

  const [reason, setReason] = useState<ManualEntryReason | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [supplier, setSupplier] = useState<string | null>(supplierUuid ?? null);
  const [issuer, setIssuer] = useState<string | null>(null);
  const [documentType, setDocumentType] = useState<ManualDocumentType | null>(null);
  const [number, setNumber] = useState('');
  const [series, setSeries] = useState('');
  const [issuedAt, setIssuedAt] = useState('');
  const [items, setItems] = useState<ManualEntryItemInput[]>([{ ...EMPTY_MANUAL_ITEM }]);
  const [problems, setProblems] = useState<ManualEntryProblem[]>([]);
  const [serverError, setServerError] = useState<string | undefined>();
  const [existing, setExisting] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setReason(null);
    setReasonText('');
    setSupplier(supplierUuid ?? null);
    setIssuer(issuers.length === 1 ? issuers[0].uuid : null);
    setDocumentType(null);
    setNumber('');
    setSeries('');
    setIssuedAt('');
    setItems([{ ...EMPTY_MANUAL_ITEM }]);
    setProblems([]);
    setServerError(undefined);
    setExisting(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const reasonOptions: Option<string>[] = MANUAL_ENTRY_REASONS.map((key) => ({ value: key, label: M.reasons[key] }));
  const supplierOptions: Option<string>[] = (optionsQuery.data?.suppliers ?? []).map((item) => ({
    value: item.uuid,
    label: item.name,
  }));
  const issuerOptions: Option<string>[] = issuers.map((item) => ({ value: item.uuid, label: item.name }));
  const total = items.reduce((sum, item) => sum + manualNoteItemTotal({ ...item, discount: null }), 0);

  const clear = () => {
    setProblems([]);
    setServerError(undefined);
    setExisting(null);
  };
  const errorOf = (code: ManualEntryProblem['code'], row?: number) => {
    const found = problems.find((problem) => problem.code === code && (row === undefined || problem.row === row));
    return found ? manualEntryProblemText(found, M.errors) : undefined;
  };
  const patchItem = (index: number, change: Partial<ManualEntryItemInput>) => {
    setItems((current) => current.map((item, k) => (k === index ? { ...item, ...change } : item)));
    clear();
  };

  const confirm = async () => {
    const input = {
      reason,
      reason_text: reason === 'other' ? reasonText.trim() : null,
      supplier_uuid: supplier,
      issuer_uuid: issuer,
      document_type: documentType,
      number: number.trim(),
      series: series.trim() || null,
      issued_at: issuedAt,
      items: items.map((item) => ({ ...item, unit: item.unit.trim().toUpperCase() })),
    };
    const found = manualEntryProblems(input, today);
    setProblems(found);
    if (found.length > 0) return;
    setSending(true);
    try {
      const row = await createManualDocument(input, author);
      toaster.success({ title: M.done });
      await onCreated(row);
      onClose();
    } catch (err) {
      setServerError(extractApiErrorMessage(err) ?? undefined);
      setExisting(duplicateOf(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={M.title}
      subtitle={M.description}
      size="lg"
      footer={
        <>
          <Button title={text.manifest.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={M.confirm} type="button" onClick={() => void confirm()} loading={sending} />
        </>
      }
    >
      <Stack gap={4}>
        {serverError && (
          <Box role="alert">
            <BlockNotice
              mt={0}
              reason={serverError}
              action={
                existing
                  ? {
                      label: M.openExisting,
                      onClick: () => {
                        onClose();
                        onOpenExisting(existing);
                      },
                    }
                  : undefined
              }
            />
          </Box>
        )}
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Stack gap={1}>
            <Select
              name="manual.supplier"
              label={M.supplier}
              placeholder={M.supplierPlaceholder}
              isRequired
              disablePortal
              loading={optionsQuery.isLoading}
              options={supplierOptions}
              value={supplierOptions.find((option) => option.value === supplier) ?? null}
              onChange={(picked) => {
                setSupplier((picked as Option<string> | null)?.value ?? null);
                clear();
              }}
              error={errorOf('supplier')}
            />
            <Link asChild fontSize="sm" alignSelf="flex-start">
              <RouterLink to={NEW_SUPPLIER_PATH} target="_blank" rel="noopener noreferrer">
                {M.createSupplier}
              </RouterLink>
            </Link>
          </Stack>
          <Select
            name="manual.issuer"
            label={M.issuer}
            placeholder={M.issuerPlaceholder}
            isRequired
            disablePortal
            options={issuerOptions}
            value={issuerOptions.find((option) => option.value === issuer) ?? null}
            onChange={(picked) => {
              setIssuer((picked as Option<string> | null)?.value ?? null);
              clear();
            }}
            error={errorOf('issuer')}
          />
        </SimpleGrid>
        <Stack gap={2}>
          <Text fontWeight="medium">{M.documentType}</Text>
          <RadioGroup
            value={documentType}
            onValueChange={(details: { value: string | null }) => {
              setDocumentType((details.value as ManualDocumentType | null) ?? null);
              clear();
            }}
            aria-label={M.documentType}
          >
            <Flex gap={6} wrap="wrap">
              {MANUAL_DOCUMENT_TYPES.map((key) => (
                <Radio key={key} value={key}>
                  {M.documentTypes[key]}
                </Radio>
              ))}
            </Flex>
          </RadioGroup>
          {errorOf('documentType') && (
            <Text color="feedBack.errorMain" fontSize="sm" role="alert">
              {errorOf('documentType')}
            </Text>
          )}
        </Stack>
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
          <Input
            name="manual.number"
            label={M.number}
            isRequired
            maxLength={MANUAL_NUMBER_MAX}
            value={number}
            onChange={(event) => {
              setNumber(event.target.value);
              clear();
            }}
            error={errorOf('number')}
          />
          <Input
            name="manual.series"
            label={M.series}
            maxLength={MANUAL_SERIES_MAX}
            value={series}
            onChange={(event) => {
              setSeries(event.target.value);
              clear();
            }}
          />
          <Input
            name="manual.issued_at"
            type="date"
            label={M.issuedAt}
            isRequired
            max={today}
            value={issuedAt}
            onChange={(event) => {
              setIssuedAt(event.target.value);
              clear();
            }}
            error={errorOf('issuedAt') ?? errorOf('issuedFuture')}
          />
        </SimpleGrid>
        <Select
          name="manual.reason"
          label={M.reasonLabel}
          placeholder={M.reasonPlaceholder}
          isRequired
          disablePortal
          options={reasonOptions}
          value={reasonOptions.find((option) => option.value === reason) ?? null}
          onChange={(picked) => {
            setReason(((picked as Option<string> | null)?.value as ManualEntryReason | undefined) ?? null);
            clear();
          }}
          error={errorOf('reason')}
        />
        {reason === 'other' && (
          <Textarea
            name="manual.reason_text"
            label={M.reasonTextLabel}
            placeholder={M.reasonTextPlaceholder}
            isRequired
            maxLength={MANUAL_REASON_TEXT_MAX}
            rows={2}
            value={reasonText}
            onChange={(event) => {
              setReasonText(event.target.value);
              clear();
            }}
            helperText={fill(M.reasonCounter, { count: reasonText.trim().length, max: MANUAL_REASON_TEXT_MAX })}
            error={errorOf('reasonText')}
          />
        )}

        <Stack gap={2}>
          <Text fontWeight="medium">{M.items}</Text>
          <RepeaterList
            count={items.length}
            align="start"
            addLabel={M.addItem}
            removeLabel={M.removeItem}
            onAdd={() => {
              setItems((current) => [...current, { ...EMPTY_MANUAL_ITEM }]);
              clear();
            }}
            onRemove={(index) => {
              setItems((current) => current.filter((_, k) => k !== index));
              clear();
            }}
            renderRow={(index) => (
              <SimpleGrid columns={{ base: 1, md: 12 }} gap={3}>
                <Box gridColumn={{ md: 'span 5' }}>
                  <Input
                    name={`manual.items.${index}.description`}
                    label={M.item.description}
                    isRequired
                    maxLength={MANUAL_DESCRIPTION_MAX}
                    value={items[index].description}
                    onChange={(event) => patchItem(index, { description: event.target.value })}
                    error={errorOf('itemDescription', index + 1)}
                  />
                </Box>
                <Box gridColumn={{ md: 'span 2' }}>
                  <Input
                    name={`manual.items.${index}.unit`}
                    label={M.item.unit}
                    placeholder={M.unitPlaceholder}
                    isRequired
                    maxLength={MANUAL_UNIT_MAX}
                    value={items[index].unit}
                    onChange={(event) => patchItem(index, { unit: event.target.value })}
                    error={errorOf('itemUnit', index + 1)}
                  />
                </Box>
                <Box gridColumn={{ md: 'span 2' }}>
                  <NumberInput
                    name={`manual.items.${index}.quantity`}
                    label={M.item.quantity}
                    isRequired
                    decimalPlaces={3}
                    value={items[index].quantity}
                    onValueChange={(value) => patchItem(index, { quantity: value })}
                    error={errorOf('itemQuantity', index + 1)}
                  />
                </Box>
                <Box gridColumn={{ md: 'span 3' }}>
                  <MoneyInput
                    name={`manual.items.${index}.unit_price`}
                    label={M.item.unitPrice}
                    isRequired
                    value={items[index].unit_price}
                    onValueChange={(value) => patchItem(index, { unit_price: value })}
                    error={errorOf('itemPrice', index + 1)}
                  />
                </Box>
              </SimpleGrid>
            )}
          />
          {errorOf('items') && (
            <Text color="feedBack.errorMain" fontSize="sm" role="alert">
              {errorOf('items')}
            </Text>
          )}
          <Text textAlign="right" fontWeight="semibold">
            {fill(M.total, { value: money(total) })}
          </Text>
        </Stack>
      </Stack>
    </CustomDialog>
  );
}
