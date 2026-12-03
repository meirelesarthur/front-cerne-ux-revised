// src/pages/Administrativo/OrdensCompra/prototype/GenerateFinancialDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F7b, 03/12/2026; não portar enquanto a API não existir) — "GERAR FINANCEIRO" da Ordem
// recebida sem nota (ESP-25, regras 5 e 6, aceites 3 e 4; o serviço concluído pela conferência física).
//   - confirmação com fornecedor, fazenda e valor (o recebido das linhas que geram financeiro) em leitura;
//   - parcelas herdadas da ordem (na mesma proporção; sem elas, uma em 30 dias), revisáveis;
//   - rateio C-18 herdado das linhas da ordem (origem "Do documento"), revisável (origem "Ajustado", com quem e
//     quando no histórico do título); a parte dos itens de estoque fica fora do rateio (ESP-34);
//   - a regra pura `payableFromPurchase` confere antes de enviar, com a mesma frase do simulador (um título só; com
//     nota, o título nasce da nota; parcelas e rateio fecham o valor). Bloqueio pela peça C-16 (`BlockNotice`).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { CostApportionment } from '@/components/ui/CostApportionment';
import { HintIcon } from '@/components/ui/HintIcon';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import type { ApportionmentCategory, ApportionmentLine } from '@/utils/apportionmentRules';
import { round2 } from '@/utils/apportionmentRules';
import type { EntryInstallment } from '@/utils/entryInvoiceFinance';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  payableApportionedPart,
  type PayableDraft,
  payableFromPurchase,
  type PayableKey,
  type PayableOrderBase,
  type PayableProblem,
  payableProblemText,
} from '@/utils/payableFromPurchase';

import { generateOrderPayable, payablesQueryKey } from '@/pages/Financeiro/ContasAPagar/prototype/payablesService';
import { fill, money, useNfeAuthor } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';
import {
  listApportionmentCategories,
  listApportionmentCenters,
  managementQueryKey,
} from '@/pages/Fiscal/prototype/managementStructureService';

import { type PurchaseOrderEntity, purchaseOrderEntityQueryKey } from './purchaseOrderEntity';

const addDaysYmd = (ymd: string, days: number) => {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

const sameInstallments = (a: readonly EntryInstallment[], b: readonly EntryInstallment[]) =>
  a.length === b.length && a.every((item, index) => item.due_date === b[index].due_date && round2(item.value) === round2(b[index].value));

export interface GenerateFinancialDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: PurchaseOrderEntity;
  /** O que a ordem já sabe (`orderPayableBase`): valor recebido, parte de estoque, parcelas e rateio herdados. */
  base: PayableOrderBase;
  /** Depois de gerar: o código do título (para o aviso). */
  onDone: (code: string) => void | Promise<void>;
}

