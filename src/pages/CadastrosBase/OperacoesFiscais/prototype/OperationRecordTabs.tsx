// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationRecordTabs.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar enquanto a API não existir) — as seis abas de preenchimento da ficha da
// Operação, com os mesmos campos, nomes e posição do front oficial (`CadastrosBase/Operacoes/sections/*`):
// Configurações · Financeiro/Impostos · CFOP · PIS/COFINS · Mensagens · Tributações. Leitura e edição na mesma peça
// (`RecordFieldGrid`); regras puras em `operationRecordRules.ts`.
//   - CFOP: contribuinte × não contribuinte; vazio repete o de contribuinte ("Vale 6107") e o primeiro código preenche
//     os vazios; CFOPs especiais por tipo;
//   - PIS/COFINS: o CST mora na tributação padrão do regime (o especial "Simples Nacional", no regime Simples); CST
//     tributado com "Não" avisa, sem bloquear;
//   - Tributações: padrão por regime e regras por UF; a prévia de um item só na Operação gravada.
// -----------------------------------------------------------------------------

import { type ReactNode, useRef, useState } from 'react';

import { Box, Flex, Stack, Tabs, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { SimpleTable, type SimpleTableColumn } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import type { FiscalCodeEntry, TaxRegime } from '@/utils/fiscalCodeRules';
import { emptyMessageLine, NOTE_MESSAGE_LINK_SCOPES, type NoteMessageLinkScope, type OperationMessageLine } from '@/utils/noteMessageLinks';
import type { TaxField, TaxValues } from '@/utils/taxPrecedence';

import { ufOptions } from '@/constants/BaseRegistrations/options/uf-options';

import { NOTE_MESSAGES_ROUTE } from '@/pages/Fiscal/prototype/noteMessageService';
import type { OperationFiscalOptions } from '@/pages/Fiscal/prototype/operationFiscalService';

import type { Option } from '@/@types/option';

import {
  autofillFourCfops,
  availableSpecialKinds,
  CREDIT_NOTE_PURPOSE,
  CREDIT_NOTE_TYPES,
  DEBIT_NOTE_PURPOSE,
  DEBIT_NOTE_TYPES,
  defaultTaxErrorKey,
  defaultTaxRow,
  MAIN_CFOP_FIELDS,
  type MainCfopField,
  mainFieldScope,
  nonContributorCfop,
  OPERATION_REGIMES,
  type OperationFinancialTax,
  type OperationPisCofins,
  type OperationSettings,
  type OperationSpecialCst,
  type OperationTaxRow,
  pisCofinsByUfCount,
  PRICE_TYPE_CODES,
  SERVICE_KINDS,
  setDefaultTaxValue,
  setSpecialCode,
  SPECIAL_CFOP_SLOTS,
  SPECIAL_CST_KINDS,
  type SpecialCfopKind,
  type SpecialCstKind,
  SPED_PAYMENT_CODES,
  STOCK_CONTROL_CODES,
  STOCK_MOVEMENT_CODES,
  TAX_DIRECTIONS,
  TAX_ORIGINS,
  taxedWithoutCalculation,
  withSpecialCfop,
} from '../operationRecordRules';
import { RecordLink } from './OperationDetailView';
import {
  isTaxCodeField,
  type OperationDraft,
  type OperationFormErrors,
  specialCfopContext,
  TAX_CODE_KIND,
  taxCodeContext,
  unsupportedCodesFor,
} from './operationFiscalForm';
import { optionsOf, type RecordField, RecordFieldGrid } from './OperationRecordFields';

export interface OperationTabProps {
  editing: boolean;
  draft: OperationDraft;
  onChange: (change: Partial<OperationDraft>) => void;
  errors: OperationFormErrors;
  entries: FiscalCodeEntry[];
  entriesLoading?: boolean;
}

/** Caixa de uma linha repetível (CFOP especial, CST especial, tributação), com o título e o "Remover". */
function RowCard({ title, removeLabel, removeName, onRemove, error, children, testId }: {
  title: string;
  removeLabel?: string;
  removeName?: string;
  onRemove?: () => void;
  error?: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="md" p={4} data-testid={testId}>
      <Flex justify="space-between" align="center" gap={3} pb={3}>
        <Text fontWeight="600" color="cardTextPrimary">
          {title}
        </Text>
        {onRemove && <Button title={removeLabel ?? ''} aria-label={removeName} variant="ghost" size="sm" type="button" onClick={onRemove} />}
      </Flex>
      {children}
      {error && (
        <Text fontSize="sm" color="fg.error" pt={2} role="alert">
          {error}
        </Text>
      )}
    </Box>
  );
}

const Empty = ({ children }: { children: string }) => <Text color="fg.muted">{children}</Text>;

/** Seletor + botão para incluir uma linha de um tipo que ainda cabe. */
function AddKind({ name, label, options, onAdd }: { name: string; label: string; options: Option[]; onAdd: (value: string) => void }) {
  if (!options.length) return null;
  return (
    <Box maxW="320px">
      <Select
        name={name}
        ariaLabel={label}
        placeholder={label}
        options={options}
        value={null}
        noClearable
        onChange={(selected: Option | null) => selected && onAdd(String(selected.value))}
      />
    </Box>
  );
}

// ---- Configurações ----------------------------------------------------------------------------------------------

export function SettingsTab({ editing, draft, onChange, entries }: OperationTabProps) {
  const { languageGB } = useLanguage();
  const T = languageGB.operationRecord;
  const S = draft.settings;
  const set = (change: Partial<OperationSettings>) => onChange({ settings: { ...S, ...change } });
  const toggle = (key: 'is_accounting' | 'is_fiscal' | 'is_fiscal_closing' | 'requires_invoice_link' | 'requires_order_link' | 'requires_cte_link' | 'requires_vehicle_link', label: string, notUsed = false): RecordField => ({
    kind: 'toggle',
    key: `settings.${key}`,
    label,
    notUsed,
    value: S[key],
    onChange: (value) => set({ [key]: value }),
  });

  const fields: RecordField[] = [
    toggle('is_accounting', T.fields.accounting),
    toggle('is_fiscal', T.fields.fiscal),
    toggle('is_fiscal_closing', T.fields.fiscalClosing),
    {
      kind: 'toggle',
      key: 'requires_purchase_order',
      label: T.fields.requiresPurchaseOrder,
      hint: T.hints.requiresPurchaseOrder,
      value: draft.requires_purchase_order,
      onChange: (value) => onChange({ requires_purchase_order: value }),
    },
    toggle('requires_invoice_link', T.fields.requiresInvoiceLink),
    toggle('requires_order_link', T.fields.requiresOrderLink),
    toggle('requires_cte_link', T.fields.requiresCteLink, true),
    toggle('requires_vehicle_link', T.fields.requiresVehicleLink),
    // Só em Operação de entrada (escondido na saída, como no oficial).
    ...(draft.direction === 'entrada'
      ? [
          {
            kind: 'option' as const,
            key: 'settings.service_kind',
            label: T.fields.serviceKind,
            hint: T.hints.serviceKind,
            notUsed: true,
            clearable: true,
            placeholder: T.placeholders.none,
            options: optionsOf(SERVICE_KINDS, T.options.serviceKind),
            value: S.service_kind,
            onChange: (value: string | null) => set({ service_kind: value }),
          },
        ]
      : []),
    {
      kind: 'option',
      key: 'settings.price_type',
      label: T.fields.priceType,
      notUsed: true,
      options: optionsOf(PRICE_TYPE_CODES, T.options.priceType),
      value: String(S.price_type),
      onChange: (value) => set({ price_type: Number(value) }),
    },
    {
      kind: 'option',
      key: 'settings.stock_movement_code',
      label: T.fields.stockMovement,
      hint: T.hints.stock,
      notUsed: true,
      options: optionsOf(STOCK_MOVEMENT_CODES, T.options.stockMovement),
      value: String(S.stock_movement_code),
      onChange: (value) => set({ stock_movement_code: Number(value) }),
    },
    {
      kind: 'option',
      key: 'settings.stock_control_code',
      label: T.fields.stockControl,
      hint: T.hints.stock,
      notUsed: true,
      options: optionsOf(STOCK_CONTROL_CODES, T.options.stockControl),
      value: String(S.stock_control_code),
      onChange: (value) => set({ stock_control_code: Number(value) }),
    },
  ];

  return (
    <FormSection title={T.blocks.settings}>
      <RecordFieldGrid editing={editing} fields={fields} entries={entries} />
    </FormSection>
  );
}

// ---- Financeiro/Impostos ----------------------------------------------------------------------------------------

export interface FinancialTaxTabProps extends OperationTabProps {
  categories: Option[];
  categoriesLoading?: boolean;
}

export function FinancialTaxTab({ editing, draft, onChange, errors, entries, entriesLoading, categories, categoriesLoading }: FinancialTaxTabProps) {
  const { languageGB } = useLanguage();
  const T = languageGB.operationRecord;
  const F = draft.financial_tax;
  const set = (change: Partial<OperationFinancialTax>) => onChange({ financial_tax: { ...F, ...change } });

  const financial: RecordField[] = [
    {
      kind: 'option',
      key: 'financial_tax.sped_payment_code',
      label: T.fields.spedPayment,
      notUsed: true,
      options: optionsOf(SPED_PAYMENT_CODES, T.options.spedPayment),
      value: String(F.sped_payment_code),
      onChange: (value) => set({ sped_payment_code: Number(value) }),
    },
    { kind: 'toggle', key: 'financial_tax.generates_payable', label: T.fields.generatesPayable, value: F.generates_payable, onChange: (value) => set({ generates_payable: value }) },
    { kind: 'toggle', key: 'financial_tax.generates_receivable', label: T.fields.generatesReceivable, value: F.generates_receivable, onChange: (value) => set({ generates_receivable: value }) },
    {
      kind: 'option',
      key: 'financial_category_uuid',
      label: T.fields.financialCategory,
      hint: T.hints.financialCategory,
      clearable: true,
      placeholder: T.placeholders.none,
      options: categories,
      loading: categoriesLoading,
      value: draft.financial_category_uuid,
      onChange: (value) => onChange({ financial_category_uuid: value }),
      error: errors.financial_category_uuid,
    },
  ];

  const taxes: RecordField[] = [
    ...(draft.finality === DEBIT_NOTE_PURPOSE
      ? [
          {
            kind: 'option' as const,
            key: 'financial_tax.debit_note_type',
            label: T.fields.debitNoteType,
            hint: T.hints.debitNote,
            required: true,
            options: optionsOf(DEBIT_NOTE_TYPES, T.options.debitNote),
            value: F.debit_note_type,
            onChange: (value: string | null) => set({ debit_note_type: value }),
            error: errors['financial_tax.debit_note_type'],
          },
        ]
      : []),
    ...(draft.finality === CREDIT_NOTE_PURPOSE
      ? [
          {
            kind: 'option' as const,
            key: 'financial_tax.credit_note_type',
            label: T.fields.creditNoteType,
            hint: T.hints.creditNote,
            required: true,
            options: optionsOf(CREDIT_NOTE_TYPES, T.options.creditNote),
            value: F.credit_note_type,
            onChange: (value: string | null) => set({ credit_note_type: value }),
            error: errors['financial_tax.credit_note_type'],
          },
        ]
      : []),
    { kind: 'toggle', key: 'financial_tax.apportions_source', label: T.fields.apportionsSource, value: F.apportions_source, onChange: (value) => set({ apportions_source: value }) },
    {
      kind: 'option',
      key: 'financial_tax.tax_origin',
      label: T.fields.taxOrigin,
      hint: T.hints.taxOrigin,
      notUsed: true,
      clearable: true,
      placeholder: T.placeholders.automatic,
      options: optionsOf(TAX_ORIGINS, T.options.taxOrigin),
      value: F.tax_origin,
      onChange: (value) => set({ tax_origin: value }),
    },
    {
      kind: 'option',
      key: 'financial_tax.tax_direction',
      label: T.fields.taxDirection,
      hint: T.hints.taxDirection,
      notUsed: true,
      clearable: true,
      placeholder: T.placeholders.automatic,
      options: optionsOf(TAX_DIRECTIONS, T.options.taxDirection),
      value: F.tax_direction,
      onChange: (value) => set({ tax_direction: value }),
    },
    { kind: 'toggle', key: 'financial_tax.zero_simples_values', label: T.fields.zeroSimplesValues, notUsed: true, value: F.zero_simples_values, onChange: (value) => set({ zero_simples_values: value }) },
    {
      kind: 'code',
      key: 'financial_tax.simples_return_cst',
      label: T.fields.simplesReturnCst,
      notUsed: true,
      codeKind: 'csosn',
      context: { regime: 'simples' },
      value: F.simples_return_cst,
      onChange: (value) => set({ simples_return_cst: value }),
      error: errors['financial_tax.simples_return_cst'],
    },
    { kind: 'toggle', key: 'financial_tax.sends_to_reinf', label: T.fields.sendsToReinf, notUsed: true, value: F.sends_to_reinf, onChange: (value) => set({ sends_to_reinf: value }) },
  ];

  return (
    <Stack gap={2}>
      <FormSection title={T.blocks.financial}>
        <RecordFieldGrid editing={editing} fields={financial} entries={entries} />
      </FormSection>
      <FormSection title={T.blocks.taxes}>
        <RecordFieldGrid editing={editing} fields={taxes} entries={entries} entriesLoading={entriesLoading} />
      </FormSection>
    </Stack>
  );
}

// ---- CFOP -------------------------------------------------------------------------------------------------------

export function CfopTab({ editing, draft, onChange, errors, entries, entriesLoading }: OperationTabProps) {
  const { languageGB } = useLanguage();
  const T = languageGB.operationRecord;
  const C = T.cfop;
  const { cfops, special_cfops: rows, direction } = draft;
  // O que a própria sugestão preencheu pode ser trocado por ela; o que a pessoa escolheu, não.
  const suggested = useRef<Set<MainCfopField>>(new Set());

  const setMain = (field: MainCfopField, code: string | null) => {
    const next = autofillFourCfops(field, code, direction, cfops, suggested.current);
    suggested.current.delete(field);
    next.suggested.forEach((name) => suggested.current.add(name));
    onChange({ cfops: next.cfops });
  };

  const repeats = (field: MainCfopField): string | undefined => {
    if (field !== 'inside_non_contributor' && field !== 'outside_non_contributor') return undefined;
    const base = field === 'inside_non_contributor' ? 'inside' : 'outside';
    const code = nonContributorCfop(base, cfops[base]);
    return code && !cfops[field] ? C.repeats.replace('{code}', code) : undefined;
  };

  const main: RecordField[] = MAIN_CFOP_FIELDS.map((field) => ({
    kind: 'code',
    key: `cfops.${field}`,
    label: C.fields[field],
    hint: [C.hints[field], editing ? repeats(field) : undefined].filter(Boolean).join(' '),
    codeKind: 'cfop',
    context: { ...(direction ? { direction } : {}), scope: mainFieldScope(field) },
    required: field === 'inside' || field === 'outside',
    value: cfops[field],
    onChange: (code) => setMain(field, code),
    emptyText: repeats(field),
    error: errors[`cfops.${field}`],
  }));

  const kinds = availableSpecialKinds(
    direction,
    rows.map((row) => row.kind)
  );

  return (
    <Stack gap={2}>
      <FormSection title={T.blocks.cfops} hint={C.contributorNote}>
        <RecordFieldGrid editing={editing} fields={main} entries={entries} entriesLoading={entriesLoading} columns={{ base: 1, md: 2 }} />
      </FormSection>
      <FormSection title={T.blocks.specialCfops} hint={C.specialHint}>
        <Stack gap={3}>
          {rows.length === 0 && <Empty>{C.empty}</Empty>}
          {rows.map((row) => {
            const base = `special_cfops.${row.kind}`;
            return (
              <RowCard
                key={row.kind}
                title={C.kinds[row.kind]}
                testId={`special-cfop-${row.kind}`}
                removeLabel={C.remove}
                removeName={C.removeRow.replace('{kind}', C.kinds[row.kind])}
                onRemove={editing ? () => onChange({ special_cfops: rows.filter((candidate) => candidate.kind !== row.kind) }) : undefined}
                error={errors[base]}
              >
                <RecordFieldGrid
                  editing={editing}
                  entries={entries}
                  entriesLoading={entriesLoading}
                  columns={{ base: 1, md: 2 }}
                  fields={SPECIAL_CFOP_SLOTS.map((slot) => ({
                    kind: 'code',
                    key: `${base}.${slot}`,
                    label: C.slots[slot],
                    hint: C.kindNotes[row.kind],
                    codeKind: 'cfop',
                    context: specialCfopContext(row.kind, slot, direction),
                    value: row[slot],
                    onChange: (code) => onChange({ special_cfops: rows.map((candidate) => (candidate.kind === row.kind ? setSpecialCode(candidate, slot, code) : candidate)) }),
                    error: errors[`${base}.${slot}`],
                  }))}
                />
              </RowCard>
            );
          })}
          {editing && (
            <AddKind
              name="special_cfop_kind"
              label={C.add}
              options={kinds.map((kind) => ({ value: kind, label: C.kinds[kind] }))}
              onAdd={(kind) => onChange({ special_cfops: withSpecialCfop(rows, kind as SpecialCfopKind) })}
            />
          )}
        </Stack>
      </FormSection>
    </Stack>
  );
}

// ---- PIS/COFINS -------------------------------------------------------------------------------------------------

export function PisCofinsTab({ editing, draft, onChange, errors, entries, entriesLoading }: OperationTabProps) {
  const { languageGB } = useLanguage();
  const T = languageGB.operationRecord;
  const P = draft.pis_cofins;
  const set = (change: Partial<OperationPisCofins>) => onChange({ pis_cofins: { ...P, ...change } });
  const setRow = (kind: SpecialCstKind, change: Partial<OperationSpecialCst>) =>
    set({ special_csts: P.special_csts.map((row) => (row.kind === kind ? { ...row, ...change } : row)) });
  const direction = draft.direction ? { direction: draft.direction } : {};

  /** CST de PIS ou COFINS do padrão do regime (grava na aba Tributações). */
  const cstField = (regime: TaxRegime, field: 'pis_cst' | 'cofins_cst', label: string, hint?: string): RecordField => ({
    kind: 'code',
    key: defaultTaxErrorKey(regime, field),
    label,
    hint,
    codeKind: 'cst_pis_cofins',
    context: direction,
    value: (defaultTaxRow(draft.taxation, regime)?.values[field] as string | null | undefined) ?? null,
    onChange: (code) => onChange({ taxation: setDefaultTaxValue(draft.taxation, regime, { [field]: code }) }),
    error: errors[defaultTaxErrorKey(regime, field)],
  });

  const creditBase: RecordField = {
    kind: 'option',
    key: 'credit_base',
    label: T.fields.creditBase,
    notUsed: true,
    disabled: true,
    placeholder: T.listPending,
    options: [],
    value: null,
  };

  const taxed = taxedWithoutCalculation(P, draft.taxation);
  const byUf = pisCofinsByUfCount(draft.taxation);
  const available = SPECIAL_CST_KINDS.filter((kind) => !P.special_csts.some((row) => row.kind === kind));

  return (
    <Stack gap={2}>
      {taxed.length > 0 && (
        <BlockNotice tone="warn" mt={2} items={taxed.map((cst) => ({ key: cst, text: T.pisCofins.taxedWithNo.replace('{cst}', cst) }))} />
      )}
      {byUf > 0 && <BlockNotice tone="info" mt={2} reason={T.pisCofins.byUf.replace('{count}', String(byUf))} />}
      <FormSection title={T.blocks.cst}>
        <RecordFieldGrid
          editing={editing}
          entries={entries}
          entriesLoading={entriesLoading}
          fields={[
            cstField('normal', 'pis_cst', T.fields.cstPis),
            cstField('normal', 'cofins_cst', T.fields.cstCofins),
            creditBase,
            { kind: 'toggle', key: 'pis_cofins.calculates', label: T.fields.calculates, hint: T.hints.calculates, value: P.calculates, onChange: (value) => set({ calculates: value }) },
          ]}
        />
      </FormSection>
      <FormSection title={T.blocks.specialCsts} hint={T.hints.specialCsts}>
        <Stack gap={3}>
          {P.special_csts.length === 0 && <Empty>{T.pisCofins.empty}</Empty>}
          {P.special_csts.map((row) => {
            const base = `pis_cofins.special_csts.${row.kind}`;
            const simples = row.kind === 'simples_nacional';
            const own = (field: 'pis_cst' | 'cofins_cst', label: string): RecordField => ({
              kind: 'code',
              key: `${base}.${field}`,
              label,
              codeKind: 'cst_pis_cofins',
              context: direction,
              required: true,
              value: row[field],
              onChange: (code) => setRow(row.kind, { [field]: code }),
              error: errors[`${base}.${field}`],
            });
            return (
              <RowCard
                key={row.kind}
                title={T.options.specialCst[row.kind]}
                testId={`special-cst-${row.kind}`}
                removeLabel={T.pisCofins.remove}
                removeName={T.pisCofins.removeRow.replace('{kind}', T.options.specialCst[row.kind])}
                onRemove={editing ? () => set({ special_csts: P.special_csts.filter((candidate) => candidate.kind !== row.kind) }) : undefined}
                error={errors[base]}
              >
                <RecordFieldGrid
                  editing={editing}
                  entries={entries}
                  entriesLoading={entriesLoading}
                  fields={[
                    { kind: 'toggle', key: `${base}.calculates`, label: T.fields.specialCalculates, hint: T.hints.calculates, value: row.calculates, onChange: (value) => setRow(row.kind, { calculates: value }) },
                    { ...creditBase, key: `${base}.credit_base` },
                    simples ? cstField('simples', 'pis_cst', T.fields.specialPis, T.hints.simplesCst) : own('pis_cst', T.fields.specialPis),
                    simples ? cstField('simples', 'cofins_cst', T.fields.specialCofins, T.hints.simplesCst) : own('cofins_cst', T.fields.specialCofins),
                  ]}
                />
              </RowCard>
            );
          })}
          {editing && (
            <AddKind
              name="special_cst_kind"
              label={T.pisCofins.add}
              options={available.map((kind) => ({ value: kind, label: T.options.specialCst[kind] }))}
              onAdd={(kind) => set({ special_csts: [...P.special_csts, { kind: kind as SpecialCstKind, calculates: true, pis_cst: null, cofins_cst: null }] })}
            />
          )}
        </Stack>
      </FormSection>
    </Stack>
  );
}

// ---- Mensagens --------------------------------------------------------------------------------------------------

export interface MessagesTabProps extends OperationTabProps {
  options: OperationFiscalOptions | undefined;
  optionsLoading?: boolean;
  /** Botão "Nova mensagem" (só em leitura, com permissão). */
  action?: ReactNode;
}

export function MessagesTab({ editing, draft, onChange, errors, options, optionsLoading, action }: MessagesTabProps) {
  const { languageGB } = useLanguage();
  const M = languageGB.operationRecord.messages;
  const inactive = languageGB.operationFiscalDetail.messages.inactive;
  const none = languageGB.operationFiscalDetail.empty.value;
  const lines = draft.message_lines;
  const [newUfs, setNewUfs] = useState<string[]>([]);

  const setLine = (index: number, change: Partial<OperationMessageLine>) =>
    onChange({ message_lines: lines.map((line, i) => (i === index ? { ...line, ...change } : line)) });
  /** Uma linha por UF escolhida; sem UF, uma linha para todas. */
  const add = () => {
    const ufs: (string | null)[] = newUfs.length ? newUfs : [null];
    onChange({ message_lines: [...lines, ...ufs.map((uf) => emptyMessageLine({ uf }))] });
    setNewUfs([]);
  };

  const farmOptions: Option[] = (options?.farms ?? []).map((farm) => ({ value: farm.uuid, label: farm.name }));
  const messageOptions: Option[] = (options?.messages ?? []).map((message) => ({
    value: message.uuid,
    label: message.is_enabled ? message.name : `${message.name} · ${inactive}`,
  }));
  const scopeOptions: Option[] = NOTE_MESSAGE_LINK_SCOPES.map((scope) => ({ value: scope, label: M.scopes[scope] }));
  const labelOf = (list: Option[], value: string | null, empty: string) => list.find((option) => option.value === value)?.label ?? empty;
  const cell = (column: string, index: number) => M.cell.replace('{column}', column).replace('{n}', String(index + 1));

  const columns: SimpleTableColumn[] = [
    { key: 'uf', header: M.columns.uf, minWidth: '110px' },
    { key: 'farm', header: M.columns.farm, minWidth: '180px' },
    { key: 'scope', header: M.columns.scope, minWidth: '150px' },
    { key: 'message', header: M.columns.message, minWidth: '240px' },
    { key: 'stMessage', header: M.columns.stMessage, minWidth: '240px' },
    ...(editing ? [{ key: 'actions', header: '', align: 'right' as const, stickyEnd: true }] : []),
  ];

  const pick = (index: number, column: string, name: string, list: Option[], value: string | null, set: (value: string | null) => void, extra: { placeholder?: string; required?: boolean; error?: string } = {}) => (
    <Select
      name={`message_lines.${index}.${name}`}
      ariaLabel={cell(column, index)}
      placeholder={extra.placeholder}
      options={list}
      value={list.find((option) => option.value === value) ?? null}
      onChange={(selected: Option | null) => set(selected ? String(selected.value) : null)}
      noClearable={extra.required}
      loading={optionsLoading}
      error={extra.error}
    />
  );
  const link = (uuid: string | null) =>
    uuid ? <RecordLink to={`${NOTE_MESSAGES_ROUTE}/${uuid}`} label={labelOf(messageOptions, uuid, none)} /> : none;

  const rows = lines.map((line, index) => ({
    key: String(index),
    cells: editing
      ? {
          uf: pick(index, M.columns.uf, 'uf', ufOptions, line.uf, (uf) => setLine(index, { uf }), { placeholder: M.anyUf, error: errors[`message_lines.${index}.uf`] }),
          farm: pick(index, M.columns.farm, 'farm_uuid', farmOptions, line.farm_uuid, (farm_uuid) => setLine(index, { farm_uuid }), { placeholder: M.allFarms }),
          scope: pick(index, M.columns.scope, 'scope', scopeOptions, line.scope, (scope) => setLine(index, { scope: (scope ?? 'both') as NoteMessageLinkScope }), { required: true }),
          message: pick(index, M.columns.message, 'message_uuid', messageOptions, line.message_uuid, (message_uuid) => setLine(index, { message_uuid }), {
            required: true,
            error: errors[`message_lines.${index}.message_uuid`],
          }),
          stMessage: pick(index, M.columns.stMessage, 'st_message_uuid', messageOptions, line.st_message_uuid, (st_message_uuid) => setLine(index, { st_message_uuid })),
          actions: (
            <Button
              title={M.remove}
              aria-label={M.removeRow.replace('{n}', String(index + 1))}
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => onChange({ message_lines: lines.filter((_, i) => i !== index) })}
            />
          ),
        }
      : {
          uf: line.uf ?? M.anyUf,
          farm: labelOf(farmOptions, line.farm_uuid, M.allFarms),
          scope: M.scopes[line.scope],
          message: link(line.message_uuid),
          stMessage: link(line.st_message_uuid),
        },
  }));

  return (
    <FormSection title={languageGB.operationRecord.tabs.messages} hint={M.hint}>
      <Stack gap={3}>
        {lines.length === 0 ? (
          <Empty>{M.empty}</Empty>
        ) : (
          <Box overflowX="auto">
            <SimpleTable ariaLabel={languageGB.operationRecord.tabs.messages} columns={columns} rows={rows} density="compact" />
          </Box>
        )}
        {editing && (
          <Flex gap={3} align="end" wrap="wrap">
            <Box minW="280px">
              <Select
                name="new_message_ufs"
                label={M.addUfs}
                ariaLabel={M.addUfs}
                placeholder={M.anyUf}
                multiple
                options={ufOptions}
                value={ufOptions.filter((option) => newUfs.includes(option.value))}
                onChange={(selected: Option[] | null) => setNewUfs((selected ?? []).map((option) => String(option.value)))}
              />
            </Box>
            <Button title={M.add} variant="secondary" type="button" onClick={add} />
          </Flex>
        )}
        {action}
      </Stack>
    </FormSection>
  );
}

