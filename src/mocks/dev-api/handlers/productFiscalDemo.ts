// src/mocks/dev-api/handlers/productFiscalDemo.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL, onda F4 (03/12/2026): produtos de demonstração com a etapa Fiscal
// (T-09, ESP-11). Ligado por `FISCAL_PROTOTYPE`. Tudo em memória (recarregar a página volta ao início). Nomes
// fictícios.
//
// Produtos (uuids no formato GUID, porque o formulário de produção só edita GUID):
//   - Soja em grão: produção própria, pronta para nota, 2 notas em digitação;
//   - Milho em grão: sai com nota e está SEM NCM (incompleto; aceite 3 da ESP-11);
//   - Óleo diesel S10: combustível com código ANP (pronto);
//   - Óleo lubrificante 15W-40: lubrificante SEM código ANP (incompleto; ESP-11, regra 9);
//   - Pulverizador de barras 2.000 L: imobilizado (pronto);
//   - Pulverização aérea: serviço que não sai com nota;
//   - Ureia e NPK: insumos (prontos);
//   - Ração para cães: revenda que deixou de sair com nota, com a classificação guardada (ESP-11, regra 2);
//   - Filtro de óleo: uso e consumo, não sai com nota.
// Tipo de produto fiscal (decisão do dono, 04/12/2026): vem do Grupo de produto (`productGroupsDemoStore.ts`); o
// produto só guarda o próprio quando é diferente do grupo. Todos os produtos acima seguem o grupo. O que sai para as
// outras telas e simuladores (lista, Operações, NF-e, nota de entrada) é sempre o tipo que vale (`effectiveFiscal`);
// só o detalhe da classificação devolve o que o produto guarda, com o grupo e o tipo dele.
//
// Rotas (antes do mock sintético):
//   GET  /prototype/products                       (search, incomplete=true, page, per_page)
//   GET  /prototype/products/:uuid/fiscal
//   PUT  /prototype/products/:uuid/fiscal          (recusa como a tela; grava no registro de alterações)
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

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { productFiscalProblemTexts } from '@/pages/Fiscal/prototype/fiscalTexts';
import type {
  ProductFiscalDetail,
  ProductFiscalSource,
  ProductFiscalTemplate,
  ProductRow,
} from '@/pages/Fiscal/prototype/productFiscalService';
import type { ChangeValue } from '@/utils/changeLogRules';
import { describeFiscalCode, fiscalCodeLabel, todayYmd, type FiscalCodeEntry } from '@/utils/fiscalCodeRules';
import {
  CLASSIFICATION_CHANGE_FIELDS,
  classificationValues,
  EMPTY_PRODUCT_FISCAL,
  PRODUCT_FISCAL_CODE_KINDS,
  type ProductFiscalField,
  firstProductFiscalMessage,
  type ProductFiscalClassification,
  productFiscalCompleteness,
  productFiscalProblemMessages,
  productFiscalProblems,
  PRODUCT_FISCAL_TYPES,
  ownProductType,
  withGroupType,
} from '@/utils/productFiscalCompleteness';

import type { ProductData } from '@/@types/v2/Products';

import { recordDemoChange, seedDemoChanges } from './changeLogDemo';
import { DEMO_FISCAL_CATALOGS } from './fiscalCatalogsDemo';
import { demoOperationsAcceptingProductType } from './fiscalOperationsDemo';
import { DEMO_GROUP_UUIDS, demoGroupProductType, demoProductGroup } from './productGroupsDemoStore';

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
  if (field === 'product_type') return languageFiscalOperations.options.productType[value as FiscalProductType] ?? String(value);
  if (field === 'icms_rate') return `${Number(value).toFixed(2).replace('.', ',')}%`;
  const kind = PRODUCT_FISCAL_CODE_KINDS[field as ProductFiscalField];
  if (!kind) return value;
  const described = describeFiscalCode(ENTRIES, kind, String(value));
  return described ? fiscalCodeLabel(described.entry) : String(value);
}

/**
 * Valores legíveis do histórico. O tipo de produto é o que vale; quando vem do grupo, diz "(do grupo)" — assim
 * passar a seguir o grupo, ou deixar de seguir, aparece no histórico mesmo com o mesmo tipo.
 */
function readableValues(fiscal: ProductFiscalClassification, groupType: FiscalProductType | null): Record<string, ChangeValue> {
  const raw = classificationValues(withGroupType(fiscal, groupType));
  const values = Object.fromEntries(Object.entries(raw).map(([field, value]) => [field, readableValue(field, value)]));
  if (!fiscal.product_type && groupType) {
    values.product_type = languageProductFiscal.values.fromGroup.replace('{type}', String(values.product_type));
  }
  return values;
}

