// src/pages/Administrativo/OrdensCompra/prototype/OrderInstallmentsEditor.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, novidade do front oficial) — PARCELAS da Ordem, usadas na
// avulsa (com `summary`: compacto, o total a pagar no topo e a conferência no
// rodapé) e em "Editar parcelas" (diálogo):
//   - gerador: nº de parcelas, vencimento da 1ª e intervalo; pede confirmação
//     antes de substituir parcelas já preenchidas;
//   - cada parcela: vencimento, forma de pagamento (nasce com a do topo), % e
//     valor ligados (um calcula o outro);
//   - a soma tem de fechar com o total a pagar; o botão diz qual ajuste fecha a
//     diferença sem mexer no que a pessoa digitou;
//   - o total mudou: os valores acompanham os percentuais.
// Controlado (`rows`/`onChange`). Regras em `orderInstallments.ts` (com teste).
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useRef, useState } from 'react';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { DateInput } from '@/components/DateInput';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { IconButtonTable } from '@/components/IconButtonTable';
import { Badge } from '@/components/ui/Badge';
import { HintIcon } from '@/components/ui/HintIcon';
import { Icon } from '@/components/ui/Icon';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { columnsForm } from '@/constants/coluns-form';
import { requestQuotationPaymentMethodOptions } from '@/constants/RequestQuotations/options/request-quotation-payment-method-options';

import { fillTemplate } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';

import {
  applyPercents,
  completeInstallments,
  completeMode,
  DEFAULT_INTERVAL_DAYS,
  emptyInstallment,
  generateInstallments,
  hasFilledInstallments,
  type InstallmentGeneratorErrors,
  type InstallmentRow,
  installmentsDiff,
  MAX_INSTALLMENTS,
  MAX_INTERVAL_DAYS,
  percentFromValue,
  sumInstallments,
  validateInstallmentGenerator,
  valueFromPercent,
  withEqualPercents,
  withPercents,
} from './orderInstallments';

export interface OrderInstallmentsEditorProps {
  rows: InstallmentRow[];
  onChange: (rows: InstallmentRow[]) => void;
  /** Total a pagar; `null` = ainda não dá para calcular. */
  expectedTotal: number | null;
  /** O total está sendo recalculado: não gera com o valor anterior. */
  totalPending?: boolean;
  disabled?: boolean;
  /** Erros por campo (`installments.N.campo`). */
  errors?: Record<string, string>;
  /** Resumo do total a pagar (avulsa). Com ele, o editor fica compacto. */
  summary?: ReactNode;
  /** Por que o total ainda não está pronto (no balão do "Gerar parcelas"). */
  waitingHint?: string;
  /** A forma do topo da Ordem: padrão das parcelas novas. */
  defaultPaymentMethod?: number | null;
  /** Dentro de um diálogo: calendário e seletor abrem sem portal. */
  insideDialog?: boolean;
}

