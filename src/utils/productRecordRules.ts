// src/utils/productRecordRules.ts
// -----------------------------------------------------------------------------
// Regras PURAS da ficha do produto com abas (decisões do dono de 07/12/2026: ficha única para detalhe, edição e
// criação; D-50 fornecedores do produto; embalagens com GTIN; rastreio e mínimos por fazenda; dados agronômicos).
// Portável: não depende de tela nem de mock. A tela e o simulador (`mocks/dev-api/handlers/productFiscalDemo.ts`)
// recusam o mesmo, pelo mesmo código de problema (critério geral 11). A classificação fiscal segue em
// `productFiscalCompleteness.ts`.
//
// Abas: Geral · Unidades e embalagens · Estoque e rastreio · Fornecedores · Fiscal · Agronômico (só defensivo,
// semente ou fertilizante) · Operações · Histórico. Cada problema tem uma chave de campo (ex.: `packagings.1.gtin`)
// e a aba onde aparece (`problemTab`), para o contador de erros de cada aba e para abrir a primeira aba com erro.
// -----------------------------------------------------------------------------

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

import type { ProductFiscalClassification } from './productFiscalCompleteness';

/** Tipo agronômico pela categoria do produto: abre a aba Agronômico. */
export type ProductAgroKind = 'defensivo' | 'semente' | 'fertilizante';

/** Como a embalagem converte para a unidade de estoque: 1 embalagem = fator × (ou ÷) unidade de estoque. */
export type ConversionKind = 'multiply' | 'divide';
export type PackagingUse = 'purchase' | 'sale' | 'both';
/** GTIN da embalagem: o código (com dígito verificador conferido) ou "Sem GTIN" (nunca vazio nem texto livre). */
export type GtinMode = 'gtin' | 'none';

export interface ProductPackaging {
  key: string;
  unit: string | null;
  use: PackagingUse;
  conversion: ConversionKind;
  factor: number | null;
  gross_weight: number | null;
  net_weight: number | null;
  gtin_mode: GtinMode | null;
  gtin: string | null;
  is_active: boolean;
}

/**
 * Por fazenda: o produto é da empresa toda; o mínimo, o armazém padrão e o centro de custo padrão são de cada fazenda
 * (o armazém e o centro de custo pertencem a uma fazenda).
 */
export interface ProductFarmStock {
  key: string;
  farm_uuid: string | null;
  min_stock: number | null;
  warehouse_uuid: string | null;
  cost_center_uuid: string | null;
}

export interface ProductStock {
  controls_stock: boolean;
  /** O que a entrada exige. */
  requires_lot: boolean;
  requires_expiry: boolean;
  requires_manufacture_date: boolean;
  /** Só para semente. */
  requires_germination: boolean;
  requires_purity: boolean;
  /** Categoria financeira padrão (da empresa toda). */
  financial_category_uuid: string | null;
  farms: ProductFarmStock[];
}

/** D-50 (07/12/2026): o código do produto em cada fornecedor, com a embalagem e o fator do fornecedor. */
export interface ProductSupplierLink {
  key: string;
  supplier_uuid: string | null;
  supplier_code: string | null;
  /** Unidade da nota do fornecedor (`uCom`, até 6 letras); opcional, como no oficial (29/12/2026). */
  unit: string | null;
  conversion: ConversionKind;
  factor: number | null;
  /** A marca é do FORNECEDOR: fica numa linha só e vale para todas as linhas dele (29/12/2026). */
  is_default: boolean;
  /** A Operação da última nota com este código e a última mudança da linha (só leitura; o simulador grava). */
  last_operation?: string | null;
  updated_at?: string | null;
}

export interface ActiveIngredient {
  key: string;
  ingredient_uuid: string | null;
  concentration: number | null;
  unit: string | null;
}

export interface ProductAgronomic {
  active_ingredients: ActiveIngredient[];
  mapa_registry: string | null;
  toxicological_class: string | null;
  /** Abre o grupo de receituário agronômico na NF-e. */
  requires_prescription: boolean;
  /** Só para semente. */
  cultivar_uuid: string | null;
}

/** O que a ficha grava (a classificação fiscal guarda só a exceção ao grupo). */
export interface ProductRecordData {
  code: string | null;
  description: string;
  group_uuid: string | null;
  category_uuid: string | null;
  brand: string | null;
  reference: string | null;
  is_enabled: boolean;
  stock_unit: string | null;
  packagings: ProductPackaging[];
  stock: ProductStock;
  suppliers: ProductSupplierLink[];
  agronomic: ProductAgronomic;
  fiscal: ProductFiscalClassification;
}

