// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordSections.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não existir) — o conteúdo das abas da ficha do produto (Geral,
// Unidades e embalagens, Estoque e rastreio, Fornecedores, Agronômico). Só compõe o kit (`FormSection`,
// `RepeaterList`, `ToggleRow`, `Select`, `Input`, `NumberInput`, `ValueOrigin`, `FiscalCodeSelect`). Cada aba recebe a
// ficha, devolve a ficha mudada e mostra a frase de cada campo recusado (as mesmas do simulador). Em leitura
// (`readOnly`), os mesmos campos ficam desabilitados: o detalhe, a edição e a criação usam a mesma ficha.
// 08/12/2026 (dono): as embalagens usam o cadastro em linha + tabela (`EntryTable`); em leitura, só a tabela.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { EntryTable, type EntryTableRow } from '@/components/ui/EntryTable';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';
import { RepeaterList } from '@/components/ui/RepeaterList';
import type { SimpleTableColumn } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { Switch } from '@/components/ui/switch';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import { useLanguage } from '@/hooks/useLanguage';

import type { FiscalCodeEntry } from '@/utils/fiscalCodeRules';
import { type GroupTaxation, valueFromGroup } from '@/utils/productFiscalCompleteness';
import {
  type ActiveIngredient,
  type ConversionKind,
  type GtinMode,
  packagingInStockUnit,
  type PackagingUse,
  type ProductAgroKind,
  type ProductFarmStock,
  type ProductPackaging,
  type ProductRecordData,
  productRecordProblems,
  type ProductSupplierLink,
} from '@/utils/productRecordRules';

import type { Option } from '@/@types/option';

import type { ProductRecordOptions } from './productRecordService';

export type RecordErrors = Record<string, string>;

export interface RecordSectionProps {
  data: ProductRecordData;
  onChange: (next: ProductRecordData) => void;
  errors: RecordErrors;
  options: ProductRecordOptions | undefined;
  readOnly: boolean;
}

