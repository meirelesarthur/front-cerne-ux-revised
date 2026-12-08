// src/mocks/dev-api/handlers/productCatalogDemoData.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — dados de DEMONSTRAÇÃO do cadastro de produtos de uma fazenda (07/12/2026): as listas da
// ficha (unidades, categorias por grupo, fazendas, armazéns, fornecedores, princípios ativos, classes toxicológicas,
// cultivares) e os 38 produtos de exemplo, espalhados pelos grupos-padrão (D-52) na proporção do banco real: muitos
// insumos e máquinas/peças, poucos de produção. Só dados: o simulador (`productFiscalDemo.ts`) monta o estado.
//
// Tudo fictício: nomes de fornecedores e marcas inventados (os fornecedores são os mesmos da Ordem de compra, com o
// mesmo uuid, `purchaseOrdersDemo.ts`), CNPJ inventado com dígito válido, e-mails `.test`, GTIN com prefixo 789 e
// dígito verificador calculado, registros MAPA inventados. Os NCM novos e os códigos de tributação são de
// DEMONSTRAÇÃO: conferir com o especialista fiscal (premissa PF4-4).
//
// Os produtos 1 a 10 mantêm o uuid e o estado fiscal de antes (outros simuladores e testes os usam): soja pronta com 2
// notas em digitação, milho sem NCM, diesel com ANP, lubrificante sem ANP, pulverizador, pulverização aérea, ureia,
// NPK 20-05-20, ração (agora para bovinos, Insumos pecuários) que deixou de sair com nota e filtro de óleo.
// -----------------------------------------------------------------------------

import type { ProductFiscalClassification } from '@/utils/productFiscalCompleteness';
import { type ConversionKind, type PackagingUse, type ProductAgroKind, withGtinCheckDigit } from '@/utils/productRecordRules';

import { DEMO_FINANCIAL_CATEGORY } from './fiscalOperationsDemo';
import { DEMO_COST_CENTERS, DEMO_FARMS } from './purchaseParametersDemo';
import { DEMO_GROUP_UUIDS } from './productGroupsDemoStore';
import { DEMO_SUPPLIER_UUID, type DemoSupplierKey } from './suppliersDemoStore';

export type DemoGroupKey = keyof typeof DEMO_GROUP_UUIDS;

/** Unidades de medida: uma lista só, sem duplicatas (nada de "l" e "LT"). */
export const DEMO_UNITS: { code: string; name: string }[] = [
  { code: 'UN', name: 'Unidade' },
  { code: 'KG', name: 'Quilograma' },
  { code: 'T', name: 'Tonelada' },
  { code: 'L', name: 'Litro' },
  { code: 'M3', name: 'Metro cúbico' },
  { code: 'SC', name: 'Saco / saca' },
  { code: 'BAG', name: 'Big bag' },
  { code: 'GL', name: 'Galão' },
  { code: 'CX', name: 'Caixa' },
  { code: 'FR', name: 'Frasco' },
  { code: 'TB', name: 'Tambor' },
  { code: 'BD', name: 'Balde' },
  { code: 'FD', name: 'Fardo' },
  { code: 'AR', name: 'Arroba' },
  { code: 'PR', name: 'Par' },
  { code: 'DS', name: 'Dose' },
  { code: 'HA', name: 'Hectare' },
  { code: 'AM', name: 'Amostra' },
  { code: 'H', name: 'Hora' },
  { code: 'DIA', name: 'Diária' },
];

export const DEMO_CONCENTRATION_UNITS = [
  { code: 'g/kg', name: 'g/kg' },
  { code: 'g/L', name: 'g/L' },
  { code: '%', name: '%' },
];

export const DEMO_TOXICOLOGICAL_CLASSES = [
  { code: '1', name: 'Categoria 1 — Extremamente tóxico' },
  { code: '2', name: 'Categoria 2 — Altamente tóxico' },
  { code: '3', name: 'Categoria 3 — Moderadamente tóxico' },
  { code: '4', name: 'Categoria 4 — Pouco tóxico' },
  { code: '5', name: 'Categoria 5 — Improvável de causar dano agudo' },
  { code: 'NC', name: 'Não classificado' },
];

const ref = (key: string) => `0f4d00${key}-0000-4000-8000-000000000000`;

/** Categorias por grupo; defensivo, semente e fertilizante abrem a aba Agronômico. Os uuids 11 a 18 são os de antes. */
export const DEMO_CATEGORIES = {
  graos: { uuid: ref('11'), name: 'Grãos', group: 'producao', agro: null },
  fertilizantes: { uuid: ref('12'), name: 'Fertilizantes e corretivos', group: 'insumos', agro: 'fertilizante' },
  combustiveis: { uuid: ref('13'), name: 'Combustíveis', group: 'combustiveis', agro: null },
  lubrificantes: { uuid: ref('14'), name: 'Lubrificantes e graxas', group: 'combustiveis', agro: null },
  pulverizadores: { uuid: ref('15'), name: 'Pulverizadores e implementos', group: 'maquinas', agro: null },
  aplicacao: { uuid: ref('16'), name: 'Aplicação', group: 'servicos', agro: null },
  nutricao: { uuid: ref('17'), name: 'Nutrição animal', group: 'pecuarios', agro: null },
  filtros: { uuid: ref('18'), name: 'Filtros', group: 'pecas', agro: null },
  defensivos: { uuid: ref('19'), name: 'Defensivos', group: 'insumos', agro: 'defensivo' },
  sementes: { uuid: ref('1a'), name: 'Sementes', group: 'insumos', agro: 'semente' },
  sanidade: { uuid: ref('1b'), name: 'Sanidade animal', group: 'pecuarios', agro: null },
  embalagens: { uuid: ref('1c'), name: 'Embalagens de produção', group: 'industrializacao', agro: null },
  secagem: { uuid: ref('1d'), name: 'Secagem e beneficiamento', group: 'industrializacao', agro: null },
  epi: { uuid: ref('1e'), name: 'EPI e segurança', group: 'gerais', agro: null },
  limpeza: { uuid: ref('1f'), name: 'Limpeza e conservação', group: 'gerais', agro: null },
  tratores: { uuid: ref('50'), name: 'Tratores e colheitadeiras', group: 'maquinas', agro: null },
  veiculos: { uuid: ref('51'), name: 'Veículos', group: 'maquinas', agro: null },
  transmissao: { uuid: ref('52'), name: 'Correias e rolamentos', group: 'pecas', agro: null },
  fibras: { uuid: ref('53'), name: 'Fibras', group: 'producao', agro: null },
  cafe: { uuid: ref('54'), name: 'Café', group: 'producao', agro: null },
  bovinos: { uuid: ref('55'), name: 'Bovinos', group: 'producao', agro: null },
  fretes: { uuid: ref('56'), name: 'Fretes', group: 'servicos', agro: null },
  analises: { uuid: ref('57'), name: 'Análises laboratoriais', group: 'servicos', agro: null },
  // 08/12/2026 (catálogo único com a compra): categorias dos produtos que só existiam no simulador de compras.
  escritorio: { uuid: ref('58'), name: 'Material de escritório', group: 'gerais', agro: null },
  manutencao: { uuid: ref('59'), name: 'Manutenção e revisão', group: 'servicos', agro: null },
  maoDeObra: { uuid: ref('5a'), name: 'Mão de obra', group: 'servicos', agro: null },
} satisfies Record<string, { uuid: string; name: string; group: DemoGroupKey; agro: ProductAgroKind | null }>;

