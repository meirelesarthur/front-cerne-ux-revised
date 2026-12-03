// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — etapa Fiscal do produto
// (T-09, ESP-11). Substitui a etapa Fiscal de produção (`ProdutoFiscalTab`) só com `FISCAL_PROTOTYPE`:
//   - "Este produto sai com nota fiscal?" (regra 1); "Sim" → "Não" com dados pede o que fazer (regra 2);
//   - tipo de produto fiscal da lista fixa (regra 3), sempre visível: ele decide as Operações, inclusive na compra;
//   - NCM, CEST, origem, unidade tributável, benefício e código ANP pelo seletor C-02 (regras 4 e 9);
//   - "Tributação do produto" em seção avançada (D-02, alternativa a: vale quando a Operação não tem regra para a UF);
//   - "Reforma tributária" recolhida, com o selo "Ainda não obrigatório para você" (Q-07);
//   - completude C-10 no topo (regra 5); "Operações em que pode ser usado" (aceite 4);
//   - aplicar modelo e copiar de outro produto com prévia (regra 7); apagar com confirmação reforçada (C-05).
// A unidade fiscal por UF não aparece (Q-16). Nada é gravado aqui: o formulário grava ao salvar o produto.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { PercentInput } from '@/components/Form/PercentInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';
import { HintIcon } from '@/components/ui/HintIcon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StepHeader } from '@/components/ui/StepHeader';

import type { FiscalCodeEntry } from '@/utils/fiscalCodeRules';
import {
  clearClassification,
  fieldApplies,
  filledClassificationFields,
  PRODUCT_FISCAL_CODE_CONTEXT,
  PRODUCT_FISCAL_CODE_KINDS,
  PRODUCT_FISCAL_TYPES,
  type ProductFiscalClassification,
  type ProductFiscalField,
  productFiscalCompleteness,
  REFORM_FIELDS,
  requiredFields,
  stopFiscalUse,
  TAXATION_FIELDS,
} from '@/utils/productFiscalCompleteness';

import {
  ApplyTemplateDialog,
  ClearClassificationDialog,
  CopyClassificationDialog,
  StopFiscalUseDialog,
} from './ProductFiscalDialogs';
import { ProductOperations, useProductFiscalLabels } from './productFiscalView';

export type ProductFiscalErrors = Partial<Record<ProductFiscalField, string>>;

export interface ProductFiscalStepProps {
  value: ProductFiscalClassification;
  onChange: (next: ProductFiscalClassification) => void;
  /** Frase de cada campo recusado (as mesmas do simulador). */
  errors: ProductFiscalErrors;
  entries: FiscalCodeEntry[];
  entriesLoading: boolean;
  /** Produto em edição (fica fora da lista de onde copiar). */
  productUuid?: string;
}

const CLASSIFICATION_CODE_FIELDS: ProductFiscalField[] = ['ncm', 'cest', 'origin', 'tax_unit', 'benefit_code', 'anp_code'];

type Dialog = 'stop' | 'clear' | 'template' | 'copy' | null;