let keySeq = 0;
/** Chave estável de linha nova (a ficha não grava a chave como dado). */
export const newRowKey = (prefix: string) => {
  keySeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${keySeq}`;
};

const pick = (options: Option<string>[], value: string | null | undefined) =>
  options.find((o) => o.value === value) ?? null;

function useRecordText() {
  const { languageGB } = useLanguage();
  return languageGB.productRecord;
}

const unitOptions = (options: ProductRecordOptions | undefined): Option<string>[] =>
  (options?.units ?? []).map((u) => ({ value: u.code, label: `${u.name} (${u.code})` }));

// ---- Geral -------------------------------------------------------------------------------------------------------

export interface GeneralSectionProps extends RecordSectionProps {
  /** Sem a aba Unidades e embalagens (serviço, PR-12): a unidade de medida fica aqui. */
  unitInGeneral?: boolean;
}

export function GeneralSection({
  data,
  onChange,
  errors,
  options,
  readOnly,
  unitInGeneral = false,
}: GeneralSectionProps) {
  const text = useRecordText();
  const units = unitOptions(options);
  const groups: Option<string>[] = (options?.groups ?? []).map((g) => ({
    value: g.uuid,
    label: g.description,
  }));
  const categories: Option<string>[] = (options?.categories ?? [])
    .filter((c) => c.group_uuid === data.group_uuid)
    .map((c) => ({ value: c.uuid, label: c.name }));
  const F = text.general.fields;

  return (
    <Stack gap={6}>
      <FormSection title={text.general.sections.identification}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Input
            name="description"
            label={F.description}
            placeholder={text.general.placeholders.description}
            value={data.description}
            onChange={(event) => onChange({ ...data, description: event.target.value })}
            error={errors.description}
            helperText={errors.description ? undefined : `${data.description.length}/100`}
            isRequired
            disabled={readOnly}
          />
          <Input
            name="brand"
            label={F.brand}
            value={data.brand ?? ''}
            onChange={(event) => onChange({ ...data, brand: event.target.value || null })}
            disabled={readOnly}
          />
          <Input
            name="reference"
            label={F.reference}
            value={data.reference ?? ''}
            onChange={(event) => onChange({ ...data, reference: event.target.value || null })}
            disabled={readOnly}
          />
        </SimpleGrid>
      </FormSection>
      <FormSection title={text.general.sections.classification}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Select
            name="group_uuid"
            label={F.group}
            tooltip={text.general.hints.group}
            placeholder={text.selectPlaceholder}
            options={groups}
            value={pick(groups, data.group_uuid)}
            // Trocar o grupo limpa a categoria (as categorias são de cada grupo).
            onChange={(option: Option<string> | null) =>
              onChange({ ...data, group_uuid: option?.value ?? null, category_uuid: null })
            }
            error={errors.group_uuid}
            isRequired
            isDisabled={readOnly}
          />
          <Select
            name="category_uuid"
            label={F.category}
            tooltip={text.general.hints.category}
            placeholder={text.selectPlaceholder}
            options={categories}
            value={pick(categories, data.category_uuid)}
            onChange={(option: Option<string> | null) => onChange({ ...data, category_uuid: option?.value ?? null })}
            error={errors.category_uuid}
            isDisabled={readOnly || !data.group_uuid}
          />
          {unitInGeneral && (
            <Select
              name="stock_unit"
              label={F.unit}
              placeholder={text.selectPlaceholder}
              options={units}
              value={pick(units, data.stock_unit)}
              onChange={(option: Option<string> | null) => onChange({ ...data, stock_unit: option?.value ?? null })}
              error={errors.stock_unit}
              isRequired
              isDisabled={readOnly}
            />
          )}
        </SimpleGrid>
      </FormSection>
    </Stack>
  );
}

// ---- Unidades e embalagens ---------------------------------------------------------------------------------------

export interface UnitsSectionProps extends RecordSectionProps {
  entries: FiscalCodeEntry[];
  entriesLoading: boolean;
  groupTaxation: GroupTaxation | null;
  groupName: string | null;
}

const EMPTY_PACKAGING = (): ProductPackaging => ({
  key: newRowKey('pk'),
  unit: null,
  use: 'purchase',
  conversion: 'multiply',
  factor: null,
  gross_weight: null,
  net_weight: null,
  gtin_mode: null,
  gtin: null,
  is_active: true,
});

/** A linha de cadastro das embalagens: o rascunho, a linha em edição (`null` = adicionando) e se já tentou gravar. */
interface PackagingEntry {
  draft: ProductPackaging;
  editing: number | null;
  tried: boolean;
}

const NEW_PACKAGING_ENTRY = (): PackagingEntry => ({ draft: EMPTY_PACKAGING(), editing: null, tried: false });

const formatQty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 4 });

export function UnitsSection({
  data,
  onChange,
  errors,
  options,
  readOnly,
  entries,
  entriesLoading,
  groupTaxation,
  groupName,
}: UnitsSectionProps) {
  const text = useRecordText();
  const F = text.units.fields;
  const units = unitOptions(options);
  const uses: Option<string>[] = (['purchase', 'sale', 'both'] as PackagingUse[]).map((value) => ({
    value,
    label: text.units.uses[value],
  }));
  const conversions: Option<string>[] = (['multiply', 'divide'] as ConversionKind[]).map((value) => ({
    value,
    label: text.units.conversions[value],
  }));
  const gtinModes: Option<string>[] = (['gtin', 'none'] as GtinMode[]).map((value) => ({
    value,
    label: text.units.gtinModes[value],
  }));

  // Unidade tributável: da tributação padrão do grupo quando o produto não define (D-51).
  const groupTaxUnit = groupTaxation?.tax_unit ?? null;
  const taxUnit = data.fiscal.tax_unit ?? groupTaxUnit;
  const fromGroup = valueFromGroup('tax_unit', data.fiscal, {
    product_type: null,
    taxation: groupTaxation,
  });
  const setTaxUnit = (code: string | null) =>
    onChange({
      ...data,
      fiscal: { ...data.fiscal, tax_unit: code && code === groupTaxUnit ? null : code },
    });

  const stockName = options?.units.find((u) => u.code === data.stock_unit)?.code ?? '';
  const equivalence = (packaging: ProductPackaging) => {
    const qty = packagingInStockUnit(packaging);
    if (!qty || !packaging.unit) return null;
    return text.units.equivalence
      .replace('{unit}', packaging.unit)
      .replace('{qty}', formatQty(qty))
      .replace('{stock}', stockName)
      .trim();
  };

  // Linha de cadastro das embalagens (08/12/2026): rascunho local; "Adicionar" confere com as mesmas regras e frases
  // da ficha (`productRecordProblems`) e só então joga a linha na tabela.
  const [entry, setEntry] = useState<PackagingEntry>(NEW_PACKAGING_ENTRY);
  const { draft } = entry;
  useEffect(() => {
    if (readOnly) setEntry(NEW_PACKAGING_ENTRY());
  }, [readOnly]);
  const setDraft = (patch: Partial<ProductPackaging>) => setEntry((current) => ({ ...current, draft: { ...current.draft, ...patch } }));

  // A linha em edição sai da lista e o rascunho entra no fim: a repetição sempre acusa no rascunho.
  const others = data.packagings.filter((_, i) => i !== entry.editing);
  const draftProblems = Object.entries(
    productRecordProblems({ ...data, packagings: [...others, draft] }, { agroKind: null, warehouseFarm: () => null })
  )
    .filter(([key]) => key.startsWith(`packagings.${others.length}.`))
    .map(([key, problem]) => [key.slice(`packagings.${others.length}.`.length), text.problems[problem]] as const);
  const draftErrors: Partial<Record<keyof ProductPackaging, string>> = entry.tried ? Object.fromEntries(draftProblems) : {};

  function submitDraft() {
    if (draftProblems.length > 0) {
      setEntry((current) => ({ ...current, tried: true }));
      return;
    }
    const packagings =
      entry.editing === null
        ? [...data.packagings, draft]
        : data.packagings.map((p, i) => (i === entry.editing ? draft : p));
    onChange({ ...data, packagings });
    setEntry(NEW_PACKAGING_ENTRY());
  }

  // Situação direto na linha: não abre a edição; se a linha está em edição, o rascunho acompanha.
  function setActive(index: number, is_active: boolean) {
    onChange({
      ...data,
      packagings: data.packagings.map((p, i) => (i === index ? { ...p, is_active } : p)),
    });
    if (entry.editing === index) setDraft({ is_active });
  }

  function removePackaging(index: number) {
    onChange({ ...data, packagings: data.packagings.filter((_, i) => i !== index) });
    if (entry.editing === index) setEntry(NEW_PACKAGING_ENTRY());
    else if (entry.editing !== null && entry.editing > index) setEntry({ ...entry, editing: entry.editing - 1 });
  }

  const packagingColumns: SimpleTableColumn[] = [
    // Mínimos somando ~850px com as ações: cabe na ficha em 1440px; abaixo, a tabela rola.
    { key: 'unit', header: F.unit, sticky: true, minWidth: '100px' },
    { key: 'use', header: F.use, minWidth: '110px' },
    { key: 'conversion', header: F.conversion, minWidth: '130px' },
    { key: 'gross', header: F.grossWeight, align: 'right', minWidth: '100px' },
    { key: 'net', header: F.netWeight, align: 'right', minWidth: '100px' },
    { key: 'gtin', header: F.gtinMode, minWidth: '130px' },
    { key: 'status', header: text.units.columns.status, minWidth: '90px' },
  ];
  const weight = (value: number | null) =>
    value === null ? '—' : value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const packagingRows: EntryTableRow[] = data.packagings.map((packaging, index) => {
    // Erro de uma linha já gravada (dado antigo, unidade de estoque trocada): aparece na própria linha e conta na aba.
    const rowErrors = Object.entries(errors).filter(([key]) => key.startsWith(`packagings.${index}.`));
    const name = packaging.unit ?? String(index + 1);
    return {
      key: packaging.key,
      name,
      cells: {
        unit: (
          <Box data-testid={`packaging-${index}`}>
            <Text fontWeight="semibold">{packaging.unit ?? '—'}</Text>
            {rowErrors.map(([key, message]) => (
              <Text key={key} fontSize="sm" color="feedBack.errorMain">
                {message}
              </Text>
            ))}
          </Box>
        ),
        use: text.units.uses[packaging.use],
        conversion: equivalence(packaging) ?? '—',
        gross: weight(packaging.gross_weight),
        net: weight(packaging.net_weight),
        gtin:
          packaging.gtin_mode === 'none'
            ? text.units.gtinModes.none
            : packaging.gtin_mode === 'gtin'
              ? (packaging.gtin ?? '—')
              : '—',
        // Na edição, interruptor na própria linha (ativa/inativa direto, sem abrir a linha); no detalhe, a etiqueta de
        // situação, como no resto das fichas em leitura (08/12/2026).
        status: readOnly ? (
          <StatusTag
            size="sm"
            label={packaging.is_active ? text.units.statuses.active : text.units.statuses.inactive}
            color={packaging.is_active ? 'green.600' : 'semanticNeutral.400'}
          />
        ) : (
          <Switch
            size="sm"
            checked={packaging.is_active}
            aria-label={`${F.isActive} ${name}`}
            onCheckedChange={(details: { checked: boolean }) => setActive(index, details.checked)}
          >
            {packaging.is_active ? text.units.statuses.active : text.units.statuses.inactive}
          </Switch>
        ),
      },
    };
  });

  return (
    <Stack gap={6}>
      <FormSection title={text.units.sections.stock}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Select
            name="stock_unit"
            label={F.stockUnit}
            tooltip={text.units.hints.stockUnit}
            placeholder={text.selectPlaceholder}
            options={units}
            value={pick(units, data.stock_unit)}
            onChange={(option: Option<string> | null) => onChange({ ...data, stock_unit: option?.value ?? null })}
            error={errors.stock_unit}
            isRequired
            isDisabled={readOnly}
          />
          <Stack gap={2}>
            <FiscalCodeSelect
              name="fiscal.tax_unit"
              label={F.taxUnit}
              kind="unidade_tributavel"
              entries={entries}
              value={taxUnit}
              onChange={setTaxUnit}
              error={errors['fiscal.tax_unit']}
              hint={text.units.hints.taxUnit}
              isRequired={data.fiscal.issues_invoice}
              disabled={readOnly}
              loading={entriesLoading}
            />
            {groupTaxUnit && (
              <Flex align="center" gap={3} wrap="wrap">
                {fromGroup ? (
                  <ValueOrigin origin="group" name={groupName} />
                ) : (
                  <>
                    <ValueOrigin origin="product" />
                    {!readOnly && (
                      <Button
                        title={text.actions.useGroup}
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={() => setTaxUnit(null)}
                      />
                    )}
                  </>
                )}
              </Flex>
            )}
          </Stack>
        </SimpleGrid>
      </FormSection>

      <FormSection title={text.units.sections.packagings} hint={text.units.hints.conversion}>
        {/* 08/12/2026 (dono): campos acima + tabela que acumula, no padrão das Alçadas (`EntryTable` do kit).
            ~~Um bloco grande de campos por embalagem (`RepeaterList`)~~. */}
        <EntryTable
          readOnly={readOnly}
          actionsPlacement="below"
          editingIndex={entry.editing}
          onSubmit={submitDraft}
          onCancel={() => setEntry(NEW_PACKAGING_ENTRY())}
          onEdit={(index) =>
            setEntry({ draft: { ...data.packagings[index] }, editing: index, tried: false })
          }
          onRemove={removePackaging}
          labels={{
            add: text.units.addPackaging,
            save: text.units.savePackaging,
            cancel: text.actions.cancel,
            actions: text.units.columns.actions,
            editing: text.units.editingRow,
            edit: text.units.editPackaging,
            remove: text.units.removePackaging,
          }}
          columns={packagingColumns}
          rows={packagingRows}
          ariaLabel={text.units.sections.packagings}
          emptyText={text.units.emptyPackagings}
          fields={
            <SimpleGrid columns={{ base: 1, md: 4 }} gap={4} data-testid="packaging-entry">
              <Select
                name="packaging_entry.unit"
                label={F.unit}
                placeholder={text.selectPlaceholder}
                options={units}
                value={pick(units, draft.unit)}
                onChange={(option: Option<string> | null) => setDraft({ unit: option?.value ?? null })}
                error={draftErrors.unit}
                isRequired
              />
              <Select
                name="packaging_entry.use"
                label={F.use}
                options={uses}
                value={pick(uses, draft.use)}
                onChange={(option: Option<string> | null) =>
                  setDraft({ use: (option?.value as PackagingUse) ?? 'purchase' })
                }
                noClearable
              />
              <Select
                name="packaging_entry.conversion"
                label={F.conversion}
                options={conversions}
                value={pick(conversions, draft.conversion)}
                onChange={(option: Option<string> | null) =>
                  setDraft({ conversion: (option?.value as ConversionKind) ?? 'multiply' })
                }
                noClearable
              />
              <NumberInput
                name="packaging_entry.factor"
                label={F.factor}
                allowDot
                decimalPlaces={4}
                value={draft.factor}
                onValueChange={(factor) => setDraft({ factor })}
                error={draftErrors.factor}
                helperText={draftErrors.factor ? undefined : (equivalence(draft) ?? undefined)}
                isRequired
              />
              <NumberInput
                name="packaging_entry.gross_weight"
                label={F.grossWeight}
                allowDot
                decimalPlaces={3}
                value={draft.gross_weight}
                onValueChange={(gross_weight) => setDraft({ gross_weight })}
                error={draftErrors.gross_weight}
              />
              <NumberInput
                name="packaging_entry.net_weight"
                label={F.netWeight}
                allowDot
                decimalPlaces={3}
                value={draft.net_weight}
                onValueChange={(net_weight) => setDraft({ net_weight })}
                error={draftErrors.net_weight}
              />
              <Select
                name="packaging_entry.gtin_mode"
                label={F.gtinMode}
                tooltip={text.units.hints.gtin}
                placeholder={text.selectPlaceholder}
                options={gtinModes}
                value={pick(gtinModes, draft.gtin_mode)}
                onChange={(option: Option<string> | null) =>
                  setDraft({
                    gtin_mode: (option?.value as GtinMode) ?? null,
                    gtin: option?.value === 'gtin' ? draft.gtin : null,
                  })
                }
                error={draftErrors.gtin_mode}
                isRequired
              />
              {draft.gtin_mode === 'gtin' && (
                <Input
                  name="packaging_entry.gtin"
                  label={F.gtin}
                  inputMode="numeric"
                  maxLength={14}
                  value={draft.gtin ?? ''}
                  onChange={(event) => setDraft({ gtin: event.target.value.replace(/\D/g, '') || null })}
                  error={draftErrors.gtin}
                  isRequired
                />
              )}
              {/* 08/12/2026 (dono): ~~"Embalagem ativa" na linha de entrada~~ — a embalagem nasce ativa; a situação muda
                  pelo interruptor da própria linha da tabela. */}
            </SimpleGrid>
          }
        />
      </FormSection>
    </Stack>
  );
}

// ---- Estoque e rastreio ------------------------------------------------------------------------------------------

export interface StockSectionProps extends RecordSectionProps {
  agroKind: ProductAgroKind | null;
  /** Imobilizado não rastreia lote, validade nem fabricação (PR-12): a aba fica só com o estoque por fazenda. */
  tracking?: boolean;
}

const EMPTY_FARM = (): ProductFarmStock => ({
  key: newRowKey('fm'),
  farm_uuid: null,
  min_stock: null,
  warehouse_uuid: null,
  cost_center_uuid: null,
});

export function StockSection({
  data,
  onChange,
  errors,
  options,
  readOnly,
  agroKind,
  tracking = true,
}: StockSectionProps) {
  const text = useRecordText();
  const F = text.stock.fields;
  const stock = data.stock;
  const setStock = (patch: Partial<ProductRecordData['stock']>) => onChange({ ...data, stock: { ...stock, ...patch } });
  const setFarm = (index: number, patch: Partial<ProductFarmStock>) =>
    setStock({ farms: stock.farms.map((f, i) => (i === index ? { ...f, ...patch } : f)) });
  const farms: Option<string>[] = (options?.farms ?? []).map((f) => ({
    value: f.uuid,
    label: f.name,
  }));
  const categories: Option<string>[] = (options?.financial_categories ?? []).map((c) => ({
    value: c.uuid,
    label: c.name,
  }));
  const seed = agroKind === 'semente';

  return (
    <Stack gap={6}>
      <FormSection title={text.stock.sections.control}>
        <ToggleRow
          label={F.controlsStock}
          hint={text.stock.hints.controlsStock}
          checked={stock.controls_stock}
          onChange={(controls_stock) => setStock({ controls_stock })}
          disabled={readOnly}
        />
      </FormSection>

      {tracking && (
        <FormSection title={text.stock.sections.tracking} hint={text.stock.hints.tracking}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={2}>
            <ToggleRow
              label={F.lot}
              checked={stock.requires_lot}
              onChange={(v) => setStock({ requires_lot: v })}
              disabled={readOnly}
            />
            <ToggleRow
              label={F.expiry}
              checked={stock.requires_expiry}
              onChange={(v) => setStock({ requires_expiry: v })}
              disabled={readOnly}
            />
            <ToggleRow
              label={F.manufacture}
              checked={stock.requires_manufacture_date}
              onChange={(v) => setStock({ requires_manufacture_date: v })}
              disabled={readOnly}
            />
            {seed && (
              <>
                <ToggleRow
                  label={F.germination}
                  checked={stock.requires_germination}
                  onChange={(v) => setStock({ requires_germination: v })}
                  disabled={readOnly}
                />
                <ToggleRow
                  label={F.purity}
                  checked={stock.requires_purity}
                  onChange={(v) => setStock({ requires_purity: v })}
                  disabled={readOnly}
                />
              </>
            )}
          </SimpleGrid>
        </FormSection>
      )}

      <FormSection title={text.stock.sections.farms} hint={text.stock.hints.farms}>
        {stock.controls_stock ? (
          <RepeaterList
            count={stock.farms.length}
            rowKey={(index) => stock.farms[index].key}
            align="start"
            addLabel={text.stock.addFarm}
            emptyText={text.stock.emptyFarms}
            disabled={readOnly}
            onAdd={() => setStock({ farms: [...stock.farms, EMPTY_FARM()] })}
            onRemove={(index) => setStock({ farms: stock.farms.filter((_, i) => i !== index) })}
            renderRow={(index) => {
              const row = stock.farms[index];
              const at = `stock.farms.${index}`;
              const warehouses: Option<string>[] = (options?.warehouses ?? [])
                .filter((w) => w.farm_uuid === row.farm_uuid)
                .map((w) => ({ value: w.uuid, label: w.name }));
              const centers: Option<string>[] = (options?.cost_centers ?? [])
                .filter((c) => c.farm_uuid === row.farm_uuid)
                .map((c) => ({ value: c.uuid, label: c.name }));
              return (
                <SimpleGrid columns={{ base: 1, md: 4 }} gap={4} data-testid={`farm-${index}`}>
                  <Select
                    name={`${at}.farm_uuid`}
                    label={F.farm}
                    placeholder={text.selectPlaceholder}
                    options={farms}
                    value={pick(farms, row.farm_uuid)}
                    // Trocar a fazenda limpa o armazém e o centro de custo (são de cada fazenda).
                    onChange={(option: Option<string> | null) =>
                      setFarm(index, {
                        farm_uuid: option?.value ?? null,
                        warehouse_uuid: null,
                        cost_center_uuid: null,
                      })
                    }
                    error={errors[`${at}.farm_uuid`]}
                    isRequired
                    isDisabled={readOnly}
                  />
                  <NumberInput
                    name={`${at}.min_stock`}
                    label={`${F.minStock}${data.stock_unit ? ` (${data.stock_unit})` : ''}`}
                    allowDot
                    decimalPlaces={2}
                    value={row.min_stock}
                    onValueChange={(min_stock) => setFarm(index, { min_stock })}
                    error={errors[`${at}.min_stock`]}
                    disabled={readOnly}
                  />
                  <Select
                    name={`${at}.warehouse_uuid`}
                    label={F.warehouse}
                    placeholder={text.selectPlaceholder}
                    options={warehouses}
                    value={pick(warehouses, row.warehouse_uuid)}
                    onChange={(option: Option<string> | null) =>
                      setFarm(index, { warehouse_uuid: option?.value ?? null })
                    }
                    error={errors[`${at}.warehouse_uuid`]}
                    isDisabled={readOnly || !row.farm_uuid}
                  />
                  <Select
                    name={`${at}.cost_center_uuid`}
                    label={F.costCenter}
                    placeholder={text.selectPlaceholder}
                    options={centers}
                    value={pick(centers, row.cost_center_uuid)}
                    onChange={(option: Option<string> | null) =>
                      setFarm(index, { cost_center_uuid: option?.value ?? null })
                    }
                    error={errors[`${at}.cost_center_uuid`]}
                    isDisabled={readOnly || !row.farm_uuid}
                  />
                </SimpleGrid>
              );
            }}
          />
        ) : (
          <Text fontSize="md" color="fg.muted">
            {text.stock.noStockControl}
          </Text>
        )}
      </FormSection>

      <FormSection title={text.stock.sections.finance}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Select
            name="stock.financial_category_uuid"
            label={F.financialCategory}
            tooltip={text.stock.hints.financialCategory}
            placeholder={text.selectPlaceholder}
            options={categories}
            value={pick(categories, stock.financial_category_uuid)}
            onChange={(option: Option<string> | null) => setStock({ financial_category_uuid: option?.value ?? null })}
            isDisabled={readOnly}
          />
        </SimpleGrid>
      </FormSection>
    </Stack>
  );
}

// ---- Fornecedores (D-50) -----------------------------------------------------------------------------------------

const EMPTY_LINK = (isDefault: boolean): ProductSupplierLink => ({
  key: newRowKey('sp'),
  supplier_uuid: null,
  supplier_code: null,
  unit: null,
  conversion: 'multiply',
  factor: 1,
  is_default: isDefault,
});

export function SuppliersSection({ data, onChange, errors, options, readOnly }: RecordSectionProps) {
  const text = useRecordText();
  const F = text.suppliers.fields;
  const suppliers: Option<string>[] = (options?.suppliers ?? []).map((s) => ({
    value: s.uuid,
    label: s.name,
  }));
  const units = unitOptions(options);
  const conversions: Option<string>[] = (['multiply', 'divide'] as ConversionKind[]).map((value) => ({
    value,
    label: text.units.conversions[value],
  }));
  const setLink = (index: number, patch: Partial<ProductSupplierLink>) =>
    onChange({
      ...data,
      suppliers: data.suppliers.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    });
  /** Um só fornecedor padrão: marcar um desmarca os outros. */
  const makeDefault = (index: number, checked: boolean) =>
    onChange({
      ...data,
      suppliers: data.suppliers.map((s, i) => ({
        ...s,
        is_default: i === index ? checked : checked ? false : s.is_default,
      })),
    });

  return (
    <Stack gap={3}>
      {errors['suppliers.default'] && (
        <Text fontSize="sm" color="feedBack.errorMain" role="alert">
          {errors['suppliers.default']}
        </Text>
      )}
      <RepeaterList
        count={data.suppliers.length}
        rowKey={(index) => data.suppliers[index].key}
        align="start"
        addLabel={text.suppliers.addSupplier}
        emptyText={text.suppliers.emptySuppliers}
        disabled={readOnly}
        onAdd={() =>
          onChange({
            ...data,
            suppliers: [...data.suppliers, EMPTY_LINK(data.suppliers.length === 0)],
          })
        }
        onRemove={(index) => {
          const remaining = data.suppliers.filter((_, i) => i !== index);
          // Saiu o padrão: o primeiro que sobrou passa a ser o padrão.
          if (data.suppliers[index].is_default && remaining.length > 0)
            remaining[0] = { ...remaining[0], is_default: true };
          onChange({ ...data, suppliers: remaining });
        }}
        renderRow={(index) => {
          const link = data.suppliers[index];
          const at = `suppliers.${index}`;
          return (
            <Stack
              gap={3}
              pb={2}
              borderBottomWidth="1px"
              borderColor="semanticNeutral.200"
              data-testid={`supplier-${index}`}
            >
              <SimpleGrid columns={{ base: 1, md: 5 }} gap={4}>
                <Select
                  name={`${at}.supplier_uuid`}
                  label={F.supplier}
                  placeholder={text.selectPlaceholder}
                  options={suppliers}
                  value={pick(suppliers, link.supplier_uuid)}
                  onChange={(option: Option<string> | null) => setLink(index, { supplier_uuid: option?.value ?? null })}
                  error={errors[`${at}.supplier_uuid`]}
                  isRequired
                  isDisabled={readOnly}
                />
                <Input
                  name={`${at}.supplier_code`}
                  label={F.code}
                  tooltip={text.suppliers.hints.code}
                  value={link.supplier_code ?? ''}
                  onChange={(event) => setLink(index, { supplier_code: event.target.value || null })}
                  error={errors[`${at}.supplier_code`]}
                  isRequired
                  disabled={readOnly}
                />
                <Select
                  name={`${at}.unit`}
                  label={F.unit}
                  placeholder={text.selectPlaceholder}
                  options={units}
                  value={pick(units, link.unit)}
                  onChange={(option: Option<string> | null) => setLink(index, { unit: option?.value ?? null })}
                  error={errors[`${at}.unit`]}
                  isRequired
                  isDisabled={readOnly}
                />
                <Select
                  name={`${at}.conversion`}
                  label={F.conversion}
                  options={conversions}
                  value={pick(conversions, link.conversion)}
                  onChange={(option: Option<string> | null) =>
                    setLink(index, { conversion: (option?.value as ConversionKind) ?? 'multiply' })
                  }
                  noClearable
                  isDisabled={readOnly}
                />
                <NumberInput
                  name={`${at}.factor`}
                  label={F.factor}
                  allowDot
                  decimalPlaces={4}
                  value={link.factor}
                  onValueChange={(factor) => setLink(index, { factor })}
                  error={errors[`${at}.factor`]}
                  isRequired
                  disabled={readOnly}
                />
              </SimpleGrid>
              <ToggleRow
                label={F.isDefault}
                hint={text.suppliers.hints.isDefault}
                checked={link.is_default}
                onChange={(checked) => makeDefault(index, checked)}
                disabled={readOnly}
              />
            </Stack>
          );
        }}
      />
    </Stack>
  );
}

// ---- Agronômico --------------------------------------------------------------------------------------------------

export interface AgronomicSectionProps extends RecordSectionProps {
  agroKind: ProductAgroKind;
}

const EMPTY_INGREDIENT = (): ActiveIngredient => ({
  key: newRowKey('ia'),
  ingredient_uuid: null,
  concentration: null,
  unit: null,
});

export function AgronomicSection({ data, onChange, errors, options, readOnly, agroKind }: AgronomicSectionProps) {
  const text = useRecordText();
  const F = text.agronomic.fields;
  const agro = data.agronomic;
  const setAgro = (patch: Partial<ProductRecordData['agronomic']>) =>
    onChange({ ...data, agronomic: { ...agro, ...patch } });
  const setIngredient = (index: number, patch: Partial<ActiveIngredient>) =>
    setAgro({
      active_ingredients: agro.active_ingredients.map((i, n) => (n === index ? { ...i, ...patch } : i)),
    });
  const ingredients: Option<string>[] = (options?.ingredients ?? []).map((i) => ({
    value: i.uuid,
    label: i.name,
  }));
  const concentrationUnits: Option<string>[] = (options?.concentration_units ?? []).map((u) => ({
    value: u.code,
    label: u.name,
  }));
  const classes: Option<string>[] = (options?.toxicological_classes ?? []).map((c) => ({
    value: c.code,
    label: c.name,
  }));
  const cultivars: Option<string>[] = (options?.cultivars ?? []).map((c) => ({
    value: c.uuid,
    label: `${c.name} · ${c.crop}`,
  }));
  const defensivo = agroKind === 'defensivo';

  return (
    <Stack gap={6}>
      {agroKind === 'semente' && (
        <FormSection title={text.agronomic.sections.seed}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <Select
              name="agronomic.cultivar_uuid"
              label={F.cultivar}
              placeholder={text.selectPlaceholder}
              options={cultivars}
              value={pick(cultivars, agro.cultivar_uuid)}
              onChange={(option: Option<string> | null) => setAgro({ cultivar_uuid: option?.value ?? null })}
              error={errors['agronomic.cultivar_uuid']}
              isRequired
              isDisabled={readOnly}
            />
          </SimpleGrid>
        </FormSection>
      )}

      <FormSection
        title={text.agronomic.sections.ingredients}
        hint={agroKind === 'fertilizante' ? text.agronomic.hints.ingredients : undefined}
      >
        <Stack gap={2}>
          {errors['agronomic.active_ingredients'] && (
            <Text fontSize="sm" color="feedBack.errorMain" role="alert">
              {errors['agronomic.active_ingredients']}
            </Text>
          )}
          <RepeaterList
            count={agro.active_ingredients.length}
            rowKey={(index) => agro.active_ingredients[index].key}
            align="start"
            addLabel={text.agronomic.addIngredient}
            emptyText={text.agronomic.emptyIngredients}
            disabled={readOnly}
            onAdd={() => setAgro({ active_ingredients: [...agro.active_ingredients, EMPTY_INGREDIENT()] })}
            onRemove={(index) => setAgro({ active_ingredients: agro.active_ingredients.filter((_, i) => i !== index) })}
            renderRow={(index) => {
              const ingredient = agro.active_ingredients[index];
              const at = `agronomic.active_ingredients.${index}`;
              return (
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
                  <Select
                    name={`${at}.ingredient_uuid`}
                    label={F.ingredient}
                    placeholder={text.selectPlaceholder}
                    options={ingredients}
                    value={pick(ingredients, ingredient.ingredient_uuid)}
                    onChange={(option: Option<string> | null) =>
                      setIngredient(index, { ingredient_uuid: option?.value ?? null })
                    }
                    error={errors[`${at}.ingredient_uuid`]}
                    isRequired
                    isDisabled={readOnly}
                  />
                  <NumberInput
                    name={`${at}.concentration`}
                    label={F.concentration}
                    allowDot
                    decimalPlaces={2}
                    value={ingredient.concentration}
                    onValueChange={(concentration) => setIngredient(index, { concentration })}
                    error={errors[`${at}.concentration`]}
                    isRequired
                    disabled={readOnly}
                  />
                  <Select
                    name={`${at}.unit`}
                    label={F.concentrationUnit}
                    placeholder={text.selectPlaceholder}
                    options={concentrationUnits}
                    value={pick(concentrationUnits, ingredient.unit)}
                    onChange={(option: Option<string> | null) => setIngredient(index, { unit: option?.value ?? null })}
                    error={errors[`${at}.unit`]}
                    isRequired
                    isDisabled={readOnly}
                  />
                </SimpleGrid>
              );
            }}
          />
        </Stack>
      </FormSection>

      <FormSection title={text.agronomic.sections.registry}>
        <Stack gap={4}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <Input
              name="agronomic.mapa_registry"
              label={F.mapa}
              tooltip={text.agronomic.hints.mapa}
              value={agro.mapa_registry ?? ''}
              onChange={(event) => setAgro({ mapa_registry: event.target.value || null })}
              error={errors['agronomic.mapa_registry']}
              isRequired={defensivo}
              disabled={readOnly}
            />
            {defensivo && (
              <Select
                name="agronomic.toxicological_class"
                label={F.toxClass}
                placeholder={text.selectPlaceholder}
                options={classes}
                value={pick(classes, agro.toxicological_class)}
                onChange={(option: Option<string> | null) => setAgro({ toxicological_class: option?.value ?? null })}
                error={errors['agronomic.toxicological_class']}
                isRequired
                isDisabled={readOnly}
              />
            )}
          </SimpleGrid>
          {defensivo && (
            <ToggleRow
              label={F.prescription}
              hint={text.agronomic.hints.prescription}
              checked={agro.requires_prescription}
              onChange={(requires_prescription) => setAgro({ requires_prescription })}
              disabled={readOnly}
            />
          )}
        </Stack>
      </FormSection>
    </Stack>
  );
}
