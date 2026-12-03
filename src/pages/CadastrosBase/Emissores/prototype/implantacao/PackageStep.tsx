// src/pages/CadastrosBase/Emissores/prototype/implantacao/PackageStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — passo 4 do assistente de
// implantação fiscal (ESP-14, regra 5; ESP-13, aceite 2; T-02): as Operações do pacote padrão sugeridas pelas
// atividades do passo 3, agrupadas pela intenção, com a prontidão no regime do emissor. Vêm marcadas as prontas que
// ainda não existem; "Já criada" e "Indisponível" ficam travadas. Marcar e desmarcar fica guardado (sair e voltar
// retoma). Aceitar cria as Operações marcadas e liga as mensagens sugeridas. A recusa é a regra pura
// `firstPackageSelectionMessage` (a mesma do simulador).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { Checkbox } from '@/components/ui/checkbox';
import { HintIcon } from '@/components/ui/HintIcon';
import { StepHeader } from '@/components/ui/StepHeader';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import {
  firstPackageSelectionMessage,
  type OperationSuggestion,
} from '@/utils/activityToOperations';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  acceptSetupPackage,
  fiscalSetupQueryKey,
  getSetupPackage,
  saveSetupSelection,
} from '@/pages/Fiscal/prototype/fiscalSetupService';
import { activityPackageTexts } from '@/pages/Fiscal/prototype/fiscalSetupTexts';

import { groupOperationRows } from '@/pages/CadastrosBase/OperacoesFiscais/prototype/OperationListRules';

import { apiRefusal, fill, type SetupStepProps, useRevealOnChange } from './setupShared';

const READINESS_VARIANT: Record<'ready' | 'incomplete' | 'unavailable', BadgeVariant> = {
  ready: 'success',
  incomplete: 'warning',
  unavailable: 'neutral',
};