export type ProductRecordTab =
  'general' | 'units' | 'stock' | 'suppliers' | 'fiscal' | 'agronomic' | 'operations' | 'history';

// 29/12/2026 (front oficial): "Códigos nos fornecedores" vem depois da Fiscal. ~~Fornecedores antes da Fiscal~~.
export const PRODUCT_RECORD_TABS: readonly ProductRecordTab[] = [
  'general',
  'units',
  'stock',
  'fiscal',
  'suppliers',
  'agronomic',
  'operations',
  'history',
];

export type ProductRecordProblem =
  | 'required'
  | 'positive'
  | 'not_negative'
  | 'max_length'
  | 'gtin_invalid'
  | 'duplicate'
  | 'weights'
  | 'other_farm'
  | 'one_default'
  | 'code_taken'
  | 'inactive_default'
  | 'percent';

export type ProductRecordProblems = Record<string, ProductRecordProblem>;

export const DESCRIPTION_MAX = 100;

export const EMPTY_STOCK: ProductStock = {
  controls_stock: false,
  requires_lot: false,
  requires_expiry: false,
  requires_manufacture_date: false,
  requires_germination: false,
  requires_purity: false,
  financial_category_uuid: null,
  farms: [],
};

export const EMPTY_AGRONOMIC: ProductAgronomic = {
  active_ingredients: [],
  mapa_registry: null,
  toxicological_class: null,
  requires_prescription: false,
  cultivar_uuid: null,
};

/** A aba Agronômico existe para defensivo, semente e fertilizante. */
export const hasAgronomicTab = (kind: ProductAgroKind | null | undefined): boolean => !!kind;

/**
 * Quais abas a ficha mostra e como, pelo tipo de produto fiscal que vale (o do grupo ou a exceção do produto) e pela
 * categoria (decisão do dono de 07/12/2026: "abas conforme cada tipo"; premissa revisável PR-12):
 * - insumo (e sem tipo ainda): todas; Agronômico só com categoria defensivo, semente ou fertilizante;
 * - uso e consumo: sem Agronômico;
 * - imobilizado: sem Agronômico e sem rastreio (a aba vira "Estoque": só o controle e os dados por fazenda);
 * - produção própria: sem Códigos nos fornecedores e sem Agronômico;
 * - serviço: Geral, Fiscal, Códigos nos fornecedores, Operações e Histórico; a unidade de medida vai para a Geral e a
 *   unidade tributável para a Fiscal.
 * Trocar o tipo recalcula as abas; os dados de uma aba escondida não são apagados (mesma lógica da ESP-11 de não
 * apagar sozinho) e os erros dela não impedem gravar (`visibleRecordProblems`).
 */
export interface ProductRecordLayout {
  tabs: readonly ProductRecordTab[];
  /** Lote, validade, fabricação (e, para semente, germinação e pureza) na aba de estoque. */
  tracking: boolean;
  /** Sem a aba Unidades e embalagens: unidade de medida na Geral, unidade tributável na Fiscal. */
  unitInGeneral: boolean;
}

const HIDDEN_BY_TYPE: Record<FiscalProductType, readonly ProductRecordTab[]> = {
  insumo: [],
  uso_consumo: ['agronomic'],
  imobilizado: ['agronomic'],
  producao_propria: ['suppliers', 'agronomic'],
  servico: ['units', 'stock', 'agronomic'],
};

export function productRecordLayout(
  productType: FiscalProductType | null | undefined,
  agroKind: ProductAgroKind | null | undefined
): ProductRecordLayout {
  const hidden = new Set<ProductRecordTab>(productType ? (HIDDEN_BY_TYPE[productType] ?? []) : []);
  if (!hasAgronomicTab(agroKind)) hidden.add('agronomic');
  return {
    tabs: PRODUCT_RECORD_TABS.filter((tab) => !hidden.has(tab)),
    tracking: productType !== 'imobilizado',
    unitInGeneral: hidden.has('units'),
  };
}

/** A ficha completa (todas as abas): a aba de cada campo quando não se sabe o tipo. */
const FULL_LAYOUT: ProductRecordLayout = {
  tabs: PRODUCT_RECORD_TABS,
  tracking: true,
  unitInGeneral: false,
};

