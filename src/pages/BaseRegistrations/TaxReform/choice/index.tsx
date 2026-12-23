// src/pages/BaseRegistrations/TaxReform/choice/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Regras de escolha (OBFI5110, a "tela 5110"; porte do front oficial, ajustes fiscais
// 18-21/12/2026). Rota /cadastros-base/tabelas-da-reforma/regras-de-escolha (`tax-reform_view`; `tax-reform_edit`
// libera gravar), item `cad-ref-esc`. Abre pelo menu (sem par: escolhe o CST e a classe) e pela ação da CST x Classe
// Tributária (`?cst=000&classe=000001`, o par já escolhido). Blocos do ERP, cada um numa seção (`FormSection`):
//   - "Parâmetros CST × classe (CFOP / Operação)" com a nota "Cada linha vale para um CFOP ou para uma Operação, como
//     no ERP.", coluna e filtro Operação; ao incluir, "Informar: Por CFOP | Por Operação" (rádio) mostra só o campo
//     escolhido (decisão do dono de 20/12);
//   - "Operações com regra própria" (só leitura);
//   - Grupos de classificação fiscal do produto e Classificação do destinatário (sem coluna Papel nem filtro por papel,
//     decisão do dono de 21/12);
//   - NCM (filtro e paginação do servidor).
// As Operações do seletor e do filtro vêm do cadastro de Operações do protótipo fiscal (ativas, entrada e saída).
// Versão do ux-revised sem o painel "Alcance desta regra por CFOP" e sem o detalhe do empate na confirmação: os avisos
// do servidor (venda comum, empate, lista do par) continuam aparecendo na confirmação.
// -----------------------------------------------------------------------------

import { useMemo } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { HintIcon } from '@/components/ui/HintIcon';

import { queryKey } from '@/constants/query-key';

import { listOperationOptions } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { isCopyNotReadyError } from '../shared/taxReformErrors';
import { taxReformPath } from '../shared/taxReformRoutes';
import { useTaxReformList } from '../shared/useTaxReform';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { buildChoiceConfigs, type ChoicePair, choiceParams, toOptions } from './choiceConfigs';
import { OperationRulesBlock } from './OperationRulesBlock';
import { PairPicker } from './PairPicker';
import { useTaxReformChoice } from './useTaxReformChoice';

