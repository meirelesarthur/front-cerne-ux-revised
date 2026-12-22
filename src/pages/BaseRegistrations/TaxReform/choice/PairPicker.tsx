// src/pages/BaseRegistrations/TaxReform/choice/PairPicker.tsx
// -----------------------------------------------------------------------------
// Regras de escolha (OBFI5110; porte do front oficial, ajustes fiscais 18-21/12/2026) — escolha do par CST x classe,
// com o `Select` do kit. O CST vem da lista `csts` da empresa; as classes do CST vêm das regras da CST x Classe (`rules`
// filtrado por `cst_code`, sem repetir a classe das várias vigências). Trocar o CST limpa a classe.
// Estados: carregando, erro, cópia não pronta, CST sem classe.
// -----------------------------------------------------------------------------

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Select } from '@/components/Form/Select';
import { BlockNotice } from '@/components/ui/BlockNotice';

import type { ModuleTaxReformChoice } from '@/@types/language/module-tax-reform';

import { isCopyNotReadyError } from '../shared/taxReformErrors';
import { useTaxReformList } from '../shared/useTaxReform';
import { useTaxReformContext } from '../shared/useTaxReformContext';

interface Props {
  /** CST e classe escolhidos (classe vazia = só o CST). */
  cst: string;
  classification: string;
  onChange: (cst: string, classification: string) => void;
  texts: ModuleTaxReformChoice['picker'];
}

export function PairPicker({ cst, classification, onChange, texts }: Props) {
  const { text } = useTaxReformContext();
  const csts = useTaxReformList('csts', { per_page: 100, order: 'code' });
  const rules = useTaxReformList('rules', { per_page: 100, cst_code: cst }, !!cst);

  if (isCopyNotReadyError(csts.error) || isCopyNotReadyError(rules.error)) {
    return <BlockNotice reason={text.copy.pendingTitle} nextStep={text.copy.pendingReason} mt={0} />;
  }

  const classes = new Map<string, string>();
  (rules.data?.items ?? []).forEach((row) => {
    const ref = row.classification as { code?: string; name?: string } | undefined;
    if (ref?.code && !classes.has(String(ref.code))) classes.set(String(ref.code), `${ref.code} - ${ref.name ?? ''}`.trim());
  });
  if (classification && !classes.has(classification)) classes.set(classification, classification);
  const classOptions = [...classes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([value, label]) => ({ value, label }));

  const cstOptions = (csts.data?.items ?? []).map((row) => ({
    value: String(row.code ?? ''),
    label: `${String(row.code ?? '')} - ${String(row.description ?? '')}`.trim(),
  }));
  if (cst && !cstOptions.some((option) => option.value === cst)) cstOptions.unshift({ value: cst, label: cst });

  return (
    <Stack gap={2} data-testid="choice-picker">
      <Flex gap={4} wrap="wrap" align="flex-start">
        <Box minW="240px" flex="1 1 240px" maxW="380px" data-testid="choice-cst">
          <Select
            name="choice-cst"
            label={texts.cst}
            ariaLabel={texts.cst}
            placeholder={texts.cstPlaceholder}
            options={cstOptions}
            value={cstOptions.find((option) => option.value === cst) ?? null}
            onChange={(option) => onChange(option?.value ?? '', '')}
            loading={csts.isLoading}
          />
        </Box>
        <Box minW="240px" flex="1 1 320px" maxW="520px" data-testid="choice-classification">
          <Select
            name="choice-classification"
            label={texts.classification}
            ariaLabel={texts.classification}
            placeholder={texts.classificationPlaceholder}
            options={classOptions}
            value={classOptions.find((option) => option.value === classification) ?? null}
            onChange={(option) => onChange(cst, option?.value ?? '')}
            isDisabled={!cst}
            loading={!!cst && rules.isLoading}
            helperText={cst && !rules.isLoading && !rules.isError && classOptions.length === 0 ? texts.noClasses : undefined}
          />
        </Box>
      </Flex>
      {(csts.isError || rules.isError) && (
        <Text fontSize="sm" color="fg.error" role="alert" data-testid="choice-picker-error">
          {texts.loadError}
        </Text>
      )}
    </Stack>
  );
}

export default PairPicker;