/** A aba de cada problema (pela chave do campo). Os campos da classificação fiscal ficam na aba Fiscal. */
export function problemTab(key: string, layout: ProductRecordLayout = FULL_LAYOUT): ProductRecordTab {
  const head = key.split('.')[0];
  if (
    head === 'description' ||
    head === 'group_uuid' ||
    head === 'category_uuid' ||
    head === 'brand' ||
    head === 'reference'
  )
    return 'general';
  if (head === 'stock_unit') return layout.unitInGeneral ? 'general' : 'units';
  if (key === 'fiscal.tax_unit' || head === 'tax_unit') return layout.unitInGeneral ? 'fiscal' : 'units';
  if (head === 'packagings') return 'units';
  if (head === 'stock') return 'stock';
  if (head === 'suppliers') return 'suppliers';
  if (head === 'agronomic') return 'agronomic';
  return 'fiscal';
}

/** Só os problemas das abas que aparecem: aba escondida não impede gravar (e os dados dela ficam como estão). */
export function visibleRecordProblems<T>(problems: Record<string, T>, layout: ProductRecordLayout): Record<string, T> {
  return Object.fromEntries(Object.entries(problems).filter(([key]) => layout.tabs.includes(problemTab(key, layout))));
}

/** Quantos problemas cada aba tem (para o contador da aba). */
export function tabProblemCounts(
  keys: readonly string[],
  layout: ProductRecordLayout = FULL_LAYOUT
): Partial<Record<ProductRecordTab, number>> {
  const counts: Partial<Record<ProductRecordTab, number>> = {};
  for (const key of keys) {
    const tab = problemTab(key, layout);
    counts[tab] = (counts[tab] ?? 0) + 1;
  }
  return counts;
}

/** A primeira aba com erro, na ordem das abas que aparecem (Salvar leva até ela). */
export function firstTabWithProblem(
  keys: readonly string[],
  layout: ProductRecordLayout = FULL_LAYOUT
): ProductRecordTab | null {
  const counts = tabProblemCounts(keys, layout);
  return layout.tabs.find((tab) => (counts[tab] ?? 0) > 0) ?? null;
}

const digits = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '');

/**
 * GTIN (EAN-8, UPC-A, EAN-13 ou GTIN-14): só dígitos, no tamanho certo e com o dígito verificador do GS1 (pesos 3 e
 * 1 a partir da direita, sem contar o próprio dígito).
 */
export function isValidGtin(value: string | null | undefined): boolean {
  const code = (value ?? '').trim();
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) return false;
  const body = code.slice(0, -1);
  let sum = 0;
  for (let i = 0; i < body.length; i += 1) {
    const digit = Number(body[body.length - 1 - i]);
    sum += digit * (i % 2 === 0 ? 3 : 1);
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(code[code.length - 1]);
}

/** Completa um código de 7, 11, 12 ou 13 dígitos com o dígito verificador (para montar dados de exemplo). */
export function withGtinCheckDigit(body: string): string {
  const code = digits(body);
  let sum = 0;
  for (let i = 0; i < code.length; i += 1) sum += Number(code[code.length - 1 - i]) * (i % 2 === 0 ? 3 : 1);
  return `${code}${(10 - (sum % 10)) % 10}`;
}

/** Quantidade em unidade de estoque de 1 embalagem (ou `null` sem fator). */
export function packagingInStockUnit(packaging: Pick<ProductPackaging, 'conversion' | 'factor'>): number | null {
  if (!packaging.factor || packaging.factor <= 0) return null;
  return packaging.conversion === 'divide' ? 1 / packaging.factor : packaging.factor;
}

const blank = (value: string | null | undefined) => !value || !value.trim();
const notPositive = (value: number | null | undefined) => value === null || value === undefined || !(value > 0);

export interface ProductRecordContext {
  /** Tipo agronômico da categoria escolhida (`null` = sem aba Agronômico). */
  agroKind: ProductAgroKind | null;
  /** A fazenda de cada armazém (o armazém padrão tem de ser da fazenda da linha). */
  warehouseFarm: (warehouseUuid: string) => string | null;
  /** A fazenda de cada centro de custo (idem). Sem a função, não confere. */
  costCenterFarm?: (costCenterUuid: string) => string | null;
}

/**
 * O que impede gravar a ficha (fora a classificação fiscal, que segue `productFiscalProblems`). A chave diz o campo
 * e, por `problemTab`, a aba.
 */
