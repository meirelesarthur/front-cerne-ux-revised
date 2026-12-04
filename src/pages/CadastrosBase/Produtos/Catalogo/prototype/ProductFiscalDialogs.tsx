// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalDialogs.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — diálogos da etapa Fiscal do
// produto (ESP-11):
//   - "Sim" → "Não" (regra 2): mostra o que deixa de ser usado e oferece "Desativar o uso fiscal e manter os
//     dados" (padrão) ou "Apagar a classificação";
//   - apagar a classificação: confirmação REFORÇADA (C-05, `clear_product_classification`);
//   - aplicar modelo e copiar de outro produto (regra 7): prévia "antes e depois" e confirmação.
// Nada é gravado aqui: o resultado volta para a etapa e só vai para o servidor ao salvar o produto.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { SelectCombobox } from '@/components/Form/SelectCombobox';
import { ChoiceCardGroup } from '@/components/ui/ChoiceCardGroup';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';

import type { FiscalCodeEntry } from '@/utils/fiscalCodeRules';
import {
  applyFiscalTemplate,
  classificationChanges,
  copyFiscalClassification,
  type ProductFiscalClassification,
} from '@/utils/productFiscalCompleteness';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  listProductFiscalSources,
  listProductFiscalTemplates,
  productFiscalQueryKey,
} from '@/pages/Fiscal/prototype/productFiscalService';

import { ClassificationPreview, useProductFiscalLabels } from './productFiscalView';

type StopChoice = 'keep' | 'clear';

/** "Este produto deixa de sair com nota?" — manter (padrão) ou apagar. */
export function StopFiscalUseDialog({
  isOpen,
  onClose,
  filledCount,
  onKeep,
  onClear,
}: {
  isOpen: boolean;
  onClose: () => void;
  filledCount: number;
  onKeep: () => void;
  onClear: () => void;
}) {
  const { text } = useProductFiscalLabels();
  const t = text.stop;
  const [choice, setChoice] = useState<StopChoice>('keep');
  useEffect(() => {
    if (isOpen) setChoice('keep');
  }, [isOpen]);

  return (
    <ProportionalConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      action="stop_product_fiscal_use"
      title={t.title}
      confirmLabel={choice === 'keep' ? t.confirmKeep : t.confirmClear}
      onConfirm={() => (choice === 'keep' ? onKeep() : onClear())}
      description={
        <Stack gap={4}>
          <Text>{countLabel(filledCount, t.descriptionOne, t.descriptionMany)}</Text>
          <ChoiceCardGroup
            ariaLabel={t.choiceLabel}
            value={choice}
            onChange={(key) => setChoice(key as StopChoice)}
            options={[
              { key: 'keep', title: t.keepTitle, value: t.keepValue, description: t.keepDescription },
              { key: 'clear', title: t.clearTitle, value: t.clearValue, description: t.clearDescription },
            ]}
          />
        </Stack>
      }
    />
  );
}

/** Apagar a classificação: confirmação reforçada, com o resumo. */
export function ClearClassificationDialog({
  isOpen,
  onClose,
  filledCount,
  onConfirm,
}: {
  isOpen: boolean;
  onClose: () => void;
  filledCount: number;
  onConfirm: () => void;
}) {
  const { text } = useProductFiscalLabels();
  const t = text.clear;
  return (
    <ProportionalConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      action="clear_product_classification"
      title={t.title}
      description={t.description}
      summary={[countLabel(filledCount, t.summaryFieldsOne, t.summaryFieldsMany), t.summaryNoInvoice, t.summaryHistory]}
      confirmLabel={t.confirm}
      destructive
      onConfirm={onConfirm}
    />
  );
}

