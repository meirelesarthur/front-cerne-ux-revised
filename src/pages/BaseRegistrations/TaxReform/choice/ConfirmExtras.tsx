// src/pages/BaseRegistrations/TaxReform/choice/ConfirmExtras.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Regras de escolha (alinhamento ao front oficial, 29/12/2026) — o que a tela acrescenta à
// confirmação da gravação:
//   - `CfopReachPanel` (regra por CFOP): quantas Operações a regra alcança, quais têm regra própria e ficam de fora, o
//     aviso de venda comum e o de "o par também tem lista". Aviso que a conferência do servidor já trouxe não repete;
//   - `TieDetail` (empate, nas quatro listas): com quais regras ativas a linha empata (`tax_reform.tie`).
// Nada aqui impede gravar.
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';

import { Badge } from '@/components/ui/Badge';
import { BlockNotice } from '@/components/ui/BlockNotice';

import type { ModuleTaxReformChoice } from '@/@types/language/module-tax-reform';
import type { TaxReformReachOperation, TaxReformWarning } from '@/@types/v2/TaxReform';

import { TAX_REFORM_WARNING_CODES } from '../shared/taxReformWarnings';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import type { ChoicePair } from './choiceConfigs';
import { CFOP_PATTERN, useTaxReformCfopReach } from './useTaxReformChoice';

const MAX_ITEMS = 8;

function OperationList({
  items,
  total,
  more,
  testId,
}: {
  items: TaxReformReachOperation[];
  total: number;
  more: string;
  testId: string;
}) {
  if (items.length === 0) return null;
  const hidden = Math.max(total, items.length) - Math.min(items.length, MAX_ITEMS);
  return (
    <Flex as="ul" wrap="wrap" align="center" gap={2} listStyleType="none" data-testid={testId}>
      {items.slice(0, MAX_ITEMS).map((item) => (
        <li key={item.uuid}>
          <Badge label={item.code ? `${item.code} - ${item.name}` : item.name} variant="neutral" />
        </li>
      ))}
      {hidden > 0 && (
        <li>
          <Text fontSize="sm" color="fg.muted">
            {more.replace('{count}', String(hidden))}
          </Text>
        </li>
      )}
    </Flex>
  );
}

export interface CfopReachPanelProps {
  pair: ChoicePair;
  cfop: string;
  warnings: TaxReformWarning[];
  texts: ModuleTaxReformChoice['reach'];
}

export function CfopReachPanel({ pair, cfop, warnings, texts }: CfopReachPanelProps) {
  const { text } = useTaxReformContext();
  const reach = useTaxReformCfopReach(pair, cfop);

  let body: ReactNode;
  if (!CFOP_PATTERN.test(cfop)) {
    body = (
      <Text fontSize="sm" color="fg.muted" data-testid="cfop-reach-need">
        {texts.needCfop}
      </Text>
    );
  } else if (reach.isLoading) {
    body = (
      <Flex py={2} aria-busy="true" aria-label={text.loading}>
        <Spinner size="sm" />
      </Flex>
    );
  } else if (reach.isError || !reach.data) {
    body = (
      <Text fontSize="sm" color="fg.muted" role="status" data-testid="cfop-reach-error">
        {texts.error}
      </Text>
    );
  } else {
    const data = reach.data;
    const has = (code: string) => warnings.some((warning) => warning.code === code);
    const lists = (['ncm', 'group', 'recipient'] as const).filter((name) => data.pairHasLists[name]).map((name) => texts.lists[name]);
    body = (
      <Stack gap={3}>
        <Stack gap={1} data-testid="cfop-reach-reached">
          <Text fontSize="md" color="strongText">
            {data.operationsReached.total === 0
              ? texts.none
              : texts.reached.replace('{count}', String(data.operationsReached.total))}
          </Text>
          <OperationList
            items={data.operationsReached.items}
            total={data.operationsReached.total}
            more={texts.moreItems}
            testId="cfop-reach-reached-list"
          />
        </Stack>
        {data.operationsWithOwnRule.total > 0 && (
          <Stack gap={1} data-testid="cfop-reach-own">
            <Text fontSize="md" color="strongText">
              {texts.ownRule.replace('{count}', String(data.operationsWithOwnRule.total))}
            </Text>
            <OperationList
              items={data.operationsWithOwnRule.items}
              total={data.operationsWithOwnRule.total}
              more={texts.moreItems}
              testId="cfop-reach-own-list"
            />
          </Stack>
        )}
        {data.isCommonSale && !has(TAX_REFORM_WARNING_CODES.COMMON_SALE_CFOP) && (
          <Box data-testid="cfop-reach-common-sale">
            <BlockNotice reason={texts.commonSale.replace('{cfop}', cfop)} mt={0} />
          </Box>
        )}
        {lists.length > 0 && !has(TAX_REFORM_WARNING_CODES.PAIR_HAS_LISTS) && (
          <Box data-testid="cfop-reach-lists">
            <BlockNotice reason={texts.pairHasLists.replace('{lists}', lists.join(', '))} mt={0} />
          </Box>
        )}
      </Stack>
    );
  }

  return (
    <Stack as="section" gap={2} aria-label={texts.title} data-testid="cfop-reach">
      <Text fontSize="md" fontWeight="semibold" color="strongText">
        {texts.title}
      </Text>
      {body}
    </Stack>
  );
}

export function TieDetail({ warnings, texts }: { warnings: TaxReformWarning[]; texts: ModuleTaxReformChoice['tie'] }) {
  const tie = warnings.find((warning) => warning.code === TAX_REFORM_WARNING_CODES.TIE);
  if (!tie) return null;
  return (
    <Box data-testid="tie-detail">
      <BlockNotice
        title={texts.title}
        reason={texts.reason}
        items={(tie.rules ?? []).map((rule) => ({
          key: rule.uuid,
          text: texts.rule.replace('{cst}', rule.cst_code).replace('{classification}', rule.classification_code),
        }))}
        nextStep={texts.outcome}
        mt={0}
      />
    </Box>
  );
}
