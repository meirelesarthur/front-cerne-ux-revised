// src/pages/BaseRegistrations/TaxReform/choice/OperationRulesBlock.tsx
// -----------------------------------------------------------------------------
// Regras de escolha (OBFI5110; porte do front oficial, ajustes fiscais 18-21/12/2026) — bloco SÓ DE LEITURA: as
// Operações da empresa que têm regra própria para o par (`operation_rules` de `GET /tax-reform/choice`). Sem ação de
// gravar: a regra é da Operação e vence a regra geral por CFOP. Estados: carregando, erro (tentar de novo), vazio,
// lista. Kit: `FormSection`, `SimpleTable`, `StatusTag`, `QueryErrorState`.
// -----------------------------------------------------------------------------

import { Flex, Spinner, Text } from '@chakra-ui/react';

import { FormSection } from '@/components/FormSection';
import { QueryErrorState } from '@/components/QueryErrorState';
import { SimpleTable } from '@/components/ui/SimpleTable';

import type { ModuleTaxReformChoice } from '@/@types/language/module-tax-reform';
import type { TaxReformOperationRule } from '@/@types/v2/TaxReform';

import { StatusBadge } from '../shared/TaxReformMarks';

interface Props {
  rules: TaxReformOperationRule[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  texts: ModuleTaxReformChoice['blocks']['operations'];
}

export function OperationRulesBlock({ rules, isLoading, isError, onRetry, texts }: Props) {
  let body;
  if (isLoading) {
    body = (
      <Flex justify="center" py={6} aria-busy="true">
        <Spinner />
      </Flex>
    );
  } else if (isError || !rules) {
    body = <QueryErrorState message={texts.loadError} onRetry={onRetry} retryLabel={texts.retry} />;
  } else if (rules.length === 0) {
    body = (
      <Text fontSize="md" color="fg.muted" data-testid="operation-rules-empty">
        {texts.empty}
      </Text>
    );
  } else {
    body = (
      <SimpleTable
        ariaLabel={texts.title}
        columns={[
          { key: 'operation', header: texts.columns.operation, minWidth: '240px' },
          { key: 'cfop', header: texts.columns.cfop },
          { key: 'status', header: texts.columns.status },
        ]}
        rows={rules.map((rule, index) => ({
          key: `${rule.operation.uuid}:${rule.cfop ?? ''}:${index}`,
          cells: {
            operation: [rule.operation.code, rule.operation.name].filter(Boolean).join(' - '),
            cfop: rule.cfop ?? texts.anyCfop,
            status: <StatusBadge status={rule.active ? 'active' : 'inactive'} label={rule.active ? texts.active : texts.inactive} />,
          },
        }))}
      />
    );
  }

  return (
    <FormSection title={texts.title} subtitle={texts.note} columns={1}>
      <div data-testid="operation-rules">{body}</div>
    </FormSection>
  );
}

export default OperationRulesBlock;
