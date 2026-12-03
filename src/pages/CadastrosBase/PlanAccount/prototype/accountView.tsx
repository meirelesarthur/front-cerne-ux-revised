// src/pages/CadastrosBase/PlanAccount/prototype/accountView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F3, 02/12/2026; não portar enquanto a API não existir) — peças da tela do Plano de
// Contas usadas na lista e no detalhe (T-30, ESP-32): a etiqueta de origem ("Padrão Cerne" ou "Personalizada")
// e o "Voltar ao padrão" (regra 9), com a diferença entre a conta e o catálogo, numa confirmação simples
// (C-05; `restore_default` não é ação reforçada). Só compõem peças do kit (`Badge`, `HintIcon`,
// `ProportionalConfirmDialog`, `SimpleTable`).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Flex, Stack, Text } from '@chakra-ui/react';

import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { type AccountDetail, type AccountOrigin, revertAccount } from '@/pages/Fiscal/prototype/chartOfAccountsService';

/** "Padrão Cerne" (veio do catálogo e não foi mexida) ou "Personalizada" (mexida ou criada pela empresa). */
export function OriginBadge({ origin, withHint = false }: { origin: AccountOrigin; withHint?: boolean }) {
  const { languageGB } = useLanguage();
  const common = languageGB.chartOfAccounts.common;
  const plan = languageGB.chartOfAccounts.plan;
  const fromCatalog = origin === 'catalog';
  const hint = origin === 'catalog' ? plan.catalogHint : origin === 'customized' ? plan.customizedHint : plan.ownHint;
  return (
    <Flex align="center" gap="6px" flexShrink={0}>
      <Badge label={fromCatalog ? common.catalogBadge : common.customBadge} variant={fromCatalog ? 'neutral' : 'info'} />
      {withHint && <HintIcon label={hint} size={14} />}
    </Flex>
  );
}

/** Campos em que a conta difere do catálogo (para "Voltar ao padrão"). */
function revertDiff(account: AccountDetail, labels: { name: string; nature: string; active: string }, format: (field: 'nature' | 'active', value: string | boolean) => string) {
  const catalog = account.catalog_values;
  if (!catalog) return [];
  const rows: { key: string; field: string; before: string; after: string }[] = [];
  if (catalog.name !== account.name) rows.push({ key: 'name', field: labels.name, before: account.name, after: catalog.name });
  if (catalog.nature !== account.nature)
    rows.push({ key: 'nature', field: labels.nature, before: format('nature', account.nature), after: format('nature', catalog.nature) });
  if (catalog.active !== account.active)
    rows.push({ key: 'active', field: labels.active, before: format('active', account.active), after: format('active', catalog.active) });
  return rows;
}

/**
 * Confirmação do "Voltar ao padrão": mostra o que muda (antes, na conta; depois, no catálogo). A conta volta a
 * receber as atualizações do catálogo.
 */
export function RevertAccountDialog({
  account,
  onClose,
  onDone,
}: {
  account: AccountDetail | null;
  onClose: () => void;
  onDone: (saved: AccountDetail) => void;
}) {
  const { languageGB } = useLanguage();
  const common = languageGB.chartOfAccounts.common;
  const plan = languageGB.chartOfAccounts.plan;
  const [busy, setBusy] = useState(false);
  if (!account) return null;

  const rows = revertDiff(account, plan.historyFields, (field, value) =>
    field === 'nature' ? common.natures[value as AccountDetail['nature']] : value ? common.active : common.inactive
  );

  async function confirm() {
    if (!account) return;
    setBusy(true);
    try {
      const saved = await revertAccount(account.uuid);
      toaster.success({ title: plan.revert.toast });
      onDone(saved);
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? plan.revert.title.replace('{name}', account.name) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProportionalConfirmDialog
      isOpen={!!account}
      onClose={onClose}
      onConfirm={() => void confirm()}
      action="restore_default"
      title={plan.revert.title.replace('{name}', account.name)}
      description={
        <Stack gap={4}>
          <Text>{plan.revert.body}</Text>
          {rows.length > 0 && (
            <SimpleTable
              ariaLabel={plan.revert.action}
              columns={[
                { key: 'field', header: common.diff.field },
                { key: 'before', header: common.diff.before },
                { key: 'after', header: common.diff.after },
              ]}
              rows={rows.map((r) => ({ key: r.key, cells: { field: r.field, before: r.before, after: r.after } }))}
            />
          )}
        </Stack>
      }
      confirmLabel={plan.revert.confirm}
      loading={busy}
    />
  );
}
