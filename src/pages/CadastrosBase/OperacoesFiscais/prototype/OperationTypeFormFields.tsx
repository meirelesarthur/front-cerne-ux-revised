// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeFormFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (04/12/2026; não portar enquanto a API não existir) — campos do Tipo de operação em edição e na
// criação (decisão do dono de 04/12/2026: a empresa edita o que o Padrão Cerne enviou e cadastra o dela). Compõe só
// peças do kit: `FormSection`, `Input`, `Textarea`, `Select`, `ToggleRow`, `FieldNote` e `BlockNotice`.
//
// Ajustes fiscais de 18–21/12/2026 (como `TiposOperacao/OperationTypeFormFields.tsx` do front oficial):
//   - Identificação: nome (obrigatório, até 80, sem repetir) e descrição (até 300);
//   - Regra: SÓ no tipo criado do zero, e só com "Estoque sugerido às Operações novas" (quem manda no estoque é a
//     Operação). Saíram Direção (decisão 22), "Produto ou serviço", "Tipos de produto aceitos" e "Gera financeiro"
//     (decisão 2-B);
//   - Características: as 14 (13 do ERP + "Frete") em grade de interruptores, na ordem do ERP, cada uma com a dica do
//     que o Sim significa. A característica imposta pelo uso da compra (uso "Serviço" → Serviço; uso "Frete" → Frete)
//     fica ligada e travada, com a dica "Ligado porque o uso da compra é…". Avisos de combinação em amarelo (avisam e
//     deixam salvar);
//   - Compra (em TODO Tipo): "Uso da compra", com a opção Serviço. Preenchido e travado quando a característica
//     responde (Bonificação, Imobilizado, Consumo), vazio e travado em devolução e transferência; a nota embaixo diz o
//     motivo. Regra pura em `utils/operationTypeModels.ts`.
// Decisão de UX (21/12/2026, P2): interruptor (`ToggleRow`) em vez do "Sim/Não" em lista do oficial — o padrão do kit
// para campo booleano, mais rápido de ler e marcar em grade; o rótulo e a dica são os do oficial.
// -----------------------------------------------------------------------------

import { Box, SimpleGrid, Stack } from '@chakra-ui/react';

import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { FormSection } from '@/components/FormSection';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { FieldNote } from '@/components/ui/FieldNote';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import {
  characteristicImposedByUse,
  characteristicsOf,
  characteristicWarnings,
  OPERATION_TYPE_CHARACTERISTICS,
  purchaseUseRule,
  reconcileTypeValues,
  TYPE_DESCRIPTION_MAX,
  TYPE_NAME_MAX,
  type OperationTypeValues,
} from '@/utils/operationTypeModels';

import type { Option } from '@/@types/option';

import type { OperationTypeCharacteristicKey, PurchaseUse } from '../operationRules';

export type OperationTypeFormErrors = Partial<Record<'name' | 'description', string>>;

/** Valor do item "Não é compra" na lista do campo. */
const PURCHASE_USE_NONE = 'none';

interface OperationTypeFormFieldsProps {
  draft: OperationTypeValues;
  onChange: (patch: Partial<OperationTypeValues>) => void;
  errors: OperationTypeFormErrors;
  /** Só no tipo criado do zero: pergunta "Estoque sugerido às Operações novas". */
  suggestStock?: boolean;
}

