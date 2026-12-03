// src/components/ui/CostApportionment.tsx
// C-18 — Rateio (ESP-01 e ESP-30; onda F2 da fila fiscal, 02/12/2026). Classifica um valor por categoria
// financeira e centro de custo do mesmo jeito em todas as telas (Ordem e Cotação na aprovação, Contas a Pagar,
// Contas a Receber, Adiantamento, Mov. Caixa / Bancário; nota de entrada e NF-e nas ondas F7 e F6). Linhas com
// categoria, centro, valor e percentual, em que um calcula o outro (regra 1); nasce preenchido pelos padrões,
// com a origem de cada linha (C-01); total e diferença sempre à vista; "Custeio / Investimento" e a conta
// contábil vêm da categoria, em leitura (regras 4 e 9; D-19, D-21); os centros ligados à categoria aparecem
// primeiro (regra 4); o erro aponta a linha e a diferença e nada é ajustado em silêncio (regras 2 e 10).
// Quem só consulta vê a mesma peça em leitura (regra 7). Portável; as regras são `utils/apportionmentRules.ts`,
// as mesmas do simulador.
//
// Estados: edição, leitura, erro (linha destacada + mensagem), desabilitado, carregando.

import { Box, Flex, Skeleton, Stack, Text } from '@chakra-ui/react';

import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';

import { useLanguage } from '@/hooks/useLanguage';

import {
  type ApportionmentCategory,
  type ApportionmentCenter,
  type ApportionmentCheck,
  type ApportionmentLine,
  apportionmentProblem,
  centersForCategory,
  checkApportionment,
  nextLine,
  withPercent,
  withValue,
} from '@/utils/apportionmentRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { RemainingBalance } from './RemainingBalance';
import { RepeaterList } from './RepeaterList';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from './SimpleTable';
import { ValueOrigin } from './ValueOrigin';

export interface CostApportionmentProps {
  /** Total do documento: o rateio fecha 100% e este valor. */
  total: number;
  lines: ApportionmentLine[];
  onChange?: (lines: ApportionmentLine[]) => void;
  /** Categorias analíticas ativas, com classificação, conta e centros ligados. */
  categories: ApportionmentCategory[];
  /** Centros analíticos ativos do documento (da fazenda). */
  centers: ApportionmentCenter[];
  /** Leitura: quem só consulta, ou quem não pode ajustar nesta etapa (ESP-30, regra 7). */
  readOnly?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /** Quem ajustou e quando: dica da origem "Ajustado". */
  adjustedBy?: { name: string; at: string } | null;
  /** Prefixo dos nomes dos campos (mais de uma peça na mesma tela). */
  name?: string;
  /** Recusa vinda do servidor (a mesma frase da peça). */
  error?: string;
  /** Esconde o resumo do total (quando a tela já mostra o total ao lado). */
  hideTotal?: boolean;
}

const percentText = (value: number) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

/** A conferência e a frase da recusa (para a tela bloquear "Salvar" com a mesma mensagem da peça). */
export function useApportionmentCheck(lines: ApportionmentLine[], total: number): { check: ApportionmentCheck; message: string | null } {
  const { languageGB } = useLanguage();
  const check = checkApportionment(lines, total);
  return { check, message: apportionmentProblem(check, languageGB.fiscalKit.apportionment.errors) };
}

