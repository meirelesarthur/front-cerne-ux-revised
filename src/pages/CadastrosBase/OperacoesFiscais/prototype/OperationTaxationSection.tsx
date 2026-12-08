// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTaxationSection.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — "Tributação" da Operação em
// seção avançada (C-14; T-06; ESP-08, regras 4, 5, 12 e 13, aceites 1, 3 e 9; ESP-01, regra 5):
//   - a frase da ordem (Operação → regra da UF do emissor → produto), com a exceção só na dica;
//   - aba "Padrão por regime": a tributação do modelo para cada regime, com a etiqueta "Padrão do pacote" (C-01);
//   - aba "Regras por UF": uma regra por UF dos emissores (TO e GO no simulador), com os emissores de cada UF; na
//     edição, o interruptor "Usar a regra da Operação em {UF}" (desligado = vale a tributação do produto), o
//     seletor C-02 no contexto do regime da UF (CST × CSOSN) e da direção (PIS, COFINS, IPI), a alíquota só quando
//     o CST tributa (00 e 20; premissa PF5-16) e a origem de cada valor (C-01: "Padrão do pacote" ou "Alterado por
//     você", com quem e quando, e a UF);
//   - cenário que o Cerne não emite (substituição tributária): o código aparece com o selo "Indisponível", o campo
//     acusa e o aviso C-16 explica e dá o caminho; a gravação fica bloqueada (premissa PF5-15);
//   - as exceções de Regras Fiscais que valem para a Operação, com link;
//   - a prévia de um item (só em leitura; `OperationPreviewPanel`).
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Box, Flex, SimpleGrid, Stack, Tabs, Text } from '@chakra-ui/react';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { PercentInput } from '@/components/Form/PercentInput';
import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';
import { HintIcon } from '@/components/ui/HintIcon';
import { StatusTag } from '@/components/ui/StatusTag';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import type { OperationExceptionRef, OperationFiscalDetail, OperationUfRuleView } from '@/pages/Fiscal/prototype/operationFiscalService';
import { TAX_RULES_ROUTE } from '@/pages/Fiscal/prototype/taxExceptionService';
import type { FiscalCodeEntry, FiscalDirection, TaxRegime } from '@/utils/fiscalCodeRules';
import { requiredTaxFields, ruleValueOrigin, type TaxField, taxFieldsFor, type TaxValue, type TaxValues } from '@/utils/taxPrecedence';

import type { ModuleOperationFiscal } from '@/@types/language/module-operation-fiscal';
import type { ModuleOperationFiscalDetail } from '@/@types/language/module-operation-fiscal-detail';

import type { UnsupportedReason } from '../operationFiscalRules';
import {
  isTaxCodeField,
  type OperationFormErrors,
  TAX_CODE_KIND,
  taxCodeContext,
  taxErrorKey,
  unsupportedCodesFor,
} from './operationFiscalForm';
import { RecordLink, taxValueText } from './OperationDetailView';

/** Regra de uma UF no rascunho: ligada (a Operação manda) ou desligada (vale o produto). */
export interface OperationTaxationRuleDraft {
  enabled: boolean;
  values: TaxValues;
}

export type OperationTaxationTab = 'regime' | 'ufRules';

const REGIMES: TaxRegime[] = ['normal', 'simples'];

const EXCEPTION_COLOR: Record<OperationExceptionRef['status'], string> = {
  active: 'green.600',
  scheduled: 'blue.600',
  ended: 'semanticNeutral.500',
  inactive: 'semanticNeutral.400',
};

const filled = (value: unknown) => value !== null && value !== undefined && String(value).trim() !== '';
const sameValue = (a: TaxValue | undefined, b: TaxValue | undefined) => (filled(a) ? String(a) : '') === (filled(b) ? String(b) : '');

/** Os campos que a tela mostra para o regime: a alíquota só quando o CST tributa (00 e 20). */
export function visibleTaxFields(regime: TaxRegime, values: TaxValues): TaxField[] {
  const required = requiredTaxFields(regime, values);
  return taxFieldsFor(regime).filter((field) => field !== 'icms_rate' || required.includes(field));
}

export interface OperationTaxationSectionProps {
  mode: 'view' | 'edit';
  detail: OperationFiscalDetail;
  direction: FiscalDirection | null;
  /** Rascunho das regras por UF (edição). */
  rules?: Record<string, OperationTaxationRuleDraft>;
  onRuleChange?: (uf: string, rule: OperationTaxationRuleDraft) => void;
  errors?: OperationFormErrors;
  /** Motivo do cenário que o Cerne não emite (na edição, o do rascunho). */
  unsupported: UnsupportedReason | null;
  entries: FiscalCodeEntry[];
  entriesLoading?: boolean;
  tab: OperationTaxationTab;
  onTabChange: (tab: OperationTaxationTab) => void;
  /** Prévia de um item (só em leitura). */
  preview?: ReactNode;
  shared: ModuleOperationFiscal;
  text: ModuleOperationFiscalDetail;
}