export function OperationTypeFormFields({ draft, onChange, errors, suggestStock = false }: OperationTypeFormFieldsProps) {
  const { languageGB } = useLanguage();
  const fiscal = languageGB.fiscalOperations;
  const { options } = fiscal;
  const D = fiscal.operationType.detail;
  const labels = D.characteristicLabels;

  const characteristics = characteristicsOf(draft);
  const imposed = characteristicImposedByUse(draft);
  const warnings = characteristicWarnings(draft);
  const rule = purchaseUseRule(draft);

  // Toda mudança passa pela regra (o mesmo que o simulador grava): devolução/transferência esvazia o uso, a
  // característica que responde preenche, uso "Serviço"/"Frete" liga a característica dele.
  const change = (patch: Partial<OperationTypeValues>) => {
    const next = reconcileTypeValues({ ...draft, ...patch });
    onChange({ ...patch, purchase_use: next.purchase_use, characteristics: next.characteristics });
  };

  const setCharacteristic = (key: OperationTypeCharacteristicKey, value: boolean) =>
    change({ characteristics: { ...characteristics, [key]: value } });

  // ---- "Uso da compra": estado do campo e a nota com o motivo ----
  const useOption = (use: PurchaseUse, existing = false): Option => ({
    value: use,
    label: existing ? `${options.purchaseUse[use]} (${D.purchaseUseNote.existingValue})` : options.purchaseUse[use],
  });
  const noneOption: Option = { value: PURCHASE_USE_NONE, label: D.placeholders.purchaseUse };
  let useOptions: Option[] = [];
  let useValue: Option | null = draft.purchase_use ? useOption(draft.purchase_use) : noneOption;
  let locked = false;
  let note: string = D.purchaseUseNote.open;
  if (rule.kind === 'notPurchase') {
    useOptions = [noneOption];
    useValue = noneOption;
    locked = true;
    note = D.purchaseUseNote.never[rule.because];
  } else if (rule.kind === 'locked') {
    useValue = useOption(rule.use);
    useOptions = [useValue];
    locked = true;
    note = D.purchaseUseNote.locked[rule.because as keyof typeof D.purchaseUseNote.locked].replace('{use}', options.purchaseUse[rule.use]);
  } else {
    useOptions = [...rule.options.map((use) => useOption(use, use === rule.existing)), noneOption];
    if (draft.purchase_use) useValue = useOptions.find((option) => option.value === draft.purchase_use) ?? useValue;
    if (rule.derived) {
      note = D.purchaseUseNote.derivedOpen
        .replace('{use}', options.purchaseUse[rule.derived.use])
        .replace('{characteristic}', labels[rule.derived.because]);
    }
  }

  return (
    <>
      <FormSection title={D.sections.identification}>
        <Stack gap={4}>
          <Input
            name="name"
            label={D.fields.name}
            placeholder={D.placeholders.name}
            isRequired
            maxLength={TYPE_NAME_MAX}
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            error={errors.name}
          />
          <Textarea
            name="description"
            label={D.fields.description}
            placeholder={D.placeholders.description}
            maxLength={TYPE_DESCRIPTION_MAX}
            value={draft.description ?? ''}
            onChange={(event) => onChange({ description: event.target.value })}
            error={errors.description}
          />
        </Stack>
      </FormSection>

      {/* Decisão 2-B (19/12/2026): da regra só sobrou o estoque sugerido, e só no tipo criado do zero. */}
      {suggestStock && (
        <FormSection title={D.sections.rule}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <ToggleRow
              label={D.fields.stockSuggested}
              hint={D.hints.stockSuggested}
              checked={draft.moves_stock}
              onChange={(value) => onChange({ moves_stock: value })}
            />
          </SimpleGrid>
        </FormSection>
      )}

      <FormSection title={D.sections.characteristics}>
        <Stack gap={4}>
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={3}>
            {OPERATION_TYPE_CHARACTERISTICS.map((key) => {
              const isImposed = imposed === key;
              return (
                <ToggleRow
                  key={key}
                  label={labels[key]}
                  hint={
                    isImposed && draft.purchase_use
                      ? D.characteristicImposed.replace('{use}', options.purchaseUse[draft.purchase_use])
                      : D.characteristicHints[key]
                  }
                  checked={isImposed || characteristics[key]}
                  disabled={isImposed}
                  onChange={(value) => setCharacteristic(key, value)}
                />
              );
            })}
          </SimpleGrid>
          {warnings.length > 0 && (
            <Box data-testid="characteristic-warnings">
              <BlockNotice
                mt={0}
                tone="warn"
                reason={D.warnings.title}
                items={warnings.map((warning) => ({ key: warning, text: D.warnings.items[warning] }))}
              />
            </Box>
          )}
        </Stack>
      </FormSection>

      <FormSection title={D.sections.purchase}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Stack gap={1}>
            <Select
              name="purchase_use"
              label={D.fields.purchaseUse}
              tooltip={D.hints.purchaseUse}
              noClearable
              options={useOptions}
              value={useValue}
              isDisabled={locked}
              onChange={(selected) => {
                const value = (selected as Option | null)?.value ?? PURCHASE_USE_NONE;
                change({ purchase_use: value === PURCHASE_USE_NONE ? null : (value as PurchaseUse) });
              }}
            />
            <FieldNote text={note} />
          </Stack>
        </SimpleGrid>
      </FormSection>
    </>
  );
}
