// -----------------------------------------------------------------------------
// DEV MOCKS — TABELAS DA REFORMA (OBFI5050 a OBFI5130; ajustes fiscais 18-21/12/2026; não portar). Mesmo contrato do
// front oficial (`services/v2/TaxReform/tax-reform-service.ts`), com a cópia da empresa de demonstração já pronta:
//   GET    /tax-reform/summary                              versões do padrão e da cópia
//   GET    /tax-reform/{r}                                  lista paginada (busca, situação, origem e filtros próprios)
//   POST   /tax-reform/{r}/check                            confere sem gravar → `meta.warnings`
//   POST   /tax-reform/{r}  ·  PUT /tax-reform/{r}/{uuid}   gravar (motivo obrigatório)
//   POST   /tax-reform/{r}/{uuid}/status                    ativar / inativar
//   GET    /tax-reform/{r}/{uuid}/diff                      comparar com o padrão da GB
//   POST   /tax-reform/{r}/{uuid}/adopt-default  ·  POST /tax-reform/{r}/adopt-default
//   POST   /tax-reform/classes/{uuid}/csts  ·  DELETE /tax-reform/classes/{uuid}/csts/{cst}   ligar / desligar CST
//   GET    /fiscal/ibs-cbs/cst-classifications              pares CST x classe do padrão (seletor "Ligar CST")
//   GET    /tax-reform/choice                               par da 5110 + Operações com regra própria
//   GET    /tax-reform/options/municipalities               municípios (MT, GO, MS e PR) para o IBS municipal
//   GET    /tax-reform/{r}/{uuid}                           uma linha (a CST x Classe traz `choice_counts`)
//   GET    /tax-reform/cfop-rules/reach                     Operações que a regra por CFOP alcança
//   GET    /tax-reform/history  ·  GET /tax-reform/{r}/{uuid}/history   histórico da tabela e da linha
//   POST   /config-changes/{uuid}/restore                   restaurar uma alteração do histórico (motivo obrigatório)
// Alíquotas gerais como no padrão oficial (29/12/2026, `padrao-v5`): 2026 a partir de 01/01/2026; 2027 a partir de
// 01/03/2027, com CBS 10,4% e "Soma no total" Sim (até 28/02/2027 vale a linha de 2026).
// Recusas como a API: motivo (`tax_reform.reason_required`), chave repetida, início de alíquota repetido, combinação de marcas repetida na
// Classificação do destinatário (no primeiro marcador ligado), CFOP e Operação juntos ou nenhum (5110), e o "Desligar"
// do CST 200 da classe 200034, que está EM USO (`tax_reform.pair_in_use` com `errors.usages`), para a tela mostrar a
// recusa legível. Em memória (recarregar a página volta ao início). Dados fictícios de demonstração: os percentuais,
// as classes e os textos não são a carga oficial.
// -----------------------------------------------------------------------------

import type { TaxReformResource, TaxReformRow, TaxReformRowState, TaxReformStatus } from '@/@types/v2/TaxReform';

import type { MockResult, MockRoute } from '../index';
import { demoOperations } from './fiscalOperationsDemo';
import { demoNfeOperations } from './operationFiscalDemo';

type Row = TaxReformRow & { __standard?: Record<string, unknown> | null };

const AUTHOR = { name: 'Helena Prado' };
const STANDARD_VERSION = { code: 'padrao-2026.12' };
const META_KEYS = new Set([
  'uuid',
  'row_state',
  'status',
  'standard_uuid',
  'customized_at',
  'default_changed_at',
  'default_version',
  'updated_by',
  'updated_at',
  '__standard',
  'cst_code',
  'classification_code',
]);

let seq = 0;
const nextUuid = (prefix: string) => `demo-tr-${prefix}-${String(++seq).padStart(3, '0')}`;

// ---------------------------------------------------------------- catálogos de apoio

const CSTS: { code: string; description: string; flags: Partial<Record<string, boolean>> }[] = [
  { code: '000', description: 'Tributação integral', flags: { has_g_ibs_cbs: true } },
  { code: '200', description: 'Alíquota reduzida', flags: { has_g_ibs_cbs: true, has_g_red: true } },
  { code: '220', description: 'Alíquota fixa', flags: { has_g_ibs_cbs: true } },
  { code: '400', description: 'Isenção', flags: {} },
  { code: '410', description: 'Imunidade e não incidência', flags: {} },
  { code: '510', description: 'Diferimento', flags: { has_g_ibs_cbs: true, has_g_dif: true } },
  { code: '550', description: 'Suspensão', flags: { has_g_ibs_cbs: true } },
  { code: '620', description: 'Tributação monofásica', flags: { has_g_ibs_cbs_mono: true } },
];

const CLASSES: { code: string; name: string; description: string; lc_reference: string }[] = [
  {
    code: '000001',
    name: 'Situações tributadas integralmente pelo IBS e CBS',
    description: 'Operações sem redução, isenção, diferimento ou outro tratamento específico.',
    lc_reference: 'LC 214/2025',
  },
  {
    code: '200003',
    name: 'Produtos hortícolas, frutas e ovos',
    description: 'Fornecimento de produtos hortícolas, frutas e ovos com redução de alíquota.',
    lc_reference: 'LC 214/2025, art. 137',
  },
  {
    code: '200034',
    name: 'Insumos agropecuários e aquícolas',
    description:
      'Fornecimento de insumos agropecuários e aquícolas, como fertilizantes, defensivos, sementes, mudas e corretivos de solo, com redução de 60% das alíquotas do IBS e da CBS, observadas as condições e as listas de classificação da lei.',
    lc_reference: 'LC 214/2025, art. 138',
  },
  {
    code: '410014',
    name: 'Fornecimento de produtor rural não contribuinte',
    description: 'Operações de produtor rural que não optou por ser contribuinte do IBS e da CBS.',
    lc_reference: 'LC 214/2025, art. 164',
  },
  {
    code: '510001',
    name: 'Diferimento de insumos agropecuários',
    description: 'Diferimento do IBS e da CBS no fornecimento de insumos agropecuários a produtor rural não contribuinte.',
    lc_reference: 'LC 214/2025, art. 138, § 4º',
  },
];

