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
// -----------------------------------------------------------------------------

import type { FiscalProductType, OperationTypeRule } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

/** De onde vem o tipo: modelo sem mexida, modelo mexido (ou copiado) ou criado em branco pela empresa. */
export type OperationTypeOrigin = 'standard' | 'customized' | 'own';

export const OPERATION_TYPE_ORIGINS: readonly OperationTypeOrigin[] = ['standard', 'customized', 'own'];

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

/** Os campos que um tipo guarda (o que a pessoa edita). */
export interface OperationTypeValues extends OperationTypeRule {
  name: string;
  description: string | null;
}

/** Campos da REGRA (o que o tipo faz): o que "Usar o modelo" traz. */
export const TYPE_RULE_FIELDS = [
  'direction',
  'item_kind',
  'purchase_use',
  'generates_financial',
  'moves_stock',
  'accepted_product_types',
] as const;

/** Todos os campos comparados com o modelo, na ordem da tela. */
export const TYPE_COMPARE_FIELDS = ['name', 'description', ...TYPE_RULE_FIELDS] as const;

export type OperationTypeField = (typeof TYPE_COMPARE_FIELDS)[number];

export const TYPE_NAME_MAX = 80;
export const TYPE_DESCRIPTION_MAX = 300;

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

const sortedTypes = (types: readonly FiscalProductType[] | null | undefined) => [...(types ?? [])].sort();

const normText = (value: string | null | undefined) => (value ?? '').trim();

/** O campo tem o mesmo valor nos dois lados (tipos de produto sem ordem; texto sem espaços nas pontas). */
export function sameField(field: OperationTypeField, a: OperationTypeValues, b: OperationTypeValues): boolean {
  if (field === 'accepted_product_types') return sortedTypes(a.accepted_product_types).join('|') === sortedTypes(b.accepted_product_types).join('|');
  if (field === 'name' || field === 'description') return normText(a[field]) === normText(b[field]);
  return (a[field] ?? null) === (b[field] ?? null);
}

export interface OperationTypeCompareRow {
  field: OperationTypeField;
  differs: boolean;
}

/** Campo a campo, tipo × modelo (a tela formata os valores). */
export function compareWithModel(current: OperationTypeValues, model: OperationTypeValues): OperationTypeCompareRow[] {
  return TYPE_COMPARE_FIELDS.map((field) => ({ field, differs: !sameField(field, current, model) }));
}

/** A regra (o que o tipo faz) é igual à do modelo. */
export function sameRuleAsModel(current: OperationTypeValues, model: OperationTypeValues): boolean {
  return TYPE_RULE_FIELDS.every((field) => sameField(field, current, model));
}

// ---- Edição, cópia, adoção e atualização ---------------------------------------------------------------

/** Saída e tipo sem compra não têm "Uso da compra"; tipos de produto sem repetição. */
export function sanitizeTypeValues(values: OperationTypeValues): OperationTypeValues {
  return {
    ...values,
    name: values.name.trim(),
    description: normText(values.description) || null,
    purchase_use: values.direction === 'entrada' ? values.purchase_use ?? null : null,
    accepted_product_types: [...new Set(values.accepted_product_types ?? [])],
  };
}

/** Algum campo mudou? */
export function typeValuesChanged(before: OperationTypeValues, after: OperationTypeValues): boolean {
  return TYPE_COMPARE_FIELDS.some((field) => !sameField(field, before, after));
}

/**
 * Depois de gravar uma edição: qualquer mudança marca o tipo inteiro como "Personalizado" (guarda o modelo e a
 * versão). Sem mudança, nada muda. O "Próprio" continua "Próprio".
 */
export function linkAfterEdit(link: OperationTypeModelLink, before: OperationTypeValues, after: OperationTypeValues): OperationTypeModelLink {
  const kept = linkOf(link);
  if (!kept.template_uuid || !typeValuesChanged(before, after)) return kept;
  return { ...kept, customized: true };
}

