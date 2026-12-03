// src/pages/Administrativo/OrdensCompra/prototype/CostApportionmentPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (decisões do dono de 02/12/2026; não portar enquanto a API não existir)
// — o RATEIO DO CUSTO (peça C-18 do Doc. 2 fiscal) na Ordem de compra e na
// Cotação que aguarda a alçada. Fonte única das duas telas:
//   - `CostApportionmentSection`: leitura — só as linhas que viram custo na
//     compra (item sem armazém e serviço), cada divisão com a categoria
//     financeira, a classificação herdada dela (Custeio/Investimento, D-21), a
//     conta contábil "definida pela categoria" (D-19 = A), o centro de custo
//     (da fazenda), o percentual, o valor e a ORIGEM (Operação, produto, Serviço
//     ou "Ajustado" pelo ordenador);
//   - `CostApportionmentDialog`: o editor do ORDENADOR DE DESPESAS na vez da
//     aprovação (ESP-30, regra 7) — divide cada linha por categoria e centro de
//     custo da fazenda; cada linha fecha 100% (`checkApportionment`), com o saldo
//     à vista (`RemainingBalance` do kit) e o erro apontando a divisão.
// Regras em `costApportionment.ts` (com teste); chamadas em
// `costApportionmentService.ts`.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { CostApportionment } from '@/components/ui/CostApportionment';
import { RemainingBalance } from '@/components/ui/RemainingBalance';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { useLanguage } from '@/hooks/useLanguage';

import {
  type ApportionmentCategory,
  type ApportionmentLine,
  checkApportionment as checkKitApportionment,
} from '@/utils/apportionmentRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import {
  listApportionmentCategories,
  listApportionmentCenters,
  managementQueryKey,
} from '@/pages/Fiscal/prototype/managementStructureService';

import {
  financialCategoryQueryKey,
  listFinancialCategoryOptions,
} from '@/pages/CadastrosBase/OperacoesFiscais/financialCategories';

import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import {
  type ApportionmentCheck,
  type ApportionmentRow,
  apportionmentValues,
  checkApportionment,
  costInPurchase,
  type CostLineView,
  type LineCostMode,
} from './costApportionment';
import { costApportionmentQueryKey, listCostCenterOptions } from './costApportionmentService';

const percentText = (value: number) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
const dateTime = (iso: string) => format(new Date(iso), 'dd/MM/yyyy HH:mm');

export function useCostApportionmentTexts() {
  const { languageGB } = useLanguage();
  return languageGB.requestPurchases.requestPurchase.form.prototype.costApportionment;
}

/** Texto curto da linha (aba Itens): onde nasce o custo. Bonificação: nada (a etiqueta já diz). */
export function CostModeNote({ mode }: { mode: LineCostMode | undefined }) {
  const text = useCostApportionmentTexts();
  if (!mode || mode === 'bonus') return null;
  return (
    <Text fontSize="sm" color="fg.muted">
      {mode === 'warehouse' ? text.warehouseLine : text.purchaseLine}
    </Text>
  );
}

/** Mensagem do erro de soma/divisão (aponta a divisão, base 1, e a diferença). */
function checkMessage(check: ApportionmentCheck, errors: ReturnType<typeof useCostApportionmentTexts>['errors']) {
  if (!check.error) return null;
  return errors[check.error]
    .replace('{row}', String((check.rowIndex ?? 0) + 1))
    .replace('{total}', check.total.toLocaleString('pt-BR'))
    .replace('{diff}', check.diff.toLocaleString('pt-BR'));
}

// ---- Onda F2 da fila fiscal (02/12/2026): a peça única de rateio (C-18) ------------------------------------
// Com `FISCAL_PROTOTYPE`, a leitura e o editor do ordenador compõem `CostApportionment` do kit: valor e
// percentual (um calcula o outro), conta contábil da categoria em leitura, centros ligados à categoria primeiro,
// origem por linha (C-01) e a mesma regra de soma das telas financeiras e do simulador (`apportionmentRules`).
// Sem a flag, o painel de antes (abaixo, `Legacy…`).

/** Linha da Ordem → linhas da C-18 (valores pelo total da linha; categoria com a conta, quando a lista tem). */
export function toKitLines(line: CostLineView, categories: ApportionmentCategory[]): ApportionmentLine[] {
  const values = apportionmentValues(line.total, line.apportionment);
  return line.apportionment.map((row, index) => ({
    category: row.category ? (categories.find((c) => c.uuid === row.category?.uuid) ?? { ...row.category, account: null }) : null,
    cost_center: row.cost_center,
    value: values[index] ?? 0,
    percent: row.percent,
    origin: row.origin === 'farm' ? 'category' : row.origin,
  }));
}