interface Ref {
  uuid: string;
  description: string;
}

const ref = (key: string, description: string): Ref => ({ uuid: `0f4d00${key}-0000-4000-8000-000000000000`, description });

/** O grupo como o cadastro de produção mostra (descrição atual do simulador dos grupos). */
const groupRef = (uuid: string): Ref => ({ uuid, description: demoProductGroup(uuid)?.description ?? '—' });

const GROUPS = Object.fromEntries(
  Object.entries(DEMO_GROUP_UUIDS).map(([key, uuid]) => [key, groupRef(uuid)])
) as Record<keyof typeof DEMO_GROUP_UUIDS, Ref>;

const CATEGORIES = {
  graos: ref('11', 'Grãos'),
  fertilizantes: ref('12', 'Fertilizantes'),
  combustiveis: ref('13', 'Combustíveis'),
  lubrificantes: ref('14', 'Lubrificantes'),
  pulverizadores: ref('15', 'Pulverizadores'),
  aplicacao: ref('16', 'Aplicação'),
  racoes: ref('17', 'Rações'),
  filtros: ref('18', 'Filtros'),
};

const UNITS = {
  kg: ref('21', 'Quilograma'),
  sc: ref('22', 'Saca 60 kg'),
  l: ref('23', 'Litro'),
  un: ref('24', 'Unidade'),
  ha: ref('25', 'Hectare'),
};

const CULTIVATIONS = {
  soja: ref('31', 'Soja'),
  milho: ref('32', 'Milho'),
};

/** Classe (obrigatória no cadastro de produção), pelo grupo do produto. */
const KIND_BY_GROUP: Record<string, Ref> = {
  [GROUPS.producao.uuid]: ref('41', 'Produto acabado'),
  [GROUPS.insumos.uuid]: ref('42', 'Insumo'),
  [GROUPS.combustiveis.uuid]: ref('43', 'Material de consumo'),
  [GROUPS.maquinas.uuid]: ref('44', 'Bem do ativo'),
  [GROUPS.servicos.uuid]: ref('45', 'Serviço contratado'),
  [GROUPS.revenda.uuid]: ref('46', 'Mercadoria'),
  [GROUPS.pecas.uuid]: ref('43', 'Material de consumo'),
};

interface DemoProduct {
  uuid: string;
  code: string;
  description: string;
  group: Ref;
  category: Ref;
  measurement: Ref;
  cultivation: Ref | null;
  is_enabled: boolean;
  control_stock: boolean;
  draft_invoices: number;
  fiscal: ProductFiscalClassification;
}

const fiscal = (values: Partial<ProductFiscalClassification>): ProductFiscalClassification => ({ ...EMPTY_PRODUCT_FISCAL, ...values });