/** Pares CST x classe do padrão da GB (o que o "Ligar CST" pode oferecer). */
const STANDARD_PAIRS: Record<string, string[]> = {
  '000001': ['000'],
  '200003': ['200'],
  '200034': ['200', '510'],
  '410014': ['410'],
  '510001': ['510'],
};

/** Par em uso: o "Desligar" recusa e mostra onde. */
const PAIRS_IN_USE: Record<string, { type: string; label: string; count: number }[]> = {
  '200/200034': [
    { type: 'operations', label: 'Operações', count: 2 },
    { type: 'ibs_cbs_parameters', label: 'Parâmetros IBS/CBS', count: 1 },
  ],
};

const MUNICIPALITIES: { ibge_code: number; name: string; uf: string }[] = [
  { ibge_code: 5107925, name: 'Sorriso', uf: 'MT' },
  { ibge_code: 5105259, name: 'Lucas do Rio Verde', uf: 'MT' },
  { ibge_code: 5107909, name: 'Sinop', uf: 'MT' },
  { ibge_code: 5107602, name: 'Rondonópolis', uf: 'MT' },
  { ibge_code: 5218805, name: 'Rio Verde', uf: 'GO' },
  { ibge_code: 5211909, name: 'Jataí', uf: 'GO' },
  { ibge_code: 5003702, name: 'Dourados', uf: 'MS' },
  { ibge_code: 5005400, name: 'Maracaju', uf: 'MS' },
  { ibge_code: 4104808, name: 'Cascavel', uf: 'PR' },
  { ibge_code: 4127700, name: 'Toledo', uf: 'PR' },
];

const STATES: Record<string, string> = { MT: 'Mato Grosso', GO: 'Goiás', MS: 'Mato Grosso do Sul', PR: 'Paraná' };

const NCMS: Record<string, string> = {
  '31021010': 'Ureia, mesmo em solução aquosa, com teor de nitrogênio superior a 45% em peso',
  '31042090': 'Outros cloretos de potássio',
  '38089199': 'Outros inseticidas',
  '12010010': 'Soja para semeadura',
  '25210000': 'Castinas; pedras calcárias utilizadas na fabricação de cal ou de cimento',
};

/** CFOP de venda comum: a regra por CFOP vem antes do NCM e do grupo (aviso na confirmação). */
const COMMON_SALE_CFOPS = ['5101', '5102', '6101', '6102', '6107', '6108'];

// ---------------------------------------------------------------- linhas

const store = new Map<TaxReformResource, Row[]>();

function base(prefix: string, data: Record<string, unknown>, options: { state?: TaxReformRowState; status?: TaxReformStatus } = {}): Row {
  const state = options.state ?? 'standard';
  const uuid = nextUuid(prefix);
  const standardSnapshot = state === 'created' ? null : { ...data };
  return {
    uuid,
    row_state: state,
    status: options.status ?? 'active',
    standard_uuid: state === 'created' ? null : `std-${uuid}`,
    customized_at: state === 'customized' ? '2026-12-18T10:12:00-03:00' : null,
    default_changed_at: state === 'default_changed' ? '2026-12-20T08:00:00-03:00' : null,
    default_version: STANDARD_VERSION,
    updated_by: state === 'standard' ? null : AUTHOR,
    updated_at: state === 'standard' ? null : '2026-12-18T10:12:00-03:00',
    __standard: standardSnapshot,
    ...data,
  };
}

const cstRef = (code: string) => ({ code, description: CSTS.find((c) => c.code === code)?.description ?? '' });
const classRef = (code: string) => ({ code, name: CLASSES.find((c) => c.code === code)?.name ?? '' });

function groupRef(code: unknown) {
  const row = rows('product-groups').find((item) => String(item.code) === String(code));
  return row ? { code: row.code, description: row.description } : { code, description: '' };
}

function recipientRef(code: unknown) {
  const row = rows('recipients').find((item) => String(item.code) === String(code));
  return row ? { code: row.code, description: row.description } : { code, description: '' };
}

function operationRef(uuid: unknown) {
  const operation = demoOperations().find((item) => item.uuid === uuid);
  return operation ? { uuid: operation.uuid, code: null, description: operation.name } : null;
}

const RULE_DEFAULTS = {
  valid_until: null,
  ibs_reduction_percent: 0,
  cbs_reduction_percent: 0,
  deferred_reduction_percent: 100,
  has_g_trib_regular: false,
  has_cred_pres_oper: false,
  has_mono_padrao: false,
  has_mono_reten: false,
  has_mono_retorn: false,
  has_estorno_credito: false,
  has_gp_bio_diferenca: false,
  rbsn_type: null,
  is_donation: false,
  applicable_documents: ['nfe', 'nfce'],
};