export function PackageStep({ view, bind }: SetupStepProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalSetup;
  const T = text.package;
  const shared = languageGB.operationFiscal;
  const listText = languageGB.operationFiscalList.package;
  const texts = useMemo(() => activityPackageTexts(text), [text]);

  const query = useQuery({
    queryKey: [
      fiscalSetupQueryKey.package,
      view.key,
      view.activities.join(','),
      view.issuer?.regime ?? null,
    ],
    queryFn: () => getSetupPackage(view.key),
    refetchOnWindowFocus: false,
    // Sempre do simulador: o que ficou marcado da última vez é o ponto de retomada (o cache de 5 minutos traria a
    // sugestão antiga).
    staleTime: 0,
    gcTime: 0,
  });

  const [selection, setSelection] = useState<string[] | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const refusalRef = useRevealOnChange<HTMLDivElement>(refusal);

  useEffect(() => {
    if (query.data) setSelection(query.data.selection);
  }, [query.data]);

  const suggestionByTemplate = useMemo(
    () =>
      new Map<string, OperationSuggestion>(
        (query.data?.suggestion.operations ?? []).map((o) => [o.template_uuid, o])
      ),
    [query.data]
  );
  const groups = useMemo(() => groupOperationRows(query.data?.items ?? []), [query.data]);

  const toggle = (uuid: string, on: boolean) => {
    setRefusal(null);
    const current = selection ?? [];
    const next = on ? [...new Set([...current, uuid])] : current.filter((value) => value !== uuid);
    setSelection(next);
    // Guarda o que está marcado: sair e voltar retoma daqui.
    void saveSetupSelection(view.key, next).catch(() => undefined);
  };

  useEffect(() => {
    bind({
      nextDisabled: !query.data || selection === null,
      submit: async () => {
        if (!query.data || selection === null) return null;
        const message = firstPackageSelectionMessage(selection, query.data.suggestion, texts);
        if (message) {
          setRefusal(message);
          return null;
        }
        try {
          const result = await acceptSetupPackage(view.key, selection);
          if (result.created > 0 || result.messages > 0)
            toaster.success({
              title: fill(T.acceptedToast, { created: result.created, messages: result.messages }),
            });
          return result.view;
        } catch (error) {
          setRefusal(apiRefusal(error).message);
          return null;
        }
      },
    });
  }, [T.acceptedToast, bind, query.data, selection, texts, view.key]);

  const activityLabel = (suggestion: OperationSuggestion | undefined) =>
    (suggestion?.activities ?? []).map((activity) => text.activities.labels[activity]).join(', ');

  const regime = query.data?.regime ?? null;
  const selectedCount = selection?.length ?? 0;

  return (
    <Stack gap={6}>
      <StepHeader title={T.title} subtitle={T.subtitle} />

      {query.isError ? (
        <QueryErrorState
          error={query.error}
          onRetry={() => query.refetch()}
          isRetrying={query.isFetching}
          retryLabel={text.actions.retry}
        />
      ) : query.isLoading || !query.data ? (
        <Flex justify="center" py={10}>
          <Spinner />
        </Flex>
      ) : (
        <>
          <Stack gap={5} data-tour="fiscal-setup-package">
            <Text fontSize="sm" color="fg.muted" data-testid="setup-package-count">
              {selectedCount === 0
                ? T.selectedNone
                : countLabel(selectedCount, T.selectedOne, T.selectedMany)}
            </Text>
            {groups.map(({ group, rows }) => (
              <Stack key={group} gap={3} data-intent-group={group}>
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  textTransform="uppercase"
                  letterSpacing="0.05em"
                  color="fg.muted"
                >
                  {shared.intentGroups[group]}
                </Text>
                {rows.map((item) => {
                  const suggestion = suggestionByTemplate.get(item.uuid);
                  const selectable = suggestion?.state === 'selectable';
                  const readiness = regime
                    ? item.readiness.find((entry) => entry.regime === regime)
                    : undefined;
                  // Sem CFOP aqui: nenhum código fiscal aparece sem descrição (ESP-14, regra 7); o nome e o uso dizem o que é.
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
                          checked={selectable && (selection ?? []).includes(item.uuid)}
                          disabled={!selectable}
                          onCheckedChange={(e: { checked: boolean | 'indeterminate' }) =>
                            toggle(item.uuid, e.checked === true)
                          }
                        >
                          {item.name}
                        </Checkbox>
                        {suggestion?.state === 'in_use' && (
                          <Badge label={listText.inUse} variant="neutral" />
                        )}
                        {item.unsupported && (
                          <Flex align="center" gap={1}>
                            <Badge label={shared.unsupported.badge} variant="warning" />
                            <HintIcon label={shared.unsupported.reasons[item.unsupported]} />
                          </Flex>
                        )}
                        {!item.unsupported && readiness && (
                          <Flex align="center" gap={1}>
                            <Badge
                              label={listText.readinessFor
                                .replace('{regime}', shared.regimes[readiness.regime])
                                .replace('{status}', shared.readiness[readiness.status])}
                              variant={READINESS_VARIANT[readiness.status]}
                            />
                            {readiness.status === 'incomplete' && (
                              <HintIcon label={listText.incompleteHint} />
                            )}
                          </Flex>
                        )}
                      </Flex>
                      <Stack gap={1} pl="26px">
                        <Text fontSize="sm" color="strongText">
                          {item.usage}
                        </Text>
                        <Text fontSize="sm" color="fg.muted">
                          {fill(T.fromActivities, { activities: activityLabel(suggestion) })}
                        </Text>
                      </Stack>
                    </Stack>
                  );
                })}
              </Stack>
            ))}
          </Stack>

          <FormSection title={T.messagesTitle} hint={T.messagesHint} columns={1}>
            {query.data.messages.length === 0 ? (
              <Text fontSize="sm" color="fg.muted">
                {T.noMessages}
              </Text>
            ) : (
              <Stack gap={2}>
                {query.data.messages.map((message) => (
                  <Stack key={message.uuid} gap={0}>
                    <Text fontSize="sm" fontWeight="medium" color="strongText">
                      {message.title}
                    </Text>
                    <Text fontSize="sm" color="fg.muted">
                      {message.usage}
                    </Text>
                  </Stack>
                ))}
              </Stack>
            )}
          </FormSection>
        </>
      )}

      <Box ref={refusalRef}>{refusal && <BlockNotice mt={0} reason={refusal} />}</Box>
    </Stack>
  );
}

export default PackageStep;