/** Linhas da C-18 → divisões da Ordem (a Ordem grava o percentual; o valor sai do total da linha). */
export function fromKitLines(lines: ApportionmentLine[]): ApportionmentRow[] {
  return lines.map((line) => ({
    category: line.category ? { uuid: line.category.uuid, name: line.category.name, classification: line.category.classification ?? 'custeio' } : null,
    cost_center: line.cost_center,
    percent: line.percent,
    origin: line.origin === 'category' ? 'farm' : line.origin === 'document' ? null : line.origin,
  }));
}

function useKitCategories(enabled: boolean) {
  return useQuery({
    queryKey: [managementQueryKey.categoryOptions, 'expense'],
    queryFn: () => listApportionmentCategories('expense'),
    enabled: enabled && FISCAL_PROTOTYPE,
    refetchOnWindowFocus: false,
  });
}

function KitLineHeader({ line }: { line: CostLineView }) {
  const text = useCostApportionmentTexts();
  return (
    <Flex justify="space-between" align="baseline" gap={3} wrap="wrap" mb={3}>
      <Text fontWeight="semibold" color="strongText">
        {line.name}
      </Text>
      <Text fontSize="sm" color="fg.muted">
        {text.lineTotal.replace('{value}', formatCurrencyBRL(line.total))}
      </Text>
    </Flex>
  );
}

function KitApportionmentSection({ lines }: { lines: CostLineView[] }) {
  const text = useCostApportionmentTexts();
  const costLines = lines.filter((line) => costInPurchase(line.cost_mode));
  const { data: categories = [], isLoading } = useKitCategories(costLines.length > 0);
  return (
    <Box mt={8}>
      <RequestTabHeader title={text.title} hint={text.hint} />
      {costLines.length ? (
        <Stack gap={6}>
          {costLines.map((line) => (
            <Box key={line.uuid}>
              <KitLineHeader line={line} />
              <CostApportionment
                name={`order-${line.uuid}`}
                total={line.total}
                lines={toKitLines(line, categories)}
                categories={categories}
                centers={[]}
                readOnly
                loading={isLoading}
                adjustedBy={line.adjusted ? { name: line.adjusted.by.name, at: line.adjusted.at } : null}
              />
            </Box>
          ))}
        </Stack>
      ) : (
        <RequestTabEmpty>{text.noCostLines}</RequestTabEmpty>
      )}
    </Box>
  );
}