function seed() {
  if (store.size > 0) return;

  store.set(
    'product-groups',
    [
      ['1', 'INSUMOS AGROPECUÁRIOS'],
      ['2', 'CESTA BÁSICA'],
      ['3', 'PRODUTOS HORTÍCOLAS, FRUTAS E OVOS'],
      ['4', 'MÁQUINAS E IMPLEMENTOS AGRÍCOLAS'],
      ['5', 'COMBUSTÍVEIS'],
      ['6', 'PRODUTOS IN NATURA DE ORIGEM ANIMAL'],
      ['7', 'DEMAIS PRODUTOS'],
    ].map(([code, description], index) =>
      base('grp', { code: Number(code), description }, index === 2 ? { state: 'default_changed' } : {})
    )
  );
  // "O padrão mudou" no grupo 3: o padrão novo trocou o nome.
  const changed = rows('product-groups')[2];
  changed.__standard = { code: 3, description: 'PRODUTOS HORTÍCOLAS, FRUTAS, OVOS E FLORES' };

  store.set('rates', [
    base('rat', {
      year: 2026,
      starts_on: '2026-01-01',
      cbs_rate: 0.9,
      is_rate: 0,
      ibs_state_rate: 0.1,
      ibs_municipal_rate: 0,
      sums_into_invoice_total: false,
    }),
    base('rat', {
      year: 2027,
      starts_on: '2027-03-01',
      cbs_rate: 10.4,
      is_rate: 0,
      ibs_state_rate: 0.05,
      ibs_municipal_rate: 0.05,
      sums_into_invoice_total: true,
    }),
  ]);
  store.set('transitions', [
    base('trn', { year: 2029, icms_percent: 90, iss_percent: 90, ibs_percent: 10 }),
    base('trn', { year: 2030, icms_percent: 80, iss_percent: 80, ibs_percent: 20 }),
    base('trn', { year: 2031, icms_percent: 70, iss_percent: 70, ibs_percent: 30 }),
    base('trn', { year: 2032, icms_percent: 60, iss_percent: 60, ibs_percent: 40 }),
  ]);
  store.set(
    'state-rates',
    ['MT', 'GO', 'MS', 'PR'].map((uf) => base('uf', { state: { uf, name: STATES[uf] }, valid_from: '2026-01-01', rate: 0.1 }))
  );
  store.set(
    'city-rates',
    MUNICIPALITIES.slice(0, 4).map((city) => base('mun', { city: { ...city }, valid_from: '2027-01-01', rate: 0.05 }))
  );
  store.set(
    'csts',
    CSTS.map((cst) =>
      base('cst', {
        code: cst.code,
        description: cst.description,
        has_redutor_bc: false,
        has_g_ibs_cbs: !!cst.flags.has_g_ibs_cbs,
        has_g_ibs_cbs_mono: !!cst.flags.has_g_ibs_cbs_mono,
        has_g_red: !!cst.flags.has_g_red,
        has_g_dif: !!cst.flags.has_g_dif,
        has_g_transf_cred: false,
        has_g_cred_pres_ibs_zfm: false,
        has_g_ajuste_compet: false,
      })
    )
  );
  store.set(
    'classes',
    CLASSES.map((item) =>
      base('cls', {
        code: item.code,
        name: item.name,
        description: item.description,
        lc_text: null,
        lc_reference: item.lc_reference,
        valid_from: '2026-01-01',
        valid_until: null,
      })
    )
  );
  const rule = (cst: string, classification: string, extra: Record<string, unknown> = {}, options = {}) =>
    base(
      'rul',
      { cst: cstRef(cst), classification: classRef(classification), valid_from: '2026-01-01', ...RULE_DEFAULTS, ...extra },
      options
    );
  store.set('rules', [
    rule('000', '000001', { has_g_trib_regular: true, applicable_documents: ['nfe', 'nfce', 'cte', 'nfse'] }),
    rule('200', '200003', { ibs_reduction_percent: 60, cbs_reduction_percent: 60 }),
    rule('200', '200034', { ibs_reduction_percent: 60, cbs_reduction_percent: 60 }),
    rule('510', '200034', { deferred_reduction_percent: 100 }, { state: 'created', status: 'draft' }),
    rule('410', '410014', { rbsn_type: '1' }),
    rule('510', '510001', {}),
  ]);
  store.set(
    'recipients',
    (
      [
        [1, 'Contribuinte do IBS e da CBS', true, false, false, false, false],
        [2, 'Não contribuinte', false, false, false, false, false],
        [3, 'Produtor rural contribuinte', true, true, false, false, false],
        [4, 'Produtor rural não contribuinte', false, true, false, false, false],
        [5, 'Produtor rural que declara crédito presumido', true, true, false, false, true],
        [6, 'Optante pelo Simples Nacional', true, false, true, false, false],
        [8, 'Cooperativa agropecuária', true, false, false, true, false],
      ] as const
    ).map(([code, description, is_taxpayer, is_rural_producer, is_simples_national, is_cooperative, declares_presumed_credit]) =>
      base('rcp', { code, description, is_taxpayer, is_rural_producer, is_simples_national, is_cooperative, declares_presumed_credit })
    )
  );
  store.set('credits', [
    base('cre', {
      code: 1,
      description: 'Aquisição de produtor rural não contribuinte',
      ibs_valid_from: '2027-01-01',
      ibs_valid_until: null,
      cbs_valid_from: '2027-01-01',
      cbs_valid_until: null,
      lc_reference: 'LC 214/2025, art. 168',
      referenced_classification: { code: '410014', name: classRef('410014').name },
      cbs_presumed_rate: 0,
      ibs_presumed_rate: 0,
      ibs_transition_reduction: 0,
      ibs_rate: 0,
      cbs_rate: 0,
      appropriates_via_nfe: true,
      appropriates_via_event: false,
      deducts_presumed_credit: false,
      has_cbs_group: true,
      has_ibs_group: true,
    }),
    base('cre', {
      code: 2,
      description: 'Aquisição de resíduos sólidos para reciclagem',
      ibs_valid_from: '2027-01-01',
      ibs_valid_until: null,
      cbs_valid_from: '2027-01-01',
      cbs_valid_until: null,
      lc_reference: 'LC 214/2025, art. 170',
      referenced_classification: null,
      cbs_presumed_rate: 0,
      ibs_presumed_rate: 0,
      ibs_transition_reduction: 0,
      ibs_rate: 0,
      cbs_rate: 0,
      appropriates_via_nfe: true,
      appropriates_via_event: false,
      deducts_presumed_credit: false,
      has_cbs_group: true,
      has_ibs_group: true,
    }),
  ]);

  // Listas da 5110 (Regras de escolha) — par 200 / 200034 (insumos agropecuários) e 000 / 000001.
  const pair = (cst: string, classification: string) => ({ cst_code: cst, classification_code: classification });
  const firstOperation = demoOperations().find((operation) => operation.is_enabled !== false);
  store.set('cfop-rules', [
    base('cfo', { ...pair('200', '200034'), cfop: '5101', operation: null }),
    base('cfo', { ...pair('200', '200034'), cfop: '6101', operation: null }),
    ...(firstOperation
      ? [base('cfo', { ...pair('200', '200034'), cfop: null, operation: operationRef(firstOperation.uuid) }, { state: 'created' })]
      : []),
    base('cfo', { ...pair('000', '000001'), cfop: '5102', operation: null }),
  ]);
  store.set('group-rules', [
    base('gru', { ...pair('200', '200034'), group: groupRef(1) }),
    base('gru', { ...pair('200', '200003'), group: groupRef(3) }),
  ]);
  store.set('recipient-rules', [
    base('rru', { ...pair('200', '200034'), recipient: recipientRef(3) }),
    base('rru', { ...pair('200', '200034'), recipient: recipientRef(8) }),
  ]);
  store.set('ncm-rules', [
    ...['31021010', '31042090', '38089199', '12010010'].map((code) =>
      base('ncm', {
        ...pair('200', '200034'),
        ncm: { code, description: NCMS[code] },
        requires_group: true,
        condition_text: null,
        source_reference: 'Anexo IX da LC 214/2025',
        review_note: null,
      })
    ),
    base(
      'ncm',
      {
        ...pair('200', '200034'),
        ncm: { code: '25210000', description: NCMS['25210000'] },
        requires_group: true,
        condition_text: 'Só quando usado como corretivo de solo.',
        source_reference: 'Anexo IX da LC 214/2025',
        review_note: 'Aguarda a confirmação do especialista sobre o uso como corretivo.',
      },
      { status: 'draft' }
    ),
  ]);
  seedHistory();
}