export function GenerateFinancialDialog({ isOpen, onClose, order, base, onDone }: GenerateFinancialDialogProps) {
  const { languageGB } = useLanguage();
  const queryClient = useQueryClient();
  const author = useNfeAuthor();
  const text = languageGB.payables;
  const G = text.generate;
  const apportioned = payableApportionedPart(base.value, base.stock);

  const [installments, setInstallmentsState] = useState<EntryInstallment[]>(base.installments);
  const [lines, setLines] = useState<ApportionmentLine[]>(base.apportionment);
  const [adjustedAt, setAdjustedAt] = useState<string | null>(null);
  const [problem, setProblem] = useState<PayableProblem | null>(null);
  const [busy, setBusy] = useState(false);

  // Cada abertura começa do que a ordem sabe.
  useEffect(() => {
    if (!isOpen) return;
    setInstallmentsState(base.installments);
    setLines(base.apportionment);
    setAdjustedAt(null);
    setProblem(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const categoriesQuery = useQuery({
    queryKey: [managementQueryKey.categoryOptions, 'expense'],
    queryFn: () => listApportionmentCategories('expense'),
    enabled: isOpen && apportioned > 0,
    refetchOnWindowFocus: false,
  });
  const centersQuery = useQuery({
    queryKey: [managementQueryKey.centerOptions, order.farm.uuid],
    queryFn: () => listApportionmentCenters(order.farm.uuid),
    enabled: isOpen && apportioned > 0,
    refetchOnWindowFocus: false,
  });
  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const centers = (centersQuery.data ?? []).map((center) => ({ uuid: center.uuid, name: center.name }));

  // A classificação e a conta contábil vêm da categoria da estrutura gerencial.
  const shownLines: ApportionmentLine[] = useMemo(
    () =>
      lines.map((line) => {
        const category: ApportionmentCategory | null = line.category
          ? (categories.find((candidate) => candidate.uuid === line.category?.uuid) ?? line.category)
          : null;
        return { ...line, category };
      }),
    [lines, categories]
  );

  const value = base.value;
  const sum = round2(installments.reduce((acc, item) => acc + (Number(item.value) || 0), 0));
  const balanced = sum === round2(value);
  const lastDue = installments[installments.length - 1]?.due_date || base.installments[0]?.due_date || '';
  const setInstallments = (list: EntryInstallment[]) => {
    setProblem(null);
    setInstallmentsState(list.map((item, index) => ({ ...item, seq: index + 1 })));
  };

  const problemTexts = { ...text.problems, apportionment: languageGB.fiscalKit.apportionment.errors };
  const existing: PayableKey[] = (order.payables ?? []).map((item) => ({
    origin: item.origin,
    document_uuid: null,
    order_uuid: order.uuid,
  }));
  const draft: PayableDraft = {
    origin: 'order',
    order: { uuid: order.uuid, code: order.code, status: order.status, invoices: order.invoices.length },
    provider_uuid: order.provider.uuid,
    value,
    stock: base.stock,
    installments,
    apportionment: shownLines,
  };

  const nextStep = (current: PayableProblem): string | undefined => {
    switch (current.kind) {
      case 'orderHasPayable':
      case 'orderHasInvoice':
        return text.next.duplicate;
      case 'orderNotDone':
        return text.next.order;
      case 'provider':
        return text.next.provider;
      case 'installments':
        return text.next.installments;
      case 'apportionment':
        return text.next.apportionment;
      default:
        return undefined;
    }
  };

  const adjusted = !sameInstallments(installments, base.installments) || lines.some((line) => line.origin === 'adjusted');

  const confirm = async () => {
    const found = payableFromPurchase(draft, existing);
    setProblem(found);
    if (found) return;
    setBusy(true);
    try {
      const created = await generateOrderPayable(order.uuid, {
        installments: installments.map((item, index) => ({ seq: index + 1, due_date: item.due_date, value: round2(item.value) })),
        apportionment: shownLines
          .filter((line) => line.category && line.cost_center)
          .map((line) => ({
            category_uuid: line.category?.uuid ?? '',
            cost_center_uuid: line.cost_center?.uuid ?? '',
            value: round2(line.value),
            percent: round2(line.percent),
            origin: line.origin === 'adjusted' ? 'adjusted' : 'document',
          })),
        adjusted,
        author: { name: author.name },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
        queryClient.invalidateQueries({ queryKey: [payablesQueryKey.list] }),
      ]);
      toaster.success({ title: fill(G.created, { code: created.code }) });
      await onDone(created.code);
      onClose();
    } catch (error) {
      toaster.error({ title: G.title, description: extractApiErrorMessage(error) });
      // Outra pessoa pode ter gerado o título: a ordem recarrega e a regra pura passa a recusar com a mesma frase.
      void queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list });
    } finally {
      setBusy(false);
    }
  };

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        <Flex as="span" align="center" gap={1.5}>
          {G.title}
          <HintIcon label={G.inheritedHint} size={14} />
        </Flex>
      }
      subtitle={fill(G.subtitle, { code: order.code, provider: order.provider.name })}
      size="form"
      scrollableBody
      footer={
        <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
          <Button title={G.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button title={G.confirm} type="button" onClick={confirm} loading={busy} disabled={busy} />
        </Flex>
      }
    >
      <Stack gap={5}>
        {problem && (
          <BlockNotice mt={0} reason={payableProblemText(problem, problemTexts)} nextStep={nextStep(problem)} />
        )}

        <DetailGrid
          columns={{ base: 1, sm: 3 }}
          gap={4}
          items={[
            { itemKey: 'provider', label: G.fields.provider, value: order.provider.name },
            { itemKey: 'farm', label: G.fields.farm, value: order.farm.description },
            {
              itemKey: 'value',
              label: G.fields.value,
              value: (
                <Text as="span" css={{ fontVariantNumeric: 'tabular-nums' }}>
                  {money(value)}
                </Text>
              ),
            },
          ]}
        />

        {base.stock > 0 && (
          <Flex gap={6} wrap="wrap" align="center" fontSize="sm">
            <Flex align="center" gap={1}>
              <Text as="span">{fill(text.detail.stockPart, { value: money(base.stock) })}</Text>
              <HintIcon label={text.detail.stockHint} />
            </Flex>
            {apportioned > 0 && <Text as="span">{fill(text.detail.apportionedPart, { value: money(apportioned) })}</Text>}
          </Flex>
        )}

        <Box>
          <Text fontWeight="semibold" mb={2}>
            {G.installmentsTitle}
          </Text>
          <Stack gap={3}>
            {installments.map((installment, index) => (
              <Flex key={`generate-installment-${index}`} gap={3} align="flex-end" wrap="wrap">
                <Box flex="1" minW={40}>
                  <Input
                    name={`generate.installments.${index}.due_date`}
                    type="date"
                    label={`${G.dueDate} ${index + 1}`}
                    isRequired
                    value={installment.due_date ?? ''}
                    onChange={(event) =>
                      setInstallments(installments.map((item, k) => (k === index ? { ...item, due_date: event.target.value } : item)))
                    }
                  />
                </Box>
                <Box flex="1" minW={40}>
                  <MoneyInput
                    name={`generate.installments.${index}.value`}
                    label={G.installmentValue}
                    isRequired
                    value={installment.value}
                    onValueChange={(next) =>
                      setInstallments(installments.map((item, k) => (k === index ? { ...item, value: next } : item)))
                    }
                  />
                </Box>
                {installments.length > 1 && (
                  <Button
                    title={G.removeInstallment}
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
                title={G.addInstallment}
                variant="secondary"
                size="sm"
                type="button"
                onClick={() =>
                  setInstallments([
                    ...installments,
                    {
                      seq: installments.length + 1,
                      due_date: lastDue ? addDaysYmd(lastDue, 30) : '',
                      value: round2(Math.max(0, value - sum)),
                    },
                  ])
                }
              />
              <Text fontSize="sm" color={balanced ? 'fg.muted' : 'feedBack.errorMain'} css={{ fontVariantNumeric: 'tabular-nums' }}>
                {fill(G.installmentsBalance, { sum: money(sum), total: money(value) })}
              </Text>
            </Flex>
          </Stack>
        </Box>

        {apportioned > 0 && (
          <Box>
            <Text fontWeight="semibold" mb={2}>
              {G.apportionmentTitle}
            </Text>
            <CostApportionment
              name="generate-apportionment"
              total={apportioned}
              lines={shownLines}
              onChange={(next) => {
                setProblem(null);
                setLines(next);
                setAdjustedAt(new Date().toISOString());
              }}
              categories={categories}
              centers={centers}
              loading={categoriesQuery.isLoading || centersQuery.isLoading}
              adjustedBy={adjustedAt ? { name: author.name, at: adjustedAt } : null}
            />
          </Box>
        )}
      </Stack>
    </CustomDialog>
  );
}