export function productRecordProblems(data: ProductRecordData, context: ProductRecordContext): ProductRecordProblems {
  const problems: ProductRecordProblems = {};

  // Geral
  if (blank(data.description)) problems.description = 'required';
  else if (data.description.trim().length > DESCRIPTION_MAX) problems.description = 'max_length';
  if (!data.group_uuid) problems.group_uuid = 'required';

  // Unidades e embalagens
  if (!data.stock_unit) problems.stock_unit = 'required';
  const packagingKeys = new Set<string>();
  data.packagings.forEach((packaging, index) => {
    const at = `packagings.${index}`;
    if (!packaging.unit) problems[`${at}.unit`] = 'required';
    if (notPositive(packaging.factor)) problems[`${at}.factor`] = 'positive';
    if (packaging.gross_weight !== null && packaging.gross_weight < 0) problems[`${at}.gross_weight`] = 'not_negative';
    if (packaging.net_weight !== null && packaging.net_weight < 0) problems[`${at}.net_weight`] = 'not_negative';
    else if (
      packaging.gross_weight !== null &&
      packaging.net_weight !== null &&
      packaging.net_weight > packaging.gross_weight
    ) {
      problems[`${at}.net_weight`] = 'weights';
    }
    if (!packaging.gtin_mode) problems[`${at}.gtin_mode`] = 'required';
    else if (packaging.gtin_mode === 'gtin') {
      if (blank(packaging.gtin)) problems[`${at}.gtin`] = 'required';
      else if (!isValidGtin(packaging.gtin)) problems[`${at}.gtin`] = 'gtin_invalid';
    }
    const same = `${packaging.unit}|${packaging.conversion}|${packaging.factor}`;
    if (packaging.unit && packaging.factor && packagingKeys.has(same)) problems[`${at}.unit`] = 'duplicate';
    packagingKeys.add(same);
  });

  // Estoque e rastreio
  if (data.stock.controls_stock) {
    const farms = new Set<string>();
    data.stock.farms.forEach((row, index) => {
      const at = `stock.farms.${index}`;
      if (!row.farm_uuid) problems[`${at}.farm_uuid`] = 'required';
      else if (farms.has(row.farm_uuid)) problems[`${at}.farm_uuid`] = 'duplicate';
      if (row.farm_uuid) farms.add(row.farm_uuid);
      if (row.min_stock !== null && row.min_stock < 0) problems[`${at}.min_stock`] = 'not_negative';
      if (row.warehouse_uuid && row.farm_uuid && context.warehouseFarm(row.warehouse_uuid) !== row.farm_uuid) {
        problems[`${at}.warehouse_uuid`] = 'other_farm';
      }
      if (
        row.cost_center_uuid &&
        row.farm_uuid &&
        context.costCenterFarm &&
        context.costCenterFarm(row.cost_center_uuid) !== row.farm_uuid
      ) {
        problems[`${at}.cost_center_uuid`] = 'other_farm';
      }
    });
  }

  // Códigos nos fornecedores (D-50). 29/12/2026 (front oficial): a unidade é opcional e o produto pode ficar sem
  // fornecedor padrão; ~~unidade obrigatória e exatamente um padrão~~. Mais de um padrão continua recusado.
  const links = new Set<string>();
  data.suppliers.forEach((link, index) => {
    const at = `suppliers.${index}`;
    if (!link.supplier_uuid) problems[`${at}.supplier_uuid`] = 'required';
    if (blank(link.supplier_code)) problems[`${at}.supplier_code`] = 'required';
    if (notPositive(link.factor)) problems[`${at}.factor`] = 'positive';
    const same = `${link.supplier_uuid}|${(link.supplier_code ?? '').trim().toUpperCase()}`;
    if (link.supplier_uuid && !blank(link.supplier_code) && links.has(same))
      problems[`${at}.supplier_code`] = 'duplicate';
    links.add(same);
  });
  if (data.suppliers.filter((link) => link.is_default).length > 1) {
    problems['suppliers.default'] = 'one_default';
  }

  // Agronômico
  if (context.agroKind === 'defensivo') {
    if (data.agronomic.active_ingredients.length === 0) problems['agronomic.active_ingredients'] = 'required';
    if (blank(data.agronomic.mapa_registry)) problems['agronomic.mapa_registry'] = 'required';
    if (!data.agronomic.toxicological_class) problems['agronomic.toxicological_class'] = 'required';
  }
  if (context.agroKind === 'semente' && !data.agronomic.cultivar_uuid) problems['agronomic.cultivar_uuid'] = 'required';
  if (context.agroKind) {
    const ingredients = new Set<string>();
    data.agronomic.active_ingredients.forEach((ingredient, index) => {
      const at = `agronomic.active_ingredients.${index}`;
      if (!ingredient.ingredient_uuid) problems[`${at}.ingredient_uuid`] = 'required';
      else if (ingredients.has(ingredient.ingredient_uuid)) problems[`${at}.ingredient_uuid`] = 'duplicate';
      if (ingredient.ingredient_uuid) ingredients.add(ingredient.ingredient_uuid);
      if (notPositive(ingredient.concentration)) problems[`${at}.concentration`] = 'positive';
      else if (ingredient.unit === '%' && (ingredient.concentration ?? 0) > 100)
        problems[`${at}.concentration`] = 'percent';
      if (!ingredient.unit) problems[`${at}.unit`] = 'required';
    });
  }

  return problems;
}

