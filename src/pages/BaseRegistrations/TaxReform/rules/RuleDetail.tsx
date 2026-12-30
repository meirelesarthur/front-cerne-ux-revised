// src/pages/BaseRegistrations/TaxReform/rules/RuleDetail.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › CST x Classe Tributária (alinhamento ao front oficial, 29/12/2026) — o detalhe da linha escolhida
// na lista: Grupos, Documentos permitidos (Sim ou Não), RBSN e Doação; e o botão "Regras de escolha", com as contagens
// (NCM, grupos, destinatários, CFOP), que abre as regras já no par. Só leitura: gravar é pelo "Alterar" da linha. Com
// `FormSection` + `DetailGrid` do kit; "Ainda não usado pelo Cerne" é dica do campo.
// Estados: sem linha escolhida, carregando, erro, linha.
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid, type DetailItem } from '@/components/Form/DetailGrid';
import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';

import { queryKey } from '@/constants/query-key';

import { getTaxReformRow } from '@/services/v2/TaxReform/tax-reform-service';

import type { ModuleTaxReformRules } from '@/@types/language/module-tax-reform';

import { formatYmd } from '../shared/taxReformFormat';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import {
  choicePairPath,
  objectCode,
  rbsnOptions,
  readChoiceCounts,
  RULE_DOCUMENT_CODES,
  RULE_GROUP_FLAGS,
  RULE_UNUSED_FIELDS,
  totalChoiceCounts,
} from './rulesConfig';

export interface RuleDetailProps {
  /** Linha escolhida na lista; `null` = nenhuma. */
  uuid: string | null;
  texts: ModuleTaxReformRules;
}

function DetailBlock({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return (
    <Stack as="section" gap={2} aria-label={title} data-testid={testId}>
      <Text fontSize="md" fontWeight="semibold" color="strongText">
        {title}
      </Text>
      {children}
    </Stack>
  );
}

export function RuleDetail({ uuid, texts }: RuleDetailProps) {
  const { text, canView } = useTaxReformContext();
  const navigate = useNavigate();
  const detail = texts.detail;

  const row = useQuery({
    queryKey: [queryKey.taxReform.list, 'row', 'rules', uuid],
    queryFn: () => getTaxReformRow('rules', uuid as string),
    enabled: !!uuid && canView,
    refetchOnWindowFocus: false,
  });

  const yesNo = (name: string, label: string, on: boolean, testId: string): DetailItem => ({
    itemKey: name,
    label,
    hint: RULE_UNUSED_FIELDS.includes(name) ? text.notUsed : undefined,
    value: (
      <Text
        as="span"
        fontSize="inherit"
        fontWeight={on ? 'semibold' : undefined}
        color={on ? 'feedBack.successText' : 'fg.muted'}
        data-testid={testId}
        data-on={on ? 'yes' : 'no'}
      >
        {on ? text.yes : text.no}
      </Text>
    ),
  });

  let content: ReactNode;
  if (!uuid) {
    content = (
      <Text fontSize="md" color="fg.muted" data-testid="rule-detail-select">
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
      <Box data-testid="rule-detail-error">
        <QueryErrorState message={detail.loadError} onRetry={() => row.refetch()} isRetrying={row.isFetching} retryLabel={text.retry} />
      </Box>
    );
  } else {
    const data = row.data;
    const cst = objectCode(data, 'cst');
    const classification = objectCode(data, 'classification');
    const counts = readChoiceCounts(data);
    const documents = Array.isArray(data.applicable_documents) ? data.applicable_documents.map(String) : [];
    const rbsn = String(data.rbsn_type ?? '0');
    content = (
      <Stack gap={6}>
        <Flex justify="space-between" align="center" gap={3} wrap="wrap">
          <Stack gap={0}>
            <Text fontSize="md" fontWeight="medium" color="strongText" data-testid="rule-detail-for">
              {detail.forRow
                .replace('{cst}', cst)
                .replace('{classification}', classification)
                .replace('{date}', formatYmd(String(data.valid_from ?? '')))}
            </Text>
            <Text fontSize="sm" color="fg.muted" data-testid="rule-choice-counts">
              {totalChoiceCounts(counts) === 0
                ? texts.choice.empty
                : texts.choice.counts
                    .replace('{ncm}', String(counts.ncm))
                    .replace('{group}', String(counts.group))
                    .replace('{recipient}', String(counts.recipient))
                    .replace('{cfop}', String(counts.cfop))}
            </Text>
          </Stack>
          <Button
            title={texts.choice.button}
            variant="outline"
            iconName="git-branch"
            type="button"
            aria-label={texts.choice.aria.replace('{cst}', cst).replace('{classification}', classification)}
            onClick={() => navigate(choicePairPath(cst, classification))}
            data-testid="rule-open-choice"
          />
        </Flex>

        <DetailBlock title={detail.groups} testId="rule-detail-groups">
          <DetailGrid
            columns={4}
            gap={3}
            items={RULE_GROUP_FLAGS.map((name) => yesNo(name, texts.fields[name], data[name] === true, `rule-flag-${name}`))}
          />
        </DetailBlock>

        <DetailBlock title={detail.documents} testId="rule-detail-documents">
          <DetailGrid
            columns={6}
            gap={3}
            items={RULE_DOCUMENT_CODES.map((code) => yesNo(code, texts.documents[code], documents.includes(code), `rule-doc-${code}`))}
          />
          {documents.length === 0 && (
            <Text fontSize="sm" color="fg.muted">
              {detail.noDocuments}
            </Text>
          )}
        </DetailBlock>

        <DetailBlock title={detail.other}>
          <DetailGrid
            columns={4}
            gap={3}
            items={[
              {
                itemKey: 'rbsn_type',
                label: texts.fields.rbsn_type,
                hint: text.notUsed,
                value: (
                  <Text as="span" fontSize="inherit" data-testid="rule-rbsn">
                    {rbsnOptions(texts).find((option) => option.value === rbsn)?.label ?? rbsn}
                  </Text>
                ),
              },
              { ...yesNo('is_donation', texts.fields.is_donation, data.is_donation === true, 'rule-donation'), hint: text.notUsed },
            ]}
          />
        </DetailBlock>
      </Stack>
    );
  }

  return (
    <Box data-testid="rule-detail">
      <FormSection title={detail.title} columns={1}>
        {content}
      </FormSection>
    </Box>
  );
}

export default RuleDetail;