function ChoiceBlocks({ pair }: { pair: ChoicePair }) {
  const { languageGB, canEdit } = useTaxReformContext();
  const t = languageGB.taxReform.choice;
  const choice = useTaxReformChoice(pair);
  // As listas de grupo e de destinatário da empresa só servem de opção de formulário: quem só consulta não as pede.
  const groups = useTaxReformList('product-groups', { per_page: 100, order: 'code' }, canEdit);
  const recipients = useTaxReformList('recipients', { per_page: 100, order: 'code' }, canEdit);
  // Decisão "A" (19/12/2026): Operações ativas da empresa (entrada e saída) — opção do formulário e do filtro.
  const operations = useQuery({
    queryKey: [queryKey.taxReform.options, 'cfop-rules-operations'],
    queryFn: () => listOperationOptions(),
    refetchOnWindowFocus: false,
  });
  const operationOptions = useMemo(
    () => (operations.data ?? []).map((operation) => ({ value: operation.uuid, label: operation.name })),
    [operations.data]
  );

  const options = useMemo(
    () => ({
      groups: toOptions(groups.data?.items ?? []),
      recipients: toOptions(recipients.data?.items ?? []),
      operations: operationOptions,
    }),
    [groups.data, recipients.data, operationOptions]
  );
  const configs = useMemo(() => buildChoiceConfigs(t, pair, options), [t, pair, options]);
  const fixed = useMemo(() => choiceParams(pair), [pair]);

  const cst = choice.data?.pair.cst;
  const classification = choice.data?.pair.classification;
  const pairTitle = t.pair.heading.replace('{cst}', pair.cst).replace('{classification}', pair.classification);
  const pairNames = [cst?.description, classification?.name].filter(Boolean).join(' · ');

  if (isCopyNotReadyError(choice.error)) {
    return (
      <Box data-testid="choice-copy-not-ready">
        <BlockNotice reason={languageGB.taxReform.common.copy.pendingTitle} nextStep={languageGB.taxReform.common.copy.pendingReason} mt={0} />
      </Box>
    );
  }

  return (
    <Stack gap={8} data-testid="choice-blocks">
      <Stack gap={1} data-testid="choice-pair">
        {/* 22/12/2026 (varredura de interface): a ordem de escolha é dica no título (alta fidelidade), não parágrafo. */}
        <Flex align="center" gap={2}>
          <Text fontSize="xl" fontWeight="semibold" color="strongText">
            {pairTitle}
          </Text>
          <HintIcon label={t.order} />
        </Flex>
        {pairNames && (
          <Text fontSize="md" color="fg.muted" data-testid="choice-pair-names">
            {pairNames}
          </Text>
        )}
      </Stack>

      <TaxReformListPanel
        config={configs.cfop}
        heading={t.blocks.cfop.title}
        note={t.blocks.cfop.note}
        fixedParams={fixed}
        extraFilters={[
          { name: 'cfop', label: t.blocks.cfop.fields.cfop, maxLength: 4 },
          {
            name: 'operation_uuid',
            label: t.blocks.cfop.fields.operation,
            options: [{ value: '', label: t.blocks.cfop.operationFilterAll }, ...operationOptions],
          },
        ]}
        testId="tax-reform-choice-cfop"
      />

      <OperationRulesBlock
        rules={choice.data?.operationRules}
        isLoading={choice.isLoading}
        isError={choice.isError}
        onRetry={() => choice.refetch()}
        texts={t.blocks.operations}
      />

      <TaxReformListPanel
        config={configs.groups}
        heading={t.blocks.groups.title}
        note={t.blocks.groups.note}
        fixedParams={fixed}
        pageSize={10}
        testId="tax-reform-choice-groups"
      />

      <TaxReformListPanel
        config={configs.recipients}
        heading={t.blocks.recipients.title}
        note={t.blocks.recipients.note}
        fixedParams={fixed}
        pageSize={10}
        testId="tax-reform-choice-recipients"
      />

      <TaxReformListPanel
        config={configs.ncm}
        heading={t.blocks.ncm.title}
        note={t.blocks.ncm.note}
        fixedParams={fixed}
        extraFilters={[
          { name: 'ncm', label: t.blocks.ncm.filters.ncm, maxLength: 8 },
          {
            name: 'requires_group',
            label: t.blocks.ncm.filters.requiresGroup,
            options: [
              { value: '', label: `${t.blocks.ncm.filters.requiresGroup} ${t.blocks.ncm.filters.all}` },
              { value: '1', label: `${t.blocks.ncm.filters.requiresGroup} ${t.blocks.ncm.filters.yes}` },
              { value: '0', label: `${t.blocks.ncm.filters.requiresGroup} ${t.blocks.ncm.filters.no}` },
            ],
          },
        ]}
        testId="tax-reform-choice-ncm"
      />
    </Stack>
  );
}

export default function TaxReformChoice() {
  const { languageGB } = useTaxReformContext();
  const navigate = useNavigate();
  const t = languageGB.taxReform.choice;
  const [search, setSearch] = useSearchParams();

  const cst = search.get('cst') ?? '';
  const classification = search.get('classe') ?? '';
  const pair: ChoicePair | null = cst && classification ? { cst, classification } : null;

  function changePair(nextCst: string, nextClassification: string) {
    const next = new URLSearchParams();
    if (nextCst) next.set('cst', nextCst);
    if (nextClassification) next.set('classe', nextClassification);
    setSearch(next, { replace: true });
  }

  return (
    <TaxReformScreenFrame
      title={t.title}
      subtitle={t.subtitle}
      hint={t.empty.reason}
      headerActions={
        <Button
          title={t.openRules}
          variant="outline"
          iconName="external-link"
          type="button"
          onClick={() => navigate(taxReformPath('rules'))}
          data-testid="choice-open-rules"
        />
      }
    >
      <Stack gap={8}>
        <PairPicker cst={cst} classification={classification} onChange={changePair} texts={t.picker} />
        {pair ? (
          <ChoiceBlocks key={`${pair.cst}/${pair.classification}`} pair={pair} />
        ) : (
          <Box data-testid="choice-empty">
            <Text fontSize="sm" color="fg.muted">
              {t.empty.title}
            </Text>
          </Box>
        )}
      </Stack>
    </TaxReformScreenFrame>
  );
}