/** Só os campos do vínculo (o tipo inteiro pode chegar aqui: o resto não pode vazar para a gravação). */
export function linkOf(link: OperationTypeModelLink): OperationTypeModelLink {
  return { template_uuid: link.template_uuid, template_version: link.template_version, customized: link.customized };
}

/** Tipo novo a partir de um modelo (fluxo de cópia): igual ao modelo = "Padrão Cerne"; com mudança = "Personalizado". */
export function linkForCopy(model: OperationTypeModel & OperationTypeValues, values: OperationTypeValues): OperationTypeModelLink {
  return { template_uuid: model.uuid, template_version: model.version, customized: typeValuesChanged(model, values) };
}

/**
 * "Usar o modelo" (decisão do dono de 04/12/2026): a REGRA do modelo, na versão atual, entra no tipo; o nome e a
 * descrição ficam como estão. Volta a "Padrão Cerne" quando nome e descrição também são os do modelo.
 */
export function adoptModel(
  current: OperationTypeValues,
  model: OperationTypeModel
): { values: OperationTypeValues; link: OperationTypeModelLink } {
  const values: OperationTypeValues = {
    name: current.name,
    description: current.description,
    direction: model.direction,
    item_kind: model.item_kind,
    purchase_use: model.purchase_use,
    generates_financial: model.generates_financial,
    moves_stock: model.moves_stock,
    accepted_product_types: [...model.accepted_product_types],
  };
  return {
    values,
    link: { template_uuid: model.uuid, template_version: model.version, customized: typeValuesChanged(values, model) },
  };
}

/** O "Padrão Cerne" segue a versão nova do modelo sozinho (nome, descrição e regra). Os outros não mudam. */
export function followModel(
  current: OperationTypeValues,
  link: OperationTypeModelLink,
  model: OperationTypeModel
): { values: OperationTypeValues; link: OperationTypeModelLink } | null {
  if (operationTypeOrigin(link) !== 'standard' || link.template_uuid !== model.uuid) return null;
  if (model.version <= (link.template_version ?? 0)) return null;
  return {
    values: {
      name: model.name,
      description: model.description,
      direction: model.direction,
      item_kind: model.item_kind,
      purchase_use: model.purchase_use,
      generates_financial: model.generates_financial,
      moves_stock: model.moves_stock,
      accepted_product_types: [...model.accepted_product_types],
    },
    link: { ...linkOf(link), template_version: model.version },
  };
}

// ---- Conferência (a mesma da tela e do simulador) ------------------------------------------------------

export type OperationTypeProblem = 'nameRequired' | 'nameTooLong' | 'nameDuplicate' | 'descriptionTooLong' | 'productTypesRequired';

export interface OperationTypeProblems {
  name?: OperationTypeProblem;
  description?: OperationTypeProblem;
  accepted_product_types?: OperationTypeProblem;
}

const normName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();

/** Nome obrigatório, até 80, sem repetir outro tipo da empresa (sem acento e sem caixa); ao menos um tipo de produto. */
export function operationTypeProblems(
  values: OperationTypeValues,
  others: readonly { uuid: string; name: string }[],
  selfUuid?: string | null
): OperationTypeProblems {
  const problems: OperationTypeProblems = {};
  const name = values.name.trim();
  if (!name) problems.name = 'nameRequired';
  else if (name.length > TYPE_NAME_MAX) problems.name = 'nameTooLong';
  else if (others.some((other) => other.uuid !== selfUuid && normName(other.name) === normName(name))) problems.name = 'nameDuplicate';
  if (normText(values.description).length > TYPE_DESCRIPTION_MAX) problems.description = 'descriptionTooLong';
  if (!(values.accepted_product_types ?? []).length) problems.accepted_product_types = 'productTypesRequired';
  return problems;
}

export const hasOperationTypeProblems = (problems: OperationTypeProblems): boolean => Object.keys(problems).length > 0;

/** Pode excluir: só o que a empresa criou (em branco ou por cópia) e nenhuma Operação usa. */
export function canDeleteOperationType(input: { created_by_tenant: boolean; operations_count: number }): boolean {
  return input.created_by_tenant && input.operations_count === 0;
}
