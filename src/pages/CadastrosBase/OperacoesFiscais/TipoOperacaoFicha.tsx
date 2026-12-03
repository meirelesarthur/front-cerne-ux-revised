// src/pages/CadastrosBase/OperacoesFiscais/TipoOperacaoFicha.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (02/12/2026, não portar) — ficha SÓ LEITURA de um Tipo de operação. Rota:
// /cadastros-base/tipos-de-operacao/:uuid (substitui ~~CreateOrUpdateTipoOperacao~~; `/novo` redireciona
// para a lista).
//
// Decisão do dono de 02/12/2026 (ESP-03, T-26): lista fixa da plataforma, o cliente só consulta. A ficha
// mostra o que o tipo faz (direção, produto ou serviço, uso da compra, efeitos, tipos de produto aceitos),
// os vínculos com outros tipos (só texto informativo) e as Operações do cliente ligadas a ele.
// -----------------------------------------------------------------------------

import { Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';

import { useLanguage } from '@/hooks/useLanguage';

import { OperationLink, OperationTypeFacts } from './OperationTypeFacts';
import { linkLines } from './operationRules';
import { getOperationType, OPERATION_TYPES_ROUTE, operationTypeQueryKey } from './operationService';

export default function TipoOperacaoFicha() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const fiscal = languageGB.fiscalOperations;
  const text = fiscal.operationType;

  const detailQuery = useQuery({
    queryKey: [operationTypeQueryKey.detail, uuid],
    queryFn: async () => (await getOperationType(uuid as string)).data,
    enabled: !!uuid,
    refetchOnWindowFocus: false,
  });
  const type = detailQuery.data;
  const lines = linkLines(type?.links ?? []);
  const operations = type?.operations ?? [];

  return (
    <FormContainer
      title={type?.name ?? text.singularLabel}
      // Onda F1 da fila fiscal (alta fidelidade, 02/12/2026): ~~subtítulo "Tipo fixo da plataforma: não se cria…"~~
      // vira a etiqueta "Vale para: Padrão Cerne" (§7.3 do Doc. 2) com a regra no hint.
      headerActions={
        <Flex align="center" gap="6px">
          <Badge label={text.detail.platformDefault} variant="neutral" />
          <HintIcon label={text.detail.platformDefaultHint} size={14} />
        </Flex>
      }
      footer={
        <Button
          title={text.detail.back}
          variant="secondary"
          type="button"
          onClick={() => navigate(OPERATION_TYPES_ROUTE)}
        />
      }
    >
      {detailQuery.isLoading && (
        <Flex justify="center" py={16}>
          <Spinner />
        </Flex>
      )}
      {detailQuery.isError && (
        <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
      )}
      {type && (
        <>
          {type.description && (
            <Text color="fg.muted" mb={6}>
              {type.description}
            </Text>
          )}

          {/* 02/12 (alta fidelidade): ~~subtítulos explicativos das seções~~; "só informativo" dos vínculos
              vai no hint do título. */}
          <FormSection title={text.detail.sections.rule}>
            <OperationTypeFacts rule={type} />
          </FormSection>

          <FormSection title={text.detail.sections.links} hint={text.detail.sections.linksHint}>
            {lines.length ? (
              <Flex direction="column" gap={2}>
                {lines.map((line) => (
                  <Text key={line.kind}>
                    <Text as="span" color="fg.muted">
                      {fiscal.options.linkKind[line.kind]}:{' '}
                    </Text>
                    {line.names.join(', ')}
                  </Text>
                ))}
              </Flex>
            ) : (
              <Text color="fg.muted">{text.detail.noLinks}</Text>
            )}
          </FormSection>

          <FormSection title={text.detail.sections.operations}>
            {operations.length ? (
              <Flex direction="column" gap={2}>
                {operations.map((operation) => (
                  <Text key={operation.uuid}>
                    <OperationLink uuid={operation.uuid} name={operation.name} />
                    {!operation.is_enabled && (
                      <Text as="span" color="fg.muted">
                        {' '}
                        {text.detail.inactive}
                      </Text>
                    )}
                  </Text>
                ))}
              </Flex>
            ) : (
              <Text color="fg.muted">{text.detail.noOperations}</Text>
            )}
          </FormSection>
        </>
      )}
    </FormContainer>
  );
}
