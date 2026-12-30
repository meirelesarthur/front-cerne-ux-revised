// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductSupplierCodesSection.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026; não portar enquanto a API não existir) — aba "Códigos nos fornecedores" da ficha do produto,
// com os nomes, as colunas e as regras do front oficial (`ProductSupplierCodesTab.tsx`): o código que cada fornecedor
// usa para este produto, a unidade da nota (opcional) e o fator de conversão; a última Operação e a data da mudança
// vêm gravadas. O fornecedor padrão é uma marca do FORNECEDOR (vale para todas as linhas dele): o produto pode ficar
// sem padrão, e fornecedor inativo não pode ser marcado.
// Apresentação do kit: cadastro em linha + tabela (`EntryTable`), como as embalagens; a gravação é a da ficha
// (Salvar), não linha a linha. Excluir pergunta antes e avisa quando é o último código do fornecedor padrão.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { Input } from '@/components/Form/Input';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/checkbox';
import { EntryTable, type EntryTableRow } from '@/components/ui/EntryTable';
import type { SimpleTableColumn } from '@/components/ui/SimpleTable';
import { Switch } from '@/components/ui/switch';

import { useLanguage } from '@/hooks/useLanguage';

import {
  defaultSupplierOf,
  packagingInStockUnit,
  productRecordProblems,
  type ProductSupplierLink,
  withDefaultSupplier,
} from '@/utils/productRecordRules';

import { dateTimeBr, fill } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';

import type { Option } from '@/@types/option';

import { newRowKey, type RecordSectionProps } from './ProductRecordSections';

const EMPTY_LINK = (): ProductSupplierLink => ({
  key: newRowKey('sp'),
  supplier_uuid: null,
  supplier_code: null,
  unit: null,
  conversion: 'multiply',
  factor: 1,
  is_default: false,
  last_operation: null,
  updated_at: null,
});

/** A linha de cadastro: o rascunho, a caixa do padrão, a linha em edição (`null` = adicionando) e se já tentou gravar. */
interface CodeEntry {
  draft: ProductSupplierLink;
  setDefault: boolean;
  editing: number | null;
  tried: boolean;
}

const NEW_ENTRY = (): CodeEntry => ({ draft: EMPTY_LINK(), setDefault: false, editing: null, tried: false });

const factorText = (link: ProductSupplierLink) =>
  packagingInStockUnit(link)?.toLocaleString('pt-BR', { maximumFractionDigits: 6 }) ?? '—';