export function ProductFiscalStep({ value, onChange, errors, entries, entriesLoading, productUuid }: ProductFiscalStepProps) {
  const { text, types, fieldLabel } = useProductFiscalLabels();
  const hints = text.hints as unknown as Record<string, string | undefined>;
  const [dialog, setDialog] = useState<Dialog>(null);

  const issuing = value.issues_invoice;
  const required = requiredFields(value);
  // O que a classificação tem além do tipo (o tipo fica ao desativar ou apagar; premissa PF4-5).
  const filledCount = filledClassificationFields(value).filter((field) => field !== 'product_type').length;
  const { status, missing } = productFiscalCompleteness(value, entries);

  const set = (field: ProductFiscalField, next: string | number | null) => onChange({ ...value, [field]: next });

  const answer = (key: 'yes' | 'no') => {
    if (key === 'yes') {
      if (!issuing) onChange({ ...value, issues_invoice: true });
      return;
    }
    if (!issuing) return;
    // "Sim" → "Não" nunca apaga sozinho (ESP-11, regra 2): com dados além do tipo, a pessoa escolhe.
    if (filledCount > 0) setDialog('stop');
    else onChange(stopFiscalUse(value));
  };

  const codeField = (field: ProductFiscalField) => {
    const kind = PRODUCT_FISCAL_CODE_KINDS[field];
    if (!kind || !fieldApplies(field, value)) return null;
    return (
      <FiscalCodeSelect
        key={field}
        name={`fiscal.${field}`}
        label={fieldLabel(field)}
        kind={kind}
        entries={entries}
        context={PRODUCT_FISCAL_CODE_CONTEXT[field]}
        value={(value[field] as string | null) ?? null}
        onChange={(code) => set(field, code)}
        error={errors[field]}
        hint={hints[field]}
        isRequired={required.includes(field)}
        loading={entriesLoading}
      />
    );
  };

  const typeOptions = PRODUCT_FISCAL_TYPES.map((type) => ({ value: type, label: types[type] }));
  const taxationErrors = TAXATION_FIELDS.some((field) => errors[field]);
  const reformErrors = REFORM_FIELDS.some((field) => errors[field]);
  const hasTaxation = TAXATION_FIELDS.some((field) => value[field] !== null && value[field] !== '');

  return (
    <Box>
      <StepHeader title={text.step.title} />

      <Stack gap={6}>
        <Flex
          align={{ base: 'flex-start', md: 'center' }}
          justify="space-between"
          direction={{ base: 'column', md: 'row' }}
          gap={3}
          data-testid="product-fiscal-question"
        >
          <Flex align="center" gap={2} wrap="wrap">
            <Text fontSize="md" fontWeight="600" color="fg.default">
              {text.step.question}
            </Text>
            <HintIcon label={text.hints.question} />
            <SegmentedControl<'yes' | 'no'>
              ariaLabel={text.step.question}
              value={issuing ? 'yes' : 'no'}
              onChange={answer}
              options={[
                { key: 'yes', label: text.step.yes },
                { key: 'no', label: text.step.no },
              ]}
            />
          </Flex>
          <CompletenessIndicator
            loading={entriesLoading}
            missing={missing.map(fieldLabel)}
            notApplicableLabel={status === 'not_applicable' ? text.list.notIssuing : undefined}
          />
        </Flex>

        <FormSection title={text.step.sections.classification}>
          <Stack gap={4}>
            <Flex justify="flex-end" gap={2} wrap="wrap">
              <Button title={text.step.actions.applyTemplate} variant="secondary" type="button" onClick={() => setDialog('template')} />
              <Button title={text.step.actions.copyFrom} variant="secondary" type="button" onClick={() => setDialog('copy')} />
              {filledCount > 0 && (
                <Button title={text.step.actions.clear} variant="ghost_danger" type="button" onClick={() => setDialog('clear')} />
              )}
            </Flex>
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
              <Select
                name="fiscal.product_type"
                label={fieldLabel('product_type')}
                placeholder={text.step.selectPlaceholder}
                tooltip={text.hints.product_type}
                options={typeOptions}
                value={typeOptions.find((option) => option.value === value.product_type) ?? null}
                onChange={(option) => set('product_type', (option?.value as string | undefined) ?? null)}
                isRequired={required.includes('product_type')}
                error={errors.product_type}
              />
              {issuing && CLASSIFICATION_CODE_FIELDS.map(codeField)}
            </SimpleGrid>
          </Stack>
        </FormSection>

        {issuing && (
          <AdvancedSection
            title={text.step.sections.taxation}
            hint={text.hints.taxation}
            storageKey="product-fiscal-taxation"
            defaultOpen={hasTaxation}
            hasErrors={taxationErrors}
          >
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
              {codeField('icms_cst')}
              {codeField('icms_csosn')}
              <PercentInput
                name="fiscal.icms_rate"
                label={fieldLabel('icms_rate')}
                tooltip={text.hints.icms_rate}
                maxValue={100}
                value={value.icms_rate}
                onValueChange={(rate) => set('icms_rate', rate)}
                onClear={() => set('icms_rate', null)}
                error={errors.icms_rate}
              />
              {codeField('pis_cst')}
              {codeField('cofins_cst')}
              {codeField('ipi_cst')}
            </SimpleGrid>
          </AdvancedSection>
        )}

        {issuing && (
          <AdvancedSection
            title={text.step.sections.reform}
            hint={text.hints.reform}
            badge={text.step.reformBadge}
            defaultOpen={false}
            hasErrors={reformErrors}
          >
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
              {codeField('reform_cst')}
              {codeField('reform_class')}
            </SimpleGrid>
          </AdvancedSection>
        )}

        <FormSection title={text.step.sections.operations} hint={text.hints.operations}>
          <ProductOperations productType={value.product_type} />
        </FormSection>
      </Stack>

      <StopFiscalUseDialog
        isOpen={dialog === 'stop'}
        onClose={() => setDialog(null)}
        filledCount={filledCount}
        onKeep={() => {
          onChange(stopFiscalUse(value));
          setDialog(null);
        }}
        onClear={() => setDialog('clear')}
      />
      <ClearClassificationDialog
        isOpen={dialog === 'clear'}
        onClose={() => setDialog(null)}
        filledCount={filledCount}
        onConfirm={() => {
          // O tipo de produto fica: ele decide as Operações também na compra (premissa PF4-5).
          onChange({ ...clearClassification(), product_type: value.product_type });
          setDialog(null);
        }}
      />
      <ApplyTemplateDialog
        isOpen={dialog === 'template'}
        onClose={() => setDialog(null)}
        current={value}
        entries={entries}
        onApply={(next) => {
          onChange(next);
          setDialog(null);
        }}
      />
      <CopyClassificationDialog
        isOpen={dialog === 'copy'}
        onClose={() => setDialog(null)}
        current={value}
        entries={entries}
        excludeUuid={productUuid}
        onCopy={(next) => {
          onChange(next);
          setDialog(null);
        }}
      />
    </Box>
  );
}

export default ProductFiscalStep;
