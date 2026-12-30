// src/mocks/dev-api/handlers/productFiscalDemo.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL, onda F4 (03/12/2026): produtos de demonstração com a etapa Fiscal
// (T-09, ESP-11). Ligado por `FISCAL_PROTOTYPE`. Tudo em memória (recarregar a página volta ao início). Nomes
// fictícios.
//
// 07/12/2026 (decisões do dono): a ficha do produto com abas (Geral, Unidades e embalagens, Estoque e rastreio,
// Fornecedores — D-50, Fiscal, Agronômico, Operações, Histórico) grava tudo de uma vez pelas rotas `.../record`; o
// grupo dá o tipo e a tributação padrão (D-51) e o produto guarda só a exceção; os grupos são os grupos-padrão de uma
// fazenda (D-52). Os 38 produtos de exemplo e as listas estão em `productCatalogDemoData.ts`.
// O que sai para as outras telas e simuladores (lista, Operações, NF-e, nota de entrada) é sempre a classificação
// que vale (`effectiveFiscal`: o próprio ou o do grupo); o detalhe da classificação devolve o que o produto guarda,
// com o grupo, o tipo e a tributação dele.
//
// Rotas (antes do mock sintético):
//   GET  /prototype/products                       (search, incomplete=true, page, per_page)
//   GET  /prototype/products/:uuid/fiscal
//   PUT  /prototype/products/:uuid/fiscal          (recusa como a tela; grava no registro de alterações)
//   GET  /prototype/product-record-options         — as listas da ficha
//   GET  /prototype/products/:uuid/record          — a ficha inteira
//   POST /prototype/products/record                — cria pela ficha
//   PUT  /prototype/products/:uuid/record          — grava a ficha (recusa como a tela; a classificação mudada pede
//                                                    motivo e entra no histórico)
//   PUT  /prototype/products/:uuid/enabled         — ativar ou desativar
//   GET  /prototype/product-operations             (product_type) — Operações que aceitam o tipo
//   GET  /prototype/product-fiscal-templates       — modelos de tributação
//   GET  /prototype/product-fiscal-sources         — produtos de onde copiar a classificação
//   GET  /products/:uuid, PUT /products/:uuid      (só os de demonstração) e POST /products (cria aqui): o
//        formulário de produção edita a identificação destes mesmos produtos.
// Os códigos ANP, de benefício e da reforma são de DEMONSTRAÇÃO (premissa PF4-4 em `produtos.md`).
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageFiscalOperations } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import { languageProductFiscal } from '@/constants/languages/languagePtBr/languageProductFiscal';
import { languageProductRecord } from '@/constants/languages/languagePtBr/languageProductRecord';

