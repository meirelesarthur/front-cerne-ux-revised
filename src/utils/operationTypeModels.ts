// src/utils/operationTypeModels.ts
// -----------------------------------------------------------------------------
// Regras PURAS dos Tipos de operação com MODELOS do Padrão Cerne (decisão do dono de 04/12/2026, que substitui a
// "lista fixa, só consulta" de 02/12/2026). Portável: não depende de tela nem de mock. Usada pela lista e pela
// ficha do Tipo e pelo simulador (`mocks/dev-api/handlers/fiscalOperationsDemo.ts`), que recusa o mesmo que a
// tela (critério geral 11).
//
// Decisões do dono (04/12/2026):
//   - a etiqueta "Padrão Cerne" fica: é o tipo que veio do modelo e não foi mexido;
//   - a empresa pode editar o que o Cerne enviou: a primeira edição de qualquer campo marca o tipo inteiro como
//     "Personalizado" (como a conta do plano de contas, ESP-32 regra 5), e ele guarda o modelo de origem;
//   - a empresa pode cadastrar o dela: em branco ("Próprio", sem modelo) ou a partir de um modelo (fluxo de cópia,
//     "Personalizado" com o modelo de origem);
//   - o Cerne publica versões novas dos modelos (ex.: reforma tributária). O tipo "Padrão Cerne" segue a versão
//     nova sozinho (fica no histórico); o "Personalizado" recebe o aviso "Modelo atualizado" e a pessoa escolhe se
//     passa a usar o modelo (a regra do modelo entra; nome e descrição ficam) ou mantém o dela.
//
// Ajustes fiscais de 18–21/12/2026 (como `src/utils/operationTypeModels.ts` do front oficial):
//   - decisão 22 (19/12/2026): o Tipo NÃO tem direção (a Operação escolhe Entrada ou Saída); "Uso da compra" vale
//     para todo Tipo;
//   - decisão 2-B (19/12/2026): saíram "Produto ou serviço", "Tipos de produto aceitos" e "Gera financeiro"; entrou a
//     14ª característica "Frete" (só agrupador). Uso da compra "Serviço" liga Serviço e uso "Frete" liga Frete (a tela
//     mostra a característica ligada e travada, `characteristicImposedByUse`);
//   - as 13 características do ERP (OPER0160) + Frete, o "Uso da compra" que a característica preenche e trava
//     (Bonificação, Imobilizado, Consumo), devolução/transferência que nunca são compra e os avisos de combinação.
// -----------------------------------------------------------------------------