/** As marcações de rastreio que a entrada pede (lote, validade, fabricação e, para semente, germinação e pureza). */
export type ProductTracking = Pick<
  ProductStock,
  'requires_lot' | 'requires_expiry' | 'requires_manufacture_date' | 'requires_germination' | 'requires_purity'
>;

const NO_TRACKING: ProductTracking = {
  requires_lot: false,
  requires_expiry: false,
  requires_manufacture_date: false,
  requires_germination: false,
  requires_purity: false,
};

/**
 * O rastreio que vale na entrada pelo tipo de produto fiscal que vale (o do grupo ou a exceção do produto). Decisão do
 * dono de 07/12/2026 (PR-13): lote, validade e fabricação não se aplicam a imobilizado (o bem é controlado como
 * patrimônio); a nota de entrada e o simulador ignoram as marcações gravadas, sem apagá-las (voltam a valer se o tipo
 * mudar).
 */
export function effectiveTracking(
  stock: ProductTracking,
  productType: FiscalProductType | null | undefined
): ProductTracking {
  if (productType === 'imobilizado') return { ...NO_TRACKING };
  return {
    requires_lot: stock.requires_lot,
    requires_expiry: stock.requires_expiry,
    requires_manufacture_date: stock.requires_manufacture_date,
    requires_germination: stock.requires_germination,
    requires_purity: stock.requires_purity,
  };
}

/**
 * O que a categoria tira da ficha ao gravar: sem tipo agronômico, os dados agronômicos não se aplicam; germinação e
 * pureza só valem para semente.
 */
export function normalizeRecord(data: ProductRecordData, agroKind: ProductAgroKind | null): ProductRecordData {
  const seed = agroKind === 'semente';
  return {
    ...data,
    description: data.description.trim(),
    agronomic: agroKind
      ? { ...data.agronomic, cultivar_uuid: seed ? data.agronomic.cultivar_uuid : null }
      : { ...EMPTY_AGRONOMIC },
    stock: {
      ...data.stock,
      requires_germination: seed && data.stock.requires_germination,
      requires_purity: seed && data.stock.requires_purity,
      farms: data.stock.controls_stock ? data.stock.farms : [],
    },
    packagings: data.packagings.map((packaging) => ({
      ...packaging,
      gtin: packaging.gtin_mode === 'gtin' ? digits(packaging.gtin) : null,
    })),
  };
}

/** O fornecedor padrão do produto (a marca vale para todas as linhas dele); `null` = o produto não tem padrão. */
export const defaultSupplierOf = (links: readonly ProductSupplierLink[]): string | null =>
  links.find((link) => link.is_default)?.supplier_uuid ?? null;

/** Marca o fornecedor (ou nenhum, com `null`) como padrão: a marca fica na primeira linha dele. */
export function withDefaultSupplier(
  links: readonly ProductSupplierLink[],
  supplierUuid: string | null
): ProductSupplierLink[] {
  const at = supplierUuid ? links.findIndex((link) => link.supplier_uuid === supplierUuid) : -1;
  return links.map((link, index) => ({ ...link, is_default: index === at }));
}

/** A embalagem do fornecedor que casa com o código do item da nota (D-50: fornecedor + código do fornecedor). */
export function supplierLinkFor(
  links: readonly Pick<ProductSupplierLink, 'supplier_uuid' | 'supplier_code'>[],
  supplierUuid: string | null | undefined,
  supplierCode: string | null | undefined
): number {
  const code = (supplierCode ?? '').trim().toUpperCase();
  if (!supplierUuid || !code) return -1;
  return links.findIndex(
    (link) => link.supplier_uuid === supplierUuid && (link.supplier_code ?? '').trim().toUpperCase() === code
  );
}
