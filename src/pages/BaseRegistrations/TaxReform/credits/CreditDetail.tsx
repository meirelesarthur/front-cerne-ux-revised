// src/pages/BaseRegistrations/TaxReform/credits/CreditDetail.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Crédito presumido (alinhamento ao front oficial, 29/12/2026) — os dois blocos do crédito escolhido
// na lista: "Lei complementar" (texto) e "Configurações" (Classe tributária, cinco percentuais e cinco Sim ou Não). Só
// leitura: alterar é pelo menu da linha. Com `FormSection` + `DetailGrid` do kit.
// Estados: sem crédito escolhido, carregando, erro, sem texto de lei.
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { DetailGrid, type DetailItem } from '@/components/Form/DetailGrid';
import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';

import { queryKey } from '@/constants/query-key';

import { getTaxReformRow } from '@/services/v2/TaxReform/tax-reform-service';

import type { ModuleTaxReformCredits } from '@/@types/language/module-tax-reform';

import { formatFieldValue } from '../shared/taxReformFormat';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { CREDIT_FLAG_FIELDS, CREDIT_PERCENT_FIELDS } from './creditsConfig';

export interface CreditDetailProps {
  creditUuid: string | null;
  creditCode: string | null;
  texts: ModuleTaxReformCredits;
}

export function CreditDetail({ creditUuid, creditCode, texts }: CreditDetailProps) {
  const { text, format } = useTaxReformContext();
  const detail = texts.detail;

  const row = useQuery({
    queryKey: [queryKey.taxReform.list, 'row', 'credits', creditUuid],
    queryFn: () => getTaxReformRow('credits', creditUuid as string),
    enabled: !!creditUuid,
    refetchOnWindowFocus: false,
  });

  const item = (name: string, label: string, value: string): DetailItem => ({
    itemKey: name,
    label,
    value: (
      <Text as="span" fontSize="inherit" data-testid={`credit-detail-${name}`}>
        {value}
      </Text>
    ),
  });

  let content: ReactNode;
  if (!creditUuid) {
    content = (
      <Text fontSize="md" color="fg.muted" data-testid="credit-detail-select">
        {detail.select}
      </Text>
    );
  } else if (row.isLoading) {
    content = (
      <Flex justify="center" py={6} aria-busy="true" aria-label={text.loading}>
        <Spinner />
      </Flex>
    );
  } else if (row.isError || !row.data) {
    content = (
      <Box data-testid="credit-detail-error">
        <QueryErrorState message={detail.loadError} onRetry={() => row.refetch()} isRetrying={row.isFetching} retryLabel={text.retry} />
      </Box>
    );
  } else {
    const data = row.data;
    const law = typeof data.lc_reference === 'string' ? data.lc_reference.trim() : '';
    content = (
      <Stack gap={6}>
        <Stack as="section" gap={2} aria-label={detail.lawTitle}>
          <Text fontSize="md" fontWeight="semibold" color="strongText">
            {detail.lawTitle}
          </Text>
          <Text fontSize="md" color={law ? 'strongText' : 'fg.muted'} whiteSpace="pre-wrap" data-testid="credit-detail-law">
            {law || detail.noLaw}
          </Text>
        </Stack>
        <Stack as="section" gap={3} aria-label={detail.settingsTitle}>
          <Text fontSize="md" fontWeight="semibold" color="strongText">
            {detail.settingsTitle}
          </Text>
          <DetailGrid
            columns={1}
            items={[
              item(
                'referenced_classification',
                texts.fields.referenced_classification,
                formatFieldValue(null, data.referenced_classification, format)
              ),
            ]}
          />
          <DetailGrid
            columns={5}
            gap={3}
            items={CREDIT_PERCENT_FIELDS.map((name) =>
              item(name, texts.fields[name], formatFieldValue({ name, label: '', kind: 'percent' }, data[name], format))
            )}
          />
          <DetailGrid
            columns={5}
            gap={3}
            items={CREDIT_FLAG_FIELDS.map((name) =>
              item(name, texts.fields[name], formatFieldValue({ name, label: '', kind: 'bool' }, data[name], format))
            )}
          />
        </Stack>
      </Stack>
    );
  }

  return (
    <Box data-testid="credit-detail">
      <FormSection
        title={detail.title}
        subtitle={creditCode ? detail.forCredit.replace('{code}', creditCode) : undefined}
        columns={1}
      >
        {content}
      </FormSection>
    </Box>
  );
}

export default CreditDetail;