export function OrderInstallmentsEditor({
  rows,
  onChange,
  expectedTotal,
  totalPending = false,
  disabled,
  errors = {},
  summary,
  waitingHint,
  defaultPaymentMethod = null,
  insideDialog = false,
}: OrderInstallmentsEditorProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.orderFlow.installments;
  const methodOptions = requestQuotationPaymentMethodOptions.options(languageGB);
  const compact = summary !== undefined;
  const totalReady = expectedTotal !== null && !totalPending;
  const hasTotal = expectedTotal !== null && expectedTotal > 0;

  // Gerador: só da tela, não vai no envio.
  const [count, setCount] = useState<number | null>(null);
  const [firstDate, setFirstDate] = useState<string | null>(null);
  const [intervalDays, setIntervalDays] = useState<number | null>(DEFAULT_INTERVAL_DAYS);
  const [generatorErrors, setGeneratorErrors] = useState<InstallmentGeneratorErrors>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const clearErrors = (...keys: (keyof InstallmentGeneratorErrors)[]) =>
    setGeneratorErrors((current) => {
      const next = { ...current };
      keys.forEach((key) => delete next[key]);
      return next;
    });

  const update = (index: number, patch: Partial<InstallmentRow>) =>
    onChange(rows.map((row, current) => (current === index ? { ...row, ...patch } : row)));

  // % e valor ligados pelo último total conhecido; digitar numa linha não mexe nas outras.
  const changeValue = (index: number, value: number | null) =>
    update(index, hasTotal ? { value, percent: percentFromValue(expectedTotal, value) } : { value });
  const changePercent = (index: number, percent: number | null) =>
    update(index, {
      percent,
      ...(hasTotal && percent !== null ? { value: valueFromPercent(expectedTotal, percent) } : {}),
    });

  // O total a pagar mudou: os valores acompanham os percentuais; parcela sem percentual ganha o seu.
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const lastTotal = useRef<number | null>(null);
  useEffect(() => {
    if (!totalReady || expectedTotal === null) return;
    const previous = lastTotal.current;
    lastTotal.current = expectedTotal;
    const current = rowsRef.current;
    const next =
      previous !== null && previous !== expectedTotal && expectedTotal > 0
        ? applyPercents(current, expectedTotal)
        : current.map((row) =>
            row.percent == null && row.value !== null ? { ...row, percent: percentFromValue(expectedTotal, row.value) } : row
          );
    if (next.some((row, index) => row.value !== current[index].value || row.percent !== current[index].percent)) onChange(next);
    // Reage só à troca do total pronto (as parcelas vêm do ref).
  }, [expectedTotal, totalReady]);

  const generate = () =>
    onChange(
      withEqualPercents(
        generateInstallments(expectedTotal ?? 0, Number(count), firstDate as string, Number(intervalDays), defaultPaymentMethod)
      )
    );

  function handleGenerate() {
    if (!totalReady) return;
    const found = validateInstallmentGenerator({ count, firstDate, intervalDays, total: expectedTotal ?? 0 }, text.validation);
    setGeneratorErrors(found);
    if (Object.keys(found).length > 0) return;
    if (hasFilledInstallments(rows)) setConfirmOpen(true);
    else generate();
  }

  // `besideFields`: ao lado de campos com rótulo, desce para alinhar com eles.
  const removeButton = (index: number, besideFields = false) => (
    <IconButtonTable
      aria-label={text.remove}
      mensegerTooltip={text.remove}
      size="sm"
      color="fg.error"
      variant="ghost"
      mt={besideFields ? 7 : 0}
      disabled={disabled}
      onClick={() => onChange(rows.filter((_, current) => current !== index))}
    >
      <Icon name="delete" size="sm" />
    </IconButtonTable>
  );

  const frame = {
    bg: compact ? undefined : 'bg.muted',
    borderWidth: '1px',
    borderColor: 'semanticNeutral.200',
    borderRadius: 'lg',
    p: 4,
  } as const;

  // Sem valor a pagar (ex.: só bonificação) não há parcelas. No diálogo, as que existirem aparecem para remover.
  if (expectedTotal === 0) {
    const removable = hasFilledInstallments(rows) && !compact;
    return (
      <Box {...frame}>
        {compact && <Box mb={3}>{summary}</Box>}
        <Text fontSize="sm" color="fg.muted" role="status">
          {removable ? `${text.noPayable} ${text.noPayableRemove}` : text.noPayable}
        </Text>
        {removable && (
          <Flex direction="column" gap={2} mt={4}>
            {rows.map((row, index) => (
              <Flex key={`installment-${index}`} gap={3} align="center">
                <Text fontSize="sm" flex="1">
                  {`${fillTemplate(text.numbered, { n: index + 1 })}${row.value ? ` · ${formatCurrencyBRL(row.value)}` : ''}`}
                </Text>
                {removeButton(index)}
              </Flex>
            ))}
          </Flex>
        )}
      </Box>
    );
  }

  // A conferência só faz sentido com parcela com valor.
  const hasValued = rows.some((row) => (row.value ?? 0) > 0);
  const diff = expectedTotal === null ? 0 : installmentsDiff(rows, expectedTotal);
  const diffPercent = percentFromValue(expectedTotal, Math.abs(diff));
  const diffText = fillTemplate(diff > 0 ? text.complete.missing : text.complete.over, {
    value: formatCurrencyBRL(Math.abs(diff)),
    percent:
      diffPercent === null
        ? ''
        : ` (${diffPercent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)`,
  });

  // O botão diz o que vai fazer antes do clique e só mexe no necessário.
  const mode = expectedTotal === null || !hasValued || !totalReady ? null : completeMode(rows, expectedTotal);
  const complete =
    mode === null
      ? null
      : {
          blank: { title: text.complete.blank, hint: text.complete.blankHint },
          last: { title: diff > 0 ? text.complete.addLast : text.complete.takeLast, hint: text.complete.lastHint },
          all: {
            title: fillTemplate(text.redistribute, { total: formatCurrencyBRL(expectedTotal ?? 0) }),
            hint: text.redistributeHint,
          },
        }[mode];
  const completeButton = complete && (
    <Flex align="center" gap={1}>
      <Button
        type="button"
        title={complete.title}
        action="none"
        variant="outline"
        size="sm"
        onClick={() => onChange(withPercents(completeInstallments(rows, expectedTotal ?? 0), expectedTotal))}
        disabled={disabled}
      />
      <HintIcon label={complete.hint} size={14} />
    </Flex>
  );

  const generateButton = (
    <Button
      type="button"
      title={text.generate}
      variant="outline"
      size="sm"
      mb={compact ? 1 : 0}
      onClick={handleGenerate}
      disabled={disabled || !totalReady}
      tooltip={totalReady ? undefined : waitingHint ?? text.waitingTotal}
    />
  );

  return (
    <Box {...frame} data-testid="order-installments-editor">
      <Flex justify="space-between" align="center" wrap="wrap" gap={3} mb={4}>
        <Flex align="center" gap={1}>
          <Text fontWeight="semibold" color="strongText">
            {text.title}
          </Text>
          <HintIcon label={text.hint} size={14} />
        </Flex>
        {compact
          ? summary
          : hasValued &&
            expectedTotal !== null && (
              <Flex align="center" gap={2} wrap="wrap">
                <Text fontSize="sm" color="fg.muted">
                  {text.total}
                </Text>
                <Badge
                  label={`${formatCurrencyBRL(sumInstallments(rows))} / ${formatCurrencyBRL(expectedTotal)}`}
                  variant={diff === 0 ? 'success' : 'warning'}
                />
                {diff !== 0 && <HintIcon label={text.sumHint} size={14} />}
              </Flex>
            )}
      </Flex>

      <Box pb={4} mb={4} borderBottomWidth="1px" borderBottomColor="semanticNeutral.200">
        <SimpleGrid columns={compact ? { base: 1, md: 2, xl: 4 } : columnsForm.threeColumns} gap={4} alignItems="end">
          <MaskedInput
            kind="integer"
            name="installments_generator_count"
            label={text.count}
            min={1}
            max={MAX_INSTALLMENTS}
            value={count}
            onValueChange={(value) => {
              setCount(value);
              clearErrors('count', 'total');
            }}
            error={generatorErrors.count}
            disabled={disabled}
          />
          <DateInput
            label={text.firstDueDate}
            value={firstDate}
            onChange={(value) => {
              setFirstDate(value);
              clearErrors('firstDate');
            }}
            error={generatorErrors.firstDate}
            disabled={disabled}
            disablePortal={insideDialog}
          />
          <MaskedInput
            kind="integer"
            name="installments_generator_interval"
            label={text.interval}
            min={1}
            max={MAX_INTERVAL_DAYS}
            value={intervalDays}
            onValueChange={(value) => {
              setIntervalDays(value);
              clearErrors('intervalDays');
            }}
            error={generatorErrors.intervalDays}
            disabled={disabled}
          />
          {compact && <Box>{generateButton}</Box>}
        </SimpleGrid>
        {generatorErrors.total && (
          <Text fontSize="sm" color="fg.error" mt={2}>
            {generatorErrors.total}
          </Text>
        )}
        {!compact && <Box mt={4}>{generateButton}</Box>}
      </Box>

      {rows.length === 0 ? (
        <Text fontSize="sm" color="fg.muted" py={2} mb={4}>
          {text.empty}
        </Text>
      ) : (
        <Flex direction="column" gap={4} mb={4}>
          {rows.map((row, index) => (
            <Flex key={`installment-${index}`} gap={3} align="flex-start" wrap="wrap">
              <Box flex="1" minW="200px">
                <DateInput
                  label={`${fillTemplate(text.numbered, { n: index + 1 })} · ${text.dueDate}`}
                  value={row.due_date}
                  onChange={(value) => update(index, { due_date: value })}
                  disabled={disabled}
                  error={errors[`installments.${index}.due_date`]}
                  disablePortal={insideDialog}
                />
              </Box>
              <Box w={{ base: 'full', sm: '200px' }}>
                <Select
                  name={`installments.${index}.payment_method`}
                  label={text.paymentMethod}
                  options={methodOptions}
                  value={methodOptions.find((option) => option.value === row.payment_method) ?? null}
                  onChange={(option) => update(index, { payment_method: option?.value ?? null })}
                  isDisabled={disabled}
                  disablePortal={insideDialog}
                />
              </Box>
              <Box w={{ base: 'full', sm: '120px' }}>
                <MaskedInput
                  kind="percent"
                  name={`installments.${index}.percent`}
                  label={text.percent}
                  max={100}
                  value={row.percent ?? null}
                  onValueChange={(percent) => changePercent(index, percent)}
                  disabled={disabled}
                />
              </Box>
              <Box w={{ base: 'full', sm: '200px' }}>
                <MaskedInput
                  kind="currency"
                  name={`installments.${index}.value`}
                  label={text.value}
                  value={row.value}
                  onValueChange={(value) => changeValue(index, value)}
                  isRequired
                  disabled={disabled}
                  error={errors[`installments.${index}.value`]}
                />
              </Box>
              {removeButton(index, true)}
            </Flex>
          ))}
        </Flex>
      )}

      <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
        <Button
          type="button"
          title={text.add}
          variant="outline"
          size="sm"
          onClick={() => onChange([...rows, emptyInstallment(defaultPaymentMethod)])}
          disabled={disabled}
        />
        {hasValued && expectedTotal !== null && (
          <Flex align="center" gap={3} wrap="wrap" justify="flex-end">
            {diff === 0 ? (
              <Flex align="center" gap={1} color="green.600" role="status">
                <Icon name="check" size="sm" />
                <Text fontSize="sm">{text.matches}</Text>
              </Flex>
            ) : (
              <Text fontSize="sm" color="orange.600" role="status">
                {diffText}
              </Text>
            )}
            {completeButton}
          </Flex>
        )}
      </Flex>

      <DeleteConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          generate();
        }}
        title={text.regenerateTitle}
        description={text.regenerateDescription}
        warningText=""
        hideQuestionMark
        tone="warning"
        confirmButtonText={text.generate}
      />
    </Box>
  );
}

export default OrderInstallmentsEditor;