function rows(resource: TaxReformResource): Row[] {
  seed();
  if (!store.has(resource)) store.set(resource, []);
  return store.get(resource) as Row[];
}

// ---------------------------------------------------------------- histórico

interface HistoryChange {
  field: string;
  before: unknown;
  after: unknown;
}

interface HistoryEntry {
  uuid: string;
  resource: TaxReformResource;
  record_uuid: string;
  event: 'created' | 'updated' | 'status' | 'adopted' | 'restored' | 'default_update';
  author: { name: string } | null;
  reason: string | null;
  created_at: string;
  restorable: boolean;
  changes: HistoryChange[];
  /** Estado da linha antes da alteração (volta junto no restaurar); não sai na resposta. */
  __state: TaxReformRowState | null;
}

/** Mais nova em cima. */
const history: HistoryEntry[] = [];

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Estado e município são chave da linha (só aparecem na criação): no histórico saem com o nome do campo da tela. */
const HISTORY_NAMES: Record<string, string> = { state: 'uf', city: 'ibge_code' };

/** Os campos da linha que entram no histórico (os da tabela mais a situação). */
const historyFields = (row: Record<string, unknown>) => Object.keys(row).filter((key) => key === 'status' || !META_KEYS.has(key));

function changesBetween(before: Record<string, unknown> | null, after: Record<string, unknown>): HistoryChange[] {
  return historyFields(after)
    .filter((field) => (before ? !sameValue(before[field], after[field]) : after[field] !== null && after[field] !== undefined))
    .map((field) => ({ field: HISTORY_NAMES[field] ?? field, before: before?.[field] ?? null, after: after[field] ?? null }));
}

/** Registra a alteração de uma linha já gravada (`before` = foto de antes; `null` = linha nova). */
function record(resource: TaxReformResource, event: HistoryEntry['event'], before: Row | null, row: Row, reason: string) {
  history.unshift({
    uuid: nextUuid('chg'),
    resource,
    record_uuid: row.uuid,
    event,
    author: AUTHOR,
    reason,
    created_at: new Date().toISOString(),
    restorable: before !== null,
    changes: changesBetween(before, row),
    __state: before?.row_state ?? null,
  });
}

/** O que já havia acontecido: a atualização do padrão pela GB e as linhas criadas pela empresa. */
function seedHistory() {
  const changed = rows('product-groups')[2];
  history.push({
    uuid: nextUuid('chg'),
    resource: 'product-groups',
    record_uuid: changed.uuid,
    event: 'default_update',
    author: null,
    reason: null,
    created_at: '2026-12-20T08:00:00-03:00',
    restorable: false,
    changes: [{ field: 'description', before: changed.description, after: changed.__standard?.description ?? null }],
    __state: null,
  });
  store.forEach((tableRows, resource) => {
    tableRows
      .filter((row) => row.row_state === 'created')
      .forEach((row) => {
        history.push({
          uuid: nextUuid('chg'),
          resource,
          record_uuid: row.uuid,
          event: 'created',
          author: AUTHOR,
          reason: 'Pedido do contador da empresa.',
          created_at: '2026-12-18T10:12:00-03:00',
          restorable: false,
          changes: changesBetween(null, row),
          __state: null,
        });
      });
  });
}

function historyPage(entries: HistoryEntry[], params: Record<string, unknown>): MockResult {
  const perPage = Number(params.per_page) || 20;
  const page = Math.max(1, Number(params.page) || 1);
  return {
    body: entries.slice((page - 1) * perPage, page * perPage).map((entry) => ({ ...entry, __state: undefined })),
    meta: {
      pagination: { page, per_page: perPage, total: entries.length, last_page: Math.max(1, Math.ceil(entries.length / perPage)) },
    },
  };
}

// ---------------------------------------------------------------- leitura

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

function searchText(row: Row): string {
  return Object.entries(row)
    .filter(([key]) => !META_KEYS.has(key))
    .map(([, value]) => (value && typeof value === 'object' ? Object.values(value as Record<string, unknown>).join(' ') : value))
    .join(' ');
}

const codeOf = (value: unknown) => (value && typeof value === 'object' ? (value as { code?: unknown }).code : value);

function rowPair(row: Row): { cst: string; classification: string } {
  if (row.cst_code) return { cst: String(row.cst_code), classification: String(row.classification_code ?? '') };
  return { cst: String(codeOf(row.cst) ?? ''), classification: String(codeOf(row.classification) ?? '') };
}

