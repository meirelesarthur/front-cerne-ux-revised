// src/pages/Configuracoes/CatalogoPlanoContas/prototype/CatalogDialogs.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F3, 02/12/2026; não portar enquanto a API não existir) — diálogos do CATÁLOGO DO
// PLANO DE CONTAS da plataforma (T-31; ESP-32, regras 13 e 19):
//   - conta nova debaixo de um grupo ou edição de uma conta, guardadas no RASCUNHO (nada chega às empresas
//     antes da publicação); o código e a classe da conta nova vêm do sistema;
//   - "Publicar": recalcula a prévia do alcance (quantas empresas e quantas contas) e publica com a impressão
//     digital DAQUELE rascunho (se o rascunho mudou no meio, o simulador recusa e pede a prévia de novo);
//     confirmação simples (C-05), com nota opcional (premissa PF3-12).
// Compõem peças do kit: `CustomDialog`, `DetailGrid`, `Input`, `Select`, `Textarea`, `ProportionalConfirmDialog`.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { ACCOUNT_NATURES, type AccountNature } from '@/utils/chartOfAccountsSync';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import {
  catalogNextCode,
  type CatalogRow,
  chartQueryKey,
  draftEditAccount,
  draftNewAccount,
  getCatalogDraft,
  publishCatalog,
} from '@/pages/Fiscal/prototype/chartOfAccountsService';

export type CatalogAccountTarget = { mode: 'new'; parent: CatalogRow } | { mode: 'edit'; row: CatalogRow };

/** Conta nova debaixo do grupo ou edição de uma conta do catálogo, guardada no rascunho. */
export function CatalogAccountDialog({ target, onClose, onDone }: { target: CatalogAccountTarget | null; onClose: () => void; onDone: () => void }) {
  const { languageGB } = useLanguage();
  const common = languageGB.chartOfAccounts.common;
  const plan = languageGB.chartOfAccounts.plan;
  const text = languageGB.chartOfAccounts.catalog;
  const F = plan.fields;

  const parentId = target?.mode === 'new' ? target.parent.id : null;
  const nextQuery = useQuery({
    queryKey: [chartQueryKey.nextCode, 'catalog', parentId],
    queryFn: () => catalogNextCode(parentId as string),
    enabled: !!parentId,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: 0,
  });

  const [name, setName] = useState('');
  const [nature, setNature] = useState<AccountNature | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!target) return;
    setProblem(null);
    if (target.mode === 'edit') {
      setName(target.row.name);
      setNature(target.row.nature);
    } else {
      setName('');
      setNature(target.parent.nature);
    }
  }, [target]);

  if (!target) return null;

  const natureOptions = ACCOUNT_NATURES.map((n) => ({ label: common.natures[n], value: n }));
  const code = target.mode === 'edit' ? target.row.code : (nextQuery.data?.code ?? '—');
  const klass = target.mode === 'edit' ? target.row.class : (nextQuery.data?.class ?? null);
  const parentCode = target.mode === 'edit' ? null : target.parent;
  const refusal = nextQuery.isError ? (extractApiErrorMessage(nextQuery.error) ?? text.errors.parentMissing) : null;

  async function save() {
    if (!target) return;
    const message = !name.trim() ? text.errors.nameRequired : !nature ? text.errors.natureRequired : null;
    setProblem(message);
    if (message) return;
    setBusy(true);
    try {
      if (target.mode === 'new') await draftNewAccount(target.parent.id, { name, nature });
      else await draftEditAccount(target.row.id, { name, nature });
      toaster.success({ title: text.accountDialog.savedToast });
      onDone();
    } catch (err) {
      setProblem(extractApiErrorMessage(err) ?? text.accountDialog.save);
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={!!target}
      onClose={onClose}
      size="md"
      title={target.mode === 'new' ? text.accountDialog.newTitle : text.accountDialog.editTitle}
      footer={
        <>
          <Button title={common.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button
            title={text.accountDialog.save}
            type="button"
            onClick={() => void save()}
            loading={busy}
            disabled={busy || (target.mode === 'new' && (!nextQuery.data || !!refusal))}
          />
        </>
      }
    >
      <Stack gap={5}>
        <DetailGrid
          columns={{ base: 1, md: 3 }}
          items={[
            { label: F.code, hint: F.codeHint, value: code },
            { label: F.parent, value: parentCode ? `${parentCode.code} · ${parentCode.name}` : '—' },
            { label: F.class, hint: F.classHint, value: klass ? (klass === 'analytic' ? common.analytic : common.synthetic) : '—' },
          ]}
        />
        {refusal ? (
          <Text fontSize="sm" color="fg.error" role="alert">
            {refusal}
          </Text>
        ) : (
          <Flex gap={5} direction={{ base: 'column', md: 'row' }}>
            <Box flex="2">
              <Input name="name" label={F.name} value={name} onChange={(e) => setName(e.target.value)} isRequired />
            </Box>
            <Box flex="1">
              <Select
                name="nature"
                label={F.nature}
                tooltip={F.natureHint}
                options={natureOptions}
                value={natureOptions.find((o) => o.value === nature) ?? null}
                onChange={(o) => setNature((o?.value ?? null) as AccountNature | null)}
                noClearable
                isRequired
              />
            </Box>
          </Flex>
        )}
        {problem && (
          <Text fontSize="sm" color="fg.error" role="alert">
            {problem}
          </Text>
        )}
      </Stack>
    </CustomDialog>
  );
}

/** "Publicar": a prévia do alcance do rascunho atual e a nota; publica com a impressão digital da prévia. */
export function PublishDialog({ isOpen, onClose, onDone }: { isOpen: boolean; onClose: () => void; onDone: () => void }) {
  const { languageGB } = useLanguage();
  const text = languageGB.chartOfAccounts.catalog;
  const draftQuery = useQuery({
    queryKey: [chartQueryKey.draft, 'publish'],
    queryFn: getCatalogDraft,
    enabled: isOpen,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) setNote('');
  }, [isOpen]);

  const draft = draftQuery.data;
  const preview = draft?.preview;

  async function publish() {
    if (!draft) return;
    setBusy(true);
    try {
      const publication = await publishCatalog(draft.fingerprint, note.trim() || null);
      toaster.success({
        title: text.publishDialog.toast
          .replace('{tenants}', String(publication.tenants_reached))
          .replace('{accounts}', String(publication.accounts_reached)),
      });
      onDone();
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.publishDialog.title });
      void draftQuery.refetch();
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProportionalConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={() => void publish()}
      action="publish_catalog"
      title={text.publishDialog.title}
      description={
        <Stack gap={4}>
          <Text fontWeight="semibold">
            {!preview || draftQuery.isFetching
              ? text.publishDialog.loading
              : text.reach.summary
                  .replace('{tenants}', String(preview.tenants_reached))
                  .replace('{linked}', String(preview.tenants_linked))
                  .replace('{accounts}', String(preview.accounts_reached))}
          </Text>
          <Textarea
            name="note"
            label={text.publishDialog.note}
            placeholder={text.publishDialog.notePlaceholder}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
          />
        </Stack>
      }
      confirmLabel={text.publishDialog.confirm}
      loading={busy || !draft || draftQuery.isFetching}
    />
  );
}
