// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationPackageDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — "Usar modelos" das Operações
// (ESP-13, regras 2, 4 e 6, aceites 3 e 4; T-05): os modelos do pacote padrão agrupados pela intenção, cada um com a
// descrição de uso, o exemplo, a prontidão por regime dos emissores (Pronto / Incompleto) e o selo "Padrão Cerne"
// (quem validou e quando, na dica). Modelo que já virou Operação aparece como "Já criada"; cenário que o Cerne não
// emite, com o selo "Indisponível"; os dois ficam desmarcados e travados. Aplicar cria só o que falta (reaplicar
// não duplica) e avisa quantas foram criadas.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/checkbox';
import { HintIcon } from '@/components/ui/HintIcon';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  applyOperationPackage,
  getOperationPackage,
  operationFiscalQueryKey,
  type OperationPackageItem,
  type Ref,
} from '@/pages/Fiscal/prototype/operationFiscalService';

import type { TemplateReadiness } from '../operationFiscalRules';

import { groupOperationRows, ymdToBr } from './OperationListRules';

export interface OperationPackageDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onApplied: (created: Ref[]) => void;
}

const READINESS_VARIANT: Record<TemplateReadiness, BadgeVariant> = {
  ready: 'success',
  incomplete: 'warning',
  unavailable: 'neutral',
};

/** Modelo que pode ser marcado: ainda não virou Operação e o Cerne emite o cenário. */
export const isPackageItemSelectable = (item: Pick<OperationPackageItem, 'in_use' | 'unsupported'>) => !item.in_use && !item.unsupported;

export function OperationPackageDialog({ isOpen, onClose, onApplied }: OperationPackageDialogProps) {
  const { languageGB } = useLanguage();
  const shared = languageGB.operationFiscal;
  const T = languageGB.operationFiscalList.package;

  const query = useQuery({
    queryKey: [operationFiscalQueryKey.package],
    queryFn: getOperationPackage,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });
  const items = useMemo(() => query.data ?? [], [query.data]);
  const free = useMemo(() => items.filter(isPackageItemSelectable).map((item) => item.uuid), [items]);
  const groups = useMemo(() => groupOperationRows(items), [items]);

  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  // Cada abertura começa com todos os modelos livres marcados.
  useEffect(() => {
    if (isOpen) setSelected(free);
  }, [isOpen, free]);

  const toggle = (uuid: string, checked: boolean) =>
    setSelected((current) => (checked ? [...new Set([...current, uuid])] : current.filter((value) => value !== uuid)));

  async function confirm() {
    setBusy(true);
    try {
      const result = await applyOperationPackage(selected);
      const created = result.created.length;
      toaster.success({ title: created === 0 ? T.createdNone : countLabel(created, T.createdOne, T.createdMany) });
      onApplied(result.created);
      onClose();
    } catch (err) {
      toaster.error({ title: T.title, description: extractApiErrorMessage(err) ?? undefined });
    } finally {
      setBusy(false);
    }
  }

  const confirmLabel = selected.length === 0 ? T.confirmNone : countLabel(selected.length, T.confirmOne, T.confirmMany);
  const allSelected = free.length > 0 && free.every((uuid) => selected.includes(uuid));

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={T.title}
      subtitle={T.subtitle}
      size="lg"
      footer={
        <Flex gap={3}>
          <Button title={T.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button title={confirmLabel} type="button" onClick={confirm} loading={busy} disabled={busy || selected.length === 0} />
        </Flex>
      }
    >
      {query.isError ? (
        <QueryErrorState
          error={query.error}
          onRetry={() => query.refetch()}
          isRetrying={query.isFetching}
          retryLabel={languageGB.operationFiscalList.actions.retry}
        />
      ) : query.isLoading ? (
        <Flex justify="center" py={10}>
          <Spinner />
        </Flex>
      ) : (
        <Stack gap={5}>
          {free.length === 0 ? (
            <Text fontSize="sm" color="fg.muted">
              {T.allInUse}
            </Text>
          ) : (
            <Flex justify="flex-end">
              <Button
                title={allSelected ? T.clearAll : T.selectAll}
                variant="ghost"
                type="button"
                size="sm"
                onClick={() => setSelected(allSelected ? [] : free)}
                disabled={busy}
              />
            </Flex>
          )}
          {groups.map(({ group, rows }) => (
            <Stack key={group} gap={3} data-intent-group={group}>
              <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="0.05em" color="fg.muted">
                {shared.intentGroups[group]}
              </Text>
              {rows.map((item) => {
                const selectable = isPackageItemSelectable(item);
                const validated = item.validated_by
                  ? shared.validatedBy.replace('{name}', item.validated_by.name).replace('{date}', ymdToBr(item.validated_by.at))
                  : shared.notValidated;
                return (
                  <Stack
                    key={item.uuid}
                    gap={1}
                    borderBottomWidth="1px"
                    borderColor="semanticNeutral.200"
                    pb={3}
                    data-template={item.uuid}
                  >
                    <Flex align="center" gap={2} wrap="wrap">
                      <Checkbox
                        checked={selectable && selected.includes(item.uuid)}
                        disabled={!selectable || busy}
                        onCheckedChange={(e: { checked: boolean | 'indeterminate' }) => toggle(item.uuid, e.checked === true)}
                      >
                        {item.name}
                      </Checkbox>
                      {item.in_use && <Badge label={T.inUse} variant="neutral" />}
                      {item.unsupported && (
                        <Flex align="center" gap={1}>
                          <Badge label={shared.unsupported.badge} variant="warning" />
                          <HintIcon label={shared.unsupported.reasons[item.unsupported]} />
                        </Flex>
                      )}
                    </Flex>
                    <Stack gap={1} pl="26px">
                      <Text fontSize="sm" color="strongText">
                        {item.usage}
                      </Text>
                      <Text fontSize="sm" color="fg.muted">
                        {item.example}
                      </Text>
                      <Flex align="center" gap={2} wrap="wrap" mt={1}>
                        {!item.unsupported &&
                          item.readiness.map((entry) => (
                            <Flex key={entry.regime} align="center" gap={1}>
                              <Badge
                                label={T.readinessFor
                                  .replace('{regime}', shared.regimes[entry.regime])
                                  .replace('{status}', shared.readiness[entry.status])}
                                variant={READINESS_VARIANT[entry.status]}
                              />
                              {entry.status === 'incomplete' && <HintIcon label={T.incompleteHint} />}
                            </Flex>
                          ))}
                        <Flex align="center" gap={1}>
                          <Badge label={shared.packageDefault} variant="info" />
                          <HintIcon label={validated} />
                        </Flex>
                      </Flex>
                    </Stack>
                  </Stack>
                );
              })}
            </Stack>
          ))}
        </Stack>
      )}
    </CustomDialog>
  );
}

export default OperationPackageDialog;