import type {
  OperationTypeCharacteristicKey,
  OperationTypeCharacteristics,
  OperationTypeRule,
  PurchaseUse,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

/** De onde vem o tipo: modelo sem mexida, modelo mexido (ou copiado) ou criado em branco pela empresa. */
export type OperationTypeOrigin = 'standard' | 'customized' | 'own';

export const OPERATION_TYPE_ORIGINS: readonly OperationTypeOrigin[] = ['standard', 'customized', 'own'];

export const TYPE_NAME_MAX = 80;
export const TYPE_DESCRIPTION_MAX = 300;

// ---- As 14 características (13 do ERP, OPER0160, + "Frete") ----------------------------------------------------

/** Na ordem da tela do ERP (leitura por linha), com "Frete" no fim. */
export const OPERATION_TYPE_CHARACTERISTICS: readonly OperationTypeCharacteristicKey[] = [
  'is_kit',
  'is_consumption',
  'is_goods_transfer',
  'is_fixed_asset_transfer',
  'is_service',
  'is_bonus',
  'is_return',
  'is_fixed_asset',
  'creates_fixed_asset',
  'is_simple_shipment',
  'is_future_delivery',
  'is_third_party_owned',
  'is_held_by_third_party',
  'is_freight',
];

/** Tudo Não. `Record` completo: o TypeScript recusa a compilação se o tipo ganhar ou perder uma chave. */
export const BLANK_CHARACTERISTICS: OperationTypeCharacteristics = {
  is_kit: false,
  is_consumption: false,
  is_goods_transfer: false,
  is_fixed_asset_transfer: false,
  is_service: false,
  is_bonus: false,
  is_return: false,
  is_fixed_asset: false,
  creates_fixed_asset: false,
  is_simple_shipment: false,
  is_future_delivery: false,
  is_third_party_owned: false,
  is_held_by_third_party: false,
  is_freight: false,
};

/** As 14 do tipo; sem o bloco (ou com chave faltando) vale Não. */
export function characteristicsOf(
  source: { characteristics?: Partial<OperationTypeCharacteristics> | null } | null | undefined
): OperationTypeCharacteristics {
  return { ...BLANK_CHARACTERISTICS, ...(source?.characteristics ?? {}) };
}

/** Só as marcadas com Sim, na ordem do ERP (coluna "Características" da lista). */
export function activeCharacteristics(
  source: { characteristics?: Partial<OperationTypeCharacteristics> | null } | null | undefined
): OperationTypeCharacteristicKey[] {
  const values = characteristicsOf(source);
  return OPERATION_TYPE_CHARACTERISTICS.filter((key) => values[key]);
}

// ---- "Uso da compra" a partir das características (CONTRATO-02, seção 6.1) ------------------------------------

/** Ordem de prioridade: Bonificação, Imobilizado, Consumo (decisão 2-B: "Serviço" saiu daqui; é livre). */
export const PURCHASE_USE_FROM_CHARACTERISTIC = [
  { key: 'is_bonus', use: 'bonificacao' },
  { key: 'is_fixed_asset', use: 'imobilizado' },
  { key: 'is_consumption', use: 'consumo' },
] as const satisfies readonly { key: OperationTypeCharacteristicKey; use: PurchaseUse }[];

/** Devolução e qualquer Transferência nunca são compra. */
export const NEVER_PURCHASE_CHARACTERISTICS = [
  'is_return',
  'is_goods_transfer',
  'is_fixed_asset_transfer',
] as const satisfies readonly OperationTypeCharacteristicKey[];

/** Usos que a pessoa escolhe quando nenhuma característica responde. Vazio = "Não é compra". */
export const CHOSEN_PURCHASE_USES: readonly PurchaseUse[] = ['insumo', 'revenda', 'frete', 'servico'];

/** Uso "Serviço" liga a característica Serviço; uso "Frete" liga Frete. O contrário não vale. */
export const CHARACTERISTIC_IMPOSED_BY_USE: Partial<Record<PurchaseUse, OperationTypeCharacteristicKey>> = {
  servico: 'is_service',
  frete: 'is_freight',
};

/** A característica que o uso escolhido impõe (a tela a mostra ligada e travada), ou `null`. */
export function characteristicImposedByUse(draft: { purchase_use: PurchaseUse | null }): OperationTypeCharacteristicKey | null {
  return draft.purchase_use ? (CHARACTERISTIC_IMPOSED_BY_USE[draft.purchase_use] ?? null) : null;
}

/** A característica que responde o uso (primeira na ordem de prioridade), sem "nunca compra". */
export function derivedPurchaseUse(
  characteristics: OperationTypeCharacteristics
): { use: PurchaseUse; because: OperationTypeCharacteristicKey } | null {
  if (NEVER_PURCHASE_CHARACTERISTICS.some((key) => characteristics[key])) return null;
  const found = PURCHASE_USE_FROM_CHARACTERISTIC.find((item) => characteristics[item.key]);
  return found ? { use: found.use, because: found.key } : null;
}

/**
 * Estado do campo "Uso da compra" (sempre visível, decisão 22):
 *   - `notPurchase`: devolução ou transferência; vazio e travado;
 *   - `locked`: uma característica responde e o tipo é de compra; preenchido com o uso dela e travado;
 *   - `open`: a pessoa escolhe. Com `derived`, a característica oferece só o uso dela (ou "Não é compra", que é
 *     respeitado); sem ela, Insumo, Revenda, Frete, Serviço ou "Não é compra". `existing` = valor gravado fora dos
 *     quatro de escolha (continua escolhível).
 */
export type PurchaseUseRule =
  | { kind: 'notPurchase'; because: (typeof NEVER_PURCHASE_CHARACTERISTICS)[number] }
  | { kind: 'locked'; use: PurchaseUse; because: OperationTypeCharacteristicKey }
  | {
      kind: 'open';
      options: PurchaseUse[];
      derived: { use: PurchaseUse; because: OperationTypeCharacteristicKey } | null;
      existing: PurchaseUse | null;
    };

export function purchaseUseRule(values: {
  purchase_use: PurchaseUse | null;
  characteristics?: Partial<OperationTypeCharacteristics> | null;
}): PurchaseUseRule {
  const characteristics = characteristicsOf(values);
  const never = NEVER_PURCHASE_CHARACTERISTICS.find((key) => characteristics[key]);
  if (never) return { kind: 'notPurchase', because: never };
  const derived = derivedPurchaseUse(characteristics);
  if (derived && values.purchase_use !== null) return { kind: 'locked', use: derived.use, because: derived.because };
  if (derived) return { kind: 'open', options: [derived.use], derived, existing: null };
  const options = [...CHOSEN_PURCHASE_USES];
  const existing = values.purchase_use && !options.includes(values.purchase_use) ? values.purchase_use : null;
  if (existing) options.push(existing);
  return { kind: 'open', options, derived: null, existing };
}

/**
 * Aplica a regra depois de uma mudança (o mesmo que a API grava): "nunca compra" esvazia o uso; no tipo de compra, a
 * característica que responde troca o uso pelo dela ("Não é compra" é respeitado); uso "Serviço"/"Frete" liga a
 * característica dele.
 */
export function reconcileTypeValues<T extends Pick<OperationTypeRule, 'purchase_use' | 'characteristics'>>(values: T): T {
  const characteristics = characteristicsOf(values);
  const rule = purchaseUseRule({ purchase_use: values.purchase_use, characteristics });
  let purchase_use = values.purchase_use;
  if (rule.kind === 'notPurchase') purchase_use = null;
  else if (rule.kind === 'locked') purchase_use = rule.use;
  const imposed = characteristicImposedByUse({ purchase_use });
  return {
    ...values,
    purchase_use,
    characteristics: imposed ? { ...characteristics, [imposed]: true } : characteristics,
  };
}

// ---- Avisos de combinação (CONTRATO-02, seção 3.3): recomendações; avisam e deixam salvar ---------------------

export type CharacteristicWarning =
  | 'thirdPartyBoth'
  | 'shipmentAndFutureDelivery'
  | 'transferBoth'
  | 'assetCreationMisplaced'
  | 'transferAndReturn'
  | 'consumptionAndAsset';

export function characteristicWarnings(source: { characteristics?: Partial<OperationTypeCharacteristics> | null }): CharacteristicWarning[] {
  const c = characteristicsOf(source);
  const warnings: CharacteristicWarning[] = [];
  if (c.is_third_party_owned && c.is_held_by_third_party) warnings.push('thirdPartyBoth');
  if (c.is_simple_shipment && c.is_future_delivery) warnings.push('shipmentAndFutureDelivery');
  if (c.is_goods_transfer && c.is_fixed_asset_transfer) warnings.push('transferBoth');
  if (c.creates_fixed_asset && !c.is_fixed_asset) warnings.push('assetCreationMisplaced');
  if ((c.is_goods_transfer || c.is_fixed_asset_transfer) && c.is_return) warnings.push('transferAndReturn');
  if (c.is_consumption && c.is_fixed_asset) warnings.push('consumptionAndAsset');
  return warnings;
}

// ---- Modelos ---------------------------------------------------------------------------------------------------

/** Modelo do Padrão Cerne (linha da plataforma), com a versão publicada. */
export interface OperationTypeModel extends OperationTypeRule {
  uuid: string;
  name: string;
  description: string | null;
  /** Começa em 1; o Cerne sobe a cada publicação. */
  version: number;
  /** Data da publicação da versão (AAAA-MM-DD). */
  published_at: string;
  /** O que mudou nesta versão (texto do Cerne para quem usa o modelo). */
  change_note: string | null;
}

/**
 * Aviso "Atualizado pelo Padrão Cerne em …" (decisão do dono de 07/12/2026, PT-1/Q-33): o tipo "Padrão Cerne" segue
 * sozinho a versão nova do modelo, e a lista diz quando isso aconteceu. Devolve a data da publicação (AAAA-MM-DD) só
 * para o tipo que segue o modelo sem personalizar e cujo modelo já passou da versão 1; senão, `null`.
 */
export function standardUpdateDate(
  origin: 'standard' | 'customized' | 'own' | null | undefined,
  model: Pick<OperationTypeModel, 'version' | 'published_at'> | null | undefined
): string | null {
  if ((origin ?? 'standard') !== 'standard' || !model) return null;
  return model.version > 1 ? model.published_at : null;
}

/** O que liga o tipo da empresa ao modelo. */
export interface OperationTypeModelLink {
  /** Modelo de origem; `null` = criado em branco ("Próprio"). */
  template_uuid: string | null;
  /** Versão do modelo com que o tipo está alinhado. */
  template_version: number | null;
  /** Mexido depois de vir do modelo (ou copiado com mudança). */
  customized: boolean;
}

/** Os campos que um tipo guarda (o que a pessoa edita). `characteristics` sempre completo aqui. */
export interface OperationTypeValues extends Omit<OperationTypeRule, 'characteristics'> {
  name: string;
  description: string | null;
  characteristics: OperationTypeCharacteristics;
}

/** Campos da REGRA (o que o tipo faz): o que "Usar o modelo" traz. As 14 características vêm uma a uma. */
export const TYPE_RULE_FIELDS = ['purchase_use', 'moves_stock', ...OPERATION_TYPE_CHARACTERISTICS] as const;

/** Todos os campos comparados com o modelo, na ordem da tela. */
export const TYPE_COMPARE_FIELDS = ['name', 'description', ...TYPE_RULE_FIELDS] as const;

export type OperationTypeField = (typeof TYPE_COMPARE_FIELDS)[number];

// ---- Origem e aviso de modelo atualizado ---------------------------------------------------------------

export function operationTypeOrigin(link: OperationTypeModelLink): OperationTypeOrigin {
  if (!link.template_uuid) return 'own';
  return link.customized ? 'customized' : 'standard';
}

/**
 * O modelo tem versão mais nova que a do tipo e o tipo é "Personalizado": a pessoa recebe o aviso e escolhe.
 * O "Padrão Cerne" nunca fica com aviso (segue o modelo sozinho, `followModel`).
 */
export function modelUpdatePending(link: OperationTypeModelLink, model: Pick<OperationTypeModel, 'version'> | null | undefined): boolean {
  if (!model || operationTypeOrigin(link) !== 'customized') return false;
  return model.version > (link.template_version ?? 0);
}

// ---- Comparação ----------------------------------------------------------------------------------------

const normText = (value: string | null | undefined) => (value ?? '').trim();

type Comparable = Pick<OperationTypeValues, 'name' | 'description' | 'purchase_use' | 'moves_stock'> & {
  characteristics?: Partial<OperationTypeCharacteristics> | null;
};

/** O valor de um campo (característica sai do bloco; ausente vale Não). */
export function fieldValue(field: OperationTypeField, values: Comparable): string | boolean | null {
  if (field === 'name' || field === 'description') return normText(values[field]);
  if (field === 'purchase_use') return values.purchase_use ?? null;
  if (field === 'moves_stock') return values.moves_stock;
  return characteristicsOf(values)[field];
}

/** O campo tem o mesmo valor nos dois lados (texto sem espaços nas pontas). */
export function sameField(field: OperationTypeField, a: Comparable, b: Comparable): boolean {
  return fieldValue(field, a) === fieldValue(field, b);
}

export interface OperationTypeCompareRow {
  field: OperationTypeField;
  differs: boolean;
}

/** Campo a campo, tipo × modelo (a tela formata os valores). */
export function compareWithModel(current: Comparable, model: Comparable): OperationTypeCompareRow[] {
  return TYPE_COMPARE_FIELDS.map((field) => ({ field, differs: !sameField(field, current, model) }));
}

/** A regra (o que o tipo faz) é igual à do modelo. */
export function sameRuleAsModel(current: Comparable, model: Comparable): boolean {
  return TYPE_RULE_FIELDS.every((field) => sameField(field, current, model));
}

// ---- Edição, cópia, adoção e atualização ---------------------------------------------------------------

/** Texto sem espaço nas pontas; as 14 completas; o uso e a característica imposta conforme a regra. */
export function sanitizeTypeValues(values: OperationTypeValues): OperationTypeValues {
  return reconcileTypeValues({
    ...values,
    name: values.name.trim(),
    description: normText(values.description) || null,
    purchase_use: values.purchase_use ?? null,
    characteristics: characteristicsOf(values),
  });
}

/** Algum campo mudou? */
export function typeValuesChanged(before: Comparable, after: Comparable): boolean {
  return TYPE_COMPARE_FIELDS.some((field) => !sameField(field, before, after));
}

/** Só os campos do vínculo (o tipo inteiro pode chegar aqui: o resto não pode vazar para a gravação). */
export function linkOf(link: OperationTypeModelLink): OperationTypeModelLink {
  return { template_uuid: link.template_uuid, template_version: link.template_version, customized: link.customized };
}

/**
 * Depois de gravar uma edição: qualquer mudança marca o tipo inteiro como "Personalizado" (guarda o modelo e a
 * versão). Sem mudança, nada muda. O "Próprio" continua "Próprio".
 */
export function linkAfterEdit(link: OperationTypeModelLink, before: Comparable, after: Comparable): OperationTypeModelLink {
  const kept = linkOf(link);
  if (!kept.template_uuid || !typeValuesChanged(before, after)) return kept;
  return { ...kept, customized: true };
}

/** Tipo novo a partir de um modelo (fluxo de cópia): igual ao modelo = "Padrão Cerne"; com mudança = "Personalizado". */
export function linkForCopy(model: OperationTypeModel, values: OperationTypeValues): OperationTypeModelLink {
  return { template_uuid: model.uuid, template_version: model.version, customized: typeValuesChanged(model, values) };
}

/** A regra do modelo (uso da compra, estoque sugerido, estoque com terceiro e as 14 características). */
function ruleOfModel(model: OperationTypeModel): Omit<OperationTypeValues, 'name' | 'description'> {
  return {
    purchase_use: model.purchase_use,
    moves_stock: model.moves_stock,
    ...(model.stock_with_third_party ? { stock_with_third_party: true } : {}),
    characteristics: characteristicsOf(model),
    ...(model.nature_direction !== undefined ? { nature_direction: model.nature_direction } : {}),
  };
}

/**
 * "Usar o modelo" (decisão do dono de 04/12/2026): a REGRA do modelo, na versão atual, entra no tipo; o nome e a
 * descrição ficam como estão. Volta a "Padrão Cerne" quando nome e descrição também são os do modelo.
 */
export function adoptModel(
  current: Pick<OperationTypeValues, 'name' | 'description'>,
  model: OperationTypeModel
): { values: OperationTypeValues; link: OperationTypeModelLink } {
  const values: OperationTypeValues = { name: current.name, description: current.description, ...ruleOfModel(model) };
  return {
    values,
    link: { template_uuid: model.uuid, template_version: model.version, customized: typeValuesChanged(values, model) },
  };
}

/** O "Padrão Cerne" segue a versão nova do modelo sozinho (nome, descrição e regra). Os outros não mudam. */
export function followModel(
  link: OperationTypeModelLink,
  model: OperationTypeModel
): { values: OperationTypeValues; link: OperationTypeModelLink } | null {
  if (operationTypeOrigin(link) !== 'standard' || link.template_uuid !== model.uuid) return null;
  if (model.version <= (link.template_version ?? 0)) return null;
  return {
    values: { name: model.name, description: model.description, ...ruleOfModel(model) },
    link: { ...linkOf(link), template_version: model.version },
  };
}

// ---- Conferência (a mesma da tela e do simulador) ------------------------------------------------------

export type OperationTypeProblem = 'nameRequired' | 'nameTooLong' | 'nameDuplicate' | 'descriptionTooLong';

export interface OperationTypeProblems {
  name?: OperationTypeProblem;
  description?: OperationTypeProblem;
}

const normName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();

/** Nome obrigatório, até 80, sem repetir outro tipo da empresa (sem acento e sem caixa); descrição até 300. */
export function operationTypeProblems(
  values: Pick<OperationTypeValues, 'name' | 'description'>,
  others: readonly { uuid: string; name: string }[],
  selfUuid?: string | null
): OperationTypeProblems {
  const problems: OperationTypeProblems = {};
  const name = values.name.trim();
  if (!name) problems.name = 'nameRequired';
  else if (name.length > TYPE_NAME_MAX) problems.name = 'nameTooLong';
  else if (others.some((other) => other.uuid !== selfUuid && normName(other.name) === normName(name))) problems.name = 'nameDuplicate';
  if (normText(values.description).length > TYPE_DESCRIPTION_MAX) problems.description = 'descriptionTooLong';
  return problems;
}

export const hasOperationTypeProblems = (problems: OperationTypeProblems): boolean => Object.keys(problems).length > 0;

/** Pode excluir: só o que a empresa criou (em branco ou por cópia) e nenhuma Operação usa. */
export function canDeleteOperationType(input: { created_by_tenant: boolean; operations_count: number }): boolean {
  return input.created_by_tenant && input.operations_count === 0;
}

// ---- Tipos relacionados (decisão 19 = A do dono, 21/12/2026; aba "Relacionados") -----------------------------

/** Motivo da inclusão e da exclusão: de 3 a 500 caracteres. */
export const RELATED_REASON_MIN = 3;
export const RELATED_REASON_MAX = 500;

export function relatedReasonIsValid(reason: string | null | undefined): boolean {
  return (reason ?? '').trim().length >= RELATED_REASON_MIN;
}

/** "12 – Compra de insumos" (texto da linha, do seletor e do histórico). */
export function relatedTypeLabel(type: { number: number; name: string }): string {
  return `${type.number} – ${type.name}`;
}

/** Tipos que podem entrar como relacionados: ativos, sem o próprio tipo e sem os já relacionados. */
export function relatedChoices<T extends { uuid: string }>(
  options: readonly T[],
  ownUuid: string,
  relatedUuids: readonly (string | null | undefined)[]
): T[] {
  const taken = new Set(relatedUuids.filter(Boolean) as string[]);
  return options.filter((option) => option.uuid !== ownUuid && !taken.has(option.uuid));
}