function KitApportionmentDialog({ isOpen, onClose, lines, farmUuid, editorName, onSave }: CostApportionmentDialogProps) {
  const text = useCostApportionmentTexts();
  const kit = useLanguage().languageGB.fiscalKit.apportionment;
  const costLines = useMemo(() => lines.filter((line) => costInPurchase(line.cost_mode)), [lines]);
  const [draft, setDraft] = useState<Record<string, ApportionmentLine[]>>({});
  const [busy, setBusy] = useState(false);
  const { data: categories = [] } = useKitCategories(isOpen);
  const { data: centers = [] } = useQuery({
    queryKey: [managementQueryKey.centerOptions, farmUuid],
    queryFn: () => listApportionmentCenters(farmUuid),
    enabled: isOpen && !!farmUuid,
  });

  useEffect(() => {
    if (!isOpen) return;
    setDraft(Object.fromEntries(costLines.map((line) => [line.uuid, toKitLines(line, categories)])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, categories.length]);

  const valid = costLines.every((line) => !checkKitApportionment(draft[line.uuid] ?? [], line.total).error);

  async function save() {
    setBusy(true);
    try {
      await onSave(costLines.map((line) => ({ uuid: line.uuid, rows: fromKitLines(draft[line.uuid] ?? []) })));
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.adjustTitle.replace('{name}', editorName)}
      size="form"
      scrollableBody
      footer={
        <Flex gap={3}>
          <Button title={text.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={text.save} type="button" onClick={save} loading={busy} disabled={!valid || busy} />
        </Flex>
      }
    >
      <Flex direction="column" gap={6} aria-label={kit.title}>
        {costLines.map((line) => (
          <Box key={line.uuid} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="xl" p={4}>
            <KitLineHeader line={line} />
            <CostApportionment
              name={`order-${line.uuid}`}
              total={line.total}
              lines={draft[line.uuid] ?? []}
              onChange={(next) => setDraft((current) => ({ ...current, [line.uuid]: next }))}
              categories={categories}
              centers={centers}
            />
          </Box>
        ))}
      </Flex>
    </CustomDialog>
  );
}

/** Rateio em leitura: só as linhas com custo na compra (item sem armazém e serviço). */
export function CostApportionmentSection({ lines }: { lines: CostLineView[] }) {
  return FISCAL_PROTOTYPE ? <KitApportionmentSection lines={lines} /> : <LegacyCostApportionmentSection lines={lines} />;
}

function LegacyCostApportionmentSection({ lines }: { lines: CostLineView[] }) {
  const text = useCostApportionmentTexts();
  const costLines = lines.filter((line) => costInPurchase(line.cost_mode));

  const columns: SimpleTableColumn[] = [
    { key: 'item', header: text.item, minWidth: '200px' },
    { key: 'category', header: text.category, minWidth: '180px' },
    { key: 'classification', header: text.classification },
    { key: 'account', header: text.account },
    { key: 'center', header: text.costCenter, minWidth: '180px' },
    { key: 'percent', header: text.percent, align: 'right' },
    { key: 'value', header: text.value, align: 'right' },
    { key: 'origin', header: text.origin },
  ];
  const rows: SimpleTableRow[] = costLines.flatMap((line) => {
    const values = apportionmentValues(line.total, line.apportionment);
    return line.apportionment.map((row, index) => ({
      key: `${line.uuid}-${index}`,
      cells: {
        item:
          index === 0 ? (
            <Box>
              <Text fontWeight="medium">{line.name}</Text>
              <Text fontSize="sm" color="fg.muted">
                {text.lineTotal.replace('{value}', formatCurrencyBRL(line.total))}
              </Text>
              {line.adjusted && (
                <Text fontSize="sm" color="fg.muted">
                  {text.adjustedBy.replace('{name}', line.adjusted.by.name).replace('{at}', dateTime(line.adjusted.at))}
                </Text>
              )}
            </Box>
          ) : null,
        category: row.category ? (
          row.category.name
        ) : (
          <Text fontSize="sm" color="fg.muted">
            {text.noCategory}
          </Text>
        ),
        // D-21: a classificação vem da categoria (só leitura). D-19 = A: a conta vem da categoria.
        classification: row.category ? text.classifications[row.category.classification] : '—',
        account: <Text color="fg.muted">{text.accountByCategory}</Text>,
        center: row.cost_center?.name ?? '—',
        percent: percentText(row.percent),
        value: formatCurrencyBRL(values[index] ?? 0),
        origin: <Text color="fg.muted">{text.origins[row.origin ?? 'none']}</Text>,
      },
    }));
  });

  return (
    <Box mt={8}>
      {/* 02/12 (alta fidelidade): de onde nasce o rateio vai no hint do título. */}
      <RequestTabHeader title={text.title} hint={text.hint} />
      {rows.length ? (
        <SimpleTable columns={columns} rows={rows} ariaLabel={text.title} />
      ) : (
        <RequestTabEmpty>{text.noCostLines}</RequestTabEmpty>
      )}
    </Box>
  );
}

export interface CostApportionmentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  lines: CostLineView[];
  farmUuid: string;
  /** Quem ajusta (ordenador de despesas na vez). */
  editorName: string;
  onSave: (lines: { uuid: string; rows: ApportionmentRow[] }[]) => Promise<void>;
}

/** Editor do rateio na aprovação: só o ordenador de despesas na vez abre (ESP-30, regra 7). */
export function CostApportionmentDialog(props: CostApportionmentDialogProps) {
  return FISCAL_PROTOTYPE ? <KitApportionmentDialog {...props} /> : <LegacyCostApportionmentDialog {...props} />;
}

function LegacyCostApportionmentDialog({ isOpen, onClose, lines, farmUuid, editorName, onSave }: CostApportionmentDialogProps) {
  const text = useCostApportionmentTexts();
  const costLines = useMemo(() => lines.filter((line) => costInPurchase(line.cost_mode)), [lines]);
  const [draft, setDraft] = useState<Record<string, ApportionmentRow[]>>({});
  const [busy, setBusy] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: [financialCategoryQueryKey.options],
    queryFn: listFinancialCategoryOptions,
    enabled: isOpen,
  });
  const { data: centers = [] } = useQuery({
    queryKey: costApportionmentQueryKey.costCenters(farmUuid),
    queryFn: () => listCostCenterOptions(farmUuid),
    enabled: isOpen && !!farmUuid,
  });
  const categoryOptions = categories.map((c) => ({ label: c.name, value: c.uuid }));
  const centerOptions = centers.map((c) => ({ label: c.name, value: c.uuid }));

  useEffect(() => {
    if (!isOpen) return;
    setDraft(Object.fromEntries(costLines.map((line) => [line.uuid, line.apportionment.map((row) => ({ ...row }))])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const checks = Object.fromEntries(costLines.map((line) => [line.uuid, checkApportionment(draft[line.uuid] ?? [])]));
  const valid = costLines.every((line) => !checks[line.uuid]?.error);

  const setRows = (lineUuid: string, rows: ApportionmentRow[]) => setDraft((current) => ({ ...current, [lineUuid]: rows }));
  const setRow = (lineUuid: string, index: number, patch: Partial<ApportionmentRow>) =>
    setRows(
      lineUuid,
      (draft[lineUuid] ?? []).map((row, i) => (i === index ? { ...row, ...patch, origin: 'adjusted' } : row))
    );

  async function save() {
    setBusy(true);
    try {
      await onSave(costLines.map((line) => ({ uuid: line.uuid, rows: draft[line.uuid] ?? [] })));
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.adjustTitle.replace('{name}', editorName)}
      size="form"
      scrollableBody
      footer={
        <Flex gap={3}>
          <Button title={text.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={text.save} type="button" onClick={save} loading={busy} disabled={!valid || busy} />
        </Flex>
      }
    >
      <Text fontSize="sm" color="fg.muted" mb={5}>
        {text.adjustDescription}
      </Text>
      <Flex direction="column" gap={6}>
        {costLines.map((line) => {
          const rows = draft[line.uuid] ?? [];
          const values = apportionmentValues(line.total, rows);
          const check = checks[line.uuid];
          const message = checkMessage(check, text.errors);
          return (
            <Box key={line.uuid} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="xl" p={4}>
              <Flex justify="space-between" align="baseline" gap={3} wrap="wrap" mb={3}>
                <Text fontWeight="semibold" color="strongText">
                  {line.name}
                </Text>
                <Text fontSize="sm" color="fg.muted">
                  {text.lineTotal.replace('{value}', formatCurrencyBRL(line.total))}
                </Text>
              </Flex>
              <RepeaterList
                count={rows.length}
                rowKey={(index) => `${line.uuid}-${index}`}
                onAdd={() =>
                  setRows(line.uuid, [
                    ...rows,
                    {
                      category: rows[0]?.category ?? null,
                      cost_center: null,
                      percent: Math.max(0, check?.diff ?? 0),
                      origin: 'adjusted',
                    },
                  ])
                }
                onRemove={(index) => setRows(line.uuid, rows.filter((_, i) => i !== index))}
                addLabel={text.addRow}
                removeLabel={text.removeRow}
                align="start"
                renderRow={(index) => {
                  const row = rows[index];
                  return (
                    <SimpleGrid columns={{ base: 1, md: 4 }} gap={4} w="full">
                      <Select
                        name={`category_${line.uuid}_${index}`}
                        label={text.category}
                        options={categoryOptions}
                        value={categoryOptions.find((o) => o.value === row.category?.uuid) ?? null}
                        onChange={(option) =>
                          setRow(line.uuid, index, { category: categories.find((c) => c.uuid === option?.value) ?? null })
                        }
                        helperText={
                          row.category
                            ? `${text.classification}: ${text.classifications[row.category.classification]} · ${text.account}: ${text.accountByCategory}`
                            : undefined
                        }
                        isRequired
                      />
                      <Select
                        name={`center_${line.uuid}_${index}`}
                        label={text.costCenter}
                        options={centerOptions}
                        value={centerOptions.find((o) => o.value === row.cost_center?.uuid) ?? null}
                        onChange={(option) =>
                          setRow(line.uuid, index, {
                            cost_center: centers.find((c) => c.uuid === option?.value)
                              ? { uuid: option.value, name: option.label }
                              : null,
                          })
                        }
                        isRequired
                      />
                      <MaskedInput
                        kind="percent"
                        name={`percent_${line.uuid}_${index}`}
                        label={text.percent}
                        // Vazio continua vazio enquanto se digita (0 = sem percentual, a regra acusa).
                        value={row.percent || null}
                        onValueChange={(value) => setRow(line.uuid, index, { percent: value ?? 0 })}
                        min={0}
                        max={100}
                      />
                      <Box>
                        <Text fontSize="sm" color="fg.muted" mb={1}>
                          {text.value}
                        </Text>
                        <Text fontWeight="medium" color="strongText" pt={2}>
                          {formatCurrencyBRL(values[index] ?? 0)}
                        </Text>
                      </Box>
                    </SimpleGrid>
                  );
                }}
              />
              <Box mt={3}>
                <RemainingBalance
                  total={100}
                  allocated={check?.total ?? 0}
                  format={percentText}
                  labels={text.balance}
                />
              </Box>
              {message && (
                <Text fontSize="sm" color="fg.error" mt={2}>
                  {message}
                </Text>
              )}
            </Box>
          );
        })}
      </Flex>
    </CustomDialog>
  );
}