export function ProductSupplierCodesSection({ data, onChange, errors, options, readOnly }: RecordSectionProps) {
  const { languageGB } = useLanguage();
  const record = languageGB.productRecord;
  const text = record.suppliers;
  const links = data.suppliers;

  const supplierOf = (uuid: string | null) => options?.suppliers.find((s) => s.uuid === uuid) ?? null;
  const isInactive = (uuid: string | null) => supplierOf(uuid)?.is_enabled === false;
  const supplierOptions: Option<string>[] = (options?.suppliers ?? []).map((s) => ({ value: s.uuid, label: s.name }));

  const defaultUuid = defaultSupplierOf(links);
  const summary = !defaultUuid
    ? text.summaryNone
    : fill(isInactive(defaultUuid) ? text.summaryInactive : text.summaryCurrent, {
        name: supplierOf(defaultUuid)?.name ?? '—',
      });

  const [entry, setEntry] = useState<CodeEntry>(NEW_ENTRY);
  const [removing, setRemoving] = useState<number | null>(null);
  const { draft } = entry;
  useEffect(() => {
    if (readOnly) setEntry(NEW_ENTRY());
  }, [readOnly]);
  const setDraft = (patch: Partial<ProductSupplierLink>) =>
    setEntry((current) => ({ ...current, draft: { ...current.draft, ...patch } }));

  // A linha em edição sai da lista e o rascunho entra no fim: a repetição sempre acusa no rascunho.
  const others = links.filter((_, i) => i !== entry.editing);
  const at = `suppliers.${others.length}.`;
  const draftProblems = Object.entries(
    productRecordProblems({ ...data, suppliers: [...others, draft] }, { agroKind: null, warehouseFarm: () => null })
  )
    .filter(([key]) => key.startsWith(at))
    .map(([key, problem]) => [key.slice(at.length), record.problems[problem]] as const);
  const draftErrors: Partial<Record<keyof ProductSupplierLink, string>> = entry.tried
    ? Object.fromEntries(draftProblems)
    : {};

  /** Grava a lista com o padrão certo: a marca passa para outra linha do mesmo fornecedor ou some com a última. */
  const commit = (next: ProductSupplierLink[], supplierUuid: string | null) =>
    onChange({ ...data, suppliers: withDefaultSupplier(next, supplierUuid) });

  function submit() {
    if (draftProblems.length > 0) {
      setEntry((current) => ({ ...current, tried: true }));
      return;
    }
    const line: ProductSupplierLink = { ...draft, supplier_code: draft.supplier_code?.trim() ?? null };
    const next = entry.editing === null ? [...links, line] : links.map((l, i) => (i === entry.editing ? line : l));
    commit(next, entry.setDefault ? line.supplier_uuid : defaultUuid);
    setEntry(NEW_ENTRY());
  }

  function remove(index: number) {
    commit(
      links.filter((_, i) => i !== index),
      defaultUuid
    );
    if (entry.editing === index) setEntry(NEW_ENTRY());
    else if (entry.editing !== null && entry.editing > index) setEntry({ ...entry, editing: entry.editing - 1 });
    setRemoving(null);
  }

  const removed = removing === null ? null : (links[removing] ?? null);
  const removesDefault =
    !!removed &&
    removed.supplier_uuid === defaultUuid &&
    links.filter((l) => l.supplier_uuid === removed.supplier_uuid).length === 1;

  const columns: SimpleTableColumn[] = [
    { key: 'provider', header: text.columns.provider, sticky: true, minWidth: '200px' },
    { key: 'code', header: text.columns.code, minWidth: '130px' },
    { key: 'unit', header: text.columns.unit, minWidth: '80px' },
    { key: 'factor', header: text.columns.factor, align: 'right', minWidth: '80px' },
    { key: 'operation', header: text.columns.lastOperation, minWidth: '150px' },
    { key: 'updated', header: text.columns.updated, minWidth: '130px' },
    ...(readOnly ? [] : [{ key: 'default', header: text.columns.isDefault, minWidth: '130px' }]),
  ];

  const rows: EntryTableRow[] = links.map((link, index) => {
    // Recusa de uma linha já na tabela (código ligado a outro produto, dado antigo): aparece na própria linha.
    const rowErrors = Object.entries(errors).filter(([key]) => key.startsWith(`suppliers.${index}.`));
    const supplier = supplierOf(link.supplier_uuid);
    const isDefault = !!link.supplier_uuid && link.supplier_uuid === defaultUuid;
    const inactive = isInactive(link.supplier_uuid);
    const action = isDefault ? text.unsetDefault : inactive ? text.inactiveCannotDefault : text.setDefault;
    return {
      key: link.key,
      name: link.supplier_code ?? String(index + 1),
      cells: {
        provider: (
          <Box data-testid={`supplier-${index}`}>
            <Flex align="center" gap={2} wrap="wrap">
              <Text fontWeight="semibold">{supplier?.name ?? '—'}</Text>
              {isDefault && (
                <Badge
                  label={inactive ? text.defaultBadgeInactive : text.defaultBadge}
                  variant={inactive ? 'warning' : 'success'}
                />
              )}
            </Flex>
            {supplier?.document && (
              <Text fontSize="sm" color="fg.muted">
                {supplier.document}
              </Text>
            )}
            {rowErrors.map(([key, message]) => (
              <Text key={key} fontSize="sm" color="feedBack.errorMain">
                {message}
              </Text>
            ))}
          </Box>
        ),
        code: link.supplier_code ?? '—',
        unit: link.unit || '—',
        factor: factorText(link),
        operation: link.last_operation ?? '—',
        updated: link.updated_at ? dateTimeBr(link.updated_at) : '—',
        default: (
          <Switch
            size="sm"
            checked={isDefault}
            disabled={!isDefault && (inactive || !link.supplier_uuid)}
            title={action}
            aria-label={`${action}: ${supplier?.name ?? ''} ${link.supplier_code ?? ''}`}
            onCheckedChange={(details: { checked: boolean }) =>
              commit(links, details.checked ? link.supplier_uuid : null)
            }
          />
        ),
      },
    };
  });

  return (
    <FormSection title={record.tabs.suppliers} hint={text.description}>
      <Stack gap={3}>
        <Text
          fontSize="sm"
          color={isInactive(defaultUuid) ? 'feedBack.warnMain' : 'fg.muted'}
          data-testid="default-provider-summary"
        >
          {summary}
        </Text>
        {errors['suppliers.default'] && (
          <Text fontSize="sm" color="feedBack.errorMain" role="alert">
            {errors['suppliers.default']}
          </Text>
        )}
        <EntryTable
          readOnly={readOnly}
          actionsPlacement="below"
          editingIndex={entry.editing}
          onSubmit={submit}
          onCancel={() => setEntry(NEW_ENTRY())}
          onEdit={(index) => {
            const link = links[index];
            // O oficial só tem o fator (quantidade do produto por unidade do fornecedor): "dividir" vira o fator direto.
            setEntry({
              draft: { ...link, conversion: 'multiply', factor: packagingInStockUnit(link) ?? link.factor },
              setDefault: false,
              editing: index,
              tried: false,
            });
          }}
          onRemove={setRemoving}
          labels={{
            add: text.add,
            save: text.saveRow,
            cancel: record.actions.cancel,
            actions: text.columns.actions,
            editing: text.editingRow,
            edit: text.editRow,
            remove: text.removeRow,
          }}
          columns={columns}
          rows={rows}
          ariaLabel={text.ariaLabel}
          emptyText={text.empty}
          fields={
            <Stack gap={3} data-testid="supplier-code-entry">
              <SimpleGrid columns={{ base: 1, md: 4 }} gap={4}>
                <Select
                  name="supplier_entry.supplier_uuid"
                  label={text.fields.supplier}
                  placeholder={text.placeholders.supplier}
                  options={supplierOptions}
                  value={supplierOptions.find((o) => o.value === draft.supplier_uuid) ?? null}
                  onChange={(option: Option<string> | null) => {
                    const uuid = option?.value ?? null;
                    setEntry((current) => ({
                      ...current,
                      setDefault: current.setDefault && !isInactive(uuid),
                      draft: { ...current.draft, supplier_uuid: uuid },
                    }));
                  }}
                  error={draftErrors.supplier_uuid}
                  isRequired
                />
                <Input
                  name="supplier_entry.supplier_code"
                  label={text.fields.code}
                  placeholder={text.placeholders.code}
                  maxLength={60}
                  value={draft.supplier_code ?? ''}
                  onChange={(event) => setDraft({ supplier_code: event.target.value || null })}
                  error={draftErrors.supplier_code}
                  isRequired
                />
                <Input
                  name="supplier_entry.unit"
                  label={text.fields.unit}
                  tooltip={text.hints.unit}
                  placeholder={text.placeholders.unit}
                  maxLength={6}
                  value={draft.unit ?? ''}
                  onChange={(event) => setDraft({ unit: event.target.value.toUpperCase() || null })}
                />
                <NumberInput
                  name="supplier_entry.factor"
                  label={text.fields.factor}
                  tooltip={text.hints.factor}
                  allowDot
                  decimalPlaces={6}
                  value={draft.factor}
                  onValueChange={(factor) => setDraft({ factor })}
                  error={draftErrors.factor}
                  isRequired
                />
              </SimpleGrid>
              <Checkbox
                checked={entry.setDefault}
                disabled={isInactive(draft.supplier_uuid)}
                title={isInactive(draft.supplier_uuid) ? text.inactiveCannotDefault : undefined}
                onCheckedChange={(details: { checked: boolean | 'indeterminate' }) =>
                  setEntry((current) => ({ ...current, setDefault: details.checked === true }))
                }
              >
                {text.setDefault}
              </Checkbox>
            </Stack>
          }
        />
      </Stack>
      <DeleteConfirmDialog
        isOpen={!!removed}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing !== null && remove(removing)}
        title={fill(text.removeTitle, { code: removed?.supplier_code ?? '' })}
        description={text.removeDescription}
        warningText={removesDefault ? text.lastCodeWarning : undefined}
        confirmButtonText={text.removeConfirm}
        hideQuestionMark
      />
    </FormSection>
  );
}