const INITIAL: DemoProduct[] = [
  {
    uuid: productUuid(1),
    code: '000101',
    description: 'Soja em grão',
    group: GROUPS.producao,
    category: CATEGORIES.graos,
    measurement: UNITS.sc,
    cultivation: CULTIVATIONS.soja,
    is_enabled: true,
    control_stock: true,
    draft_invoices: 2,
    fiscal: fiscal({
      issues_invoice: true,
      ncm: '1201.90.00',
      origin: '0',
      tax_unit: 'KG',
      icms_cst: '51',
      icms_csosn: '102',
      pis_cst: '06',
      cofins_cst: '06',
    }),
  },
  {
    uuid: productUuid(2),
    code: '000102',
    description: 'Milho em grão',
    group: GROUPS.producao,
    category: CATEGORIES.graos,
    measurement: UNITS.sc,
    cultivation: CULTIVATIONS.milho,
    is_enabled: true,
    control_stock: true,
    draft_invoices: 0,
    fiscal: fiscal({ issues_invoice: true, origin: '0', tax_unit: 'KG' }),
  },
  {
    uuid: productUuid(3),
    code: '000201',
    description: 'Óleo diesel S10',
    group: GROUPS.combustiveis,
    category: CATEGORIES.combustiveis,
    measurement: UNITS.l,
    cultivation: null,
    is_enabled: true,
    control_stock: true,
    draft_invoices: 0,
    fiscal: fiscal({
      issues_invoice: true,
      ncm: '2710.19.21',
      cest: '06.006.00',
      origin: '0',
      tax_unit: 'L',
      anp_code: '820101034',
      icms_cst: '60',
      icms_csosn: '500',
      pis_cst: '04',
      cofins_cst: '04',
    }),
  },
  {
    uuid: productUuid(4),
    code: '000202',
    description: 'Óleo lubrificante 15W-40',
    group: GROUPS.combustiveis,
    category: CATEGORIES.lubrificantes,
    measurement: UNITS.l,
    cultivation: null,
    is_enabled: true,
    control_stock: true,
    draft_invoices: 0,
    fiscal: fiscal({
      issues_invoice: true,
      ncm: '2710.19.32',
      cest: '06.007.00',
      origin: '0',
      tax_unit: 'L',
    }),
  },
  {
    uuid: productUuid(5),
    code: '000301',
    description: 'Pulverizador de barras 2.000 L',
    group: GROUPS.maquinas,
    category: CATEGORIES.pulverizadores,
    measurement: UNITS.un,
    cultivation: null,
    is_enabled: true,
    control_stock: false,
    draft_invoices: 0,
    fiscal: fiscal({
      issues_invoice: true,
      ncm: '8424.49.00',
      origin: '0',
      tax_unit: 'UN',
      icms_cst: '20',
      ipi_cst: '50',
    }),
  },
  {
    uuid: productUuid(6),
    code: '000401',
    description: 'Pulverização aérea (por hectare)',
    group: GROUPS.servicos,
    category: CATEGORIES.aplicacao,
    measurement: UNITS.ha,
    cultivation: null,
    is_enabled: true,
    control_stock: false,
    draft_invoices: 0,
    fiscal: fiscal({ issues_invoice: false }),
  },
  {
    uuid: productUuid(7),
    code: '000501',
    description: 'Ureia 45%',
    group: GROUPS.insumos,
    category: CATEGORIES.fertilizantes,
    measurement: UNITS.kg,
    cultivation: null,
    is_enabled: true,
    control_stock: true,
    draft_invoices: 0,
    fiscal: fiscal({ issues_invoice: true, ncm: '3102.10.10', origin: '0', tax_unit: 'KG', benefit_code: 'TO800001' }),
  },
  {
    uuid: productUuid(8),
    code: '000502',
    description: 'Adubo NPK 20-05-20',
    group: GROUPS.insumos,
    category: CATEGORIES.fertilizantes,
    measurement: UNITS.kg,
    cultivation: null,
    is_enabled: true,
    control_stock: true,
    draft_invoices: 0,
    fiscal: fiscal({ issues_invoice: true, ncm: '3105.20.00', origin: '0', tax_unit: 'KG' }),
  },
  {
    uuid: productUuid(9),
    code: '000601',
    description: 'Ração para cães 15 kg',
    group: GROUPS.revenda,
    category: CATEGORIES.racoes,
    measurement: UNITS.un,
    cultivation: null,
    is_enabled: true,
    control_stock: true,
    draft_invoices: 0,
    fiscal: fiscal({ issues_invoice: false, ncm: '2309.10.00', origin: '0', tax_unit: 'UN' }),
  },
  {
    uuid: productUuid(10),
    code: '000701',
    description: 'Filtro de óleo do motor',
    group: GROUPS.pecas,
    category: CATEGORIES.filtros,
    measurement: UNITS.un,
    cultivation: null,
    is_enabled: true,
    control_stock: true,
    draft_invoices: 0,
    fiscal: fiscal({ issues_invoice: false, ncm: '8421.23.00' }),
  },
];

let products: DemoProduct[] = INITIAL.map((p) => ({ ...p, fiscal: { ...p.fiscal } }));
let counter = INITIAL.length;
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
        { field: 'pis_cst', before: readableValue('pis_cst', '01'), after: readableValue('pis_cst', '06') },
        { field: 'cofins_cst', before: readableValue('cofins_cst', '01'), after: readableValue('cofins_cst', '06') },
      ],
      author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
      at: '2026-11-25T10:30:00.000Z',
      effective_from: '2026-11-25',
      reason: 'Conferido com o contador para a venda da safra.',
    },
    {
      area: 'product_fiscal',
      record_uuid: productUuid(9),
      record_label: '000601 · Ração para cães 15 kg',
      changes: [{ field: 'issues_invoice', before: readableValue('issues_invoice', true), after: readableValue('issues_invoice', false) }],
      author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
      at: '2026-11-28T16:45:00.000Z',
      effective_from: '2026-11-28',
      reason: 'A loja da fazenda parou de vender ração.',
    },
  ]);
}

