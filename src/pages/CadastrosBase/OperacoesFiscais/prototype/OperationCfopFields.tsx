// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationCfopFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — "CFOP do cenário" da Operação
// (T-06; ESP-08, regras 1 a 3, aceite 2; ESP-02, aceites 2 e 3):
//   - dentro do estado e para outro estado sempre; exportação só na saída, com o interruptor "Usar também para
//     exportação";
//   - cada campo é o seletor C-02 (`kind: cfop`) com o contexto direção + destino do campo: só aparecem os códigos
//     que servem; ao escolher um, os campos VAZIOS recebem o par (5101 → 6101 → 7101; `autofillCfopScenario`),
//     nunca de outra direção;
//   - "O sistema escolhe pelo destino da nota" só na dica da seção.
// -----------------------------------------------------------------------------

import { SimpleGrid, Stack } from '@chakra-ui/react';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { FiscalCodeSelect } from '@/components/ui/FiscalCodeSelect';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { autofillCfopScenario, CFOP_FIELD_SCOPE, type CfopScenario, type CfopScenarioField, cfopScenarioFields } from '@/utils/cfopScenario';
import type { FiscalCodeEntry, FiscalDirection } from '@/utils/fiscalCodeRules';

import type { ModuleOperationFiscal } from '@/@types/language/module-operation-fiscal';
import type { ModuleOperationFiscalDetail } from '@/@types/language/module-operation-fiscal-detail';

import { cfopErrorKey, type OperationFormErrors } from './operationFiscalForm';
import { codeText } from './OperationDetailView';

export interface OperationCfopFieldsProps {
  mode: 'view' | 'edit';
  direction: FiscalDirection | null;
  cfop: CfopScenario;
  onChange?: (cfop: CfopScenario) => void;
  errors?: OperationFormErrors;
  entries: FiscalCodeEntry[];
  entriesLoading?: boolean;
  shared: ModuleOperationFiscal;
  text: ModuleOperationFiscalDetail;
  /** Sim / Não. */
  yesNo: (value: boolean) => string;
}

export function OperationCfopFields({ mode, direction, cfop, onChange, errors = {}, entries, entriesLoading, shared, text, yesNo }: OperationCfopFieldsProps) {
  if (!direction) return <DetailGrid items={[{ value: text.empty.value }]} />;
  const fields = cfopScenarioFields(direction, cfop.export_enabled);
  const known = (code: string) => entries.some((entry) => entry.kind === 'cfop' && entry.code === code);

  if (mode === 'view') {
    return (
      <DetailGrid
        columns={{ base: 1, md: 3 }}
        items={[
          ...fields.map((field) => ({
            itemKey: field,
            label: shared.cfopFields[field],
            value: codeText(entries, 'cfop', cfop[field], text.empty.value),
          })),
          ...(direction === 'saida' && !cfop.export_enabled
            ? [{ itemKey: 'export_enabled', label: text.fields.exportEnabled, hint: text.hints.exportEnabled, value: yesNo(false) }]
            : []),
        ]}
      />
    );
  }

  const setField = (field: CfopScenarioField, code: string | null) => {
    const next = { ...cfop, [field]: code };
    onChange?.(code ? autofillCfopScenario(next, field, direction, entries.length ? known : undefined) : next);
  };

  const setExport = (enabled: boolean) => {
    const next = { ...cfop, export_enabled: enabled };
    // Ao ligar, a exportação recebe o par do CFOP de dentro do estado (se estiver vazia).
    const source: CfopScenarioField | null = next.inside ? 'inside' : next.outside ? 'outside' : null;
    onChange?.(enabled && source ? autofillCfopScenario(next, source, direction, entries.length ? known : undefined) : next);
  };

  return (
    <Stack gap={4}>
      <SimpleGrid columns={{ base: 1, md: fields.length }} gap={4} alignItems="start">
        {fields.map((field) => (
          <FiscalCodeSelect
            key={field}
            name={cfopErrorKey(field)}
            label={shared.cfopFields[field]}
            hint={text.hints.cfop}
            kind="cfop"
            entries={entries}
            context={{ direction, scope: CFOP_FIELD_SCOPE[field] }}
            value={cfop[field]}
            onChange={(code) => setField(field, code)}
            error={errors[cfopErrorKey(field)]}
            loading={entriesLoading}
          />
        ))}
      </SimpleGrid>
      {direction === 'saida' && (
        <ToggleRow label={text.fields.exportEnabled} hint={text.hints.exportEnabled} checked={cfop.export_enabled} onChange={setExport} />
      )}
    </Stack>
  );
}
