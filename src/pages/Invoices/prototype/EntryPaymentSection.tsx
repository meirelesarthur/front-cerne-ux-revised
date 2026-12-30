// src/pages/Invoices/prototype/EntryPaymentSection.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7a, 03/12/2026; não portar enquanto a API não existir) — parcelas e rateio da nota de
// entrada (T-13, ESP-19 regra 8; ESP-30 regras 5 e 6): as parcelas e o rateio vêm herdados da ordem (ou das
// duplicatas do documento e dos padrões, sem ordem; sem duplicata, a parcela começa em branco — 04/12/2026,
// presunção 18) e podem ser revistos; a parte de estoque fica fora do rateio
// (entra no custo quando sair, ESP-34). O título a pagar que nasce daqui é a onda F7b: esta seção só prepara.
// 07/12/2026: a ficha da nota tem as abas Pagamento e Rateio; `part` escolhe o que a aba mostra (`payment` = o
// resumo e as parcelas; `apportionment` = o rateio). Sem `part`, os dois juntos, como antes.
// 29/12/2026 (front oficial): quando o documento soma IBS/CBS/IS no total, os dois totais a pagar aparecem; as parcelas
// podem fechar qualquer um deles, com o atalho "Usar o total com IBS/CBS/IS".
// -----------------------------------------------------------------------------

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { CostApportionment } from '@/components/ui/CostApportionment';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable } from '@/components/ui/SimpleTable';

import type { ApportionmentCategory, ApportionmentLine } from '@/utils/apportionmentRules';
import { type EntryInstallment, respreadInstallments } from '@/utils/entryInvoiceFinance';

import { apportionmentLinesToRows, type EntryCheck } from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import {
  listApportionmentCategories,
  listApportionmentCenters,
  managementQueryKey,
} from '@/pages/Fiscal/prototype/managementStructureService';
import type { EntryAuthor, EntryDraft } from '@/pages/Fiscal/prototype/receivedDocumentsService';

import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';

import { dateBr, fill, money } from '../../Fiscal/NfeEmitidas/prototype/nfeView';

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

