// src/pages/CadastrosBase/OperacoesFiscais/OperationTypeFacts.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (02/12/2026, não portar) — a regra de um Tipo de operação, só para leitura, em texto (sem
// etiquetas; ~~`EffectBadges`~~ saiu). Fonte única para a ficha do Tipo e o quadro "O que esta operação faz"
// da Operação. Compõe o `DetailGrid` do kit (grade de `ViewField`s).
//   - `OperationTypeFacts`: direção, produto ou serviço, uso da compra (só entrada), gera financeiro,
//     movimenta estoque e tipos de produto aceitos;
//   - `effectsText` / `productTypesText`: as mesmas leituras em uma linha (colunas da lista);
//   - `OperationLink`: nome de uma Operação como link para a ficha dela.
// -----------------------------------------------------------------------------

import { Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';

import { type DetailItem, DetailGrid } from '@/components/Form/DetailGrid';

import { useLanguage } from '@/hooks/useLanguage';

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

import { activeEffects, EFFECT_LABEL_KEY, movesStockWithThirdParty, type OperationTypeRule } from './operationRules';
import { OPERATIONS_ROUTE } from './operationService';

type Options = ModuleFiscalOperations['options'];

/** "Financeiro, Estoque" · "Estoque com terceiro" (armazém geral, parceria rural) · "Nenhum". */
export function effectsText(rule: OperationTypeRule, options: Options): string {
  const active = activeEffects(rule);
  const label = (key: (typeof active)[number]) =>
    key === 'moves_stock' && movesStockWithThirdParty(rule)
      ? options.effects.stockWithThirdParty
      : options.effects[EFFECT_LABEL_KEY[key]];
  return active.length ? active.map(label).join(', ') : options.noEffects;
}

/** "Insumo, Uso e consumo". */
export function productTypesText(rule: Pick<OperationTypeRule, 'accepted_product_types'>, options: Options): string {
  return (rule.accepted_product_types ?? []).map((t) => options.productType[t]).join(', ');
}

/** "Uso da compra" no idioma; vazio fora dos tipos de compra. */
export function purchaseUseText(rule: Pick<OperationTypeRule, 'purchase_use'>, options: Options): string {
  return rule.purchase_use ? options.purchaseUse[rule.purchase_use] : '';
}

interface OperationTypeFactsProps {
  rule: OperationTypeRule;
  /** Nome do tipo, quando o quadro é o da Operação (na ficha do Tipo o nome já é o título). */
  typeName?: string;
}

export function OperationTypeFacts({ rule, typeName }: OperationTypeFactsProps) {
  const { languageGB } = useLanguage();
  const { options, facts } = languageGB.fiscalOperations;
  const yesNo = (value: boolean) => (value ? options.yes : options.no);

  const items: DetailItem[] = [
    ...(typeName ? [{ label: facts.operationType, value: typeName }] : []),
    { label: facts.direction, value: options.direction[rule.direction] },
    { label: facts.itemKind, value: options.itemKind[rule.item_kind] },
    // "Uso da compra" só existe nos tipos de entrada (vazio vira "—" nas entradas que não são compra).
    ...(rule.direction === 'entrada' ? [{ label: facts.purchaseUse, value: purchaseUseText(rule, options) }] : []),
    { label: facts.generatesFinancial, value: yesNo(rule.generates_financial) },
    { label: facts.movesStock, value: movesStockWithThirdParty(rule) ? options.yesWithThirdParty : yesNo(rule.moves_stock) },
    { label: facts.productTypes, value: productTypesText(rule, options) },
  ];

  return <DetailGrid items={items} />;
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