function matches(row: Row, params: Record<string, unknown>): boolean {
  // O par só filtra as tabelas que têm par (CST x Classe e as listas da 5110).
  const hasPair = row.cst !== undefined || row.cst_code !== undefined;
  const pair = rowPair(row);
  if (hasPair && params.cst_code && pair.cst !== String(params.cst_code)) return false;
  if (hasPair && params.classification_code && pair.classification !== String(params.classification_code)) return false;
  if (params.status && row.status !== params.status) return false;
  if (params.row_state === 'changed' && !['customized', 'created'].includes(row.row_state)) return false;
  if (params.row_state === 'default_changed' && row.row_state !== 'default_changed') return false;
  if (params.year && !String(row.year ?? row.valid_from ?? '').startsWith(String(params.year))) return false;
  if (params.uf && norm((row.state as { uf?: string } | undefined)?.uf) !== norm(params.uf)) return false;
  if (params.ibge_code && !String((row.city as { ibge_code?: number } | undefined)?.ibge_code ?? '').startsWith(String(params.ibge_code)))
    return false;
  if (params.ncm && !String(codeOf(row.ncm) ?? '').startsWith(String(params.ncm))) return false;
  if (params.requires_group === '1' && row.requires_group !== true) return false;
  if (params.requires_group === '0' && row.requires_group !== false) return false;
  if (params.cfop && !String(row.cfop ?? '').startsWith(String(params.cfop))) return false;
  if (params.operation_uuid && (row.operation as { uuid?: string } | null)?.uuid !== params.operation_uuid) return false;
  if (params.search && !norm(searchText(row)).includes(norm(params.search))) return false;
  return true;
}

const publicRow = (row: Row): TaxReformRow => {
  const copy = { ...row };
  delete copy.__standard;
  return copy;
};

function list(resource: TaxReformResource, params: Record<string, unknown>): MockResult {
  const all = rows(resource);
  // Contagens no recurso (com o par fixo da 5110, quando houver).
  const scope = all.filter((row) => matches(row, { cst_code: params.cst_code, classification_code: params.classification_code }));
  const filtered = all.filter((row) => matches(row, params));
  const order = String(params.order ?? '');
  if (order === 'code') filtered.sort((a, b) => String(a.code).localeCompare(String(b.code), 'pt-BR', { numeric: true }));
  const perPage = Number(params.per_page) || 25;
  const total = filtered.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, Number(params.page) || 1), lastPage);
  const items = filtered.slice((page - 1) * perPage, page * perPage).map(publicRow);
  const count = (state: TaxReformRowState) => scope.filter((row) => row.row_state === state).length;
  return {
    body: items,
    meta: {
      pagination: { page, per_page: perPage, total },
      last_page: lastPage,
      copy: { status: 'ready', version: STANDARD_VERSION },
      counts: {
        total: scope.length,
        standard: count('standard'),
        customized: count('customized'),
        created: count('created'),
        default_changed: count('default_changed'),
      },
    },
  };
}

// ---------------------------------------------------------------- gravação

const parseBody = (body: unknown): Record<string, unknown> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, unknown>) ?? {};
};

const refuse = (status: number, code: string, message: string, fields?: Record<string, string>): MockResult => ({
  status,
  asError: true,
  code,
  message,
  errorContext: fields ? { fields: Object.fromEntries(Object.entries(fields).map(([key, text]) => [key, [text]])) } : undefined,
});

const REASON = 'Escreva o motivo da alteração.';
const reasonOf = (input: Record<string, unknown>) => (typeof input.reason === 'string' ? input.reason.trim() : '');

const RECIPIENT_FLAGS = ['is_taxpayer', 'is_rural_producer', 'is_simples_national', 'is_cooperative', 'declares_presumed_credit'];

/** Corpo da API (referência por código) → linha (referência como objeto). */
function toRowData(resource: TaxReformResource, input: Record<string, unknown>): Record<string, unknown> {
  const data: Record<string, unknown> = { ...input };
  delete data.reason;
  delete data.uuid;
  if (resource === 'rules') {
    if ('cst_code' in data) data.cst = cstRef(String(data.cst_code));
    if ('classification_code' in data) data.classification = classRef(String(data.classification_code));
    delete data.cst_code;
    delete data.classification_code;
  }
  if ('group_code' in data) {
    data.group = groupRef(data.group_code);
    delete data.group_code;
  }
  if ('recipient_code' in data) {
    data.recipient = recipientRef(data.recipient_code);
    delete data.recipient_code;
  }
  if (resource === 'cfop-rules' && 'operation_uuid' in data) {
    data.operation = data.operation_uuid ? operationRef(data.operation_uuid) : null;
    delete data.operation_uuid;
  }
  if (resource === 'ncm-rules' && typeof data.ncm === 'string') {
    data.ncm = { code: data.ncm, description: NCMS[data.ncm as string] ?? '' };
  }
  if (resource === 'state-rates' && typeof data.uf === 'string') {
    const uf = (data.uf as string).toUpperCase();
    data.state = { uf, name: STATES[uf] ?? uf };
    delete data.uf;
  }
  if (resource === 'city-rates' && data.ibge_code !== undefined) {
    const city = MUNICIPALITIES.find((item) => item.ibge_code === Number(data.ibge_code));
    data.city = city ? { ...city } : { ibge_code: Number(data.ibge_code), name: '', uf: '' };
    delete data.ibge_code;
  }
  if (resource === 'credits' && 'referenced_classification_code' in data) {
    const code = data.referenced_classification_code;
    data.referenced_classification = code ? classRef(String(code)) : null;
    delete data.referenced_classification_code;
  }
  return data;
}

/** Início efetivo de uma linha de alíquota: a data informada ou, vazia, 01/01 do ano. */
const rateStart = (row: Record<string, unknown>) => String(row.starts_on || `${String(row.year)}-01-01`);

/** As recusas de regra (as mesmas no `check` e na gravação). */
function ruleProblem(resource: TaxReformResource, data: Record<string, unknown>, current: Row | null): MockResult | null {
  const all = rows(resource);
  if (resource === 'rates' && (!current || 'starts_on' in data)) {
    const start = rateStart({ ...(current ?? {}), ...data });
    const other = all.find((row) => row.uuid !== current?.uuid && rateStart(row) === start);
    if (other) {
      const shown = start.split('-').reverse().join('/');
      const message = `Já existe nesta empresa a linha de ${String(other.year)} começando em ${shown}. Escolha outra data de início.`;
      return refuse(422, 'tax_reform.duplicate_key', message, { starts_on: message });
    }
  }
  if (resource === 'recipients') {
    const merged = { ...(current ?? {}), ...data } as Record<string, unknown>;
    const duplicate = all.find(
      (row) => row.uuid !== current?.uuid && RECIPIENT_FLAGS.every((flag) => (row[flag] === true) === (merged[flag] === true))
    );
    if (duplicate) {
      const field = RECIPIENT_FLAGS.find((flag) => merged[flag] === true) ?? 'is_taxpayer';
      const message = 'Já existe uma classificação com essa combinação de marcas (mesmo inativa). Edite a existente.';
      return refuse(422, 'tax_reform.duplicate_recipient_combination', message, { [field]: message });
    }
  }
  if (resource === 'cfop-rules' && !current) {
    const hasCfop = !!String(data.cfop ?? '').trim();
    const hasOperation = !!data.operation;
    if (hasCfop === hasOperation) {
      const message = 'Informe um dos dois: o CFOP ou a Operação.';
      return refuse(422, 'tax_reform.validation', message, { cfop: message, operation_uuid: message });
    }
  }
  if (!current && data.code !== undefined && data.code !== null && all.some((row) => String(row.code) === String(data.code))) {
    return refuse(422, 'tax_reform.duplicate_key', 'Já existe uma linha com esta chave.');
  }
  return null;
}