export type DemoCategoryKey = keyof typeof DEMO_CATEGORIES;

/** Unidade do cadastro de produção (`measurement`), pela unidade de estoque. Os uuids 21 a 25 são os de antes. */
export const DEMO_MEASUREMENTS: Record<string, { uuid: string; description: string }> = {
  KG: { uuid: ref('21'), description: 'Quilograma' },
  L: { uuid: ref('23'), description: 'Litro' },
  UN: { uuid: ref('24'), description: 'Unidade' },
  HA: { uuid: ref('25'), description: 'Hectare' },
  T: { uuid: ref('26'), description: 'Tonelada' },
  M3: { uuid: ref('27'), description: 'Metro cúbico' },
  PR: { uuid: ref('28'), description: 'Par' },
  DS: { uuid: ref('29'), description: 'Dose' },
  AM: { uuid: ref('2a'), description: 'Amostra' },
  H: { uuid: ref('2b'), description: 'Hora' },
  DIA: { uuid: ref('2c'), description: 'Diária' },
};

export const DEMO_FARM_LIST = [
  { uuid: DEMO_FARMS.SANTA_RITA.uuid, name: DEMO_FARMS.SANTA_RITA.description },
  { uuid: DEMO_FARMS.BOA_VISTA.uuid, name: DEMO_FARMS.BOA_VISTA.description },
];

const SR = DEMO_FARMS.SANTA_RITA.uuid;
const BV = DEMO_FARMS.BOA_VISTA.uuid;

/** Armazéns: cada um é de uma fazenda. */
export const DEMO_WAREHOUSES = {
  srGraneleiro: { uuid: 'demo-wh-001', name: 'Armazém graneleiro', farm_uuid: SR },
  srAlmox: { uuid: 'demo-wh-002', name: 'Almoxarifado', farm_uuid: SR },
  srDefensivos: { uuid: 'demo-wh-003', name: 'Depósito de defensivos', farm_uuid: SR },
  srTanque: { uuid: 'demo-wh-004', name: 'Tanque de combustível', farm_uuid: SR },
  srOficina: { uuid: 'demo-wh-005', name: 'Oficina', farm_uuid: SR },
  bvAlmox: { uuid: 'demo-wh-006', name: 'Almoxarifado', farm_uuid: BV },
  bvTulha: { uuid: 'demo-wh-007', name: 'Tulha de café', farm_uuid: BV },
  bvCurral: { uuid: 'demo-wh-008', name: 'Depósito do curral', farm_uuid: BV },
  bvTanque: { uuid: 'demo-wh-009', name: 'Tanque de combustível', farm_uuid: BV },
} as const;

export type DemoWarehouseKey = keyof typeof DEMO_WAREHOUSES;

export const DEMO_COST_CENTER_LIST = DEMO_COST_CENTERS.map((c) => ({ uuid: c.uuid, name: c.name, farm_uuid: c.farm_uuid }));
const cc = (n: number) => `demo-cc-${String(n).padStart(3, '0')}`;

/**
 * Fornecedores: desde 08/12/2026 (decisão do dono) há UM cadastro só, `suppliersDemoStore.ts` — a ficha do produto
 * guarda apenas o uuid do fornecedor no vínculo (D-50); nome, documento e contatos são lidos de lá.
 */
export const DEMO_SUPPLIERS = DEMO_SUPPLIER_UUID;

export type { DemoSupplierKey };