/** Aplicar modelo de tributação: escolhe o modelo, vê o antes e depois e confirma. */
export function ApplyTemplateDialog({
  isOpen,
  onClose,
  current,
  entries,
  onApply,
}: {
  isOpen: boolean;
  onClose: () => void;
  current: ProductFiscalClassification;
  entries: FiscalCodeEntry[];
  onApply: (next: ProductFiscalClassification) => void;
}) {
  const { text } = useProductFiscalLabels();
  const t = text.template;
  const templates = useQuery({
    queryKey: [productFiscalQueryKey.templates],
    queryFn: listProductFiscalTemplates,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });
  const [templateUuid, setTemplateUuid] = useState<string | null>(null);
  useEffect(() => {
    if (isOpen) setTemplateUuid(null);
  }, [isOpen]);

  const template = templates.data?.find((tpl) => tpl.uuid === templateUuid) ?? null;
  const next = useMemo(() => (template ? applyFiscalTemplate(current, template.values) : null), [template, current]);
  const changes = next ? classificationChanges(current, next) : [];
  const options = (templates.data ?? []).map((tpl) => ({ value: tpl.uuid, label: tpl.name }));

  return (
    <ProportionalConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      action="apply_product_fiscal_template"
      title={t.title}
      confirmLabel={t.confirm}
      size="lg"
      onConfirm={() => {
        if (next && changes.length) onApply(next);
        else onClose();
      }}
      description={
        <Stack gap={4}>
          <SelectCombobox<string>
            name="product-fiscal-template"
            label={t.choose}
            placeholder={t.placeholder}
            options={options}
            loading={templates.isLoading}
            value={options.find((o) => o.value === templateUuid) ?? null}
            onChange={(option) => setTemplateUuid(option?.value ?? null)}
          />
          {template && (
            <Text fontSize="sm" color="fg.muted">
              {template.description}
            </Text>
          )}
          {template &&
            (changes.length ? (
              <ClassificationPreview changes={changes} entries={entries} />
            ) : (
              <Text fontSize="sm">{t.noChanges}</Text>
            ))}
        </Stack>
      }
    />
  );
}

/** Copiar a classificação de outro produto: escolhe o produto, vê o antes e depois e confirma. */
export function CopyClassificationDialog({
  isOpen,
  onClose,
  current,
  entries,
  excludeUuid,
  onCopy,
}: {
  isOpen: boolean;
  onClose: () => void;
  current: ProductFiscalClassification;
  entries: FiscalCodeEntry[];
  excludeUuid?: string;
  onCopy: (next: ProductFiscalClassification) => void;
}) {
  const { text } = useProductFiscalLabels();
  const t = text.copy;
  const sources = useQuery({
    queryKey: [productFiscalQueryKey.sources],
    queryFn: listProductFiscalSources,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });
  const [sourceUuid, setSourceUuid] = useState<string | null>(null);
  useEffect(() => {
    if (isOpen) setSourceUuid(null);
  }, [isOpen]);

  const available = (sources.data ?? []).filter((s) => s.uuid !== excludeUuid);
  const options = available.map((s) => ({ value: s.uuid, label: `${s.code} · ${s.description}` }));
  const source = available.find((s) => s.uuid === sourceUuid) ?? null;
  // O tipo de produto não é copiado: cada produto segue o tipo do próprio grupo (decisão do dono de 04/12/2026).
  const next = source ? copyFiscalClassification(source.fiscal, current) : null;
  const changes = next ? classificationChanges(current, next) : [];

  return (
    <ProportionalConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      action="copy_product_fiscal_classification"
      title={t.title}
      confirmLabel={t.confirm}
      size="lg"
      onConfirm={() => {
        if (next && changes.length) onCopy(next);
        else onClose();
      }}
      description={
        <Stack gap={4}>
          <SelectCombobox<string>
            name="product-fiscal-source"
            label={t.choose}
            placeholder={t.placeholder}
            options={options}
            loading={sources.isLoading}
            value={options.find((o) => o.value === sourceUuid) ?? null}
            onChange={(option) => setSourceUuid(option?.value ?? null)}
          />
          {source &&
            (changes.length ? (
              <ClassificationPreview changes={changes} entries={entries} />
            ) : (
              <Text fontSize="sm">{text.template.noChanges}</Text>
            ))}
        </Stack>
      }
    />
  );
}