import type {
  ProductRecordDetail,
  ProductRecordOptions,
} from '@/pages/CadastrosBase/Produtos/Catalogo/prototype/productRecordService';
import { acceptsProductType, type FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { productFiscalProblemTexts } from '@/pages/Fiscal/prototype/fiscalTexts';
import type {
  ProductFiscalDetail,
  ProductFiscalSource,
  ProductFiscalTemplate,
  ProductRow,
} from '@/pages/Fiscal/prototype/productFiscalService';
import { type ChangeValue, diffFields } from '@/utils/changeLogRules';
import { describeFiscalCode, fiscalCodeLabel, todayYmd, type FiscalCodeEntry } from '@/utils/fiscalCodeRules';
import {
  CLASSIFICATION_CHANGE_FIELDS,
  classificationValues,
  EMPTY_PRODUCT_FISCAL,
  firstProductFiscalMessage,
  type GroupFiscalDefaults,
  isGroupTaxationField,
  ownFiscalValues,
  PRODUCT_FISCAL_CODE_KINDS,
  PRODUCT_FISCAL_TYPES,
  type ProductFiscalClassification,
  type ProductFiscalField,
  productFiscalCompleteness,
  productFiscalProblemMessages,
  productFiscalProblems,
  valueFromGroup,
  withGroupDefaults,
} from '@/utils/productFiscalCompleteness';
import {
  defaultSupplierOf,
  EMPTY_AGRONOMIC,
  EMPTY_STOCK,
  effectiveTracking,
  normalizeRecord,
  type ProductAgroKind,
  type ProductRecordData,
  productRecordLayout,
  productRecordProblems,
  type ProductSupplierLink,
  supplierLinkFor,
  visibleRecordProblems,
} from '@/utils/productRecordRules';

import type { ProductData } from '@/@types/v2/Products';

import { demoChangeAuthor, recordDemoChange, seedDemoChanges } from './changeLogDemo';
import { DEMO_FISCAL_CATALOGS } from './fiscalCatalogsDemo';
import {
  DEMO_FINANCIAL_CATEGORIES,
  DEMO_OPERATION,
  demoOperationRef,
  demoOperationsAcceptingProductType,
  demoOperationTypeRule,
} from './fiscalOperationsDemo';
import {
  DEMO_CATEGORIES,
  DEMO_CONCENTRATION_UNITS,
  DEMO_COST_CENTER_LIST,
  DEMO_CULTIVARS,
  DEMO_FARM_LIST,
  DEMO_FARM_UUID,
  DEMO_FINANCIAL,
  DEMO_INGREDIENTS,
  DEMO_MEASUREMENTS,
  DEMO_PRODUCT_SEEDS,
  DEMO_SUPPLIERS,
  DEMO_TOXICOLOGICAL_CLASSES,
  DEMO_UNITS,
  DEMO_WAREHOUSES,
  type DemoProductSeed,
  demoCostCenterUuid,
} from './productCatalogDemoData';
import {
  DEMO_GROUP_UUIDS,
  demoGroupFiscalDefaults,
  demoProductGroup,
  demoProductGroups,
} from './productGroupsDemoStore';
import { demoSupplier, demoSupplierName, demoSupplierOptions } from './suppliersDemoStore';

const PROBLEM_TEXTS = productFiscalProblemTexts(languageProductFiscal, languageFiscalKit);

/** Todas as listas oficiais, juntas (a mesma fonte única do seletor C-02). */
const ENTRIES: FiscalCodeEntry[] = Object.values(DEMO_FISCAL_CATALOGS).flat();

const productUuid = (n: number) => `0f4d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/**
 * Os valores do histórico chegam legíveis (como nos outros cadastros do protótipo): código com descrição, tipo
 * pelo nome, Sim/Não e a alíquota com vírgula.
 */
function readableValue(field: string, value: ChangeValue): ChangeValue {
  if (value === null || value === undefined || value === '') return null;
  if (field === 'issues_invoice') return value ? languageProductFiscal.values.yes : languageProductFiscal.values.no;
  if (field === 'product_type')
    return languageFiscalOperations.options.productType[value as FiscalProductType] ?? String(value);
  if (field === 'icms_rate') return `${Number(value).toFixed(2).replace('.', ',')}%`;
  const kind = PRODUCT_FISCAL_CODE_KINDS[field as ProductFiscalField];
  if (!kind) return value;
  const described = describeFiscalCode(ENTRIES, kind, String(value));
  return described ? fiscalCodeLabel(described.entry) : String(value);
}

/**
 * Valores legíveis do histórico. Valem o tipo e a tributação que valem; quando vêm do grupo, dizem "(do grupo)" —
 * assim passar a seguir o grupo, ou deixar de seguir, aparece no histórico mesmo com o mesmo valor.
 */
function readableValues(
  fiscal: ProductFiscalClassification,
  defaults: GroupFiscalDefaults
): Record<string, ChangeValue> {
  const raw = classificationValues(withGroupDefaults(fiscal, defaults));
  const values = Object.fromEntries(Object.entries(raw).map(([field, value]) => [field, readableValue(field, value)]));
  for (const field of Object.keys(values)) {
    const fromGroup =
      (field === 'product_type' || isGroupTaxationField(field)) &&
      valueFromGroup(field as ProductFiscalField, fiscal, defaults);
    if (fromGroup && values[field] !== null)
      values[field] = languageProductFiscal.values.fromGroup.replace('{type}', String(values[field]));
  }
  return values;
}

interface Ref {
  uuid: string;
  description: string;
}

/** O grupo como o cadastro de produção mostra (descrição atual do simulador dos grupos). */
const groupRef = (uuid: string): Ref => ({
  uuid,
  description: demoProductGroup(uuid)?.description ?? '—',
});

const CATEGORY_LIST = Object.values(DEMO_CATEGORIES).map((c) => ({
  uuid: c.uuid,
  name: c.name,
  group_uuid: DEMO_GROUP_UUIDS[c.group],
  agro_kind: c.agro as ProductAgroKind | null,
}));
const categoryOf = (uuid: string | null | undefined) => CATEGORY_LIST.find((c) => c.uuid === uuid) ?? null;

const CULTIVATIONS: Record<number, Ref> = {
  1: { uuid: '0f4d0031-0000-4000-8000-000000000000', description: 'Soja' },
  2: { uuid: '0f4d0032-0000-4000-8000-000000000000', description: 'Milho' },
};

/** Classe (obrigatória no cadastro de produção), pelo tipo do grupo do produto. */
const KIND_BY_TYPE: Record<FiscalProductType, Ref> = {
  producao_propria: {
    uuid: '0f4d0041-0000-4000-8000-000000000000',
    description: 'Produto acabado',
  },
  insumo: { uuid: '0f4d0042-0000-4000-8000-000000000000', description: 'Insumo' },
  uso_consumo: { uuid: '0f4d0043-0000-4000-8000-000000000000', description: 'Material de consumo' },
  imobilizado: { uuid: '0f4d0044-0000-4000-8000-000000000000', description: 'Bem do ativo' },
  servico: { uuid: '0f4d0045-0000-4000-8000-000000000000', description: 'Serviço contratado' },
};

const WAREHOUSE_LIST = Object.values(DEMO_WAREHOUSES).map((w) => ({
  uuid: w.uuid,
  name: w.name,
  farm_uuid: w.farm_uuid,
}));

interface DemoProduct {
  uuid: string;
  code: string;
  group: Ref;
  cultivation: Ref | null;
  draft_invoices: number;
  /** A ficha (a classificação guarda só a exceção ao grupo). */
  data: ProductRecordData;
  updated_at: string | null;
  updated_by: string | null;
}

/** A Operação da última nota de cada código de exemplo já usado (aba "Códigos nos fornecedores", 29/12/2026). */
const LAST_OPERATION_BY_CODE: Record<string, string> = {
  'DS10-A': DEMO_OPERATION.combustiveis,
  'LUB-15W40-20': DEMO_OPERATION.combustiveis,
  'AN-NPK200520': DEMO_OPERATION.fertilizantes,
  'AN-UREIA45-BAG': DEMO_OPERATION.fertilizantes,
  'CA-INS-LAG-1L': DEMO_OPERATION.defensivos,
  'AN-GLI-WG5': DEMO_OPERATION.defensivos,
  'FRT-TON': DEMO_OPERATION.freteInsumos,
};

/** A ficha de um produto de exemplo, a partir da semente. */
function fromSeed(seed: DemoProductSeed): DemoProduct {
  const uuid = productUuid(seed.n);
  const groupUuid = DEMO_GROUP_UUIDS[seed.group];
  const stock = seed.stock ?? {};
  const agro = seed.agronomic ?? {};
  return {
    uuid,
    code: seed.code,
    group: groupRef(groupUuid),
    cultivation: CULTIVATIONS[seed.n] ?? null,
    draft_invoices: seed.draft_invoices ?? 0,
    updated_at: seed.updated?.[0] ?? '2026-11-20T12:00:00.000Z',
    updated_by: seed.updated?.[1] ?? 'Helena Prado',
    data: {
      code: seed.code,
      description: seed.description,
      group_uuid: groupUuid,
      category_uuid: DEMO_CATEGORIES[seed.category].uuid,
      brand: seed.brand ?? null,
      reference: seed.reference ?? null,
      is_enabled: seed.enabled ?? true,
      stock_unit: seed.unit,
      packagings: (seed.packagings ?? []).map(([unit, factor, conversion, gross, net, gtin, use, active], index) => ({
        key: `pk-${seed.n}-${index}`,
        unit,
        use: use ?? 'purchase',
        conversion,
        factor,
        gross_weight: gross,
        net_weight: net,
        gtin_mode: gtin ? 'gtin' : 'none',
        gtin,
        is_active: active ?? true,
      })),
      stock: {
        ...EMPTY_STOCK,
        controls_stock: stock.controls ?? false,
        requires_lot: stock.lot ?? false,
        requires_expiry: stock.expiry ?? false,
        requires_manufacture_date: stock.manufacture ?? false,
        requires_germination: stock.germination ?? false,
        requires_purity: stock.purity ?? false,
        financial_category_uuid: stock.financial ? DEMO_FINANCIAL[stock.financial] : null,
        farms: (stock.farms ?? []).map(([farm, min, warehouse, costCenter], index) => ({
          key: `fm-${seed.n}-${index}`,
          farm_uuid: DEMO_FARM_UUID[farm],
          min_stock: min,
          warehouse_uuid: warehouse ? DEMO_WAREHOUSES[warehouse].uuid : null,
          cost_center_uuid: costCenter ? demoCostCenterUuid(costCenter) : null,
        })),
      },
      suppliers: (seed.suppliers ?? []).map(([supplier, code, unit, factor, isDefault], index) => ({
        key: `sp-${seed.n}-${index}`,
        supplier_uuid: DEMO_SUPPLIERS[supplier],
        supplier_code: code,
        unit,
        conversion: 'multiply',
        factor,
        is_default: isDefault ?? false,
        last_operation: demoOperationRef(LAST_OPERATION_BY_CODE[code])?.name ?? null,
        updated_at: seed.updated?.[0] ?? '2026-11-20T12:00:00.000Z',
      })),
      agronomic: {
        ...EMPTY_AGRONOMIC,
        active_ingredients: (agro.ingredients ?? []).map(([ingredient, concentration, unit], index) => ({
          key: `ia-${seed.n}-${index}`,
          ingredient_uuid: DEMO_INGREDIENTS[ingredient].uuid,
          concentration,
          unit,
        })),
        mapa_registry: agro.mapa ?? null,
        toxicological_class: agro.toxClass ?? null,
        requires_prescription: agro.prescription ?? false,
        cultivar_uuid: agro.cultivar ? DEMO_CULTIVARS[agro.cultivar].uuid : null,
      },
      fiscal: { ...EMPTY_PRODUCT_FISCAL, ...seed.fiscal },
    },
  };
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const INITIAL: DemoProduct[] = DEMO_PRODUCT_SEEDS.map(fromSeed);
const INITIAL_UUIDS = new Set(INITIAL.map((p) => p.uuid));

let products: DemoProduct[] = clone(INITIAL);
let counter = 100;
let seeded = false;

/** Histórico inicial (gravações passadas, com autor e data próprios). */
function seedHistory() {
  if (seeded) return;
  seeded = true;
  seedDemoChanges([
    {
      area: 'product_fiscal',
      record_uuid: productUuid(3),
      record_label: '000201 · Óleo diesel S10',
      changes: [{ field: 'anp_code', before: null, after: readableValue('anp_code', '820101034') }],
      author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
      at: '2026-11-20T13:10:00.000Z',
      effective_from: '2026-11-20',
      reason: 'Código ANP pedido na nota de devolução ao posto.',
    },
    {
      area: 'product_fiscal',
      record_uuid: productUuid(1),
      record_label: '000101 · Soja em grão',
      changes: [
        {
          field: 'pis_cst',
          before: readableValue('pis_cst', '01'),
          after: readableValue('pis_cst', '06'),
        },
        {
          field: 'cofins_cst',
          before: readableValue('cofins_cst', '01'),
          after: readableValue('cofins_cst', '06'),
        },
      ],
      author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
      at: '2026-11-25T10:30:00.000Z',
      effective_from: '2026-11-25',
      reason: 'Conferido com o contador para a venda da safra.',
    },
    {
      area: 'product_fiscal',
      record_uuid: productUuid(9),
      record_label: '000601 · Ração de engorda para bovinos 40 kg',
      changes: [
        {
          field: 'issues_invoice',
          before: readableValue('issues_invoice', true),
          after: readableValue('issues_invoice', false),
        },
      ],
      author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
      at: '2026-11-28T16:45:00.000Z',
      effective_from: '2026-11-28',
      reason: 'A fazenda parou de vender ração.',
    },
    // Regra do dono (07/12/2026): nenhuma aba da ficha fica vazia. Os demais produtos têm ao menos a conferência da
    // classificação no cadastro (o NCM, ou se sai com nota quando não tem NCM).
    ...DEMO_PRODUCT_SEEDS.filter((seed) => ![1, 3, 9].includes(seed.n)).map((seed) => ({
      area: 'product_fiscal' as const,
      record_uuid: productUuid(seed.n),
      record_label: `${seed.code} · ${seed.description}`,
      changes: seed.fiscal.ncm
        ? [{ field: 'ncm', before: null, after: readableValue('ncm', seed.fiscal.ncm) }]
        : [{ field: 'issues_invoice', before: null, after: readableValue('issues_invoice', !!seed.fiscal.issues_invoice) }],
      author: { uuid: 'demo-user-fiscal', name: seed.updated?.[1] ?? 'Helena Prado' },
      at: seed.updated?.[0] ?? '2026-11-20T12:00:00.000Z',
      effective_from: (seed.updated?.[0] ?? '2026-11-20').slice(0, 10),
      reason: 'Classificação conferida no cadastro do produto.',
    })),
  ]);
}

/** Modelos de tributação (ESP-11, regra 7): só tributação, origem e unidade. Códigos de demonstração. */
const TEMPLATES: ProductFiscalTemplate[] = [
  {
    uuid: 'demo-pft-001',
    name: 'Grãos de produção própria',
    description: 'Venda de grãos produzidos na fazenda.',
    values: {
      origin: '0',
      tax_unit: 'KG',
      icms_cst: '51',
      icms_csosn: '102',
      pis_cst: '06',
      cofins_cst: '06',
      reform_cst: '200',
      reform_class: '200020',
    },
  },
  {
    uuid: 'demo-pft-002',
    name: 'Insumos agropecuários',
    description: 'Fertilizantes, defensivos e sementes.',
    values: {
      origin: '0',
      tax_unit: 'KG',
      icms_cst: '40',
      icms_csosn: '300',
      pis_cst: '06',
      cofins_cst: '06',
      reform_cst: '200',
      reform_class: '200010',
    },
  },
  {
    uuid: 'demo-pft-003',
    name: 'Combustíveis e lubrificantes',
    description: 'Diesel, gasolina e lubrificantes de uso da fazenda.',
    values: {
      origin: '0',
      tax_unit: 'L',
      icms_cst: '60',
      icms_csosn: '500',
      pis_cst: '04',
      cofins_cst: '04',
    },
  },
  {
    uuid: 'demo-pft-004',
    name: 'Máquinas e implementos',
    description: 'Bens do imobilizado.',
    values: {
      origin: '0',
      tax_unit: 'UN',
      icms_cst: '20',
      icms_csosn: '102',
      ipi_cst: '50',
      pis_cst: '01',
      cofins_cst: '01',
      reform_cst: '200',
      reform_class: '200030',
    },
  },
];

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, any>) ?? {};
};

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 25;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  return {
    body: rows.slice(start, start + perPage),
    meta: {
      current_page: page,
      last_page: Math.max(1, Math.ceil(rows.length / perPage)),
      per_page: perPage,
      total: rows.length,
    },
  };
}

const MISSING = { status: 404, body: null };
const refuse = (message: string, errors: Record<string, string[]> | null = null) => ({
  status: 422,
  body: null,
  asError: true,
  message,
  errors,
});

const find = (uuid: string) => products.find((p) => p.uuid === uuid);
const label = (p: DemoProduct) => `${p.code} · ${p.data.description}`;

/** O grupo do produto com a descrição atual (o grupo pode ter sido renomeado no cadastro dos grupos). */
const currentGroup = (p: DemoProduct): Ref => ({
  uuid: p.group.uuid,
  description: demoProductGroup(p.group.uuid)?.description ?? p.group.description,
});

/** A classificação que vale: a do produto ou, sem ela, a do grupo (tipo e tributação; D-51). */
const effectiveFiscal = (p: DemoProduct): ProductFiscalClassification =>
  withGroupDefaults({ ...p.data.fiscal }, demoGroupFiscalDefaults(p.group.uuid));

function toRow(p: DemoProduct): ProductRow {
  const effective = effectiveFiscal(p);
  const completeness = productFiscalCompleteness(effective, ENTRIES);
  return {
    uuid: p.uuid,
    code: p.code,
    description: p.data.description,
    group: currentGroup(p).description,
    product_type: effective.product_type,
    stock_unit: p.data.stock_unit,
    issues_invoice: p.data.fiscal.issues_invoice,
    status: completeness.status,
    missing: completeness.missing,
    is_enabled: p.data.is_enabled,
  };
}

/** O detalhe devolve o que o produto guarda (exceções) e o grupo com o tipo e a tributação dele. */
function toDetail(p: DemoProduct): ProductFiscalDetail {
  const group = currentGroup(p);
  const defaults = demoGroupFiscalDefaults(group.uuid);
  return {
    product: { uuid: p.uuid, code: p.code, description: p.data.description },
    fiscal: { ...p.data.fiscal },
    group: {
      uuid: group.uuid,
      description: group.description,
      product_type: defaults.product_type,
      taxation: defaults.taxation,
    },
    draft_invoices: p.draft_invoices,
  };
}

function toRecord(p: DemoProduct): ProductRecordDetail {
  return {
    uuid: p.uuid,
    data: clone({ ...p.data, code: p.code }),
    draft_invoices: p.draft_invoices,
    updated_at: p.updated_at,
    updated_by: p.updated_by,
  };
}

/**
 * Unidade do produto com a sigla em `name`, como a API manda (22/12/2026, refino do orçamento: a coluna Unidade mostra
 * a sigla — "KG", "HA" — e não a descrição "Quilograma").
 * @param {string|null|undefined} unit - sigla da unidade de estoque.
 * @return {object} unidade com `uuid`, `description` e `name`.
 */
function measurementOf(unit: string | null | undefined) {
  const key = unit && DEMO_MEASUREMENTS[unit] ? unit : 'UN';
  return { ...DEMO_MEASUREMENTS[key], name: key };
}

/** O produto no formato do cadastro de produção (`GET /products/:uuid`). */
function toProductData(p: DemoProduct): ProductData {
  const now = p.updated_at ?? '2026-11-01T12:00:00.000Z';
  const category = categoryOf(p.data.category_uuid);
  const type = effectiveFiscal(p).product_type;
  return {
    uuid: p.uuid,
    code: p.code,
    description: p.data.description,
    group: currentGroup(p),
    category: category
      ? { uuid: category.uuid, description: category.name }
      : { uuid: CATEGORY_LIST[0].uuid, description: CATEGORY_LIST[0].name },
    kind: type ? KIND_BY_TYPE[type] : null,
    // 22/12/2026 (orçamento de venda, ajustes fiscais): o tipo fiscal que vale, como o oficial devolve.
    fiscal_product_type: type
      ? { uuid: `demo-fpt-${type}`, code: type, name: type, origin: p.data.fiscal.product_type ? 'product' : 'group' }
      : null,
    min_stock: null,
    // PR-13: imobilizado não pede lote na entrada (a marcação gravada fica guardada).
    has_lot: effectiveTracking(p.data.stock, type).requires_lot,
    is_equipment: false,
    is_enabled: p.data.is_enabled,
    requires_coffee_fields: false,
    measurement: measurementOf(p.data.stock_unit),
    measurement_second: null,
    factor_type: null,
    factor: null,
    control_stock: p.data.stock.controls_stock,
    las_price: 0,
    active_principle: null,
    financial_category: null,
    default_cost_center: null,
    default_warehouse: null,
    ncm: null,
    cultivation: p.cultivation,
    quality: null,
    addressing: null,
    tax_rule: null,
    package_uuids: [],
    average_cost: 0,
    purchase_price: null,
    last_purchase_date: null,
    market_price: null,
    market_research_date: null,
    created_at: now,
    updated_at: now,
    cfop_saida_interno: null,
    cfop_saida_externo: null,
    cst_csosn: null,
    cst_csosn_label: null,
    cst_pis: null,
    cst_pis_label: null,
    cst_cofins: null,
    cst_cofins_label: null,
    cst_ipi: null,
    cst_ipi_label: null,
    cst_csosn_exp: null,
    cst_csosn_exp_label: null,
    perc_icms: null,
    perc_pis: null,
    perc_cofins: null,
    perc_ipi: null,
    origem: null,
    origem_label: null,
    cest: null,
    reference: p.data.reference,
    barcode: null,
    is_fiscal: p.data.fiscal.issues_invoice,
    allow_pointing: false,
    cenq_ipi: null,
    modality_bc: 0,
    modality_bc_label: null,
    percent_reduction: 0,
    mot_des_icms: null,
    perc_dif: null,
    perc_fcp: null,
    cbenef: null,
    c_class_trib: null,
    cst_ibs_cbs: null,
    cst_ibs_cbs_label: null,
    perc_ibs_uf: null,
    perc_ibs_mun: null,
    perc_reducao_aliq_ibs_uf: null,
    perc_reducao_aliq_ibs_mun: null,
    perc_dif_ibs_uf: null,
    perc_dif_ibs_mun: null,
    perc_cbs: null,
    perc_reducao_aliq_cbs: null,
    perc_dif_cbs: null,
    cst_is: null,
    perc_is: null,
    perc_is_espec: null,
    u_trib_is: null,
    ad_rem_ibs: null,
    ad_rem_cbs: null,
    tp_cred_pres_ibs_zfm: null,
    tp_cred_pres_ibs_zfm_label: null,
    ind_doacao: false,
  };
}

/** O que a tela mandou, só com as chaves da classificação (o resto é ignorado). */
function readClassification(raw: unknown): ProductFiscalClassification {
  const body = (raw ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);
  const rate =
    body.icms_rate === null || body.icms_rate === undefined || body.icms_rate === '' ? null : Number(body.icms_rate);
  return {
    issues_invoice: body.issues_invoice === true,
    product_type: (text(body.product_type) as FiscalProductType | null) ?? null,
    ncm: text(body.ncm),
    cest: text(body.cest),
    origin: text(body.origin),
    tax_unit: text(body.tax_unit),
    benefit_code: text(body.benefit_code),
    anp_code: text(body.anp_code),
    icms_cst: text(body.icms_cst),
    icms_csosn: text(body.icms_csosn),
    icms_rate: rate,
    pis_cst: text(body.pis_cst),
    cofins_cst: text(body.cofins_cst),
    ipi_cst: text(body.ipi_cst),
    reform_cst: text(body.reform_cst),
    reform_class: text(body.reform_class),
  };
}

/** Identificação vinda do formulário de produção (`ProductPayload`). */
function readIdentity(body: Record<string, any>, current?: DemoProduct): Partial<ProductRecordData> & { group?: Ref } {
  const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
  return {
    description: text(body.description) ?? current?.data.description,
    // Os grupos vêm do simulador dos grupos (o cadastro pode ter grupos novos).
    group: typeof body.group_uuid === 'string' && body.group_uuid ? groupRef(body.group_uuid) : current?.group,
    category_uuid: categoryOf(body.category_uuid)?.uuid ?? current?.data.category_uuid ?? null,
    is_enabled: typeof body.is_enabled === 'boolean' ? body.is_enabled : (current?.data.is_enabled ?? true),
  };
}

// ---- a ficha com abas --------------------------------------------------------------------------------------------

const RECORD_PROBLEMS = languageProductRecord.problems;

/** O que a ficha mandou, com os tipos certos (o resto é ignorado). */
function readRecord(raw: unknown): ProductRecordData {
  const body = (raw ?? {}) as Record<string, any>;
  const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);
  const num = (value: unknown) =>
    value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
  const list = (value: unknown) => (Array.isArray(value) ? (value as Record<string, any>[]) : []);
  const stock = (body.stock ?? {}) as Record<string, any>;
  const agronomic = (body.agronomic ?? {}) as Record<string, any>;
  return {
    code: text(body.code),
    description: typeof body.description === 'string' ? body.description : '',
    group_uuid: text(body.group_uuid),
    category_uuid: text(body.category_uuid),
    brand: text(body.brand),
    reference: text(body.reference),
    is_enabled: body.is_enabled !== false,
    stock_unit: text(body.stock_unit),
    packagings: list(body.packagings).map((p, index) => ({
      key: text(p.key) ?? `pk-new-${index}`,
      unit: text(p.unit),
      use: p.use === 'sale' || p.use === 'both' ? p.use : 'purchase',
      conversion: p.conversion === 'divide' ? 'divide' : 'multiply',
      factor: num(p.factor),
      gross_weight: num(p.gross_weight),
      net_weight: num(p.net_weight),
      gtin_mode: p.gtin_mode === 'gtin' || p.gtin_mode === 'none' ? p.gtin_mode : null,
      gtin: text(p.gtin),
      is_active: p.is_active !== false,
    })),
    stock: {
      controls_stock: stock.controls_stock === true,
      requires_lot: stock.requires_lot === true,
      requires_expiry: stock.requires_expiry === true,
      requires_manufacture_date: stock.requires_manufacture_date === true,
      requires_germination: stock.requires_germination === true,
      requires_purity: stock.requires_purity === true,
      financial_category_uuid: text(stock.financial_category_uuid),
      farms: list(stock.farms).map((f, index) => ({
        key: text(f.key) ?? `fm-new-${index}`,
        farm_uuid: text(f.farm_uuid),
        min_stock: num(f.min_stock),
        warehouse_uuid: text(f.warehouse_uuid),
        cost_center_uuid: text(f.cost_center_uuid),
      })),
    },
    suppliers: list(body.suppliers).map((s, index) => ({
      key: text(s.key) ?? `sp-new-${index}`,
      supplier_uuid: text(s.supplier_uuid),
      supplier_code: text(s.supplier_code),
      unit: text(s.unit),
      conversion: s.conversion === 'divide' ? 'divide' : 'multiply',
      factor: num(s.factor),
      is_default: s.is_default === true,
    })),
    agronomic: {
      active_ingredients: list(agronomic.active_ingredients).map((i, index) => ({
        key: text(i.key) ?? `ia-new-${index}`,
        ingredient_uuid: text(i.ingredient_uuid),
        concentration: num(i.concentration),
        unit: text(i.unit),
      })),
      mapa_registry: text(agronomic.mapa_registry),
      toxicological_class: text(agronomic.toxicological_class),
      requires_prescription: agronomic.requires_prescription === true,
      cultivar_uuid: text(agronomic.cultivar_uuid),
    },
    fiscal: readClassification(body.fiscal),
  };
}

const RECORD_CONTEXT = {
  warehouseFarm: (uuid: string) => WAREHOUSE_LIST.find((w) => w.uuid === uuid)?.farm_uuid ?? null,
  costCenterFarm: (uuid: string) => DEMO_COST_CENTER_LIST.find((c) => c.uuid === uuid)?.farm_uuid ?? null,
};

/**
 * O que só o cadastro inteiro sabe: o código já ligado a outro produto do mesmo fornecedor e o fornecedor desativado
 * marcado como padrão (o padrão que já era e foi desativado depois continua). Mesmas frases da API oficial.
 */
function supplierCodesRefusal(data: ProductRecordData, before: DemoProduct | null): ReturnType<typeof refuse> | null {
  const others = products.filter((p) => p.uuid !== before?.uuid);
  const taken = data.suppliers.findIndex((link) =>
    others.some((p) => supplierLinkFor(p.data.suppliers, link.supplier_uuid, link.supplier_code) >= 0)
  );
  if (taken >= 0)
    return refuse(RECORD_PROBLEMS.code_taken, { [`suppliers.${taken}.supplier_code`]: [RECORD_PROBLEMS.code_taken] });
  const marked = defaultSupplierOf(data.suppliers);
  const wasDefault = before ? defaultSupplierOf(before.data.suppliers) : null;
  if (marked && marked !== wasDefault && demoSupplier(marked)?.data.is_enabled === false)
    return refuse(RECORD_PROBLEMS.inactive_default, { 'suppliers.default': [RECORD_PROBLEMS.inactive_default] });
  return null;
}

/** A última Operação e a data da mudança são do servidor: a linha igual mantém as dela; a mudada ganha a data de agora. */
function withSupplierCodeHistory(links: ProductSupplierLink[], before: DemoProduct | null): ProductSupplierLink[] {
  const now = new Date().toISOString();
  return links.map((link) => {
    const old = before?.data.suppliers.find((l) => l.key === link.key);
    const same =
      !!old &&
      old.supplier_uuid === link.supplier_uuid &&
      old.supplier_code === link.supplier_code &&
      old.unit === link.unit &&
      old.conversion === link.conversion &&
      old.factor === link.factor;
    return {
      ...link,
      last_operation: old?.last_operation ?? null,
      updated_at: same ? (old?.updated_at ?? null) : now,
    };
  });
}

/**
 * A nota de entrada confirmada ensina o código ao produto (como a API oficial, `RememberSupplierCodesAction`): código
 * novo entra com fator 1, sem mexer no padrão; código já conhecido só atualiza a Operação e a data; se estava em outro
 * produto, sai de lá (a pessoa corrigiu na conferência). Produto fora do cadastro ou código vazio: não faz nada.
 */
export function demoLearnSupplierCode(input: {
  product_uuid: string | null;
  supplier_uuid: string;
  supplier_code: string;
  unit: string | null;
  operation_uuid: string | null;
  at: string;
}): void {
  const product = input.product_uuid ? find(input.product_uuid) : undefined;
  if (!product || !input.supplier_code.trim()) return;
  products.forEach((p) => {
    if (p.uuid === product.uuid) return;
    const index = supplierLinkFor(p.data.suppliers, input.supplier_uuid, input.supplier_code);
    if (index >= 0) p.data.suppliers = p.data.suppliers.filter((_, i) => i !== index);
  });
  const last_operation = demoOperationRef(input.operation_uuid)?.name ?? null;
  const at = supplierLinkFor(product.data.suppliers, input.supplier_uuid, input.supplier_code);
  product.data.suppliers =
    at >= 0
      ? product.data.suppliers.map((link, i) =>
          i === at ? { ...link, last_operation: last_operation ?? link.last_operation, updated_at: input.at } : link
        )
      : [
          ...product.data.suppliers,
          {
            key: `sp-nota-${input.supplier_uuid}-${input.supplier_code}`,
            supplier_uuid: input.supplier_uuid,
            supplier_code: input.supplier_code.trim(),
            unit: input.unit,
            conversion: 'multiply',
            factor: 1,
            is_default: false,
            last_operation,
            updated_at: input.at,
          },
        ];
}

/**
 * Confere e prepara a ficha como a tela: os problemas da ficha (`productRecordProblems`) e os da classificação, com
 * o tipo e a tributação que valem (do grupo escolhido). Devolve a ficha pronta para gravar ou a recusa.
 */
function checkRecord(
  raw: unknown,
  before: DemoProduct | null = null
): { data: ProductRecordData; defaults: GroupFiscalDefaults } | { error: ReturnType<typeof refuse> } {
  const read = readRecord(raw);
  const category = categoryOf(read.category_uuid);
  const agroKind = category && category.group_uuid === read.group_uuid ? category.agro_kind : null;
  const data = normalizeRecord(read, agroKind);
  // Abas conforme o tipo que vale (PR-12): erro de aba escondida não recusa a ficha (e os dados dela ficam).
  const typeNow = withGroupDefaults(read.fiscal, demoGroupFiscalDefaults(read.group_uuid)).product_type;
  const problems = visibleRecordProblems(
    productRecordProblems(data, { ...RECORD_CONTEXT, agroKind }),
    productRecordLayout(typeNow, agroKind)
  );
  const keys = Object.keys(problems);
  if (keys.length > 0) {
    const errors = Object.fromEntries(keys.map((key) => [key, [RECORD_PROBLEMS[problems[key]]]]));
    return { error: refuse(RECORD_PROBLEMS[problems[keys[0]]], errors) };
  }
  // Códigos nos fornecedores (29/12/2026, front e API oficiais): só com a aba à vista.
  if (productRecordLayout(typeNow, agroKind).tabs.includes('suppliers')) {
    const refused = supplierCodesRefusal(data, before);
    if (refused) return { error: refused };
  }
  data.suppliers = withSupplierCodeHistory(data.suppliers, before);
  if (data.group_uuid && !demoProductGroup(data.group_uuid))
    return { error: refuse(RECORD_PROBLEMS.required, { group_uuid: [RECORD_PROBLEMS.required] }) };
  if (data.fiscal.product_type && !PRODUCT_FISCAL_TYPES.includes(data.fiscal.product_type)) {
    return { error: refuse(PROBLEM_TEXTS.type, { 'fiscal.product_type': [PROBLEM_TEXTS.type] }) };
  }
  const defaults = demoGroupFiscalDefaults(data.group_uuid);
  data.fiscal = ownFiscalValues(data.fiscal, defaults);
  const effective = withGroupDefaults(data.fiscal, defaults);
  const message = firstProductFiscalMessage(effective, ENTRIES, PROBLEM_TEXTS);
  if (message) {
    const messages = productFiscalProblemMessages(
      effective,
      productFiscalProblems(effective, ENTRIES),
      PROBLEM_TEXTS,
      ENTRIES
    );
    return {
      error: refuse(
        message,
        Object.fromEntries(Object.entries(messages).map(([field, text]) => [`fiscal.${field}`, [text as string]]))
      ),
    };
  }
  return { data, defaults };
}

function recordOptions(): ProductRecordOptions {
  return {
    units: DEMO_UNITS,
    groups: demoProductGroups()
      .filter((g) => g.is_enabled)
      .map((g) => ({
        uuid: g.uuid,
        description: g.description,
        product_type: g.product_type,
        taxation: g.taxation ? { ...g.taxation } : null,
      })),
    categories: CATEGORY_LIST,
    farms: DEMO_FARM_LIST,
    warehouses: WAREHOUSE_LIST,
    cost_centers: DEMO_COST_CENTER_LIST,
    financial_categories: DEMO_FINANCIAL_CATEGORIES.map((c) => ({ uuid: c.uuid, name: c.name })),
    // 08/12/2026: o cadastro único de fornecedores (`suppliersDemoStore.ts`); o inativo segue na lista para o
    // vínculo que já existe continuar com nome.
    suppliers: demoSupplierOptions().map((s) => ({ ...s, is_enabled: demoSupplier(s.uuid)?.data.is_enabled !== false })),
    ingredients: Object.values(DEMO_INGREDIENTS),
    concentration_units: DEMO_CONCENTRATION_UNITS,
    toxicological_classes: DEMO_TOXICOLOGICAL_CLASSES,
    cultivars: Object.values(DEMO_CULTIVARS),
  };
}

const touch = (p: DemoProduct) => {
  p.updated_at = new Date().toISOString();
  p.updated_by = demoChangeAuthor().name;
};

/** Próximo código de produto (sequência simples a partir de 900001). */
const nextCode = () => {
  counter += 1;
  return String(900000 + counter - 100);
};

// ---- saídas para os outros simuladores ---------------------------------------------------------------------------

/** O tipo de produto fiscal que vale para um produto de demonstração (`null` quando não existe ou não tem tipo). */
export function demoProductFiscalType(uuid: string): FiscalProductType | null {
  const product = find(uuid);
  return product ? effectiveFiscal(product).product_type : null;
}

/**
 * Os produtos de um grupo: quantos seguem o tipo do grupo, quantos seguem a tributação padrão (algum campo vem do
 * grupo) e quantos têm o próprio tipo (impacto da troca no grupo).
 */
export function demoGroupProductUsage(groupUuid: string): {
  following: number;
  following_taxation: number;
  own: number;
  total: number;
} {
  const inGroup = products.filter((p) => p.group.uuid === groupUuid);
  const defaults = demoGroupFiscalDefaults(groupUuid);
  const following = inGroup.filter((p) => !p.data.fiscal.product_type).length;
  const followingTaxation = inGroup.filter((p) =>
    Object.keys(defaults.taxation ?? {}).some((field) =>
      valueFromGroup(field as ProductFiscalField, p.data.fiscal, defaults)
    )
  ).length;
  return {
    following,
    following_taxation: followingTaxation,
    own: inGroup.length - following,
    total: inGroup.length,
  };
}

/**
 * Troca do tipo ou da tributação padrão do grupo (D-51): cada produto cuja classificação que vale muda entra no
 * histórico (antes e depois, com o motivo e a vigência da gravação do grupo). Devolve a recusa (motivo ou vigência)
 * ou `null`. Nada é gravado quando a primeira gravação é recusada.
 */
export function demoRecordGroupDefaultsChange(
  groupUuid: string,
  before: GroupFiscalDefaults,
  after: GroupFiscalDefaults,
  input: { reason: string | null; effective_from: string | null }
): string | null {
  const inGroup = products.filter((p) => p.group.uuid === groupUuid);
  for (const product of inGroup) {
    const beforeValues = readableValues(product.data.fiscal, before);
    const afterValues = readableValues(product.data.fiscal, after);
    if (diffFields(beforeValues, afterValues, [...CLASSIFICATION_CHANGE_FIELDS]).length === 0) continue;
    const recorded = recordDemoChange({
      area: 'product_fiscal',
      record_uuid: product.uuid,
      record_label: label(product),
      before: beforeValues,
      after: afterValues,
      fields: [...CLASSIFICATION_CHANGE_FIELDS],
      reason: input.reason,
      effective_from: input.effective_from ?? todayYmd(),
    });
    if ('error' in recorded) return recorded.error;
  }
  return null;
}

/** Onda F5 (03/12/2026): produto ativo com a classificação fiscal, para a Operação, as mensagens e as exceções. */
export interface DemoFiscalProduct {
  uuid: string;
  code: string;
  name: string;
  product_type: FiscalProductType | null;
  issues_invoice: boolean;
  fiscal: ProductFiscalClassification;
  /** 07/12/2026: o grupo do produto (escopo da exceção por grupo) e o que o produto guarda de próprio (C-01). */
  group_uuid?: string | null;
  own_fiscal?: ProductFiscalClassification;
}

/** Onda F5: os produtos ativos, em ordem de descrição (nome = descrição do cadastro). */
export function demoFiscalProducts(): DemoFiscalProduct[] {
  return products
    .filter((p) => p.data.is_enabled)
    .map((p) => {
      const effective = effectiveFiscal(p);
      return {
        uuid: p.uuid,
        code: p.code,
        name: p.data.description,
        product_type: effective.product_type,
        issues_invoice: p.data.fiscal.issues_invoice,
        fiscal: effective,
        group_uuid: currentGroup(p).uuid,
        own_fiscal: { ...p.data.fiscal },
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/**
 * Onda F7a (03/12/2026): produtos cadastrados nesta sessão (o "Cadastrar produto" a partir do XML da nota de
 * entrada), com o tipo fiscal da etapa Fiscal e o controle de estoque. A nota de entrada os oferece no item.
 */
export function demoCreatedProducts(): {
  uuid: string;
  name: string;
  product_type: FiscalProductType | null;
  control_stock: boolean;
}[] {
  return products
    .filter((p) => p.data.is_enabled && !INITIAL_UUIDS.has(p.uuid))
    .map((p) => ({
      uuid: p.uuid,
      name: p.data.description,
      product_type: effectiveFiscal(p).product_type,
      control_stock: p.data.stock.controls_stock,
    }));
}

/**
 * D-50 (07/12/2026): o produto cujo vínculo de fornecedor casa com o fornecedor e o código do item da nota, com o
 * fator do fornecedor. A nota de entrada lê os mesmos vínculos desde 29/12/2026 (`receivedDocumentsDemo.ts`).
 */
export function demoProductBySupplierCode(
  supplierUuid: string | null | undefined,
  supplierCode: string | null | undefined
): { uuid: string; name: string; unit: string | null; factor: number | null } | null {
  for (const product of products) {
    if (!product.data.is_enabled) continue;
    const index = supplierLinkFor(product.data.suppliers, supplierUuid, supplierCode);
    if (index >= 0) {
      const link = product.data.suppliers[index];
      return {
        uuid: product.uuid,
        name: product.data.description,
        unit: link.unit,
        factor: link.factor,
      };
    }
  }
  return null;
}

// ---- catálogo único com a compra e com a ficha do fornecedor (decisão do dono de 08/12/2026) ---------------------

/** O vínculo produto ↔ fornecedor como a compra e a ficha do fornecedor leem (D-50). */
export interface DemoProductSupplierLink {
  supplier_uuid: string;
  supplier_name: string | null;
  supplier_code: string | null;
  /** Embalagem do fornecedor e o fator para a unidade de estoque. */
  unit: string | null;
  conversion: 'multiply' | 'divide';
  factor: number | null;
  is_default: boolean;
}

const toSupplierLink = (link: ProductRecordData['suppliers'][number]): DemoProductSupplierLink => ({
  supplier_uuid: link.supplier_uuid as string,
  supplier_name: demoSupplierName(link.supplier_uuid),
  supplier_code: link.supplier_code,
  unit: link.unit,
  conversion: link.conversion,
  factor: link.factor,
  is_default: link.is_default,
});

/** O produto do cadastro como a compra lê: identificação, tipo fiscal que vale e o fornecedor padrão da ficha. */
export interface DemoCatalogProduct {
  uuid: string;
  code: string;
  description: string;
  is_enabled: boolean;
  stock_unit: string | null;
  product_type: FiscalProductType | null;
  controls_stock: boolean;
  financial_category_uuid: string | null;
  /** O vínculo padrão da aba Fornecedores (D-50); `null` = o produto não tem fornecedor padrão. */
  default_supplier: DemoProductSupplierLink | null;
}

const toCatalogProduct = (p: DemoProduct): DemoCatalogProduct => {
  const link = p.data.suppliers.find((s) => s.is_default && !!s.supplier_uuid);
  return {
    uuid: p.uuid,
    code: p.code,
    description: p.data.description,
    is_enabled: p.data.is_enabled,
    stock_unit: p.data.stock_unit,
    product_type: effectiveFiscal(p).product_type,
    controls_stock: p.data.stock.controls_stock,
    financial_category_uuid: p.data.stock.financial_category_uuid,
    default_supplier: link ? toSupplierLink(link) : null,
  };
};

/**
 * O produto do cadastro pelo uuid, lido NA HORA (quem edita o fornecedor padrão na ficha muda o agrupamento da
 * próxima Solicitação). `null` fora do cadastro.
 */
export function demoCatalogProduct(uuid: string | null | undefined): DemoCatalogProduct | null {
  const product = uuid ? find(uuid) : undefined;
  return product ? toCatalogProduct(product) : null;
}

/** Todos os produtos do cadastro (ativos e inativos), em ordem de descrição. */
export function demoCatalogProducts(): DemoCatalogProduct[] {
  return products.map(toCatalogProduct).sort((a, b) => a.description.localeCompare(b.description, 'pt-BR'));
}

/** Visão inversa do D-50: os produtos que um fornecedor fornece (aba "Produtos fornecidos" da ficha dele). */
export function demoProductsOfSupplier(supplierUuid: string): (DemoProductSupplierLink & {
  product_uuid: string;
  product_code: string;
  product_description: string;
  product_enabled: boolean;
})[] {
  return products
    .flatMap((p) =>
      p.data.suppliers
        .filter((link) => link.supplier_uuid === supplierUuid)
        .map((link) => ({
          ...toSupplierLink(link),
          product_uuid: p.uuid,
          product_code: p.code,
          product_description: p.data.description,
          product_enabled: p.data.is_enabled,
        }))
    )
    .sort((a, b) => a.product_code.localeCompare(b.product_code));
}

/** Produtos com tributação de ICMS (própria ou do grupo), para o impacto da troca de regime do emissor. */
export function demoProductsWithIcmsTaxation(): number {
  return products.filter((p) => {
    const effective = effectiveFiscal(p);
    return p.data.fiscal.issues_invoice && (effective.icms_cst || effective.icms_csosn);
  }).length;
}

/** Onda F9 (03/12/2026): produtos ativos que saem em nota sem os dados fiscais completos (C-10), para o checklist. */
export function demoIncompleteFiscalProductsCount(): number {
  return products.filter(
    (p) => p.data.is_enabled && productFiscalCompleteness(effectiveFiscal(p), ENTRIES).status === 'incomplete'
  ).length;
}

/**
 * Onda F6 (03/12/2026): notas em digitação (ou à espera de correção) com cada produto, vindas do simulador das NF-e.
 * É o impacto (C-03) mostrado ao salvar a classificação fiscal do produto.
 */
export function demoSetProductDraftInvoices(counts: Record<string, number>): void {
  for (const product of products) product.draft_invoices = counts[product.uuid] ?? 0;
}

/** Volta ao começo (testes). */
export function resetProductFiscalDemo(): void {
  products = clone(INITIAL);
  counter = 100;
}

/**
 * Grava a classificação mudada no histórico (antes e depois legíveis, com motivo e vigência) e devolve a recusa ou
 * `null`. Sem mudança, não grava nada.
 */
function recordClassification(
  product: DemoProduct,
  next: ProductFiscalClassification,
  defaultsBefore: GroupFiscalDefaults,
  defaultsAfter: GroupFiscalDefaults,
  input: Record<string, any>
): string | null {
  const before = readableValues(product.data.fiscal, defaultsBefore);
  const after = readableValues(next, defaultsAfter);
  if (diffFields(before, after, [...CLASSIFICATION_CHANGE_FIELDS]).length === 0) return null;
  const recorded = recordDemoChange({
    area: 'product_fiscal',
    record_uuid: product.uuid,
    record_label: label(product),
    before,
    after,
    fields: [...CLASSIFICATION_CHANGE_FIELDS],
    reason: input.reason ?? null,
    effective_from: input.effective_from ?? todayYmd(),
  });
  return 'error' in recorded ? recorded.error : null;
}

/** Produto novo com a ficha vazia (o cadastro de produção e a ficha criam por aqui). */
function newProduct(data: ProductRecordData): DemoProduct {
  const uuid = productUuid(counter + 1);
  const code = nextCode();
  const created: DemoProduct = {
    uuid,
    code,
    group: data.group_uuid ? groupRef(data.group_uuid) : groupRef(DEMO_GROUP_UUIDS.insumos),
    cultivation: null,
    draft_invoices: 0,
    updated_at: new Date().toISOString(),
    updated_by: demoChangeAuthor().name,
    data: { ...data, code },
  };
  products = [...products, created];
  return created;
}

export const productFiscalDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/products$/,
    handler: ({ params }) => {
      seedHistory();
      const search = norm(params.search);
      const incomplete = params.incomplete === 'true' || params.incomplete === true;
      const rows = products
        .map(toRow)
        .filter(
          (row) =>
            (!search || norm(`${row.code} ${row.description}`).includes(search)) &&
            (!incomplete || row.status === 'incomplete')
        )
        .sort((a, b) => a.code.localeCompare(b.code));
      return paginate(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/products\/([^/]+)\/fiscal$/,
    handler: ({ match }) => {
      seedHistory();
      const product = find(match[1]);
      return product ? { body: toDetail(product) } : MISSING;
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/products\/([^/]+)\/fiscal$/,
    handler: ({ match, body }) => {
      seedHistory();
      const product = find(match[1]);
      if (!product) return MISSING;
      const input = parseBody(body);
      const chosen = readClassification(input.fiscal);
      if (chosen.product_type && !PRODUCT_FISCAL_TYPES.includes(chosen.product_type))
        return refuse(PROBLEM_TEXTS.type, { product_type: [PROBLEM_TEXTS.type] });
      // O tipo e a tributação vêm do grupo escolhido no formulário (o cadastro grava o grupo depois) ou do grupo
      // atual; o produto só guarda o que é diferente do grupo. A conferência olha o que vale.
      const groupUuid =
        typeof input.group_uuid === 'string' && input.group_uuid ? input.group_uuid : product.group.uuid;
      const defaults = demoGroupFiscalDefaults(groupUuid);
      const next = ownFiscalValues(chosen, defaults);
      const effective = withGroupDefaults(next, defaults);
      const message = firstProductFiscalMessage(effective, ENTRIES, PROBLEM_TEXTS);
      if (message) {
        const messages = productFiscalProblemMessages(
          effective,
          productFiscalProblems(effective, ENTRIES),
          PROBLEM_TEXTS,
          ENTRIES
        );
        return refuse(
          message,
          Object.fromEntries(Object.entries(messages).map(([field, text]) => [field, [text as string]]))
        );
      }
      if (typeof input.code === 'string' && input.code.trim()) product.code = input.code.trim();
      if (typeof input.description === 'string' && input.description.trim())
        product.data.description = input.description.trim();
      if (!input.creation) {
        const refused = recordClassification(
          product,
          next,
          demoGroupFiscalDefaults(product.group.uuid),
          defaults,
          input
        );
        if (refused) return refuse(refused);
      }
      product.data.fiscal = next;
      return { body: toDetail(product) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/product-record-options$/,
    handler: () => ({ body: recordOptions() }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/products\/([^/]+)\/record$/,
    handler: ({ match }) => {
      seedHistory();
      const product = find(match[1]);
      return product ? { body: toRecord(product) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/products\/record$/,
    handler: ({ body }) => {
      seedHistory();
      const input = parseBody(body);
      const checked = checkRecord(input.data);
      if ('error' in checked) return checked.error;
      // Produto novo: a classificação entra junto, como criação (sem motivo).
      const created = newProduct(checked.data);
      return { status: 201, body: toRecord(created) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/products\/([^/]+)\/record$/,
    handler: ({ match, body }) => {
      seedHistory();
      const product = find(match[1]);
      if (!product) return MISSING;
      const input = parseBody(body);
      const checked = checkRecord(input.data, product);
      if ('error' in checked) return checked.error;
      const refused = recordClassification(
        product,
        checked.data.fiscal,
        demoGroupFiscalDefaults(product.group.uuid),
        checked.defaults,
        input
      );
      if (refused) return refuse(refused);
      product.data = { ...checked.data, code: product.code };
      product.group = groupRef(checked.data.group_uuid as string);
      touch(product);
      return { body: toRecord(product) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/products\/([^/]+)\/enabled$/,
    handler: ({ match, body }) => {
      const product = find(match[1]);
      if (!product) return MISSING;
      product.data.is_enabled = parseBody(body).is_enabled === true;
      touch(product);
      return { body: toRecord(product) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/product-operations$/,
    handler: ({ params }) => ({
      body: demoOperationsAcceptingProductType(params.product_type as FiscalProductType),
    }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/product-fiscal-templates$/,
    handler: () => ({ body: TEMPLATES }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/product-fiscal-sources$/,
    handler: () => {
      const sources: ProductFiscalSource[] = products
        .filter((p) => p.data.fiscal.issues_invoice)
        .map((p) => ({
          uuid: p.uuid,
          code: p.code,
          description: p.data.description,
          fiscal: effectiveFiscal(p),
        }))
        .sort((a, b) => a.code.localeCompare(b.code));
      return { body: sources };
    },
  },
  // 08/12/2026 (decisão do dono, catálogo único): a busca de produto das telas (`GET /products/options` — itens da
  // Solicitação, da Cotação, do Orçamento, da Ordem e da NF-e) lê o MESMO cadastro da ficha. Antes vinha do mock
  // sintético, com produtos que a ficha não conhecia ("Produto não encontrado no cadastro de produtos").
  {
    method: 'get',
    pattern: /^\/products\/options$/,
    handler: ({ params }) => {
      const search = norm(params.search);
      // 29/12/2026 (front oficial): com a Operação do item, só os produtos que o tipo dela aceita.
      const operationRule = demoOperationTypeRule(params.fiscal_operation_uuid as string | undefined);
      const rows = products
        .filter((p) => p.data.is_enabled && (!search || norm(`${p.code} ${p.data.description}`).includes(search)))
        .filter((p) => !operationRule || acceptsProductType(operationRule, effectiveFiscal(p).product_type))
        .sort((a, b) => a.code.localeCompare(b.code))
        .map((p) => ({
          uuid: p.uuid,
          code: p.code,
          description: p.data.description,
          requires_coffee_fields: false,
          measurement: measurementOf(p.data.stock_unit),
          measurement_second: null,
        }));
      return paginate(rows, params);
    },
  },
  // Cadastro de produção, só para os produtos de demonstração (os demais seguem para o mock sintético).
  // O padrão só casa os uuids de demonstração: os demais produtos seguem para o mock sintético.
  {
    method: 'get',
    pattern: /^\/products\/(0f4d0000-0000-4000-8000-\d{12})$/,
    handler: ({ match }) => {
      const product = find(match[1]);
      return product
        ? { body: toProductData(product) }
        : { status: 404, body: null, asError: true, message: 'Produto não encontrado.' };
    },
  },
  {
    method: 'put',
    pattern: /^\/products\/(0f4d0000-0000-4000-8000-\d{12})$/,
    handler: ({ match, body }) => {
      const product = find(match[1]);
      if (!product) return { status: 404, body: null, asError: true, message: 'Produto não encontrado.' };
      const identity = readIdentity(parseBody(body), product);
      if (identity.group) {
        product.group = identity.group;
        product.data.group_uuid = identity.group.uuid;
      }
      product.data.description = identity.description ?? product.data.description;
      product.data.category_uuid = identity.category_uuid ?? product.data.category_uuid;
      product.data.is_enabled = identity.is_enabled ?? product.data.is_enabled;
      const raw = parseBody(body);
      if (typeof raw.control_stock === 'boolean') product.data.stock.controls_stock = raw.control_stock;
      touch(product);
      return { body: toProductData(product) };
    },
  },
  {
    method: 'post',
    pattern: /^\/products$/,
    handler: ({ body }) => {
      const raw = parseBody(body);
      const identity = readIdentity(raw);
      const created = newProduct({
        code: null,
        description: identity.description ?? '—',
        group_uuid: identity.group?.uuid ?? DEMO_GROUP_UUIDS.insumos,
        category_uuid: identity.category_uuid ?? null,
        brand: null,
        reference: null,
        is_enabled: identity.is_enabled ?? true,
        stock_unit: 'UN',
        packagings: [],
        stock: { ...EMPTY_STOCK, controls_stock: raw.control_stock === true },
        suppliers: [],
        agronomic: { ...EMPTY_AGRONOMIC },
        fiscal: { ...EMPTY_PRODUCT_FISCAL },
      });
      return { status: 201, body: toProductData(created) };
    },
  },
];