export function CostApportionment({
  total,
  lines,
  onChange,
  categories,
  centers,
  readOnly = false,
  disabled = false,
  loading = false,
  adjustedBy,
  name = 'apportionment',
  error,
  hideTotal = false,
}: CostApportionmentProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.apportionment;
  const { check, message } = useApportionmentCheck(lines, total);
  // Rateio ainda intocado (nenhuma categoria nem centro): só o saldo fica à vista, sem a recusa.
  const pristine = lines.every((line) => !line.category && !line.cost_center);
  const shownError = error ?? (pristine ? null : message);

  if (loading) {
    return (
      <Stack gap={3}>
        <Skeleton height="38px" borderRadius="md" />
        <Skeleton height="38px" borderRadius="md" />
        <Skeleton height="20px" width="240px" />
      </Stack>
    );
  }

  const origin = (line: ApportionmentLine) =>
    line.origin ? (
      <ValueOrigin
        origin={line.origin}
        changedBy={line.origin === 'adjusted' && adjustedBy ? { name: adjustedBy.name, at: adjustedBy.at } : null}
      />
    ) : (
      <Text as="span" color="fg.muted">
        —
      </Text>
    );

  const accountText = (category: ApportionmentCategory | null) =>
    !category ? '—' : category.account ? `${category.account.code} · ${category.account.name}` : text.noAccount;

  const classificationText = (category: ApportionmentCategory | null) =>
    category?.classification ? text.classifications[category.classification] : '—';

  if (readOnly) {
    const columns: SimpleTableColumn[] = [
      { key: 'category', header: text.category, minWidth: '180px' },
      { key: 'center', header: text.costCenter, minWidth: '160px' },
      { key: 'account', header: text.account, minWidth: '180px' },
      { key: 'percent', header: text.percent, align: 'right' },
      { key: 'value', header: text.value, align: 'right' },
      { key: 'origin', header: text.origin },
    ];
    const rows: SimpleTableRow[] = lines.map((line, index) => ({
      key: `${name}-${index}`,
      cells: {
        category: (
          <Box>
            <Text fontWeight="medium">{line.category?.name ?? '—'}</Text>
            {line.category?.classification && (
              <Text fontSize="sm" color="fg.muted">
                {classificationText(line.category)}
              </Text>
            )}
          </Box>
        ),
        center: line.cost_center?.name ?? '—',
        account: (
          <Text color={line.category?.account ? undefined : 'fg.muted'} fontSize="sm">
            {accountText(line.category)}
          </Text>
        ),
        percent: percentText(line.percent),
        value: formatCurrencyBRL(line.value),
        origin: origin(line),
      },
    }));
    if (lines.length > 0) {
      rows.push({
        key: `${name}-total`,
        kind: 'total',
        cells: {
          category: text.total.replace('{value}', formatCurrencyBRL(total)),
          percent: percentText(check.percent),
          value: formatCurrencyBRL(check.value),
        },
      });
    }
    return lines.length ? (
      <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} />
    ) : (
      <Text fontSize="sm" color="fg.muted">
        {text.empty}
      </Text>
    );
  }

  const categoryOptions = categories.map((c) => ({ label: c.name, value: c.uuid }));
  const set = (next: ApportionmentLine[]) => onChange?.(next);
  const patch = (index: number, update: (line: ApportionmentLine) => ApportionmentLine) =>
    set(lines.map((line, i) => (i === index ? { ...update(line), origin: 'adjusted' } : line)));

  return (
    <Stack gap={3} data-testid="cost-apportionment">
      <RepeaterList
        count={lines.length}
        rowKey={(index) => `${name}-${index}`}
        onAdd={() => set([...lines, nextLine(lines, total)])}
        onRemove={(index) => set(lines.filter((_, i) => i !== index))}
        addLabel={text.addRow}
        removeLabel={text.removeRow}
        emptyText={text.empty}
        disabled={disabled}
        align="start"
        renderRow={(index) => {
          const line = lines[index];
          const { linked, others } = centersForCategory(centers, line.category);
          const centerOptions = [
            ...linked.map((c) => ({ label: `${c.name} ${text.linkedCenter}`, value: c.uuid })),
            ...others.map((c) => ({ label: c.name, value: c.uuid })),
          ];
          const rowError = !pristine && check.rowIndex === index;
          return (
            <Box
              borderLeftWidth="3px"
              borderLeftColor={rowError ? 'feedBack.errorMain' : 'transparent'}
              pl={rowError ? 3 : 0}
              data-row-error={rowError || undefined}
            >
              {/* Rodada final fiscal (03/12/2026): as quatro colunas dividem a largura da própria peça na mesma
                  proporção de antes (2 : 2 : 1,2 : 0,9) e quebram de linha quando o espaço não comporta o mínimo de
                  cada campo. Antes era uma grade de quatro colunas a partir de 768 px de janela, que espremia os
                  campos com os dois menus abertos e cortava o percentual em cartões estreitos. */}
              <Flex wrap="wrap" gap={4} w="full">
                <Box flex="2 1 0" minW="10rem">
                  <Select
                    name={`${name}_category_${index}`}
                    label={text.category}
                    options={categoryOptions}
                    value={categoryOptions.find((o) => o.value === line.category?.uuid) ?? null}
                    onChange={(option) =>
                      patch(index, (current) => ({ ...current, category: categories.find((c) => c.uuid === option?.value) ?? null }))
                    }
                    isRequired
                    isDisabled={disabled}
                  />
                </Box>
                <Box flex="2 1 0" minW="10rem">
                  <Select
                    name={`${name}_center_${index}`}
                    label={text.costCenter}
                    tooltip={text.centerHint}
                    options={centerOptions}
                    value={centerOptions.find((o) => o.value === line.cost_center?.uuid) ?? null}
                    onChange={(option) =>
                      patch(index, (current) => ({ ...current, cost_center: centers.find((c) => c.uuid === option?.value) ?? null }))
                    }
                    isRequired
                    isDisabled={disabled}
                  />
                </Box>
                <Box flex="1.2 1 0" minW="9rem">
                  <MaskedInput
                    kind="currency"
                    name={`${name}_value_${index}`}
                    label={text.value}
                    value={line.value || null}
                    onValueChange={(value) => patch(index, (current) => withValue(current, total, value ?? 0))}
                    min={0}
                    disabled={disabled}
                  />
                </Box>
                <Box flex="0.9 1 0" minW="7rem">
                  <MaskedInput
                    kind="percent"
                    name={`${name}_percent_${index}`}
                    label={text.percent}
                    value={line.percent || null}
                    onValueChange={(value) => patch(index, (current) => withPercent(current, total, value ?? 0))}
                    min={0}
                    max={100}
                    disabled={disabled}
                  />
                </Box>
              </Flex>
              <Flex mt={2} gap={4} wrap="wrap" align="center" fontSize="sm" color="fg.muted">
                <Text>
                  {text.classification}: <Text as="span" color="strongText">{classificationText(line.category)}</Text>
                </Text>
                <Text>
                  {text.account}:{' '}
                  <Text as="span" color={line.category && !line.category.account ? 'feedBack.warnMain' : 'strongText'}>
                    {accountText(line.category)}
                  </Text>
                </Text>
                <Flex align="center" gap={2}>
                  <Text>{text.origin}:</Text>
                  {origin(line)}
                </Flex>
              </Flex>
            </Box>
          );
        }}
      />
      {!hideTotal && (
        <Flex align="center" gap={4} wrap="wrap">
          <RemainingBalance
            total={total}
            allocated={check.value}
            format={formatCurrencyBRL}
            labels={text.balance}
          />
          <Text fontSize="sm" color="fg.muted">
            {percentText(check.percent)}
          </Text>
        </Flex>
      )}
      {shownError && (
        <Text fontSize="sm" color="fg.error" role="alert">
          {shownError}
        </Text>
      )}
    </Stack>
  );
}

export default CostApportionment;