/** O uuid do produto de demonstração pelo número da semente (o mesmo em todos os simuladores). */
export const demoProductUuid = (n: number) => `0f4d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const DEMO_INGREDIENTS = {
  glifosato: { uuid: 'demo-ia-001', name: 'Glifosato (sal de amônio)' },
  azoxistrobina: { uuid: 'demo-ia-002', name: 'Azoxistrobina' },
  ciproconazol: { uuid: 'demo-ia-003', name: 'Ciproconazol' },
  clorantraniliprole: { uuid: 'demo-ia-004', name: 'Clorantraniliprole' },
  nitrogenio: { uuid: 'demo-ia-005', name: 'Nitrogênio (N)' },
  fosforo: { uuid: 'demo-ia-006', name: 'Fósforo (P₂O₅)' },
  potassio: { uuid: 'demo-ia-007', name: 'Potássio (K₂O)' },
  calcio: { uuid: 'demo-ia-008', name: 'Cálcio (CaO)' },
  magnesio: { uuid: 'demo-ia-009', name: 'Magnésio (MgO)' },
  smetolacloro: { uuid: 'demo-ia-010', name: 'S-metolacloro' },
  oleoMineral: { uuid: 'demo-ia-011', name: 'Óleo mineral' },
} as const;

export type DemoIngredientKey = keyof typeof DEMO_INGREDIENTS;

export const DEMO_CULTIVARS = {
  soja7063: { uuid: 'demo-cv-001', name: 'SB 7063 IPRO', crop: 'Soja' },
  soja8015: { uuid: 'demo-cv-002', name: 'SB 8015 RR', crop: 'Soja' },
  milho8480: { uuid: 'demo-cv-003', name: 'SB 8480 PRO3', crop: 'Milho' },
  milho3700: { uuid: 'demo-cv-004', name: 'SB 3700 VIP', crop: 'Milho' },
} as const;

export type DemoCultivarKey = keyof typeof DEMO_CULTIVARS;

export const DEMO_FINANCIAL = DEMO_FINANCIAL_CATEGORY;

/** GTIN fictício com o dígito verificador certo (prefixo 789 + empresa e item inventados). */
const gtin = (item: string) => withGtinCheckDigit(`789${item.padStart(9, '0')}`);

// ---- produtos ------------------------------------------------------------------------------------------------

type PackagingSeed = [unit: string, factor: number, conversion: ConversionKind, gross: number | null, net: number | null, gtin: string | null, use?: PackagingUse, active?: boolean];
type FarmSeed = [farm: 'SR' | 'BV', min: number | null, warehouse: DemoWarehouseKey | null, costCenter: number | null];
type SupplierSeed = [supplier: DemoSupplierKey, code: string, unit: string, factor: number, isDefault?: boolean];
type IngredientSeed = [ingredient: DemoIngredientKey, concentration: number, unit: string];

export interface DemoProductSeed {
  n: number;
  code: string;
  description: string;
  group: DemoGroupKey;
  category: DemoCategoryKey;
  unit: string;
  enabled?: boolean;
  brand?: string;
  reference?: string;
  draft_invoices?: number;
  /** O que o produto guarda: NCM, CEST, ANP, benefício e as exceções ao grupo (o resto vem do grupo). */
  fiscal: Partial<ProductFiscalClassification>;
  packagings?: PackagingSeed[];
  stock?: {
    controls?: boolean;
    lot?: boolean;
    expiry?: boolean;
    manufacture?: boolean;
    germination?: boolean;
    purity?: boolean;
    financial?: keyof typeof DEMO_FINANCIAL_CATEGORY;
    farms?: FarmSeed[];
  };
  suppliers?: SupplierSeed[];
  agronomic?: {
    ingredients?: IngredientSeed[];
    mapa?: string;
    toxClass?: string;
    prescription?: boolean;
    cultivar?: DemoCultivarKey;
  };
  /** Última alteração da ficha. */
  updated?: [at: string, by: string];
}

export const DEMO_FARM_UUID = { SR, BV };
export const demoCostCenterUuid = cc;

export const DEMO_PRODUCT_SEEDS: DemoProductSeed[] = [
  // ---- Produção (5) ----
  {
    n: 1,
    code: '000101',
    description: 'Soja em grão',
    group: 'producao',
    category: 'graos',
    unit: 'KG',
    draft_invoices: 2,
    fiscal: { issues_invoice: true, ncm: '1201.90.00' },
    packagings: [
      ['SC', 60, 'multiply', 60.15, 60, null, 'sale'],
      ['T', 1000, 'multiply', 1000, 1000, null, 'sale'],
    ],
    stock: { controls: true, financial: 'formacaoLavoura', farms: [['SR', 0, 'srGraneleiro', 2]] },
    updated: ['2026-11-25T10:30:00.000Z', 'Helena Prado'],
  },
  {
    n: 2,
    code: '000102',
    description: 'Milho em grão',
    group: 'producao',
    category: 'graos',
    unit: 'KG',
    fiscal: { issues_invoice: true },
    packagings: [
      ['SC', 60, 'multiply', 60.15, 60, null, 'sale'],
      ['T', 1000, 'multiply', 1000, 1000, null, 'sale'],
    ],
    stock: { controls: true, financial: 'formacaoLavoura', farms: [['SR', 0, 'srGraneleiro', 3]] },
  },
  {
    n: 31,
    code: '000103',
    description: 'Algodão em pluma',
    group: 'producao',
    category: 'fibras',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '5201.00.20' },
    packagings: [
      ['FD', 227, 'multiply', 228, 227, null, 'sale'],
      ['AR', 15, 'multiply', 15, 15, null, 'sale'],
    ],
    stock: { controls: true, lot: true, farms: [['SR', 0, 'srGraneleiro', 1]] },
  },
  {
    n: 32,
    code: '000104',
    description: 'Café arábica beneficiado',
    group: 'producao',
    category: 'cafe',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '0901.11.10' },
    packagings: [['SC', 60, 'multiply', 60.7, 60, null, 'sale']],
    stock: { controls: true, lot: true, farms: [['BV', 0, 'bvTulha', 7]] },
  },
  {
    n: 33,
    code: '000105',
    description: 'Boi gordo',
    group: 'producao',
    category: 'bovinos',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '0102.29.90', tax_unit: 'UN' },
    packagings: [['AR', 15, 'multiply', null, null, null, 'sale']],
    stock: { controls: true, farms: [['BV', 0, 'bvCurral', 6]] },
  },

  // ---- Insumos agrícolas (11) ----
  {
    n: 7,
    code: '000501',
    description: 'Ureia 45%',
    group: 'insumos',
    category: 'fertilizantes',
    unit: 'KG',
    brand: 'Nutriterra',
    // Exceção ao grupo: diferimento do ICMS (o grupo é isento).
    fiscal: { issues_invoice: true, ncm: '3102.10.10', benefit_code: 'TO800001', icms_cst: '51' },
    packagings: [
      ['BAG', 1000, 'multiply', 1002, 1000, gtin('120001501'), 'purchase'],
      ['SC', 50, 'multiply', 50.2, 50, gtin('120001502'), 'purchase'],
    ],
    stock: {
      controls: true,
      lot: true,
      financial: 'insumos',
      farms: [
        ['SR', 20000, 'srAlmox', 2],
        ['BV', 3000, 'bvAlmox', 6],
      ],
    },
    suppliers: [
      ['agronutri', 'AN-UREIA45-BAG', 'BAG', 1000, true],
      ['campoforte', 'CF-UR45-50', 'SC', 50],
    ],
    agronomic: { ingredients: [['nitrogenio', 45, '%']], mapa: 'SP-001284-6.000024' },
  },
  {
    n: 8,
    code: '000502',
    description: 'Adubo NPK 20-05-20',
    group: 'insumos',
    category: 'fertilizantes',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '3105.20.00' },
    packagings: [['BAG', 1000, 'multiply', 1002, 1000, null, 'purchase']],
    stock: { controls: true, lot: true, financial: 'insumos', farms: [['SR', 15000, 'srAlmox', 2]] },
    suppliers: [['agronutri', 'AN-NPK200520', 'BAG', 1000, true]],
    agronomic: {
      ingredients: [
        ['nitrogenio', 20, '%'],
        ['fosforo', 5, '%'],
        ['potassio', 20, '%'],
      ],
    },
  },
  {
    n: 11,
    code: '000503',
    description: 'Adubo NPK 04-14-08',
    group: 'insumos',
    category: 'fertilizantes',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '3105.20.00' },
    packagings: [
      ['SC', 50, 'multiply', 50.2, 50, gtin('120001531'), 'purchase'],
      ['BAG', 1000, 'multiply', 1002, 1000, null, 'purchase'],
    ],
    stock: {
      controls: true,
      lot: true,
      financial: 'insumos',
      farms: [
        ['SR', 30000, 'srAlmox', 2],
        ['BV', 8000, 'bvAlmox', 7],
      ],
    },
    suppliers: [
      ['campoforte', 'CF-NPK041408', 'BAG', 1000, true],
      ['agronutri', 'AN-NPK041408-50', 'SC', 50],
      ['agrovale', 'AV-041408', 'T', 1000],
    ],
    agronomic: {
      ingredients: [
        ['nitrogenio', 4, '%'],
        ['fosforo', 14, '%'],
        ['potassio', 8, '%'],
      ],
      mapa: 'MG-000912-6.000101',
    },
  },
  {
    n: 12,
    code: '000504',
    description: 'Cloreto de potássio (KCl 60%)',
    group: 'insumos',
    category: 'fertilizantes',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '3104.20.10' },
    packagings: [
      ['BAG', 1000, 'multiply', 1002, 1000, null, 'purchase'],
      ['T', 1000, 'multiply', 1000, 1000, null, 'purchase'],
    ],
    stock: { controls: true, lot: true, financial: 'insumos', farms: [['SR', 10000, 'srAlmox', 2]] },
    suppliers: [['campoforte', 'CF-KCL60', 'BAG', 1000, true]],
    agronomic: { ingredients: [['potassio', 60, '%']] },
  },
  {
    n: 13,
    code: '000505',
    description: 'MAP 11-52-00',
    group: 'insumos',
    category: 'fertilizantes',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '3105.40.00' },
    packagings: [['BAG', 1000, 'multiply', 1002, 1000, null, 'purchase']],
    stock: { controls: true, lot: true, financial: 'insumos', farms: [['SR', 8000, 'srAlmox', 2]] },
    suppliers: [['agronutri', 'AN-MAP1152', 'BAG', 1000, true]],
    agronomic: {
      ingredients: [
        ['nitrogenio', 11, '%'],
        ['fosforo', 52, '%'],
      ],
    },
  },
  {
    n: 14,
    code: '000506',
    description: 'Calcário dolomítico',
    group: 'insumos',
    category: 'fertilizantes',
    unit: 'T',
    // Vem a granel, direto da mineradora: não sai com nota.
    fiscal: { issues_invoice: false },
    packagings: [['BAG', 1, 'multiply', 1.002, 1, null, 'purchase']],
    stock: { controls: true, financial: 'insumos', farms: [['SR', 50, null, 2]] },
    suppliers: [['cerrado', 'CA-CALC-DOL-T', 'T', 1, true]],
    agronomic: {
      ingredients: [
        ['calcio', 30, '%'],
        ['magnesio', 15, '%'],
      ],
    },
  },
  {
    n: 15,
    code: '000510',
    description: 'Herbicida glifosato WG 5 kg',
    group: 'insumos',
    category: 'defensivos',
    unit: 'KG',
    brand: 'Agrofort',
    reference: 'GLI-WG-720',
    fiscal: { issues_invoice: true, ncm: '3808.93.24' },
    packagings: [
      ['SC', 5, 'multiply', 5.15, 5, gtin('130005101'), 'purchase'],
      ['CX', 20, 'multiply', 20.9, 20, gtin('130005102'), 'purchase'],
    ],
    stock: {
      controls: true,
      lot: true,
      expiry: true,
      manufacture: true,
      financial: 'insumos',
      farms: [
        ['SR', 200, 'srDefensivos', 2],
        ['BV', 40, 'bvAlmox', 7],
      ],
    },
    suppliers: [
      ['agronutri', 'AN-GLI-WG5', 'SC', 5, true],
      ['cerrado', 'CA-GLIFO-CX4X5', 'CX', 20],
    ],
    agronomic: { ingredients: [['glifosato', 720, 'g/kg']], mapa: '08713', toxClass: '5', prescription: true },
  },
  {
    n: 16,
    code: '000511',
    description: 'Fungicida azoxistrobina + ciproconazol SC 5 L',
    group: 'insumos',
    category: 'defensivos',
    unit: 'L',
    brand: 'Protecampo',
    fiscal: { issues_invoice: true, ncm: '3808.92.99', tax_unit: 'L' },
    packagings: [
      ['GL', 5, 'multiply', 5.4, 5, gtin('130005111'), 'purchase'],
      ['CX', 20, 'multiply', 22, 20, gtin('130005112'), 'purchase'],
    ],
    stock: { controls: true, lot: true, expiry: true, manufacture: true, financial: 'insumos', farms: [['SR', 100, 'srDefensivos', 2]] },
    suppliers: [['cerrado', 'CA-FUNG-AZCP-5L', 'GL', 5, true]],
    agronomic: {
      ingredients: [
        ['azoxistrobina', 200, 'g/L'],
        ['ciproconazol', 80, 'g/L'],
      ],
      mapa: '21419',
      toxClass: '4',
      prescription: true,
    },
  },
  {
    n: 17,
    code: '000512',
    description: 'Inseticida clorantraniliprole SC 1 L',
    group: 'insumos',
    category: 'defensivos',
    unit: 'L',
    // Sem NCM: aparece em "Incompletos para nota".
    fiscal: { issues_invoice: true, tax_unit: 'L' },
    packagings: [['CX', 12, 'multiply', 13.1, 12, gtin('130005121'), 'purchase']],
    stock: { controls: true, lot: true, expiry: true, financial: 'insumos', farms: [['SR', 24, 'srDefensivos', 2]] },
    suppliers: [['cerrado', 'CA-INS-LAG-1L', 'L', 1, true]],
    agronomic: { ingredients: [['clorantraniliprole', 200, 'g/L']], mapa: '06209', toxClass: '5', prescription: true },
  },
  {
    n: 18,
    code: '000520',
    description: 'Semente de soja SB 7063 IPRO',
    group: 'insumos',
    category: 'sementes',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '1201.10.00' },
    packagings: [
      ['SC', 40, 'multiply', 40.1, 40, gtin('140005201'), 'purchase'],
      ['BAG', 1000, 'multiply', 1001, 1000, null, 'purchase'],
    ],
    stock: {
      controls: true,
      lot: true,
      expiry: true,
      germination: true,
      purity: true,
      financial: 'insumos',
      farms: [['SR', 2000, 'srAlmox', 2]],
    },
    suppliers: [
      ['sementes', 'SBC-7063-40', 'SC', 40, true],
      ['agrovale', 'AV-SOJA-SB7063', 'BAG', 1000],
    ],
    agronomic: { cultivar: 'soja7063', mapa: 'RNC 41258' },
  },
  {
    n: 19,
    code: '000521',
    description: 'Semente de milho híbrido SB 8480 PRO3',
    group: 'insumos',
    category: 'sementes',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '1005.10.00' },
    packagings: [['SC', 20, 'multiply', 20.1, 20, gtin('140005211'), 'purchase']],
    stock: { controls: true, lot: true, expiry: true, germination: true, purity: true, financial: 'insumos', farms: [['SR', 400, 'srAlmox', 3]] },
    suppliers: [['sementes', 'SBC-8480-20', 'SC', 20, true]],
    agronomic: { cultivar: 'milho8480' },
  },

  // ---- Insumos pecuários (3) ----
  {
    n: 9,
    code: '000601',
    description: 'Ração de engorda para bovinos 40 kg',
    group: 'pecuarios',
    category: 'nutricao',
    unit: 'KG',
    // Deixou de sair com nota (a fazenda parou de vender ração), com a classificação guardada.
    fiscal: { issues_invoice: false, ncm: '2309.90.90', tax_unit: 'UN' },
    packagings: [['SC', 40, 'multiply', 40.2, 40, null, 'purchase']],
    stock: { controls: true, lot: true, expiry: true, farms: [['BV', 1200, 'bvCurral', 6]] },
    suppliers: [['agrovale', 'AV-RACAO-ENG40', 'SC', 40, true]],
  },
  {
    n: 20,
    code: '000602',
    description: 'Sal mineral 80 P',
    group: 'pecuarios',
    category: 'nutricao',
    unit: 'KG',
    fiscal: { issues_invoice: true, ncm: '2309.90.90' },
    packagings: [['SC', 30, 'multiply', 30.1, 30, gtin('150006021'), 'purchase']],
    stock: { controls: true, lot: true, expiry: true, financial: 'insumos', farms: [['BV', 900, 'bvCurral', 6]] },
    suppliers: [
      ['agrovale', 'AV-SALMIN80', 'SC', 30, true],
      ['cerrado', 'CA-SAL80P-30', 'SC', 30],
      ['vetcampo', 'VC-SAL80-30', 'SC', 30],
    ],
  },
  {
    n: 21,
    code: '000603',
    description: 'Vacina contra clostridioses (50 doses)',
    group: 'pecuarios',
    category: 'sanidade',
    unit: 'DS',
    fiscal: { issues_invoice: true, ncm: '3002.42.29', tax_unit: 'UN' },
    packagings: [['FR', 50, 'multiply', 0.12, 0.1, gtin('150006031'), 'purchase']],
    stock: { controls: true, lot: true, expiry: true, manufacture: true, financial: 'insumos', farms: [['BV', 300, 'bvCurral', 6]] },
    suppliers: [
      ['agrovale', 'AV-VAC-CLOS50', 'FR', 50, true],
      ['vetcampo', 'VC-CLOSTRI-50', 'FR', 50],
    ],
  },

  // ---- Insumos de industrialização (2) ----
  {
    n: 22,
    code: '000801',
    description: 'Sacaria de ráfia 60 kg',
    group: 'industrializacao',
    category: 'embalagens',
    unit: 'UN',
    fiscal: { issues_invoice: false },
    packagings: [['FD', 500, 'multiply', 52, 50, null, 'purchase']],
    stock: { controls: true, financial: 'materialConsumo', farms: [['SR', 2000, 'srGraneleiro', 1]] },
    suppliers: [['agrovale', 'AV-RAFIA60', 'FD', 500, true]],
  },
  {
    n: 23,
    code: '000802',
    description: 'Lenha de eucalipto para secador',
    group: 'industrializacao',
    category: 'secagem',
    unit: 'M3',
    // Exceção ao grupo: a lenha é consumida na secagem, uso e consumo da fazenda.
    fiscal: { issues_invoice: false, product_type: 'uso_consumo' },
    packagings: [['T', 2, 'multiply', null, null, null, 'purchase']],
    stock: { controls: true, farms: [['SR', 60, 'srGraneleiro', 1]] },
    suppliers: [['agrovale', 'AV-LENHA-EUC', 'M3', 1, true]],
  },

  // ---- Insumos gerais (2) ----
  {
    n: 24,
    code: '000901',
    description: 'Luva nitrílica de proteção',
    group: 'gerais',
    category: 'epi',
    unit: 'PR',
    fiscal: { issues_invoice: false },
    packagings: [['CX', 12, 'multiply', 1.3, 1.2, gtin('160009011'), 'purchase']],
    stock: {
      controls: true,
      lot: true,
      financial: 'materialConsumo',
      farms: [
        ['SR', 48, 'srAlmox', 5],
        ['BV', 24, 'bvAlmox', 9],
      ],
    },
    suppliers: [
      ['tratormaq', 'TM-EPI-LUVA-NIT', 'CX', 12, true],
      ['casafazendeiro', 'CF-LUVA-NIT-P', 'PR', 1],
    ],
  },
  {
    n: 25,
    code: '000902',
    description: 'Detergente desengraxante 5 L',
    group: 'gerais',
    category: 'limpeza',
    unit: 'L',
    enabled: false,
    fiscal: { issues_invoice: false },
    packagings: [['GL', 5, 'multiply', 5.3, 5, null, 'purchase', false]],
    stock: { controls: true, financial: 'materialConsumo', farms: [['SR', 10, 'srAlmox', 5]] },
    suppliers: [
      ['tratormaq', 'TM-DESENG-5L', 'GL', 5, true],
      ['casafazendeiro', 'CF-DESENG-5', 'GL', 5],
    ],
  },

  // ---- Combustíveis e lubrificantes (4) ----
  {
    n: 3,
    code: '000201',
    description: 'Óleo diesel S10',
    group: 'combustiveis',
    category: 'combustiveis',
    unit: 'L',
    fiscal: { issues_invoice: true, ncm: '2710.19.21', cest: '06.006.00', anp_code: '820101034' },
    packagings: [['M3', 1000, 'multiply', null, null, null, 'purchase']],
    stock: {
      controls: true,
      financial: 'combustiveis',
      farms: [
        ['SR', 5000, 'srTanque', 4],
        ['BV', 1500, 'bvTanque', 8],
      ],
    },
    suppliers: [['posto', 'DS10-A', 'L', 1, true]],
  },
  {
    n: 4,
    code: '000202',
    description: 'Óleo lubrificante 15W-40',
    group: 'combustiveis',
    category: 'lubrificantes',
    unit: 'L',
    // Sem código ANP: aparece em "Incompletos para nota".
    fiscal: { issues_invoice: true, ncm: '2710.19.32', cest: '06.007.00' },
    packagings: [
      ['GL', 20, 'multiply', 18.9, 17.4, gtin('170002021'), 'purchase'],
      ['TB', 200, 'multiply', 189, 174, null, 'purchase'],
    ],
    stock: { controls: true, financial: 'combustiveis', farms: [['SR', 100, 'srOficina', 4]] },
    suppliers: [
      ['posto', 'LUB-15W40-20', 'GL', 20, true],
      ['tratormaq', 'TM-LUB1540-TB', 'TB', 200],
    ],
  },
  {
    n: 26,
    code: '000203',
    description: 'Gasolina comum',
    group: 'combustiveis',
    category: 'combustiveis',
    unit: 'L',
    enabled: false,
    fiscal: { issues_invoice: true, ncm: '2710.12.59', anp_code: '320102001' },
    packagings: [['M3', 1000, 'multiply', null, null, null, 'purchase']],
    stock: { controls: true, financial: 'combustiveis', farms: [['SR', 200, 'srTanque', 4]] },
    suppliers: [['posto', 'GC-COMUM', 'L', 1, true]],
  },
  {
    n: 27,
    code: '000204',
    description: 'Graxa de lítio multiuso',
    group: 'combustiveis',
    category: 'lubrificantes',
    unit: 'KG',
    fiscal: { issues_invoice: false },
    packagings: [['BD', 20, 'multiply', 21.2, 20, gtin('170002041'), 'purchase']],
    stock: { controls: true, financial: 'manutencaoMaquinas', farms: [['SR', 40, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-GRAXA-LI-20', 'BD', 20, true]],
  },

  // ---- Máquinas, equipamentos e veículos (5) ----
  {
    n: 5,
    code: '000301',
    description: 'Pulverizador de barras 2.000 L',
    group: 'maquinas',
    category: 'pulverizadores',
    unit: 'UN',
    fiscal: { issues_invoice: true, ncm: '8424.49.00' },
    packagings: [['UN', 1, 'multiply', 1850, 1850, null, 'purchase']],
    stock: { controls: true, financial: 'maquinasImplementos', farms: [['SR', null, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-PULV-2000', 'UN', 1, true]],
  },
  {
    n: 28,
    code: '000302',
    description: 'Trator 4x4 160 cv',
    group: 'maquinas',
    category: 'tratores',
    unit: 'UN',
    fiscal: { issues_invoice: true, ncm: '8701.94.10' },
    packagings: [['UN', 1, 'multiply', 7200, 7200, null, 'purchase']],
    stock: { controls: true, financial: 'maquinasImplementos', farms: [['SR', null, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-TR160-4X4', 'UN', 1, true]],
  },
  {
    n: 29,
    code: '000303',
    description: 'Colheitadeira de grãos 30 pés',
    group: 'maquinas',
    category: 'tratores',
    unit: 'UN',
    fiscal: { issues_invoice: true, ncm: '8433.51.00' },
    packagings: [['UN', 1, 'multiply', 16500, 16500, null, 'purchase']],
    // PR-13: a marcação de lote ficou gravada de quando o grupo era outro; como imobilizado, a entrada a ignora.
    stock: { controls: true, lot: true, financial: 'maquinasImplementos', farms: [['SR', null, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-COLH-30P', 'UN', 1, true]],
  },
  {
    n: 30,
    code: '000304',
    description: 'Caminhonete cabine dupla 4x4',
    group: 'maquinas',
    category: 'veiculos',
    unit: 'UN',
    fiscal: { issues_invoice: false },
    packagings: [['UN', 1, 'multiply', 2100, 2100, null, 'purchase']],
    stock: { controls: true, financial: 'maquinasImplementos', farms: [['BV', null, 'bvAlmox', 8]] },
    suppliers: [['agrovale', 'AV-CAM-CD4X4', 'UN', 1, true]],
  },
  {
    n: 34,
    code: '000305',
    description: 'Plantadeira 13 linhas',
    group: 'maquinas',
    category: 'pulverizadores',
    unit: 'UN',
    fiscal: { issues_invoice: true, ncm: '8432.31.10' },
    packagings: [['UN', 1, 'multiply', 6400, 6400, null, 'purchase']],
    stock: { controls: true, financial: 'maquinasImplementos', farms: [['SR', null, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-PLANT-13L', 'UN', 1, true]],
  },

  // ---- Peças e manutenção (3) ----
  {
    n: 10,
    code: '000701',
    description: 'Filtro de óleo do motor',
    group: 'pecas',
    category: 'filtros',
    unit: 'UN',
    fiscal: { issues_invoice: false, ncm: '8421.23.00' },
    packagings: [['CX', 12, 'multiply', 6.2, 6, gtin('180007011'), 'purchase']],
    stock: {
      controls: true,
      financial: 'manutencaoMaquinas',
      farms: [
        ['SR', 6, 'srOficina', 4],
        ['BV', 2, 'bvAlmox', 8],
      ],
    },
    suppliers: [['tratormaq', 'TM-FO-4471', 'UN', 1, true]],
  },
  {
    n: 35,
    code: '000702',
    description: 'Correia em V B-62',
    group: 'pecas',
    category: 'transmissao',
    unit: 'UN',
    // Exceção ao grupo: o ICMS tem redução de base (o grupo é tributado integralmente).
    fiscal: { issues_invoice: true, ncm: '4010.32.00', icms_cst: '20' },
    packagings: [['CX', 5, 'multiply', 2.1, 2, null, 'purchase']],
    stock: { controls: true, financial: 'manutencaoMaquinas', farms: [['SR', 4, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-COR-B62', 'UN', 1, true]],
  },
  {
    n: 36,
    code: '000703',
    description: 'Rolamento 6205-2RS',
    group: 'pecas',
    category: 'transmissao',
    unit: 'UN',
    fiscal: { issues_invoice: true, ncm: '8482.10.10' },
    packagings: [['CX', 10, 'multiply', 1.4, 1.3, gtin('180007031'), 'purchase']],
    stock: { controls: true, financial: 'manutencaoMaquinas', farms: [['SR', 10, 'srOficina', 4]] },
    suppliers: [
      ['tratormaq', 'TM-ROL-6205', 'CX', 10, true],
      ['agrovale', 'AV-6205-2RS', 'UN', 1],
    ],
  },

  // ---- Serviços (3) ----
  {
    n: 6,
    code: '000401',
    description: 'Pulverização aérea (por hectare)',
    group: 'servicos',
    category: 'aplicacao',
    unit: 'HA',
    fiscal: { issues_invoice: false },
    stock: { controls: false, financial: 'servicosTerceiros' },
    suppliers: [
      ['cerrado', 'CA-PULV-AEREA-HA', 'HA', 1, true],
      ['aeroagro', 'AA-PULV-HA', 'HA', 1],
    ],
  },
  {
    n: 37,
    code: '000402',
    description: 'Frete de insumos (por tonelada)',
    group: 'servicos',
    category: 'fretes',
    unit: 'T',
    fiscal: { issues_invoice: false },
    stock: { controls: false, financial: 'fretes' },
    suppliers: [['riogrande', 'FRT-TON', 'T', 1, true]],
  },
  {
    n: 38,
    code: '000403',
    description: 'Análise de solo (por amostra)',
    group: 'servicos',
    category: 'analises',
    unit: 'AM',
    fiscal: { issues_invoice: false },
    stock: { controls: false, financial: 'servicosTerceiros' },
    suppliers: [
      ['agronutri', 'AN-ANALISE-SOLO', 'AM', 1, true],
      ['labsolo', 'LS-SOLO-COMPLETA', 'AM', 1],
      ['agroconsult', 'AC-AMOSTRA-SOLO', 'AM', 1],
    ],
  },

  // ---- 08/12/2026 (decisão do dono): CATÁLOGO ÚNICO com a compra ----
  // Os produtos que só existiam no simulador de compras (Solicitação, Cotação e Ordem) entraram no cadastro, com
  // ficha completa (nenhuma aba vazia). A correspondência nome da compra → produto fica em `purchaseOrdersDemo.ts`
  // (`DEMO_PRODUCTS`, campo `ficha`). Não saem com nota, para não mexer na contagem de "Incompletos para nota".
  {
    n: 39,
    code: '000530',
    description: 'Inoculante Azospirillum',
    group: 'insumos',
    category: 'fertilizantes',
    unit: 'DS',
    fiscal: { issues_invoice: false },
    packagings: [['CX', 50, 'multiply', 6.2, 5, null, 'purchase']],
    stock: { controls: true, lot: true, expiry: true, financial: 'insumos', farms: [['SR', 100, 'srAlmox', 3]] },
    suppliers: [['sementes', 'SBC-INOC-AZO', 'DS', 1, true]],
    agronomic: { mapa: 'PR-93710-10.000041' },
  },
  {
    n: 40,
    code: '000513',
    description: 'Tratamento de sementes',
    group: 'insumos',
    category: 'defensivos',
    unit: 'L',
    fiscal: { issues_invoice: false },
    packagings: [['GL', 5, 'multiply', 5.4, 5, null, 'purchase']],
    stock: { controls: true, lot: true, expiry: true, financial: 'insumos', farms: [['SR', 20, 'srDefensivos', 2]] },
    suppliers: [['sementes', 'SBC-TS-5L', 'GL', 5, true]],
    agronomic: { ingredients: [['clorantraniliprole', 625, 'g/L']], mapa: '14817', toxClass: '4', prescription: true },
  },
  {
    n: 41,
    code: '000507',
    description: 'Adubo NPK 08-28-16',
    group: 'insumos',
    category: 'fertilizantes',
    unit: 'KG',
    fiscal: { issues_invoice: false },
    packagings: [['BAG', 1000, 'multiply', 1002, 1000, null, 'purchase']],
    stock: { controls: true, lot: true, financial: 'insumos', farms: [['SR', 6000, 'srAlmox', 3]] },
    suppliers: [
      ['campoforte', 'CF-NPK082816', 'BAG', 1000, true],
      ['agronutri', 'AN-NPK082816', 'BAG', 1000],
    ],
    agronomic: {
      ingredients: [
        ['nitrogenio', 8, '%'],
        ['fosforo', 28, '%'],
        ['potassio', 16, '%'],
      ],
    },
  },
  {
    n: 42,
    code: '000514',
    description: 'Herbicida pré-emergente',
    group: 'insumos',
    category: 'defensivos',
    unit: 'L',
    fiscal: { issues_invoice: false },
    packagings: [['GL', 20, 'multiply', 21.5, 20, null, 'purchase']],
    stock: { controls: true, lot: true, expiry: true, financial: 'insumos', farms: [['SR', 60, 'srDefensivos', 3]] },
    suppliers: [['cerrado', 'CA-HERB-PRE-20L', 'GL', 20, true]],
    agronomic: { ingredients: [['smetolacloro', 960, 'g/L']], mapa: '03518', toxClass: '4', prescription: true },
  },
  {
    n: 43,
    code: '000515',
    description: 'Adjuvante Fixa+ 5 L',
    group: 'insumos',
    category: 'defensivos',
    unit: 'L',
    fiscal: { issues_invoice: false },
    packagings: [['GL', 5, 'multiply', 5.3, 5, null, 'purchase']],
    stock: { controls: true, lot: true, financial: 'insumos', farms: [['SR', 50, 'srDefensivos', 2]] },
    suppliers: [['agronutri', 'AN-ADJ-FIXA-5L', 'GL', 5, true]],
    agronomic: { ingredients: [['oleoMineral', 428, 'g/L']], mapa: '09122', toxClass: '5' },
  },
  {
    n: 44,
    code: '000205',
    description: 'Óleo hidráulico ISO 68',
    group: 'combustiveis',
    category: 'lubrificantes',
    unit: 'L',
    fiscal: { issues_invoice: false },
    packagings: [['BD', 20, 'multiply', 18.6, 17.6, null, 'purchase']],
    stock: {
      controls: true,
      financial: 'combustiveis',
      farms: [
        ['SR', 60, 'srOficina', 4],
        ['BV', 20, 'bvAlmox', 8],
      ],
    },
    suppliers: [
      ['posto', 'LUB-HID68-20', 'BD', 20, true],
      ['tratormaq', 'TM-HID68-20', 'BD', 20],
    ],
  },
  {
    n: 45,
    code: '000704',
    description: 'Rolamento 32212',
    group: 'pecas',
    category: 'transmissao',
    unit: 'UN',
    fiscal: { issues_invoice: false },
    packagings: [['UN', 1, 'multiply', 1.9, 1.8, null, 'purchase']],
    stock: { controls: true, financial: 'manutencaoMaquinas', farms: [['SR', 2, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-ROL-32212', 'UN', 1, true]],
  },
  {
    n: 46,
    code: '000705',
    description: 'Retentor do cubo',
    group: 'pecas',
    category: 'transmissao',
    unit: 'UN',
    reference: 'AL38211',
    fiscal: { issues_invoice: false },
    packagings: [['UN', 1, 'multiply', 0.2, 0.2, null, 'purchase']],
    stock: { controls: true, financial: 'manutencaoMaquinas', farms: [['SR', 2, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-RET-AL38211', 'UN', 1, true]],
  },
  {
    n: 47,
    code: '000706',
    description: 'Filtro de combustível',
    group: 'pecas',
    category: 'filtros',
    unit: 'UN',
    reference: 'RE533026',
    fiscal: { issues_invoice: false },
    packagings: [['CX', 6, 'multiply', 3.4, 3.2, null, 'purchase']],
    stock: {
      controls: true,
      financial: 'manutencaoMaquinas',
      farms: [
        ['SR', 4, 'srOficina', 4],
        ['BV', 2, 'bvAlmox', 8],
      ],
    },
    suppliers: [['tratormaq', 'TM-FC-RE533026', 'UN', 1, true]],
  },
  {
    n: 48,
    code: '000707',
    description: 'Motorredutor de pivô 1,5 cv',
    group: 'pecas',
    category: 'transmissao',
    unit: 'UN',
    fiscal: { issues_invoice: false },
    packagings: [['UN', 1, 'multiply', 38, 36, null, 'purchase']],
    stock: { controls: true, financial: 'manutencaoMaquinas', farms: [['SR', 1, 'srOficina', 4]] },
    suppliers: [['tratormaq', 'TM-MOTRED-15', 'UN', 1, true]],
  },
  {
    n: 49,
    code: '000903',
    description: 'Papel A4 (resma)',
    group: 'gerais',
    category: 'escritorio',
    unit: 'UN',
    fiscal: { issues_invoice: false },
    packagings: [['CX', 10, 'multiply', 24, 23.5, null, 'purchase']],
    stock: { controls: true, financial: 'materialConsumo', farms: [['SR', 10, 'srAlmox', 5]] },
    suppliers: [['agrovale', 'AV-PAPEL-A4', 'CX', 10, true]],
  },
  {
    n: 50,
    code: '000306',
    description: 'Plantadeira 9 linhas',
    group: 'maquinas',
    category: 'pulverizadores',
    unit: 'UN',
    fiscal: { issues_invoice: false },
    packagings: [['UN', 1, 'multiply', 4300, 4300, null, 'purchase']],
    stock: { controls: true, financial: 'maquinasImplementos', farms: [['BV', null, 'bvAlmox', 8]] },
    suppliers: [['tratormaq', 'TM-PLANT-9L', 'UN', 1, true]],
  },
  {
    n: 51,
    code: '000604',
    description: 'Ração para cães 15 kg',
    group: 'pecuarios',
    category: 'nutricao',
    unit: 'KG',
    fiscal: { issues_invoice: false },
    packagings: [['SC', 15, 'multiply', 15.2, 15, null, 'purchase']],
    stock: { controls: true, lot: true, expiry: true, farms: [['BV', 60, 'bvCurral', 6]] },
    suppliers: [['agrovale', 'AV-RACAO-CAES15', 'SC', 15, true]],
  },
  {
    n: 52,
    code: '000404',
    description: 'Revisão de máquinas (hora técnica)',
    group: 'servicos',
    category: 'manutencao',
    unit: 'H',
    fiscal: { issues_invoice: false },
    stock: { controls: false, financial: 'manutencaoMaquinas' },
    suppliers: [['tratormaq', 'TM-REV-HORA', 'H', 1, true]],
  },
  {
    n: 53,
    code: '000405',
    description: 'Diária de colheita manual',
    group: 'servicos',
    category: 'maoDeObra',
    unit: 'DIA',
    fiscal: { issues_invoice: false },
    stock: { controls: false, financial: 'maoDeObra' },
    suppliers: [['empreiteiro', 'DIARIA-COLHEITA', 'DIA', 1, true]],
  },
];
