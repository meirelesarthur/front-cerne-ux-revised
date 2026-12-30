// src/pages/CadastrosBase/Fazendas/IssuerDefaultsSection.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar: o front oficial já tem o dele) — "Emissor padrão de NF-e" na edição da
// Fazenda: o padrão da fazenda (quem edita a fazenda) e o "Meu padrão nesta fazenda" (quem emite nota). Antes ficava na
// ficha do emissor. Quem não consulta notas não vê o bloco. Sem padrão, a nota usa o emissor da última nota e depois o
// primeiro da fazenda.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import {
  type FarmIssuerDefaultItem,
  farmIssuerDefaultsKey,
  type FarmIssuerDefaultScope,
  getFarmIssuerDefaults,
  setFarmIssuerDefault,
} from '@/pages/Fiscal/prototype/issuerFarmDefaultsService';
import { issuerQueryKey } from '@/pages/Fiscal/prototype/issuerService';

type Option = { value: string; label: string };

function DefaultRow({
  farmUuid,
  scope,
  label,
  readOnlyHint,
  canEdit,
  item,
  options,
}: {
  farmUuid: string;
  scope: FarmIssuerDefaultScope;
  label: string;
  readOnlyHint: string;
  canEdit: boolean;
  item: FarmIssuerDefaultItem | null;
  options: Option[];
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers.farmDefaults;
  const queryClient = useQueryClient();
  /** `undefined` = a pessoa ainda não mexeu: vale o que está gravado. */
  const [draft, setDraft] = useState<Option | null | undefined>(undefined);

  const saved: Option | null = item ? { value: item.issuer.uuid, label: item.issuer.name } : null;
  const current = draft === undefined ? saved : draft;
  // O padrão que deixou de servir não está nas opções: entra para o campo mostrá-lo.
  const list = saved && !options.some((o) => o.value === saved.value) ? [saved, ...options] : options;

  const mutation = useMutation({
    mutationFn: (issuerUuid: string | null) => setFarmIssuerDefault(farmUuid, scope, issuerUuid),
    onSuccess: async (result, issuerUuid) => {
      queryClient.setQueryData([farmIssuerDefaultsKey, farmUuid], result);
      setDraft(undefined);
      toaster.success({ title: issuerUuid ? text.saved : text.cleared });
      await queryClient.invalidateQueries({ queryKey: [issuerQueryKey.defaultIssuer] });
    },
    onError: (error) => toaster.error({ title: text.saveError, description: extractApiErrorMessage(error) ?? undefined }),
  });

  return (
    <Stack gap={2} data-testid={`issuer-default-${scope}`}>
      <Flex gap={3} align="flex-end" wrap="wrap">
        <Box flex="1" minW="260px">
          <Select
            name={`issuer_default_${scope}`}
            label={label}
            placeholder={text.placeholder}
            options={list}
            value={current}
            onChange={(option) => setDraft((option as Option | null) ?? null)}
            isDisabled={!canEdit || mutation.isPending}
          />
        </Box>
        {canEdit && (
          <Flex gap={2}>
            <Button
              title={text.save}
              variant="secondary"
              type="button"
              loading={mutation.isPending}
              disabled={(current?.value ?? null) === (saved?.value ?? null) || mutation.isPending}
              onClick={() => mutation.mutate(current?.value ?? null)}
            />
            {saved && (
              <Button title={text.clear} variant="ghost_danger" type="button" disabled={mutation.isPending} onClick={() => mutation.mutate(null)} />
            )}
          </Flex>
        )}
      </Flex>
      {!canEdit && (
        <Text fontSize="sm" color="fg.muted">
          {readOnlyHint}
        </Text>
      )}
      {item?.reason && <BlockNotice tone="warn" title={text.noticeTitle} reason={text.reasons[item.reason]} mt={0} />}
    </Stack>
  );
}

export function IssuerDefaultsSection({ farmUuid }: { farmUuid: string }) {
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.fiscalIssuers.farmDefaults;
  const canView = can('nfe_view');

  const query = useQuery({
    queryKey: [farmIssuerDefaultsKey, farmUuid],
    queryFn: () => getFarmIssuerDefaults(farmUuid),
    enabled: canView,
    refetchOnWindowFocus: false,
  });

  if (!canView) return null;

  const data = query.data;
  const options: Option[] = (data?.options ?? []).map((issuer) => ({ value: issuer.uuid, label: issuer.name }));

  return (
    <Box mt={6} data-testid="issuer-defaults-section">
      <FormSection title={text.title} hint={text.hint}>
        {query.isLoading && <Spinner size="sm" />}
        {query.isError && <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />}
        {data && !options.length && !data.farm && !data.mine && (
          <Text fontSize="sm" color="fg.muted">
            {text.noOptions}
          </Text>
        )}
        {data && (options.length > 0 || data.farm || data.mine) && (
          <Stack gap={5}>
            <DefaultRow
              farmUuid={farmUuid}
              scope="farm"
              label={text.farmLabel}
              readOnlyHint={text.farmReadOnly}
              canEdit={can('farms_edit')}
              item={data.farm}
              options={options}
            />
            <DefaultRow
              farmUuid={farmUuid}
              scope="me"
              label={text.mineLabel}
              readOnlyHint={text.mineReadOnly}
              canEdit={can('nfe_create')}
              item={data.mine}
              options={options}
            />
          </Stack>
        )}
      </FormSection>
    </Box>
  );
}

export default IssuerDefaultsSection;