/** O que faz duas linhas da 5110 disputarem a mesma nota: o mesmo NCM, grupo, destinatário, CFOP ou Operação. */
function choiceScope(resource: TaxReformResource, row: Record<string, unknown>): string | null {
  const key = (value: unknown) => (value === null || value === undefined || value === '' ? null : String(value));
  if (resource === 'ncm-rules') return key(codeOf(row.ncm));
  if (resource === 'group-rules') return key(codeOf(row.group));
  if (resource === 'recipient-rules') return key(codeOf(row.recipient));
  if (resource === 'cfop-rules') return key((row.operation as { uuid?: string } | null)?.uuid) ?? key(row.cfop);
  return null;
}

const samePair = (row: Row, cst: string, classification: string) =>
  rowPair(row).cst === cst && rowPair(row).classification === classification;

/** De quais listas (além do CFOP) o par tem linha ativa. */
function pairLists(cst: string, classification: string): { ncm: boolean; group: boolean; recipient: boolean } {
  const has = (resource: TaxReformResource) => rows(resource).some((row) => row.status === 'active' && samePair(row, cst, classification));
  return { ncm: has('ncm-rules'), group: has('group-rules'), recipient: has('recipient-rules') };
}

function warningsFor(resource: TaxReformResource, data: Record<string, unknown>, current: Row | null = null) {
  const merged = { ...(current ?? {}), ...data } as Row;
  const { cst, classification } = rowPair(merged);
  const warnings: Record<string, unknown>[] = [];

  const scope = choiceScope(resource, merged);
  const tied = scope
    ? rows(resource).filter(
        (row) =>
          row.uuid !== current?.uuid && row.status === 'active' && !samePair(row, cst, classification) && choiceScope(resource, row) === scope
      )
    : [];
  if (tied.length > 0) {
    warnings.push({
      code: 'tax_reform.tie',
      message: 'Há regras ativas no mesmo nível para o mesmo produto ou cliente.',
      rules: tied.map((row) => ({ uuid: row.uuid, cst_code: rowPair(row).cst, classification_code: rowPair(row).classification })),
    });
  }

  if (resource === 'cfop-rules') {
    const cfop = String(merged.cfop ?? '');
    if (COMMON_SALE_CFOPS.includes(cfop)) {
      warnings.push({ code: 'tax_reform.common_sale_cfop', message: `O CFOP ${cfop} é de venda comum.`, cfop });
    }
    const lists = Object.entries(pairLists(cst, classification))
      .filter(([, has]) => has)
      .map(([name]) => name);
    if (lists.length > 0) {
      warnings.push({ code: 'tax_reform.pair_has_lists', message: 'Este par também tem lista de NCM, grupo ou destinatário.', lists });
    }
  }
  return warnings;
}

/** Operações com regra própria no par (a tela "Operações com regra própria" e o alcance por CFOP usam as mesmas). */
function ownRuleOperations(cst: string, classification: string) {
  const operations = demoOperations().filter((operation) => operation.is_enabled !== false);
  return cst === '200' && classification === '200034' && operations[1] ? [{ operation: operations[1], cfop: '5101' }] : [];
}

/** Operações ativas que usam o CFOP; a que tem regra própria no par fica de fora. */
function cfopReach(params: Record<string, unknown>): MockResult {
  const cfop = String(params.cfop ?? '');
  const cst = String(params.cst_code ?? '');
  const classification = String(params.classification_code ?? '');
  const own = new Set(ownRuleOperations(cst, classification).map((item) => item.operation.uuid));
  const users = demoNfeOperations().filter(
    (operation) => operation.is_enabled && [operation.cfop.inside, operation.cfop.outside, operation.cfop.export].includes(cfop)
  );
  const group = (list: typeof users) => ({
    total: list.length,
    items: list.map((operation) => ({ uuid: operation.uuid, code: '', name: operation.name })),
  });
  return {
    body: {
      operations_reached: group(users.filter((operation) => !own.has(operation.uuid))),
      operations_with_own_rule: group(users.filter((operation) => own.has(operation.uuid))),
      is_common_sale: COMMON_SALE_CFOPS.includes(cfop),
      pair_has_lists: pairLists(cst, classification),
    },
  };
}

function one(resource: TaxReformResource, uuid: string): MockResult {
  const row = rows(resource).find((item) => item.uuid === uuid);
  if (!row) return refuse(404, 'tax_reform.not_found', 'Linha não encontrada.');
  if (resource !== 'rules') return { body: publicRow(row) };
  const { cst, classification } = rowPair(row);
  const count = (list: TaxReformResource) => rows(list).filter((item) => samePair(item, cst, classification)).length;
  return {
    body: {
      ...publicRow(row),
      choice_counts: { ncm: count('ncm-rules'), group: count('group-rules'), recipient: count('recipient-rules'), cfop: count('cfop-rules') },
    },
  };
}

