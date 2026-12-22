// src/pages/CadastrosBase/OperacoesFiscais/OperationTypeFacts.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (02/12/2026, não portar) — a regra de um Tipo de operação, só para leitura, em texto (sem
// etiquetas; ~~`EffectBadges`~~ saiu). Fonte única para a ficha do Tipo e o quadro "O que esta operação faz"
// da Operação. Compõe o `DetailGrid` do kit (grade de `ViewField`s).
//   - `OperationTypeFacts`: o quadro da OPERAÇÃO (tipo, direção e financeiro da própria Operação, uso da compra e
//     estoque). Ajustes fiscais de 18–21/12/2026: saíram "Produto ou serviço" e "Tipos de produto aceitos";
//   - `OperationTypeRuleFacts` e `OperationTypeCharacteristicsFacts`: a leitura da ficha do TIPO (uso da compra,
//     estoque "informado em cada Operação" e as 14 características com Sim/Não), como o front oficial;
//   - `effectsText` / `purchaseUseText`: as mesmas leituras em uma linha;
//   - `OperationLink`: nome de uma Operação como link para a ficha dela.
// -----------------------------------------------------------------------------

import { Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';

import { type DetailItem, DetailGrid } from '@/components/Form/DetailGrid';

import { useLanguage } from '@/hooks/useLanguage';

import { characteristicsOf, OPERATION_TYPE_CHARACTERISTICS } from '@/utils/operationTypeModels';

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

import {
  activeEffects,
  EFFECT_LABEL_KEY,
  movesStockWithThirdParty,
  type OperationRule,
  type OperationTypeRule,
} from './operationRules';
import { OPERATIONS_ROUTE } from './operationService';

type Options = ModuleFiscalOperations['options'];

/** "Financeiro, Estoque" · "Estoque com terceiro" (armazém geral, parceria rural) · "Nenhum". */
export function effectsText(rule: OperationRule, options: Options): string {
  const active = activeEffects(rule);
  const label = (key: (typeof active)[number]) =>
    key === 'moves_stock' && movesStockWithThirdParty(rule)
      ? options.effects.stockWithThirdParty
      : options.effects[EFFECT_LABEL_KEY[key]];
  return active.length ? active.map(label).join(', ') : options.noEffects;
}

/** "Uso da compra" no idioma; vazio fora dos tipos de compra. */
export function purchaseUseText(rule: Pick<OperationTypeRule, 'purchase_use'>, options: Options): string {
  return rule.purchase_use ? options.purchaseUse[rule.purchase_use] : '';
}

interface OperationTypeFactsProps {
  /** A regra resolvida da Operação (direção e financeiro dela; 19/12/2026). */
  rule: Pick<OperationRule, 'direction' | 'purchase_use' | 'generates_financial' | 'moves_stock' | 'stock_with_third_party'>;
  /** Nome do tipo. */
  typeName?: string;
}

/** Quadro "O que esta operação faz" (Operação). */
export function OperationTypeFacts({ rule, typeName }: OperationTypeFactsProps) {
  const { languageGB } = useLanguage();
  const { options, facts } = languageGB.fiscalOperations;
  const yesNo = (value: boolean) => (value ? options.yes : options.no);

  const items: DetailItem[] = [
    ...(typeName ? [{ label: facts.operationType, value: typeName }] : []),
    { label: facts.direction, value: options.direction[rule.direction] },
    // "Uso da compra" vale para todo Tipo (19/12/2026); vazio vira "—".
    { label: facts.purchaseUse, value: purchaseUseText(rule, options) },
    { label: facts.generatesFinancial, value: yesNo(rule.generates_financial) },
    { label: facts.movesStock, value: movesStockWithThirdParty(rule) ? options.yesWithThirdParty : yesNo(rule.moves_stock) },
  ];

  return <DetailGrid items={items} />;
}

/** Ficha do Tipo (leitura): uso da compra e o estoque, que é informado em cada Operação (como o oficial). */
export function OperationTypeRuleFacts({ type }: { type: Pick<OperationTypeRule, 'purchase_use'> }) {
  const { languageGB } = useLanguage();
  const { options, operationType } = languageGB.fiscalOperations;
  const F = operationType.detail.fields;
  return (
    <DetailGrid
      columns={{ base: 1, md: 2 }}
      items={[
        { itemKey: 'purchase_use', label: F.purchaseUse, value: purchaseUseText(type, options) },
        { itemKey: 'stock', label: F.stock, value: F.stockValue },
      ]}
    />
  );
}

/** As 14 características com Sim/Não, na ordem do ERP (leitura da ficha do Tipo). */
export function OperationTypeCharacteristicsFacts({ type }: { type: Pick<OperationTypeRule, 'characteristics'> }) {
  const { languageGB } = useLanguage();
  const { options, operationType } = languageGB.fiscalOperations;
  const values = characteristicsOf(type);
  return (
    <DetailGrid
      columns={{ base: 1, sm: 2, md: 3, lg: 4 }}
      items={OPERATION_TYPE_CHARACTERISTICS.map((key) => ({
        itemKey: key,
        label: operationType.detail.characteristicLabels[key],
        hint: operationType.detail.characteristicHints[key],
        value: values[key] ? options.yes : options.no,
      }))}
    />
  );
}

/** Nome da Operação como link para a ficha dela (mesmo visual de `StageLink`). */
export function OperationLink({ uuid, name }: { uuid: string; name: string }) {
  return (
    <Link to={`${OPERATIONS_ROUTE}/${uuid}`}>
      <Text as="span" color="primaryMain" textDecoration="underline">
        {name}
      </Text>
    </Link>
  );
}