/** Modelos de tributação (ESP-11, regra 7): só tributação, origem e unidade. Códigos de demonstração. */
const TEMPLATES: ProductFiscalTemplate[] = [
  {
    uuid: 'demo-pft-001',
    name: 'Grãos de produção própria',
    description: 'Venda de grãos produzidos na fazenda.',
    values: { origin: '0', tax_unit: 'KG', icms_cst: '51', icms_csosn: '102', pis_cst: '06', cofins_cst: '06', reform_cst: '200', reform_class: '200020' },
  },
  {
    uuid: 'demo-pft-002',
    name: 'Insumos agropecuários',
    description: 'Fertilizantes, defensivos e sementes.',
    values: { origin: '0', tax_unit: 'KG', icms_cst: '40', icms_csosn: '300', pis_cst: '06', cofins_cst: '06', reform_cst: '200', reform_class: '200010' },
  },
  {
    uuid: 'demo-pft-003',
    name: 'Combustíveis e lubrificantes',
    description: 'Diesel, gasolina e lubrificantes de uso da fazenda.',
    values: { origin: '0', tax_unit: 'L', icms_cst: '60', icms_csosn: '500', pis_cst: '04', cofins_cst: '04' },
  },
  {
    uuid: 'demo-pft-004',
    name: 'Máquinas e implementos',
    description: 'Bens do imobilizado.',
    values: { origin: '0', tax_unit: 'UN', icms_cst: '20', icms_csosn: '102', ipi_cst: '50', pis_cst: '01', cofins_cst: '01', reform_cst: '200', reform_class: '200030' },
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
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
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
const label = (p: DemoProduct) => `${p.code} · ${p.description}`;

/** O grupo do produto com a descrição atual (o grupo pode ter sido renomeado no cadastro dos grupos). */
const currentGroup = (p: DemoProduct): Ref => ({ uuid: p.group.uuid, description: demoProductGroup(p.group.uuid)?.description ?? p.group.description });

/** A classificação com o tipo que vale: o do produto ou, sem ele, o do grupo (decisão do dono de 04/12/2026). */
const effectiveFiscal = (p: DemoProduct): ProductFiscalClassification => withGroupType({ ...p.fiscal }, demoGroupProductType(p.group.uuid));

function toRow(p: DemoProduct): ProductRow {
  const effective = effectiveFiscal(p);
  const completeness = productFiscalCompleteness(effective, ENTRIES);
  return {
    uuid: p.uuid,
    code: p.code,
    description: p.description,
    group: currentGroup(p).description,
    product_type: effective.product_type,
    issues_invoice: p.fiscal.issues_invoice,
    status: completeness.status,
    missing: completeness.missing,
    is_enabled: p.is_enabled,
  };
}

/** O detalhe devolve o que o produto guarda (`product_type` = exceção) e o grupo com o tipo dele. */
function toDetail(p: DemoProduct): ProductFiscalDetail {
  const group = currentGroup(p);
  return {
    product: { uuid: p.uuid, code: p.code, description: p.description },
    fiscal: { ...p.fiscal },
    group: { uuid: group.uuid, description: group.description, product_type: demoGroupProductType(group.uuid) },
    draft_invoices: p.draft_invoices,
  };
}

/** O produto no formato do cadastro de produção (`GET /products/:uuid`). */
function toProductData(p: DemoProduct): ProductData {
  const now = '2026-11-01T12:00:00.000Z';
  return {
    uuid: p.uuid,
    code: p.code,
    description: p.description,
    group: currentGroup(p),
    category: p.category,
    kind: KIND_BY_GROUP[p.group.uuid] ?? null,
    min_stock: null,
    has_lot: false,
    is_equipment: false,
    is_enabled: p.is_enabled,
    requires_coffee_fields: false,
    measurement: p.measurement,
    measurement_second: null,
    factor_type: null,
    factor: null,
    control_stock: p.control_stock,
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
    reference: null,
    barcode: null,
    is_fiscal: p.fiscal.issues_invoice,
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
  const rate = body.icms_rate === null || body.icms_rate === undefined || body.icms_rate === '' ? null : Number(body.icms_rate);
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

/** Identificação vinda do formulário de produção (`ProductPayload`), com os rótulos que a lista mostra. */
function readIdentity(body: Record<string, any>, current?: DemoProduct): Partial<DemoProduct> {
  const pick = (uuid: unknown, options: Record<string, Ref>, fallback?: Ref) =>
    Object.values(options).find((o) => o.uuid === uuid) ?? fallback ?? (typeof uuid === 'string' ? { uuid, description: '—' } : undefined);
  return {
    description: typeof body.description === 'string' && body.description.trim() ? body.description.trim() : current?.description,
    // Os grupos vêm do simulador dos grupos (o cadastro pode ter grupos novos).
    group: typeof body.group_uuid === 'string' && body.group_uuid ? groupRef(body.group_uuid) : current?.group,
    category: pick(body.category_uuid, CATEGORIES, current?.category),
    measurement: pick(body.measurement_uuid, UNITS, current?.measurement),
    cultivation: body.cultivation_uuid ? (pick(body.cultivation_uuid, CULTIVATIONS) ?? null) : (current?.cultivation ?? null),
    is_enabled: typeof body.is_enabled === 'boolean' ? body.is_enabled : (current?.is_enabled ?? true),
    control_stock: typeof body.control_stock === 'boolean' ? body.control_stock : (current?.control_stock ?? false),
  };
}

/** O tipo de produto fiscal que vale para um produto de demonstração (`null` quando não existe ou não tem tipo). */
export function demoProductFiscalType(uuid: string): FiscalProductType | null {
  const product = find(uuid);
  return product ? effectiveFiscal(product).product_type : null;
}

/** Os produtos de um grupo: quantos seguem o tipo do grupo e quantos têm o próprio (impacto da troca no grupo). */
export function demoGroupProductUsage(groupUuid: string): { following: number; own: number; total: number } {
  const inGroup = products.filter((p) => p.group.uuid === groupUuid);
  const following = inGroup.filter((p) => !p.fiscal.product_type).length;
  return { following, own: inGroup.length - following, total: inGroup.length };
}

/**
 * Troca do tipo do grupo: cada produto que segue o grupo muda de tipo, e isso entra no histórico da classificação
 * dele (antes e depois, com o motivo e a vigência da gravação do grupo). Devolve a recusa (motivo ou vigência) ou
 * `null`. Nada é gravado quando a primeira gravação é recusada.
 */
export function demoRecordGroupTypeChange(
  groupUuid: string,
  before: FiscalProductType | null,
  after: FiscalProductType | null,
  input: { reason: string | null; effective_from: string | null }
): string | null {
  if (before === after) return null;
  const following = products.filter((p) => p.group.uuid === groupUuid && !p.fiscal.product_type);
  for (const product of following) {
    const recorded = recordDemoChange({
      area: 'product_fiscal',
      record_uuid: product.uuid,
      record_label: label(product),
      before: readableValues(product.fiscal, before),
      after: readableValues(product.fiscal, after),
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
}

/** Onda F5: os produtos ativos, em ordem de descrição (nome = descrição do cadastro). */
export function demoFiscalProducts(): DemoFiscalProduct[] {
  return products
    .filter((p) => p.is_enabled)
    .map((p) => {
      const effective = effectiveFiscal(p);
      return {
        uuid: p.uuid,
        code: p.code,
        name: p.description,
        product_type: effective.product_type,
        issues_invoice: p.fiscal.issues_invoice,
        fiscal: effective,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/**
 * Onda F7a (03/12/2026): produtos cadastrados nesta sessão (o "Cadastrar produto" a partir do XML da nota de
 * entrada), com o tipo fiscal da etapa Fiscal e o controle de estoque. A nota de entrada os oferece no item.
 */
export function demoCreatedProducts(): { uuid: string; name: string; product_type: FiscalProductType | null; control_stock: boolean }[] {
  const initial = new Set(INITIAL.map((p) => p.uuid));
  return products
    .filter((p) => p.is_enabled && !initial.has(p.uuid))
    .map((p) => ({ uuid: p.uuid, name: p.description, product_type: effectiveFiscal(p).product_type, control_stock: p.control_stock }));
}

/** Produtos com tributação própria de ICMS (para o impacto da troca de regime do emissor). */
export function demoProductsWithIcmsTaxation(): number {
  return products.filter((p) => p.fiscal.issues_invoice && (p.fiscal.icms_cst || p.fiscal.icms_csosn)).length;
}

/** Onda F9 (03/12/2026): produtos ativos que saem em nota sem os dados fiscais completos (C-10), para o checklist. */
export function demoIncompleteFiscalProductsCount(): number {
  return products.filter((p) => p.is_enabled && productFiscalCompleteness(effectiveFiscal(p), ENTRIES).status === 'incomplete').length;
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
  products = INITIAL.map((p) => ({ ...p, fiscal: { ...p.fiscal } }));
  counter = INITIAL.length;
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
        .filter((row) => (!search || norm(`${row.code} ${row.description}`).includes(search)) && (!incomplete || row.status === 'incomplete'))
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
      const next = readClassification(input.fiscal);
      if (next.product_type && !PRODUCT_FISCAL_TYPES.includes(next.product_type)) return refuse(PROBLEM_TEXTS.type, { product_type: [PROBLEM_TEXTS.type] });
      // O tipo vem do grupo escolhido no formulário (o cadastro grava o grupo depois) ou do grupo atual; o produto
      // só guarda o próprio quando é diferente do grupo. A conferência olha o tipo que vale.
      const groupUuid = typeof input.group_uuid === 'string' && input.group_uuid ? input.group_uuid : product.group.uuid;
      const groupType = demoGroupProductType(groupUuid);
      next.product_type = ownProductType(next.product_type, groupType);
      const effective = withGroupType(next, groupType);
      const message = firstProductFiscalMessage(effective, ENTRIES, PROBLEM_TEXTS);
      if (message) {
        const messages = productFiscalProblemMessages(effective, productFiscalProblems(effective, ENTRIES), PROBLEM_TEXTS, ENTRIES);
        return refuse(message, Object.fromEntries(Object.entries(messages).map(([field, text]) => [field, [text as string]])));
      }
      if (typeof input.code === 'string' && input.code.trim()) product.code = input.code.trim();
      if (typeof input.description === 'string' && input.description.trim()) product.description = input.description.trim();
      if (!input.creation) {
        const recorded = recordDemoChange({
          area: 'product_fiscal',
          record_uuid: product.uuid,
          record_label: label(product),
          before: readableValues(product.fiscal, demoGroupProductType(product.group.uuid)),
          after: readableValues(next, groupType),
          fields: [...CLASSIFICATION_CHANGE_FIELDS],
          reason: input.reason ?? null,
          effective_from: input.effective_from ?? todayYmd(),
        });
        if ('error' in recorded) return refuse(recorded.error);
      }
      product.fiscal = next;
      return { body: toDetail(product) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/product-operations$/,
    handler: ({ params }) => ({ body: demoOperationsAcceptingProductType(params.product_type as FiscalProductType) }),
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
        .filter((p) => p.fiscal.issues_invoice)
        .map((p) => ({ uuid: p.uuid, code: p.code, description: p.description, fiscal: effectiveFiscal(p) }))
        .sort((a, b) => a.code.localeCompare(b.code));
      return { body: sources };
    },
  },
  // Cadastro de produção, só para os produtos de demonstração (os demais seguem para o mock sintético).
  // O padrão só casa os uuids de demonstração: os demais produtos seguem para o mock sintético.
  {
    method: 'get',
    pattern: /^\/products\/(0f4d0000-0000-4000-8000-\d{12})$/,
    handler: ({ match }) => {
      const product = find(match[1]);
      return product ? { body: toProductData(product) } : { status: 404, body: null, asError: true, message: 'Produto não encontrado.' };
    },
  },
  {
    method: 'put',
    pattern: /^\/products\/(0f4d0000-0000-4000-8000-\d{12})$/,
    handler: ({ match, body }) => {
      const product = find(match[1]);
      if (!product) return { status: 404, body: null, asError: true, message: 'Produto não encontrado.' };
      Object.assign(product, readIdentity(parseBody(body), product));
      return { body: toProductData(product) };
    },
  },
  {
    method: 'post',
    pattern: /^\/products$/,
    handler: ({ body }) => {
      counter += 1;
      const identity = readIdentity(parseBody(body));
      const created: DemoProduct = {
        uuid: productUuid(counter + 100),
        code: String(900000 + counter),
        description: identity.description ?? '—',
        group: identity.group ?? GROUPS.insumos,
        category: identity.category ?? CATEGORIES.fertilizantes,
        measurement: identity.measurement ?? UNITS.un,
        cultivation: identity.cultivation ?? null,
        is_enabled: identity.is_enabled ?? true,
        control_stock: identity.control_stock ?? false,
        draft_invoices: 0,
        fiscal: { ...EMPTY_PRODUCT_FISCAL },
      };
      products = [...products, created];
      return { status: 201, body: toProductData(created) };
    },
  },
];