/** Restaurar: os campos daquela alteração voltam ao valor de antes; o restaurar também entra no histórico. */
function restore(uuid: string, input: Record<string, unknown>): MockResult {
  seed();
  const entry = history.find((item) => item.uuid === uuid);
  const row = entry ? rows(entry.resource).find((item) => item.uuid === entry.record_uuid) : undefined;
  if (!entry || !row || !entry.restorable) return refuse(404, 'tax_reform.not_found', 'Alteração não encontrada.');
  if (!reasonOf(input)) return refuse(422, 'tax_reform.reason_required', REASON, { reason: REASON });
  const before = { ...row };
  const values = Object.fromEntries(entry.changes.map((change) => [change.field, change.before]));
  const problem = ruleProblem(entry.resource, values, row);
  if (problem) return problem;
  Object.assign(row, values);
  row.row_state = entry.__state ?? row.row_state;
  row.updated_by = AUTHOR;
  row.updated_at = new Date().toISOString();
  record(entry.resource, 'restored', before, row, reasonOf(input));
  return { body: publicRow(row) };
}

function create(resource: TaxReformResource, input: Record<string, unknown>): MockResult {
  if (!reasonOf(input)) return refuse(422, 'tax_reform.reason_required', REASON, { reason: REASON });
  const data = toRowData(resource, input);
  const problem = ruleProblem(resource, data, null);
  if (problem) return problem;
  if ((resource === 'product-groups' || resource === 'recipients' || resource === 'credits') && !data.code) {
    data.code = Math.max(0, ...rows(resource).map((row) => Number(row.code) || 0)) + 1;
  }
  const row = base(resource.slice(0, 3), data, { state: 'created', status: resource === 'rules' ? 'draft' : 'active' });
  row.updated_by = AUTHOR;
  row.updated_at = new Date().toISOString();
  rows(resource).push(row);
  record(resource, 'created', null, row, reasonOf(input));
  return { status: 201, body: publicRow(row), meta: { warnings: warningsFor(resource, data, row) } };
}

function update(resource: TaxReformResource, uuid: string, input: Record<string, unknown>): MockResult {
  const row = rows(resource).find((item) => item.uuid === uuid);
  if (!row) return refuse(404, 'tax_reform.not_found', 'Linha não encontrada.');
  if (!reasonOf(input)) return refuse(422, 'tax_reform.reason_required', REASON, { reason: REASON });
  const data = toRowData(resource, input);
  const problem = ruleProblem(resource, data, row);
  if (problem) return problem;
  const before = { ...row };
  Object.assign(row, data);
  if (row.row_state !== 'created') row.row_state = 'customized';
  row.customized_at = new Date().toISOString();
  row.updated_by = AUTHOR;
  row.updated_at = row.customized_at;
  record(resource, 'updated', before, row, reasonOf(input));
  return { body: publicRow(row), meta: { warnings: warningsFor(resource, data, row) } };
}

function diff(resource: TaxReformResource, uuid: string): MockResult {
  const row = rows(resource).find((item) => item.uuid === uuid);
  if (!row) return refuse(404, 'tax_reform.not_found', 'Linha não encontrada.');
  const standard = row.__standard ?? null;
  const keys = standard ? Object.keys(standard).filter((key) => !META_KEYS.has(key)) : [];
  return {
    body: {
      standard: standard ? { ...publicRow(row), ...standard } : null,
      mine: publicRow(row),
      fields: keys.map((field) => ({
        field,
        standard: standard?.[field] ?? null,
        mine: row[field] ?? null,
        changed: !sameValue(standard?.[field], row[field]),
        law: false,
      })),
    },
  };
}

function adopt(resource: TaxReformResource, row: Row, reason: string) {
  const before = { ...row };
  if (row.__standard) Object.assign(row, row.__standard);
  row.row_state = 'standard';
  row.customized_at = null;
  row.default_changed_at = null;
  row.updated_by = AUTHOR;
  row.updated_at = new Date().toISOString();
  record(resource, 'adopted', before, row, reason);
}

// ---------------------------------------------------------------- rotas

const RESOURCE =
  '(product-groups|rates|transitions|state-rates|city-rates|csts|classes|rules|ncm-rules|group-rules|recipient-rules|cfop-rules|recipients|credits)';

/** Pares CST x classe do padrão, para os Parâmetros IBS/CBS (`ibsCbsDefaultsDemo.ts`). */
export const demoTaxReformPairs = () =>
  Object.entries(STANDARD_PAIRS).flatMap(([classification, csts]) =>
    csts.map((cst) => ({ cst: cstRef(cst), classification: classRef(classification) }))
  );

