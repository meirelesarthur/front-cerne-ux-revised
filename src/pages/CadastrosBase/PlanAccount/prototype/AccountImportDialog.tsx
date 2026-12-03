// src/pages/CadastrosBase/PlanAccount/prototype/AccountImportDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F3, 02/12/2026; não portar enquanto a API não existir) — IMPORTAÇÃO do plano de contas
// com prévia (T-30; ESP-32, regra 18 e aceite 8). A planilha (CSV: Código; Conta; Natureza; Situação) traz o
// plano inteiro. Antes de gravar, a prévia mostra o que será criado, alterado, excluído e desativado (a conta
// em uso fora da planilha é desativada, regra 4) e os problemas por linha; com problema, nada é gravado.
// "Importar" confirma: simples quando nada é excluído e REFORÇADA quando há exclusão (`import_deleting_accounts`,
// C-05; premissa PF3-7). "Baixar modelo" gera, no navegador, o CSV do plano atual. A regra da prévia é a
// mesma do simulador (`accountImportPreview.ts`); a tela só mostra o que ele devolve.
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { FileUpload } from '@/components/Form/FileUpload';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { type ImportPreview, importIsEmpty, importNeedsReinforced, sheetProblemMessage } from '@/utils/accountImportPreview';
import { downloadBlob } from '@/utils/downloadBlob';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { buildCsv } from '@/pages/CadastrosBase/OperacoesFiscais/operationTypesExport';
import { importAccounts, listAccounts, previewAccountImport } from '@/pages/Fiscal/prototype/chartOfAccountsService';

/** O plano inteiro numa página (o modelo da planilha). */
const TEMPLATE_PAGE_SIZE = 5000;
/** Contas citadas por extenso no resumo da confirmação. */
const SUMMARY_LIST_LIMIT = 8;