const addDaysYmd = (ymd: string, days: number) => {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

export interface EntryPaymentSectionProps {
  check: EntryCheck;
  /** Total que o documento informa (com IBS/CBS/IS, quando soma). */
  documentTotal: number;
  draft: EntryDraft;
  farmUuid: string | null;
  editable: boolean;
  author: EntryAuthor;
  onChange: (patch: Partial<EntryDraft>) => void;
  text: ModuleReceivedDocuments;
  /** O que mostrar (abas da ficha, 07/12/2026): as parcelas, o rateio ou os dois (padrão). */
  part?: 'payment' | 'apportionment' | 'all';
}

export function EntryPaymentSection({ check, documentTotal, draft, farmUuid, editable, author, onChange, text, part = 'all' }: EntryPaymentSectionProps) {
  const showPayment = part !== 'apportionment';
  const showApportionment = part !== 'payment';
  const E = text.entry;
  const P = E.payment;
  const F = E.fields;
  const value = check.value;
  const apportioned = check.totals.apportioned;

  const categoriesQuery = useQuery({
    queryKey: [managementQueryKey.categoryOptions, 'expense'],
    queryFn: () => listApportionmentCategories('expense'),
    enabled: apportioned > 0,
    refetchOnWindowFocus: false,
  });
  const centersQuery = useQuery({
    queryKey: [managementQueryKey.centerOptions, farmUuid],
    queryFn: () => listApportionmentCenters(farmUuid as string),
    enabled: apportioned > 0 && !!farmUuid,
    refetchOnWindowFocus: false,
  });
  const categories = categoriesQuery.data ?? [];
  const centers = (centersQuery.data ?? []).map((center) => ({ uuid: center.uuid, name: center.name }));

  if (value <= 0) {
    return <Text color="fg.muted">{P.noFinancial}</Text>;
  }

  // ---- parcelas ----
  const installments = check.installments;
  const sum = round2(installments.reduce((acc, item) => acc + (Number(item.value) || 0), 0));
  const balanced = sum === round2(value);
  // Dois totais a pagar: sem fechar o total com os tributos (e com valor digitado), o aviso mostra os dois.
  const rtc = check.payable_rtc;
  const target = rtc ? rtc.with_rtc : value;
  const rtcNotice = !!rtc && sum > 0 && Math.abs(sum - rtc.with_rtc) > 0.01;
  const setInstallments = (list: EntryInstallment[]) =>
    onChange({ installments: list.map((item, index) => ({ ...item, seq: index + 1 })) });
  // Sem data na última parcela, a nova também começa sem data (04/12/2026, presunção 18: sem vencimento inventado).
  const lastDue = installments[installments.length - 1]?.due_date ?? '';

  // ---- rateio (a classificação e a conta vêm da categoria da estrutura gerencial) ----
  const lines: ApportionmentLine[] = check.apportionment.map((line) => {
    const category: ApportionmentCategory | null = line.category
      ? (categories.find((candidate) => candidate.uuid === line.category?.uuid) ?? line.category)
      : null;
    return { ...line, category };
  });

  return (
    <Stack gap={5}>
      <Flex gap={6} wrap="wrap" align="center">
        {showPayment && check.totals.stock > 0 && (
          <Flex align="center" gap={1}>
            <Text>{fill(P.stockPart, { value: money(check.totals.stock) })}</Text>
            <HintIcon label={P.stockPartHint} />
          </Flex>
        )}
        {apportioned > 0 && <Text>{fill(P.apportionedPart, { value: money(apportioned) })}</Text>}
      </Flex>

      {showPayment && (
      <Box id="entry-field-installments">
        <Flex align="center" gap={2} mb={2}>
          <Text fontWeight="semibold">{F.installments}</Text>
          <HintIcon label={P.inheritedHint} />
        </Flex>
        {rtc && (
          <Flex gap={6} wrap="wrap" align="center" mb={3} css={{ fontVariantNumeric: 'tabular-nums' }}>
            <Flex align="center" gap={1}>
              <Text fontWeight="medium">{`${P.payableWithRtc}: ${money(rtc.with_rtc)}`}</Text>
              <HintIcon label={fill(P.payableWithRtcHint, { value: money(documentTotal) })} />
            </Flex>
            <Text color="fg.muted">{`${P.payableWithoutRtc}: ${money(rtc.without_rtc)}`}</Text>
          </Flex>
        )}
        {rtc && rtcNotice && (
          <Box mb={3}>
            <BlockNotice
              mt={0}
              reason={fill(E.blocks.installments.sumRtc, {
                sum: money(sum),
                withRtc: money(rtc.with_rtc),
                withoutRtc: money(rtc.without_rtc),
              })}
              action={
                editable
                  ? { label: P.useWithRtc, onClick: () => setInstallments(respreadInstallments(installments, rtc.with_rtc)) }
                  : undefined
              }
            />
          </Box>
        )}
        {editable ? (
          <Stack gap={3}>
            {installments.map((installment, index) => (
              <Flex key={`inst-${index}`} gap={3} align="flex-end" wrap="wrap">
                <Box flex="1" minW="160px">
                  <Input
                    name={`installments.${index}.due_date`}
                    type="date"
                    label={`${F.dueDate} ${index + 1}`}
                    isRequired
                    value={installment.due_date ?? ''}
                    onChange={(event) =>
                      setInstallments(
                        installments.map((item, k) => (k === index ? { ...item, due_date: event.target.value } : item))
                      )
                    }
                  />
                </Box>
                <Box flex="1" minW="160px">
                  <MoneyInput
                    name={`installments.${index}.value`}
                    label={F.installmentValue}
                    isRequired
                    value={installment.value > 0 ? installment.value : null}
                    onValueChange={(next) =>
                      setInstallments(installments.map((item, k) => (k === index ? { ...item, value: next } : item)))
                    }
                  />
                </Box>
                {installments.length > 1 && (
                  <Button
                    title={P.removeInstallment}
                    variant="ghost_danger"
                    size="sm"
                    type="button"
                    onClick={() => setInstallments(installments.filter((_, k) => k !== index))}
                  />
                )}
              </Flex>
            ))}
            <Flex justify="space-between" align="center" gap={3} wrap="wrap">
              <Button
                title={P.addInstallment}
                variant="secondary"
                size="sm"
                type="button"
                onClick={() =>
                  setInstallments([
                    ...installments,
                    { seq: installments.length + 1, due_date: lastDue ? addDaysYmd(lastDue, 30) : '', value: round2(Math.max(0, target - sum)) },
                  ])
                }
              />
              <Text fontSize="sm" color={balanced ? 'fg.muted' : 'feedBack.errorMain'} css={{ fontVariantNumeric: 'tabular-nums' }}>
                {fill(P.installmentsBalance, { sum: money(sum), total: money(value) })}
              </Text>
            </Flex>
          </Stack>
        ) : (
          <SimpleTable
            ariaLabel={F.installments}
            columns={[
              { key: 'position', header: '#' },
              { key: 'due', header: F.dueDate },
              { key: 'value', header: F.installmentValue, align: 'right' },
            ]}
            rows={installments.map((item, index) => ({
              key: `i-${index}`,
              cells: { position: String(index + 1), due: dateBr(item.due_date), value: money(item.value) },
            }))}
          />
        )}
      </Box>
      )}

      {showApportionment && apportioned > 0 && (
        <Box id="entry-field-apportionment">
          {showPayment && (
            <Text fontWeight="semibold" mb={2}>
              {P.apportionmentTitle}
            </Text>
          )}
          <CostApportionment
            name="entry-apportionment"
            total={apportioned}
            lines={lines}
            onChange={(next) =>
              onChange({
                apportionment: apportionmentLinesToRows(next),
                apportionment_adjusted_by: { name: author.name, at: new Date().toISOString() },
              })
            }
            categories={categories}
            centers={centers}
            readOnly={!editable}
            loading={categoriesQuery.isLoading || centersQuery.isLoading}
            adjustedBy={draft.apportionment_adjusted_by}
          />
        </Box>
      )}
    </Stack>
  );
}