export const taxReformDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/tax-reform\/summary$/,
    handler: () => {
      seed();
      return {
        body: {
          copy: { status: 'ready', version: STANDARD_VERSION },
          standard_version: { code: STANDARD_VERSION.code, title: 'Padrão da GB de dezembro de 2026' },
          tables: [],
        },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/tax-reform\/options\/municipalities$/,
    handler: ({ params }) => {
      const search = norm(params.search);
      const items = MUNICIPALITIES.filter((city) => !search || norm(`${city.name} ${city.uf} ${city.ibge_code}`).includes(search));
      return { body: items };
    },
  },
  {
    method: 'get',
    pattern: /^\/tax-reform\/choice$/,
    handler: ({ params }) => {
      seed();
      const cst = String(params.cst_code ?? '');
      const classification = String(params.classification_code ?? '');
      const ownRule = ownRuleOperations(cst, classification).map(({ operation, cfop }) => ({
        operation: { uuid: operation.uuid, code: '', name: operation.name },
        cfop,
        active: true,
      }));
      return {
        body: {
          pair: { cst: CSTS.some((c) => c.code === cst) ? cstRef(cst) : null, classification: classRef(classification) },
          operation_rules: ownRule,
        },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/fiscal\/ibs-cbs\/cst-classifications$/,
    handler: ({ params }) => {
      const classification = String(params.classification_code ?? '');
      const codes = STANDARD_PAIRS[classification] ?? [];
      return { body: codes.map((code) => ({ cst: cstRef(code), classification: classRef(classification) })) };
    },
  },
  {
    method: 'post',
    pattern: /^\/tax-reform\/classes\/([^/]+)\/csts$/,
    handler: ({ match, body }) => {
      const klass = rows('classes').find((row) => row.uuid === match[1]);
      if (!klass) return refuse(404, 'tax_reform.not_found', 'Classe não encontrada.');
      const input = parseBody(body);
      if (!reasonOf(input)) return refuse(422, 'tax_reform.reason_required', REASON, { reason: REASON });
      const cst = String(input.cst_code ?? '');
      if (!(STANDARD_PAIRS[String(klass.code)] ?? []).includes(cst)) {
        const message = 'O par CST x classe não existe no padrão da GB.';
        return refuse(422, 'tax_reform.pair_not_in_standard', message, { classification_code: message });
      }
      const row = base(
        'rul',
        { cst: cstRef(cst), classification: classRef(String(klass.code)), ...RULE_DEFAULTS, valid_from: String(input.valid_from ?? '') },
        { state: 'created', status: 'draft' }
      );
      rows('rules').push(row);
      record('rules', 'created', null, row, reasonOf(input));
      return { status: 201, body: publicRow(row) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/tax-reform\/classes\/([^/]+)\/csts\/([^/]+)$/,
    handler: ({ match, body }) => {
      const klass = rows('classes').find((row) => row.uuid === match[1]);
      if (!klass) return refuse(404, 'tax_reform.not_found', 'Classe não encontrada.');
      const cst = decodeURIComponent(match[2]);
      if (!reasonOf(parseBody(body))) return refuse(422, 'tax_reform.reason_required', REASON, { reason: REASON });
      const usages = PAIRS_IN_USE[`${cst}/${String(klass.code)}`];
      if (usages) {
        return { status: 422, asError: true, code: 'tax_reform.pair_in_use', message: 'O par está em uso.', errorContext: { usages } };
      }
      const all = rows('rules');
      const ofPair = all.filter((row) => rowPair(row).cst === cst && rowPair(row).classification === String(klass.code));
      const created = ofPair.filter((row) => row.row_state === 'created');
      const fromStandard = ofPair.filter((row) => row.row_state !== 'created');
      store.set(
        'rules',
        all.filter((row) => !created.includes(row))
      );
      fromStandard.forEach((row) => {
        const before = { ...row };
        row.status = 'inactive';
        record('rules', 'status', before, row, reasonOf(parseBody(body)));
      });
      return {
        body: {
          cst_code: cst,
          classification_code: String(klass.code),
          deleted_rules: created.length,
          inactivated_rules: fromStandard.length,
        },
      };
    },
  },
  {
    method: 'post',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}/check$`),
    handler: ({ match, body }) => {
      const resource = match[1] as TaxReformResource;
      const input = parseBody(body);
      const current = input.uuid ? (rows(resource).find((row) => row.uuid === input.uuid) ?? null) : null;
      const data = toRowData(resource, input);
      const problem = ruleProblem(resource, data, current);
      if (problem) return problem;
      return { body: null, meta: { warnings: warningsFor(resource, data, current) } };
    },
  },
  {
    method: 'post',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}/adopt-default$`),
    handler: ({ match, body }) => {
      const resource = match[1] as TaxReformResource;
      if (!reasonOf(parseBody(body))) return refuse(422, 'tax_reform.reason_required', REASON, { reason: REASON });
      const changed = rows(resource).filter((row) => row.row_state === 'default_changed');
      changed.forEach((row) => adopt(resource, row, reasonOf(parseBody(body))));
      return { body: { adopted: changed.length } };
    },
  },
  {
    method: 'post',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}/([^/]+)/adopt-default$`),
    handler: ({ match, body }) => {
      const resource = match[1] as TaxReformResource;
      const row = rows(resource).find((item) => item.uuid === match[2]);
      if (!row) return refuse(404, 'tax_reform.not_found', 'Linha não encontrada.');
      if (!reasonOf(parseBody(body))) return refuse(422, 'tax_reform.reason_required', REASON, { reason: REASON });
      adopt(resource, row, reasonOf(parseBody(body)));
      return { body: { row: publicRow(row) } };
    },
  },
  {
    method: 'post',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}/([^/]+)/status$`),
    handler: ({ match, body }) => {
      const resource = match[1] as TaxReformResource;
      const row = rows(resource).find((item) => item.uuid === match[2]);
      if (!row) return refuse(404, 'tax_reform.not_found', 'Linha não encontrada.');
      const input = parseBody(body);
      if (!reasonOf(input)) return refuse(422, 'tax_reform.reason_required', REASON, { reason: REASON });
      const before = { ...row };
      row.status = (input.status as TaxReformStatus) ?? row.status;
      row.updated_by = AUTHOR;
      row.updated_at = new Date().toISOString();
      record(resource, 'status', before, row, reasonOf(input));
      return { body: publicRow(row) };
    },
  },
  {
    method: 'get',
    pattern: /^\/tax-reform\/history$/,
    handler: ({ params }) => {
      seed();
      return historyPage(
        history.filter((entry) => !params.resource || entry.resource === params.resource),
        params
      );
    },
  },
  {
    method: 'get',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}/([^/]+)/history$`),
    handler: ({ match, params }) => {
      seed();
      return historyPage(
        history.filter((entry) => entry.resource === match[1] && entry.record_uuid === match[2]),
        params
      );
    },
  },
  {
    method: 'post',
    pattern: /^\/config-changes\/(demo-tr-chg-[^/]+)\/restore$/,
    handler: ({ match, body }) => restore(match[1], parseBody(body)),
  },
  {
    method: 'get',
    pattern: /^\/tax-reform\/cfop-rules\/reach$/,
    handler: ({ params }) => {
      seed();
      return cfopReach(params);
    },
  },
  {
    method: 'get',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}/([^/]+)/diff$`),
    handler: ({ match }) => diff(match[1] as TaxReformResource, match[2]),
  },
  {
    method: 'get',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}$`),
    handler: ({ match, params }) => list(match[1] as TaxReformResource, params),
  },
  {
    method: 'get',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}/([^/]+)$`),
    handler: ({ match }) => one(match[1] as TaxReformResource, match[2]),
  },
  {
    method: 'post',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}$`),
    handler: ({ match, body }) => create(match[1] as TaxReformResource, parseBody(body)),
  },
  {
    method: 'put',
    pattern: new RegExp(`^/tax-reform/${RESOURCE}/([^/]+)$`),
    handler: ({ match, body }) => update(match[1] as TaxReformResource, match[2], parseBody(body)),
  },
];
