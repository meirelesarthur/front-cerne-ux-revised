// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationUsageTab.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar enquanto a API não existir) — aba "Onde é usada" da Operação, com os blocos
// do front oficial (`CadastrosBase/Operacoes/OperationUsageTab.tsx`): documentos dos últimos 90 dias por tipo, notas em
// digitação, mensagens ligadas, uso no IBS/CBS (Parâmetros IBS/CBS da empresa) e Operações parecidas. Sem o bloco de
// exceções fiscais (o cadastro saiu). As notas em digitação aparecem como contagem com link para a lista.
// -----------------------------------------------------------------------------

import { Flex, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { getIbsCbsDefault } from '@/services/v2/IbsCbsDefaults/ibs-cbs-default-service';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import type { OperationFiscalDetail } from '@/pages/Fiscal/prototype/operationFiscalService';

import { OperationLink } from '../OperationTypeFacts';
import { RecordLink } from './OperationDetailView';

const NFE_ROUTE = '/fiscal/nfe-emitidas';
const IBS_CBS_PARAMETERS_ROUTE = '/cadastros-base/ibs-cbs-padrao';

const DOCUMENT_KINDS = ['nfe', 'cte', 'transfer_nfe', 'return', 'total'] as const;

export function OperationUsageTab({ detail }: { detail: OperationFiscalDetail }) {
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const T = languageGB.operationRecord.usage;
  const draftsText = languageGB.operationFiscalDetail.usage.drafts;
  const canSeeParameters = can('tax-rules_view');

  const defaultsQuery = useQuery({
    queryKey: ['prototype-operation-ibs-cbs-use', detail.uuid],
    queryFn: getIbsCbsDefault,
    enabled: canSeeParameters,
    refetchOnWindowFocus: false,
  });
  const defaults = defaultsQuery.data?.data;
  const uses = [
    ...(defaults?.outbound_operation?.uuid === detail.uuid ? [T.ibsCbs.outbound] : []),
    ...(defaults?.inbound_operation?.uuid === detail.uuid ? [T.ibsCbs.inbound] : []),
  ];

  const usage = detail.usage_by_kind;
  const messages = new Set(detail.message_lines.flatMap((line) => [line.message_uuid, line.st_message_uuid]).filter(Boolean)).size;

  return (
    <Stack gap={2} data-testid="operation-usage">
      <FormSection title={T.documents.title}>
        {usage.total === 0 ? (
          <Text color="fg.muted">{T.documents.none}</Text>
        ) : (
          <DetailGrid
            columns={{ base: 2, md: 5 }}
            items={DOCUMENT_KINDS.map((kind) => ({ itemKey: kind, label: T.documents[kind], value: String(usage[kind]) }))}
          />
        )}
      </FormSection>

      <FormSection title={T.drafts.title}>
        {detail.draft_invoices === 0 ? (
          <Text color="fg.muted">{T.drafts.empty}</Text>
        ) : (
          <Flex gap={3} align="center" wrap="wrap">
            <Text>{countLabel(detail.draft_invoices, draftsText.one, draftsText.many)}</Text>
            <RecordLink to={NFE_ROUTE} label={T.drafts.open} />
          </Flex>
        )}
      </FormSection>

      <FormSection title={T.messages.title}>
        <Text color="fg.muted">{messages === 0 ? T.messages.none : countLabel(messages, T.messages.one, T.messages.many)}</Text>
      </FormSection>

      {/* Quem não vê as regras fiscais não vê os parâmetros da empresa. */}
      {canSeeParameters && (
        <FormSection title={T.ibsCbs.title}>
          {defaultsQuery.isLoading ? (
            <Skeleton height="24px" borderRadius="md" />
          ) : defaultsQuery.isError ? (
            <QueryErrorState error={defaultsQuery.error} onRetry={() => defaultsQuery.refetch()} isRetrying={defaultsQuery.isFetching} />
          ) : uses.length === 0 ? (
            <Text color="fg.muted">{T.ibsCbs.empty}</Text>
          ) : (
            <Stack gap={1}>
              {uses.map((use) => (
                <Text key={use}>{use}</Text>
              ))}
              <RecordLink to={IBS_CBS_PARAMETERS_ROUTE} label={T.ibsCbs.open} />
            </Stack>
          )}
        </FormSection>
      )}

      <FormSection title={T.similar.title}>
        {detail.similar.length === 0 ? (
          <Text color="fg.muted">{T.similar.empty}</Text>
        ) : (
          <Flex gap={3} wrap="wrap">
            {detail.similar.map((operation) => (
              <OperationLink key={operation.uuid} uuid={operation.uuid} name={operation.name} />
            ))}
          </Flex>
        )}
      </FormSection>
    </Stack>
  );
}

export default OperationUsageTab;