export function AccountImportDialog({ isOpen, onClose, onDone }: { isOpen: boolean; onClose: () => void; onDone: () => void }) {
  const { languageGB } = useLanguage();
  const common = languageGB.chartOfAccounts.common;
  const text = languageGB.chartOfAccounts.plan.importDialog;

  const [file, setFile] = useState<File | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Cada abertura começa do zero.
  useEffect(() => {
    if (isOpen) {
      setFile(null);
      setSheet(null);
      setPreview(null);
      setReadError(null);
      setConfirmOpen(false);
    }
  }, [isOpen]);

  async function selectFile(next: File | null) {
    setFile(next);
    setSheet(null);
    setPreview(null);
    setReadError(null);
    if (!next) return;
    setReading(true);
    try {
      const content = await next.text();
      setSheet(content);
      setPreview(await previewAccountImport(content));
    } catch (err) {
      setReadError(extractApiErrorMessage(err) ?? text.readError);
    } finally {
      setReading(false);
    }
  }

  async function downloadTemplate() {
    setDownloading(true);
    try {
      const rows = (await listAccounts({ page: 1, per_page: TEMPLATE_PAGE_SIZE })).data?.items ?? [];
      const header = text.templateHeader;
      const csv = buildCsv(
        [header.code, header.name, header.nature, header.status],
        rows.map((r) => [r.code, r.name, common.natures[r.nature], r.active ? common.active : common.inactive])
      );
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${text.templateFile}.csv`);
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.template });
    } finally {
      setDownloading(false);
    }
  }

  const ready = !!preview && preview.problems.length === 0 && !importIsEmpty(preview);
  const deleting = !!preview && importNeedsReinforced(preview);

  const listOf = (rows: { code: string; name: string }[]) => {
    const shown = rows.slice(0, SUMMARY_LIST_LIMIT).map((r) => `${r.code} · ${r.name}`);
    return rows.length > SUMMARY_LIST_LIMIT ? `${shown.join('; ')}; …` : shown.join('; ');
  };
  const summary = preview
    ? [
        ...(preview.delete.length
          ? [text.summaryDelete.replace('{count}', String(preview.delete.length)).replace('{list}', listOf(preview.delete))]
          : []),
        ...(preview.deactivate.length
          ? [text.summaryDeactivate.replace('{count}', String(preview.deactivate.length)).replace('{list}', listOf(preview.deactivate))]
          : []),
        text.summaryOthers.replace('{create}', String(preview.create.length)).replace('{update}', String(preview.update.length)),
      ]
    : [];

  async function runImport() {
    if (!sheet) return;
    setSaving(true);
    try {
      await importAccounts(sheet, deleting);
      toaster.success({ title: text.importedToast });
      setConfirmOpen(false);
      onDone();
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.title });
    } finally {
      setSaving(false);
    }
  }

  const natureOf = (value: ImportPreview['create'][number]['nature']) => common.natures[value];
  const statusOf = (active: boolean) => (active ? common.active : common.inactive);
  const valuesOf = (v: { name: string; nature: ImportPreview['create'][number]['nature']; active: boolean }) =>
    `${v.name} · ${natureOf(v.nature)} · ${statusOf(v.active)}`;

  return (
    <>
      <CustomDialog
        isOpen={isOpen}
        onClose={onClose}
        size="lg"
        title={
          <Flex align="center" gap="6px">
            <Text as="span" fontSize="inherit" fontWeight="inherit">
              {text.title}
            </Text>
            <HintIcon label={text.hint} size={14} />
          </Flex>
        }
        footer={
          <>
            <Button title={common.cancel} variant="secondary" type="button" onClick={onClose} disabled={saving} />
            <Button title={text.confirm} type="button" onClick={() => setConfirmOpen(true)} disabled={!ready || reading || saving} />
          </>
        }
      >
        <Stack gap={5}>
          <Flex justify="flex-end">
            <Button title={text.template} variant="secondary" type="button" size="sm" onClick={() => void downloadTemplate()} loading={downloading} />
          </Flex>

          <FileUpload
            label={text.fileLabel}
            hint={text.fileHint}
            accept=".csv"
            maxSizeMb={5}
            file={file}
            onFileSelected={(next) => void selectFile(next)}
            onRemove={() => void selectFile(null)}
            disabled={reading || saving}
            dropzoneTitle={text.dropzoneTitle}
            dropzoneDraggingTitle={text.dropzoneDraggingTitle}
            changeLabel={text.changeLabel}
            removeLabel={text.removeLabel}
            errorTypeMessage={text.errorTypeMessage}
            errorSizeMessage={text.errorSizeMessage}
          />

          {reading && (
            <Text fontSize="sm" color="fg.muted">
              {text.reading}
            </Text>
          )}
          {readError && (
            <Text fontSize="sm" color="fg.error" role="alert">
              {readError}
            </Text>
          )}

          {preview && preview.problems.length > 0 && (
            <Stack gap={2} role="alert">
              <Text fontWeight="semibold" color="fg.error">
                {text.problemsTitle}
              </Text>
              <Stack as="ul" gap={1} pl={5} fontSize="sm" color="strongText">
                {preview.problems.map((p) => (
                  <Box as="li" key={`${p.line}-${p.problem}`}>
                    {sheetProblemMessage(p, text.problems)}
                  </Box>
                ))}
              </Stack>
            </Stack>
          )}

          {preview && preview.problems.length === 0 && importIsEmpty(preview) && (
            <Text fontSize="sm" color="fg.muted">
              {text.empty}
            </Text>
          )}

          {ready && preview && (
            <Stack gap={5}>
              <Flex gap={2} wrap="wrap">
                <Badge label={text.summary.create.replace('{count}', String(preview.create.length))} variant="success" />
                <Badge label={text.summary.update.replace('{count}', String(preview.update.length))} variant="info" />
                <Badge label={text.summary.delete.replace('{count}', String(preview.delete.length))} variant="danger" />
                <Badge label={text.summary.deactivate.replace('{count}', String(preview.deactivate.length))} variant="warning" />
                <Badge label={text.summary.unchanged.replace('{count}', String(preview.unchanged))} variant="neutral" />
              </Flex>

              {preview.delete.length > 0 && (
                <PreviewSection title={text.sections.delete}>
                  <SimpleTable
                    ariaLabel={text.sections.delete}
                    columns={[
                      { key: 'code', header: languageGB.chartOfAccounts.plan.list.table.code },
                      { key: 'name', header: languageGB.chartOfAccounts.plan.list.table.name, minWidth: '220px' },
                      { key: 'tag', header: '' },
                    ]}
                    rows={preview.delete.map((r) => ({
                      key: r.uuid,
                      cells: { code: r.code, name: r.name, tag: r.from_catalog ? <Badge label={text.notBackTag} variant="warning" /> : null },
                    }))}
                  />
                </PreviewSection>
              )}

              {preview.deactivate.length > 0 && (
                <PreviewSection title={text.sections.deactivate}>
                  <SimpleTable
                    ariaLabel={text.sections.deactivate}
                    columns={[
                      { key: 'code', header: languageGB.chartOfAccounts.plan.list.table.code },
                      { key: 'name', header: languageGB.chartOfAccounts.plan.list.table.name, minWidth: '220px' },
                      { key: 'tag', header: '' },
                    ]}
                    rows={preview.deactivate.map((r) => ({
                      key: r.uuid,
                      cells: { code: r.code, name: r.name, tag: r.leaves_catalog ? <Badge label={text.leavesCatalogTag} variant="warning" /> : null },
                    }))}
                  />
                </PreviewSection>
              )}

              {preview.update.length > 0 && (
                <PreviewSection title={text.sections.update}>
                  <SimpleTable
                    ariaLabel={text.sections.update}
                    columns={[
                      { key: 'code', header: languageGB.chartOfAccounts.plan.list.table.code },
                      { key: 'before', header: common.diff.before, minWidth: '200px' },
                      { key: 'after', header: common.diff.after, minWidth: '200px' },
                      { key: 'tag', header: '' },
                    ]}
                    rows={preview.update.map((r) => ({
                      key: r.uuid,
                      cells: {
                        code: r.code,
                        before: valuesOf(r.before),
                        after: valuesOf(r.after),
                        tag: r.leaves_catalog ? <Badge label={text.leavesCatalogTag} variant="warning" /> : null,
                      },
                    }))}
                  />
                </PreviewSection>
              )}

              {preview.create.length > 0 && (
                <PreviewSection title={text.sections.create}>
                  <SimpleTable
                    ariaLabel={text.sections.create}
                    columns={[
                      { key: 'code', header: languageGB.chartOfAccounts.plan.list.table.code },
                      { key: 'name', header: languageGB.chartOfAccounts.plan.list.table.name, minWidth: '220px' },
                      { key: 'nature', header: languageGB.chartOfAccounts.plan.list.table.nature },
                    ]}
                    rows={preview.create.map((r) => ({ key: r.code, cells: { code: r.code, name: r.name, nature: natureOf(r.nature) } }))}
                  />
                </PreviewSection>
              )}
            </Stack>
          )}
        </Stack>
      </CustomDialog>

      <ProportionalConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void runImport()}
        action={deleting ? 'import_deleting_accounts' : 'import_accounts'}
        title={text.confirmTitle}
        description={deleting ? text.confirmDeleting : text.confirmSimple}
        summary={summary}
        confirmLabel={text.confirm}
        destructive={deleting}
        loading={saving}
      />
    </>
  );
}

function PreviewSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap={2}>
      <Text fontWeight="semibold" color="strongText">
        {title}
      </Text>
      <Box maxH="60" overflowY="auto">
        {children}
      </Box>
    </Stack>
  );
}