function Card({ children }: { children: ReactNode }) {
  return (
    <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="md" p={4}>
      {children}
    </Box>
  );
}

function CardTitle({ title, hint, aside }: { title: string; hint?: string; aside?: ReactNode }) {
  return (
    <Flex justify="space-between" align="center" gap={3} wrap="wrap">
      <Flex align="center" gap="6px">
        <Text fontWeight="600" color="cardTextPrimary">
          {title}
        </Text>
        {hint && <HintIcon label={hint} size={14} />}
      </Flex>
      {aside}
    </Flex>
  );
}

export function OperationTaxationSection({
  mode,
  detail,
  direction,
  rules = {},
  onRuleChange,
  errors = {},
  unsupported,
  entries,
  entriesLoading,
  tab,
  onTabChange,
  preview,
  shared,
  text,
}: OperationTaxationSectionProps) {
  const T = text.taxation;
  const editing = mode === 'edit';
  const ruleErrors = Object.keys(errors).some((key) => key.startsWith('tax.'));
  const hasChanges = detail.uf_rules.some((rule) => Object.values(rule.origins).includes('changed'));

  // Regimes que aparecem: os dos emissores e os que o modelo traz.
  const regimes = REGIMES.filter(
    (regime) => detail.uf_rules.some((rule) => rule.regime === regime) || Object.prototype.hasOwnProperty.call(detail.regime_defaults, regime)
  );

  const valueWithOrigin = (field: TaxField, value: TaxValue | undefined, origin: ReactNode) => (
    <Flex align="center" gap={2} wrap="wrap">
      <Text as="span">{taxValueText(field, value, entries, text.empty.value)}</Text>
      {filled(value) && origin}
    </Flex>
  );

  // ---- aba "Padrão por regime" ----
  const regimeTab = (
    <Stack gap={4}>
      {regimes.map((regime) => {
        const defaults = detail.regime_defaults[regime] ?? null;
        const hasDefaults = !!defaults && Object.values(defaults).some(filled);
        return (
          <Card key={regime}>
            <CardTitle title={shared.regimes[regime]} hint={T.regimeHint} aside={hasDefaults ? <ValueOrigin origin="package" /> : undefined} />
            <Box pt={3}>
              {hasDefaults && defaults ? (
                <DetailGrid
                  columns={{ base: 1, md: 2 }}
                  items={visibleTaxFields(regime, defaults).map((field) => ({
                    itemKey: field,
                    label: shared.taxFields[field],
                    value: taxValueText(field, defaults[field], entries, text.empty.value),
                  }))}
                />
              ) : (
                <Text color="fg.muted">{T.noRegimeDefaults}</Text>
              )}
            </Box>
          </Card>
        );
      })}
    </Stack>
  );

  // ---- aba "Regras por UF" ----
  const ruleView = (rule: OperationUfRuleView) => {
    if (!rule.values) return <Text color="fg.muted">{T.usesProduct.replace('{uf}', rule.uf)}</Text>;
    const values = rule.values;
    return (
      <DetailGrid
        columns={{ base: 1, md: 2 }}
        items={visibleTaxFields(rule.regime, values).map((field) => ({
          itemKey: field,
          label: shared.taxFields[field],
          value: valueWithOrigin(
            field,
            values[field],
            <ValueOrigin origin={rule.origins[field] ?? 'package'} uf={rule.uf} changedBy={rule.changed_by[field] ?? null} />
          ),
        }))}
      />
    );
  };

  const ruleEdit = (rule: OperationUfRuleView) => {
    const draft = rules[rule.uf] ?? { enabled: false, values: {} };
    const defaults = detail.regime_defaults[rule.regime] ?? {};
    const required = requiredTaxFields(rule.regime, draft.values);
    const setValue = (field: TaxField, value: TaxValue) => onRuleChange?.(rule.uf, { ...draft, values: { ...draft.values, [field]: value } });

    const origin = (field: TaxField) => {
      const kind = ruleValueOrigin(draft.values[field], defaults[field]);
      // Quem alterou só vale para o valor gravado; o que muda agora é "Alterado por você".
      const who = kind === 'changed' && sameValue(rule.values?.[field], draft.values[field]) ? (rule.changed_by[field] ?? null) : null;
      return <ValueOrigin origin={kind} uf={rule.uf} changedBy={who} />;
    };

    return (
      <Stack gap={4}>
        <ToggleRow
          label={T.useRule.replace('{uf}', rule.uf)}
          hint={T.useRuleHint}
          checked={draft.enabled}
          onChange={(enabled) => onRuleChange?.(rule.uf, { ...draft, enabled })}
        />
        {draft.enabled && (
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
            {visibleTaxFields(rule.regime, draft.values).map((field) => {
              const key = taxErrorKey(rule.uf, field);
              return (
                <Stack key={field} gap={1}>
                  {isTaxCodeField(field) ? (
                    <FiscalCodeSelect
                      name={key}
                      label={shared.taxFields[field]}
                      kind={TAX_CODE_KIND[field]}
                      entries={entries}
                      context={taxCodeContext(field, rule.regime, direction)}
                      value={filled(draft.values[field]) ? String(draft.values[field]) : null}
                      onChange={(code) => setValue(field, code)}
                      error={errors[key]}
                      isRequired={required.includes(field)}
                      loading={entriesLoading}
                      unavailableCodes={unsupportedCodesFor(field)}
                      unavailableLabel={shared.unsupported.badge}
                      unavailableError={shared.errors.unsupported}
                    />
                  ) : (
                    <PercentInput
                      name={key}
                      label={shared.taxFields[field]}
                      isRequired
                      maxValue={100}
                      value={filled(draft.values[field]) ? Number(draft.values[field]) : null}
                      onValueChange={(rate) => setValue(field, rate)}
                      onClear={() => setValue(field, null)}
                      error={errors[key]}
                    />
                  )}
                  {filled(draft.values[field]) && <Box>{origin(field)}</Box>}
                </Stack>
              );
            })}
          </SimpleGrid>
        )}
      </Stack>
    );
  };

  const ufTab = detail.uf_rules.length ? (
    <Stack gap={4}>
      {detail.uf_rules.map((rule) => {
        const missing = rule.complete ? [] : [shared.missing.ufRule.replace('{uf}', rule.uf)];
        return (
          <Card key={rule.uf}>
            <CardTitle
              title={T.ufTitle.replace('{uf}', rule.uf).replace('{regime}', shared.regimes[rule.regime])}
              hint={T.ufRulesHint}
              aside={editing ? undefined : <CompletenessIndicator level="recommended" missing={missing} />}
            />
            {rule.issuers.length > 0 && (
              <Text fontSize="sm" color="fg.muted" pt={1}>
                {T.issuers.replace('{names}', rule.issuers.join(', '))}
              </Text>
            )}
            <Box pt={3}>{editing ? ruleEdit(rule) : ruleView(rule)}</Box>
          </Card>
        );
      })}
    </Stack>
  ) : (
    <Text color="fg.muted">{T.noUfs}</Text>
  );

  // ---- exceções que valem ----
  const exceptions = (
    <Stack gap={2}>
      <Flex align="center" gap="6px">
        <Text fontWeight="600" color="cardTextPrimary">
          {T.exceptionsTitle}
        </Text>
        <HintIcon label={T.exceptionsHint} size={14} />
      </Flex>
      {detail.exceptions.length ? (
        detail.exceptions.map((exception) => (
          <Flex key={exception.uuid} align="center" gap={3} wrap="wrap">
            <RecordLink to={`${TAX_RULES_ROUTE}/${exception.uuid}`} label={exception.name} />
            <StatusTag size="sm" label={T.exceptionStatus[exception.status]} color={EXCEPTION_COLOR[exception.status]} />
          </Flex>
        ))
      ) : (
        <Text color="fg.muted">{text.empty.exceptions}</Text>
      )}
    </Stack>
  );

  return (
    <AdvancedSection
      // Com erro na tributação, a seção abre sozinha (o campo que acusa fica à vista).
      key={ruleErrors ? 'tax-errors' : 'tax'}
      title={text.sections.taxation}
      hint={text.sectionHints.taxation}
      // 07/12/2026: a tributação tem aba própria na ficha, então a seção já abre (não há mais o que encurtar).
      defaultOpen
      hasErrors={ruleErrors}
      hasChanges={!editing && hasChanges}
      badge={unsupported ? shared.unsupported.badge : undefined}
    >
      <Stack gap={5}>
        <Flex align="center" gap="6px">
          <Text fontSize="sm" color="cardTextPrimary">
            {shared.precedence}
          </Text>
          <HintIcon label={shared.precedenceHint} size={14} />
        </Flex>

        {unsupported && <BlockNotice reason={shared.unsupported.reasons[unsupported]} nextStep={shared.unsupported.nextStep} mt={0} />}

        <Tabs.Root value={tab} onValueChange={(details: { value: string }) => onTabChange(details.value as OperationTaxationTab)} variant="line" size="sm">
          <Tabs.List>
            <Tabs.Trigger value="regime">{T.tabs.regime}</Tabs.Trigger>
            <Tabs.Trigger value="ufRules">{T.tabs.ufRules}</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="regime">
            <Box pt={4}>{regimeTab}</Box>
          </Tabs.Content>
          <Tabs.Content value="ufRules">
            <Box pt={4}>{ufTab}</Box>
          </Tabs.Content>
        </Tabs.Root>

        {exceptions}

        {preview}
      </Stack>
    </AdvancedSection>
  );
}