// ---- Tributações ------------------------------------------------------------------------------------------------

export type TaxationInnerTab = 'defaults' | 'byUf';

export interface TaxationTabProps extends OperationTabProps {
  inner: TaxationInnerTab;
  onInnerChange: (tab: TaxationInnerTab) => void;
  /** Motivo do cenário que o Cerne não emite. */
  unsupportedReason?: string;
  /** Prévia de um item (só na Operação gravada, em leitura). */
  preview?: ReactNode;
}

const DEFAULT_FIELDS: Record<TaxRegime, readonly TaxField[]> = {
  normal: ['icms_cst', 'icms_rate', 'ipi_cst'],
  simples: ['icms_csosn', 'ipi_cst'],
};
const UF_FIELDS: Record<TaxRegime, readonly TaxField[]> = {
  normal: ['icms_cst', 'icms_rate', 'ipi_cst', 'pis_cst', 'cofins_cst'],
  simples: ['icms_csosn', 'ipi_cst', 'pis_cst', 'cofins_cst'],
};

export function TaxationTab({ editing, draft, onChange, errors, entries, entriesLoading, inner, onInnerChange, unsupportedReason, preview }: TaxationTabProps) {
  const { languageGB } = useLanguage();
  const T = languageGB.operationRecord.taxation;
  const shared = languageGB.operationFiscal;
  const rows = draft.taxation;

  const patchRow = (target: OperationTaxRow, change: Partial<OperationTaxRow>) =>
    onChange({ taxation: rows.map((row) => (row === target ? { ...row, ...change } : row)) });
  const removeRow = (target: OperationTaxRow) => onChange({ taxation: rows.filter((row) => row !== target) });

  const taxFields = (row: OperationTaxRow, fields: readonly TaxField[], base: string): RecordField[] =>
    fields.map((field) => {
      const set = (value: TaxValues[TaxField]) => patchRow(row, { values: { ...row.values, [field]: value } });
      const common = { key: `${base}.${field}`, label: T.columns[field], error: errors[`${base}.${field}`] };
      const value = row.values[field] ?? null;
      if (!isTaxCodeField(field)) return { ...common, kind: 'percent', value: value === null ? null : Number(value), onChange: set };
      return {
        ...common,
        kind: 'code',
        codeKind: TAX_CODE_KIND[field],
        context: taxCodeContext(field, row.regime, draft.direction),
        value: value === null ? null : String(value),
        onChange: set,
        unavailableCodes: unsupportedCodesFor(field),
      };
    });

  const defaults = (
    <Stack gap={4}>
      {OPERATION_REGIMES.map((regime) => {
        const row = defaultTaxRow(rows, regime);
        const base = `taxation.${regime}.default`;
        return (
          <RowCard
            key={regime}
            title={shared.regimes[regime]}
            testId={`default-tax-${regime}`}
            removeLabel={T.remove}
            removeName={`${T.remove} · ${shared.regimes[regime]}`}
            onRemove={editing && row ? () => removeRow(row) : undefined}
            error={errors[`${base}.uf`]}
          >
            {row ? (
              <RecordFieldGrid editing={editing} fields={taxFields(row, DEFAULT_FIELDS[regime], base)} entries={entries} entriesLoading={entriesLoading} columns={{ base: 1, md: 3 }} />
            ) : (
              <Stack gap={3} align="flex-start">
                <Empty>{T.emptyDefaults}</Empty>
                {editing && (
                  <Button
                    title={T.addDefault}
                    aria-label={`${T.addDefault} · ${shared.regimes[regime]}`}
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={() => onChange({ taxation: [...rows, { regime, uf: null, values: {} }] })}
                  />
                )}
              </Stack>
            )}
          </RowCard>
        );
      })}
    </Stack>
  );

  const byUf = (
    <Stack gap={4}>
      {!rows.some((row) => row.uf !== null) && <Empty>{T.emptyByUf}</Empty>}
      {rows.map((row, index) => {
        if (row.uf === null) return null;
        const base = `taxation.${index}`;
        const title = row.uf ? `${row.uf} · ${shared.regimes[row.regime]}` : shared.regimes[row.regime];
        return (
          <RowCard
            key={base}
            title={title}
            testId={`uf-tax-${index}`}
            removeLabel={T.remove}
            removeName={`${T.remove} · ${title}`}
            onRemove={editing ? () => removeRow(row) : undefined}
          >
            <RecordFieldGrid
              editing={editing}
              entries={entries}
              entriesLoading={entriesLoading}
              columns={{ base: 1, md: 3 }}
              fields={[
                {
                  kind: 'option',
                  key: `${base}.uf`,
                  label: T.columns.uf,
                  required: true,
                  options: ufOptions,
                  value: row.uf,
                  onChange: (uf) => patchRow(row, { uf: uf ?? '' }),
                  error: errors[`${base}.uf`],
                },
                ...taxFields(row, UF_FIELDS[row.regime], base),
              ]}
            />
          </RowCard>
        );
      })}
      {editing && (
        <Flex gap={3} wrap="wrap">
          {OPERATION_REGIMES.map((regime) => (
            <Button
              key={regime}
              title={`${T.addByUf} · ${shared.regimes[regime]}`}
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => onChange({ taxation: [...rows, { regime, uf: '', values: {} }] })}
            />
          ))}
        </Flex>
      )}
    </Stack>
  );

  return (
    <FormSection title={languageGB.operationRecord.tabs.taxation}>
      <Stack gap={5}>
        <BlockNotice tone="info" mt={0} title={T.orderTitle} reason={T.order} />
        {unsupportedReason && <BlockNotice reason={unsupportedReason} nextStep={shared.unsupported.nextStep} mt={0} />}
        <Tabs.Root value={inner} onValueChange={(details: { value: string }) => onInnerChange(details.value as TaxationInnerTab)} variant="line" size="sm">
          <Tabs.List>
            <Tabs.Trigger value="defaults">{T.tabs.defaults}</Tabs.Trigger>
            <Tabs.Trigger value="byUf">{T.tabs.byUf}</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="defaults">
            <Box pt={4}>{defaults}</Box>
          </Tabs.Content>
          <Tabs.Content value="byUf">
            <Box pt={4}>{byUf}</Box>
          </Tabs.Content>
        </Tabs.Root>
        {preview}
      </Stack>
    </FormSection>
  );
}
