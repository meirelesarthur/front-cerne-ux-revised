// src/mocks/dev-api/handlers/issuersDemo.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL, onda F4 (03/12/2026): Emissores NFe de demonstração (T-04, ESP-12;
// T-24 absorvida). Ligado por `FISCAL_PROTOTYPE`. Tudo em memória. Nomes e documentos fictícios (dígitos
// válidos, inventados); certificado só simulado (nome e validade), nunca arquivo.
//
// Emissores:
//   - Joaquim Ferreira Lima (produtor pessoa física, TO): regime normal, em PRODUÇÃO, certificado válido, nota de
//     teste autorizada, ICMS desonerado ligado, padrão da Fazenda Santa Rita e da Helena Prado;
//   - Agropecuária Boa Vista Ltda (pessoa jurídica, GO): Simples Nacional, em HOMOLOGAÇÃO, certificado vencendo
//     em 20 dias e SEM nota de teste (a ativação da produção fica bloqueada; ESP-12, aceite 2).
//
// Rotas (antes do mock sintético):
//   GET  /prototype/issuers                         (search, view=homologation|attention, page, per_page)
//   GET  /prototype/issuers/options                 fazendas, pessoas e contadores
//   GET  /prototype/issuers/default                 emissor padrão de quem usa (Parametrizações do sistema)
//   GET  /prototype/issuers/:uuid
//   PUT  /prototype/issuers/:uuid                   recusa como a tela; grava no registro de alterações
//   GET  /prototype/issuers/:uuid/regime-impact     (regime) Operações, produtos e notas afetados
//   POST /prototype/issuers/:uuid/activate-production
//   POST /prototype/issuers/:uuid/back-to-homologation
//   POST /issuers                                   o "Novo" de produção cria aqui (nasce em homologação)
//
// Onda F9 (03/12/2026): o contratante de quem entra (`demoTenant.ts`). As listas, o emissor padrão e os emissores da
// nota mostram só os do contratante; o emissor e o contador criados pelo assistente de implantação
// (`fiscalSetupDemo.ts`) nascem marcados com ele. O certificado continua simulado (nome e validade).
//
// 29/12/2026 (igual ao front oficial): contato e endereço do emitente, "Próximo número em produção" ao ativar, condição
// IBS/CBS e o emissor padrão por fazenda (saiu da ficha do emissor):
//   GET/PUT /prototype/issuers/:uuid/ibs-cbs-condition   (since no GET: notas autorizadas desde a data)
//   GET     /farms/:uuid/issuer-defaults
//   PUT     /farms/:uuid/issuer-defaults/(farm|me)       (`issuer_uuid` nulo tira o padrão)
// O Joaquim ainda não tem a condição registrada (a ficha avisa); a Boa Vista está como optante do Simples.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalIssuers } from '@/constants/languages/languagePtBr/languageFiscalIssuers';
import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';

import { issuerActivationTexts } from '@/pages/Fiscal/prototype/fiscalTexts';
import { firstIssuerFormMessage, issuerFormErrors, issuerFormTexts } from '@/pages/Fiscal/prototype/issuerFormCheck';
import type {
  IssuerAccountant,
  IssuerDetailView,
  IssuerEditable,
  IssuerIbsCbsState,
  IssuerFarmOption,
  IssuerRef,
  IssuerRegime,
  IssuerRow,
  IssuerSeriesView,
} from '@/pages/Fiscal/prototype/issuerService';
import type { FarmIssuerDefaultItem, FarmIssuerDefaultReason, FarmIssuerDefaults } from '@/pages/Fiscal/prototype/issuerFarmDefaultsService';
import type { ChangeValue } from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';
import { addDaysYmd, certificateStatus, firstProductionBlockerMessage, type IssuerActivationInput } from '@/utils/issuerActivation';
import {
  conditionOn,
  IBS_CBS_START,
  type IbsCbsConditionInput,
  ibsCbsConditionProblems,
  type IbsCbsConditionRow,
  ibsCbsBasisRule,
  inputEffectiveFrom,
  isIbsCbsCondition,
  nextConditionAfter,
  requiresDeclaration,
} from '@/utils/issuerIbsCbsCondition';
import { asksProductionNumber, productionFloor, productionNumberProblem } from '@/utils/issuerProductionNumber';

import { DEMO_CHANGE_AUTHOR, recordDemoChange, seedDemoChanges } from './changeLogDemo';
import { demoTenantTag, inCurrentDemoTenant } from './demoTenant';
import { demoOutboundOperations } from './fiscalOperationsDemo';
import { DEMO_FARMS } from './purchaseParametersDemo';
import { demoProductsWithIcmsTaxation } from './productFiscalDemo';

const PT = languageFiscalIssuers;
const FORM_TEXTS = issuerFormTexts(PT);
const ACTIVATION_TEXTS = issuerActivationTexts(PT);
const REASON_REQUIRED = languageFiscalKit.changeLog.errors.reason;

const issuerUuid = (n: number) => `0f4e0000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const FARMS: IssuerFarmOption[] = [
  { uuid: DEMO_FARMS.SANTA_RITA.uuid, name: DEMO_FARMS.SANTA_RITA.description, state_registration: '290000012' },
  { uuid: DEMO_FARMS.BOA_VISTA.uuid, name: DEMO_FARMS.BOA_VISTA.description, state_registration: '104567890' },
];

/** A inscrição estadual cadastrada na fazenda (o assistente de implantação herda dela). */
export const demoFarmStateRegistration = (uuid: string | null): string | null =>
  FARMS.find((farm) => farm.uuid === uuid)?.state_registration ?? null;

type StoredAccountant = IssuerAccountant & { tenant?: string };

const initialAccountants = (): StoredAccountant[] => [
  { uuid: 'demo-accountant-001', name: 'Sérgio Bastos', email: 'contador@cerne-demo.test' },
  { uuid: 'demo-accountant-002', name: 'Marina Teles', email: 'marina.teles@cerne-demo.test' },
];

/** Onda F9: o contador convidado pelo assistente entra aqui, marcado com o contratante. */
let accountants: StoredAccountant[] = initialAccountants();

const visibleAccountants = (): IssuerAccountant[] =>
  accountants.filter(inCurrentDemoTenant).map(({ uuid, name, email }) => ({ uuid, name, email }));

const series = (number: number, last_number: number, extra: Partial<IssuerSeriesView> = {}): IssuerSeriesView => ({
  number,
  last_number,
  is_default: false,
  is_active: true,
  in_use: last_number > 0,
  ...extra,
});

/** Onda F9: o emissor guardado leva o contratante (sem marca = Santa Rita). */
type StoredIssuer = IssuerDetailView & { tenant?: string };

/** 29/12/2026: o que o emissor novo ainda não tem (contato, endereço, SPED, consumidor final, CT-e e MDF-e). */
type IssuerExtras = Pick<
  IssuerEditable,
  | 'email'
  | 'phone'
  | 'zip_code'
  | 'street'
  | 'street_number'
  | 'district'
  | 'cnae'
  | 'sped_profile'
  | 'aut_xml'
  | 'sells_to_final_consumer'
  | 'tax_burden_source'
  | 'cte_series'
  | 'cte_last_number'
  | 'mdfe_series'
  | 'mdfe_last_number'
>;

const EMPTY_EXTRAS: IssuerExtras = {
  email: '',
  phone: '',
  zip_code: '',
  street: '',
  street_number: '',
  district: '',
  cnae: '',
  sped_profile: null,
  aut_xml: '',
  sells_to_final_consumer: false,
  tax_burden_source: null,
  cte_series: null,
  cte_last_number: null,
  mdfe_series: null,
  mdfe_last_number: null,
};

function initial(): StoredIssuer[] {
  const today = todayYmd();
  return [
    {
      ...EMPTY_EXTRAS,
      email: 'joaquim.lima@cerne-demo.test',
      phone: '(63) 99900-0001',
      zip_code: '77500-000',
      street: 'Rodovia TO-050, km 12',
      street_number: 'S/N',
      district: 'Zona Rural',
      cnae: '0115-6/00',
      mdfe_series: 1,
      mdfe_last_number: 18,
      uuid: issuerUuid(1),
      name: 'Joaquim Ferreira Lima',
      trade_name: 'Fazenda Santa Rita',
      document: '483.920.175-79',
      uf: 'TO',
      city: 'Porto Nacional',
      issues_invoice: true,
      regime: 'normal',
      environment: 'producao',
      certificate: { name: 'Certificado A1 — Joaquim Ferreira Lima', valid_until: '2027-08-31' },
      test_invoice: { number: 1, authorized_at: '2026-10-14' },
      series: [series(1, 1248, { is_default: true, production_last: 1248 }), series(2, 37, { production_last: 37 })],
      state_registrations: ['290000012'],
      farm_uuids: [DEMO_FARMS.SANTA_RITA.uuid],
      accountant_uuid: 'demo-accountant-001',
      capture_time: '06:00',
      icms_relief: true,
      is_enabled: true,
      draft_invoices: 3,
      // 21/12/2026: alíquotas padrão de PIS/COFINS (regime normal, não cumulativo).
      perc_pis_padrao: 1.65,
      perc_cofins_padrao: 7.6,
    },
    {
      ...EMPTY_EXTRAS,
      email: 'fiscal@boavista-demo.test',
      phone: '(64) 3600-0002',
      zip_code: '75900-000',
      street: 'Avenida dos Grãos',
      street_number: '1500',
      district: 'Setor Industrial',
      cnae: '4622-2/00',
      sped_profile: 'B',
      sells_to_final_consumer: true,
      tax_burden_source: 'ibpt',
      uuid: issuerUuid(2),
      name: 'Agropecuária Boa Vista Ltda',
      trade_name: 'Boa Vista Grãos',
      document: '27.461.835/0001-03',
      uf: 'GO',
      city: 'Rio Verde',
      issues_invoice: true,
      regime: 'simples',
      environment: 'homologacao',
      certificate: { name: 'Certificado A1 — Agropecuária Boa Vista Ltda', valid_until: addDaysYmd(today, 20) },
      test_invoice: null,
      series: [series(1, 0, { is_default: true })],
      state_registrations: ['104567890'],
      farm_uuids: [DEMO_FARMS.BOA_VISTA.uuid],
      accountant_uuid: 'demo-accountant-001',
      capture_time: '07:30',
      icms_relief: false,
      is_enabled: true,
      draft_invoices: 1,
      // Simples Nacional: a linha do Simples zera PIS/COFINS; as alíquotas ficam informadas (regime cumulativo).
      perc_pis_padrao: 0.65,
      perc_cofins_padrao: 3,
    },
    // 04/12/2026 (pedido do dono: "emissores que podem ser N na fazenda"): o segundo produtor da Santa Rita, com
    // inscrição própria. Só recebe documentos (não emite nota); a DFe Recebidas filtra por ele.
    {
      ...EMPTY_EXTRAS,
      email: 'pedro.lima@cerne-demo.test',
      phone: '(63) 99900-0003',
      zip_code: '77500-000',
      street: 'Rodovia TO-050, km 12',
      street_number: 'S/N',
      district: 'Zona Rural',
      cnae: '0151-2/01',
      uuid: issuerUuid(3),
      name: 'Pedro Ferreira Lima',
      trade_name: 'Pedro Lima Pecuária',
      document: '715.264.390-34',
      uf: 'TO',
      city: 'Porto Nacional',
      issues_invoice: false,
      regime: 'normal',
      environment: 'producao',
      certificate: { name: 'Certificado A1 — Pedro Ferreira Lima', valid_until: '2027-05-31' },
      test_invoice: null,
      series: [],
      state_registrations: ['290000034'],
      farm_uuids: [DEMO_FARMS.SANTA_RITA.uuid],
      accountant_uuid: 'demo-accountant-001',
      capture_time: '06:30',
      icms_relief: false,
      is_enabled: true,
      draft_invoices: 0,
      // Não emite nota: sem alíquota padrão de PIS/COFINS.
      perc_pis_padrao: null,
      perc_cofins_padrao: null,
    },
  ];
}

let issuers: StoredIssuer[] = initial();
let counter = issuers.length;
let seeded = false;

// ---- 29/12/2026: condição IBS/CBS e emissor padrão por fazenda ----------------------------------------------------

const initialConditions = (): Map<string, IbsCbsConditionRow[]> =>
  new Map([
    [
      issuerUuid(2),
      [
        {
          condition: 'simples',
          basis: 'simples_national',
          valid_from: `${todayYmd().slice(0, 4)}-01-01`,
          event_date: null,
          reason: 'Optante do Simples Nacional, conforme o contador.',
        },
      ],
    ],
  ]);
let conditions = initialConditions();

/** Datas das notas autorizadas em produção (o aviso de quem muda a condição para uma data passada). */
const initialAuthorized = (): Map<string, string[]> => {
  const year = todayYmd().slice(0, 4);
  return new Map([[issuerUuid(1), ['10-20', '11-05', '11-18', '12-02'].map((day) => `${year}-${day}`)]]);
};
let authorized = initialAuthorized();

/** O emissor padrão: da fazenda (para todos) e o meu nesta fazenda. Fazenda → emissor. */
const initialFarmDefaults = () => ({
  farm: new Map([
    [DEMO_FARMS.SANTA_RITA.uuid, issuerUuid(1)],
    [DEMO_FARMS.BOA_VISTA.uuid, issuerUuid(2)],
  ]),
  me: new Map([[DEMO_FARMS.SANTA_RITA.uuid, issuerUuid(1)]]),
});
let farmDefaults = initialFarmDefaults();

const clone = ({ tenant: _tenant, ...issuer }: StoredIssuer): IssuerDetailView => ({
  ...issuer,
  certificate: issuer.certificate ? { ...issuer.certificate } : null,
  test_invoice: issuer.test_invoice ? { ...issuer.test_invoice } : null,
  series: issuer.series.map((s) => ({ ...s })),
  state_registrations: [...issuer.state_registrations],
  farm_uuids: [...issuer.farm_uuids],
});

const find = (uuid: string) => issuers.find((i) => i.uuid === uuid);
/** Onda F9: os emissores do contratante de quem entra. */
const visible = () => issuers.filter(inCurrentDemoTenant);
const label = (issuer: IssuerDetailView) => issuer.trade_name || issuer.name;

const names = (uuids: readonly string[], refs: readonly IssuerRef[]) =>
  uuids.map((uuid) => refs.find((r) => r.uuid === uuid)?.name ?? uuid).join(', ') || null;

const seriesText = (list: readonly IssuerSeriesView[]) =>
  list
    .map((s) => {
      const flags = [s.is_default ? PT.detail.fields.isDefault.toLowerCase() : null, s.is_active ? null : PT.status.inactive.toLowerCase()]
        .filter(Boolean)
        .join(', ');
      return `${PT.list.series.replace('{number}', String(s.number))}${flags ? ` (${flags})` : ''}: ${s.last_number}`;
    })
    .join('; ') || null;

/** Alíquota legível no histórico ("1,65%"); vazia = `null`. */
const rateText = (rate: number | null | undefined) =>
  rate === null || rate === undefined ? null : `${rate.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

/** Alíquota (%) do corpo: número de 0 a 100; vazio ou inválido = `null`. */
const rateFrom = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : null;
};

const numberText = (value: number | null) => (value === null ? null : String(value));

const dateBr = (ymd: string) => ymd.split('-').reverse().join('/');

/** Os valores do histórico chegam legíveis (nomes e rótulos), como nos outros cadastros do protótipo. */
function readable(issuer: IssuerEditable): Record<string, ChangeValue> {
  return {
    name: issuer.name,
    trade_name: issuer.trade_name || null,
    document: issuer.document,
    issues_invoice: issuer.issues_invoice ? PT.detail.yes : PT.detail.no,
    regime: issuer.regime ? PT.regime[issuer.regime] : null,
    series: seriesText(issuer.series),
    state_registrations: issuer.state_registrations.join(', ') || null,
    farms: names(issuer.farm_uuids, FARMS),
    accountant: accountants.find((a) => a.uuid === issuer.accountant_uuid)?.name ?? null,
    capture_time: issuer.capture_time,
    icms_relief: issuer.icms_relief ? PT.detail.yes : PT.detail.no,
    perc_pis_padrao: rateText(issuer.perc_pis_padrao),
    perc_cofins_padrao: rateText(issuer.perc_cofins_padrao),
    is_enabled: issuer.is_enabled ? PT.status.active : PT.status.inactive,
    email: issuer.email || null,
    phone: issuer.phone || null,
    address: [issuer.street, issuer.street_number, issuer.district, issuer.zip_code].filter(Boolean).join(', ') || null,
    city: [issuer.city, issuer.uf].filter(Boolean).join(' — ') || null,
    cnae: issuer.cnae || null,
    sped_profile: issuer.sped_profile ? PT.detail.spedProfiles[issuer.sped_profile] : null,
    aut_xml: issuer.aut_xml || null,
    sells_to_final_consumer: issuer.sells_to_final_consumer ? PT.detail.yes : PT.detail.no,
    tax_burden_source: issuer.tax_burden_source ? PT.detail.taxBurdenSources[issuer.tax_burden_source] : null,
    cte_series: numberText(issuer.cte_series),
    cte_last_number: numberText(issuer.cte_last_number),
    mdfe_series: numberText(issuer.mdfe_series),
    mdfe_last_number: numberText(issuer.mdfe_last_number),
  };
}

const HISTORY_FIELDS = Object.keys(PT.historyFields);

function seedHistory() {
  if (seeded) return;
  seeded = true;
  seedDemoChanges([
    {
      area: 'issuer',
      record_uuid: issuerUuid(1),
      record_label: 'Fazenda Santa Rita',
      changes: [{ field: 'environment', before: PT.environment.homologacao, after: PT.environment.producao }],
      author: DEMO_CHANGE_AUTHOR,
      at: '2026-10-15T11:20:00.000Z',
      effective_from: '2026-10-15',
      reason: 'Nota de teste autorizada e conferida com o contador.',
    },
    {
      area: 'issuer',
      record_uuid: issuerUuid(1),
      record_label: 'Fazenda Santa Rita',
      changes: [{ field: 'icms_relief', before: PT.detail.no, after: PT.detail.yes }],
      author: DEMO_CHANGE_AUTHOR,
      at: '2026-11-18T14:05:00.000Z',
      effective_from: '2026-11-18',
      reason: 'Venda de insumo com isenção: o comprador pediu o ICMS desonerado na nota.',
    },
  ]);
}

function activationInput(issuer: IssuerDetailView): IssuerActivationInput {
  return {
    issues_invoice: issuer.issues_invoice,
    environment: issuer.environment,
    certificate_valid_until: issuer.certificate?.valid_until ?? null,
    has_test_invoice: !!issuer.test_invoice,
    series: issuer.series,
  };
}

function toRow(issuer: IssuerDetailView): IssuerRow {
  return {
    uuid: issuer.uuid,
    name: issuer.name,
    trade_name: issuer.trade_name,
    document: issuer.document,
    uf: issuer.uf,
    regime: issuer.regime,
    environment: issuer.environment,
    issues_invoice: issuer.issues_invoice,
    certificate_valid_until: issuer.certificate?.valid_until ?? null,
    default_series: issuer.series.find((s) => s.is_active && s.is_default)?.number ?? null,
    is_enabled: issuer.is_enabled,
  };
}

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

const MISSING = { status: 404, body: null };
const refuse = (message: string, errors: Record<string, string[]> | null = null) => ({ status: 422, body: null, asError: true, message, errors });

const strings = (value: unknown) => (Array.isArray(value) ? value.map((v) => String(v ?? '').trim()) : []);

/** O que a tela mandou, só com as chaves editáveis. */
function readEditable(raw: unknown, current: IssuerDetailView): IssuerEditable {
  const body = (raw ?? {}) as Record<string, any>;
  const regime: IssuerRegime | null = body.regime === 'simples' || body.regime === 'normal' ? body.regime : null;
  const list: IssuerSeriesView[] = Array.isArray(body.series)
    ? body.series.map((s: Record<string, any>) => {
        const number = Number(s.number);
        const previous = current.series.find((p) => p.number === number);
        const started = previous?.production_last !== undefined && previous.production_last !== null;
        return {
          number,
          last_number: Number(s.last_number),
          is_default: s.is_default === true,
          is_active: s.is_active !== false,
          in_use: previous?.in_use ?? false,
          // Em produção, o último número da série é o último usado em produção.
          ...(started ? { production_last: current.environment === 'producao' ? Number(s.last_number) : previous.production_last } : {}),
        };
      })
    : current.series;
  const text = (key: keyof IssuerExtras | 'city' | 'uf') => String((key in body ? body[key] : current[key]) ?? '').trim();
  const optionalNumber = (key: 'cte_series' | 'cte_last_number' | 'mdfe_series' | 'mdfe_last_number') => {
    const value = key in body ? body[key] : current[key];
    return value === null || value === undefined || value === '' ? null : Number(value);
  };
  const profile = text('sped_profile');
  const finalConsumer = 'sells_to_final_consumer' in body ? body.sells_to_final_consumer === true : current.sells_to_final_consumer;
  const source = text('tax_burden_source');
  return {
    email: text('email'),
    phone: text('phone'),
    zip_code: text('zip_code'),
    street: text('street'),
    street_number: text('street_number'),
    district: text('district'),
    city: text('city') || null,
    uf: text('uf') || null,
    cnae: text('cnae'),
    sped_profile: profile === 'A' || profile === 'B' || profile === 'C' ? profile : null,
    aut_xml: text('aut_xml'),
    sells_to_final_consumer: finalConsumer,
    tax_burden_source: finalConsumer && (source === 'ibpt' || source === 'own') ? source : null,
    cte_series: optionalNumber('cte_series'),
    cte_last_number: optionalNumber('cte_last_number'),
    mdfe_series: optionalNumber('mdfe_series'),
    mdfe_last_number: optionalNumber('mdfe_last_number'),
    name: String(body.name ?? '').trim(),
    trade_name: String(body.trade_name ?? '').trim(),
    document: String(body.document ?? '').trim(),
    issues_invoice: body.issues_invoice === true,
    regime,
    series: list,
    state_registrations: strings(body.state_registrations).filter((n) => n !== ''),
    farm_uuids: strings(body.farm_uuids).filter((uuid) => FARMS.some((f) => f.uuid === uuid)),
    accountant_uuid: visibleAccountants().some((a) => a.uuid === body.accountant_uuid) ? String(body.accountant_uuid) : null,
    capture_time: String(body.capture_time ?? '').trim(),
    icms_relief: body.icms_relief === true,
    is_enabled: body.is_enabled !== false,
    // 21/12/2026: só com "Emite nota?" = Sim; o que não vier fica como estava.
    perc_pis_padrao: body.issues_invoice !== true ? null : 'perc_pis_padrao' in body ? rateFrom(body.perc_pis_padrao) : current.perc_pis_padrao,
    perc_cofins_padrao:
      body.issues_invoice !== true ? null : 'perc_cofins_padrao' in body ? rateFrom(body.perc_cofins_padrao) : current.perc_cofins_padrao,
  };
}

/** Por que o emissor não serve de padrão nesta fazenda; `null` = serve. */
function defaultReason(issuer: IssuerDetailView, farmUuid: string): FarmIssuerDefaultReason | null {
  if (!issuer.is_enabled) return 'disabled';
  if (!issuer.issues_invoice) return 'not_nfe';
  if (!issuer.series.some((s) => s.is_active)) return 'no_series';
  return issuer.farm_uuids.includes(farmUuid) ? null : 'not_linked';
}

function defaultItem(uuid: string | undefined, farmUuid: string): FarmIssuerDefaultItem | null {
  const issuer = uuid ? visible().find((i) => i.uuid === uuid) : undefined;
  if (!issuer) return null;
  const reason = defaultReason(issuer, farmUuid);
  return { issuer: { uuid: issuer.uuid, name: issuer.name }, eligible: !reason, reason };
}

const farmDefaultsOf = (farmUuid: string): FarmIssuerDefaults => ({
  farm: defaultItem(farmDefaults.farm.get(farmUuid), farmUuid),
  mine: defaultItem(farmDefaults.me.get(farmUuid), farmUuid),
  options: visible()
    .filter((i) => !defaultReason(i, farmUuid))
    .map((i) => ({ uuid: i.uuid, name: i.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
});

/**
 * 29/12/2026: o emissor padrão de uma fazenda (o meu nela, depois o da fazenda, depois o primeiro que serve); `null`
 * quando a fazenda não tem emissor de NF-e.
 */
export function demoFarmDefaultIssuerUuid(farmUuid: string | null | undefined): string | null {
  if (!farmUuid) return null;
  const { mine, farm, options } = farmDefaultsOf(farmUuid);
  return (mine?.eligible ? mine : farm?.eligible ? farm : null)?.issuer.uuid ?? options[0]?.uuid ?? null;
}

/** Sem fazenda na conversa: o meu padrão em qualquer fazenda; sem ele, o primeiro emissor que emite nota. */
function defaultIssuer(): IssuerDetailView | undefined {
  const mine = [...farmDefaults.me.entries()]
    .map(([farmUuid, uuid]) => visible().find((i) => i.uuid === uuid && !defaultReason(i, farmUuid)))
    .find(Boolean);
  return mine ?? visible().find((i) => i.is_enabled && i.issues_invoice);
}

function ibsCbsStateOf(uuid: string, since: string | null): IssuerIbsCbsState {
  const today = todayYmd();
  const rows = conditions.get(uuid) ?? [];
  const row = conditionOn(rows, today);
  const from = since ?? row?.valid_from ?? today;
  return {
    current: { source: row ? 'issuer' : 'default', condition: row?.condition ?? 'regular', row: row ? { ...row } : null },
    scheduled: nextConditionAfter(rows, today),
    timeline: [...rows].sort((a, b) => b.valid_from.localeCompare(a.valid_from)),
    requires_declaration: requiresDeclaration(rows, today),
    authorized_invoices_since: (authorized.get(uuid) ?? []).filter((date) => date >= from).length,
    mandatory: today >= IBS_CBS_START,
  };
}

/** Onda F5 (03/12/2026): emissor ativo que emite nota, para a Operação, as mensagens e as exceções. */
export interface DemoFiscalIssuer {
  uuid: string;
  name: string;
  uf: string;
  regime: IssuerRegime;
  draft_invoices: number;
  /** 21/12/2026: alíquotas padrão de PIS/COFINS (%) do emissor (`null` = não informada). */
  perc_pis_padrao: number | null;
  perc_cofins_padrao: number | null;
}

/** O emissor que recebe documentos (o destinatário na DFe Recebidas): razão social, documento e a primeira IE. */
export interface DemoReceivingIssuer {
  uuid: string;
  name: string;
  document: string;
  ie: string | null;
}

const receivingOf = (i: IssuerDetailView): DemoReceivingIssuer => ({
  uuid: i.uuid,
  name: i.name,
  document: i.document,
  ie: i.state_registrations[0] ?? null,
});

/** 04/12/2026: os emissores ativos do contratante de quem entra, em ordem de nome (filtro da DFe Recebidas). */
export function demoReceivingIssuers(): DemoReceivingIssuer[] {
  return visible()
    .filter((i) => i.is_enabled)
    .map(receivingOf)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** O emissor `n` da semente (1 Joaquim/Santa Rita, 2 Boa Vista Grãos, 3 Pedro/Santa Rita), para os documentos recebidos. */
export function demoSeedReceivingIssuer(n: number): DemoReceivingIssuer | null {
  const found = find(issuerUuid(n));
  return found ? receivingOf(found) : null;
}

/** O emissor cujo CPF ou CNPJ é o do destinatário do XML enviado (só dígitos), entre os do contratante. */
export function demoReceivingIssuerByDocument(digits: string): DemoReceivingIssuer | null {
  const found = visible().find((i) => i.is_enabled && i.document.replace(/\D/g, '') === digits);
  return found ? receivingOf(found) : null;
}

/** Onda F5: os emissores ativos que emitem nota (com UF e regime), em ordem de nome. */
export function demoFiscalIssuers(): DemoFiscalIssuer[] {
  return visible()
    .filter((i) => i.is_enabled && i.issues_invoice && i.uf && i.regime)
    .map((i) => ({
      uuid: i.uuid,
      name: label(i),
      uf: i.uf as string,
      regime: i.regime as IssuerRegime,
      draft_invoices: i.draft_invoices,
      perc_pis_padrao: i.perc_pis_padrao ?? null,
      perc_cofins_padrao: i.perc_cofins_padrao ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/**
 * Onda F5: as UFs de emissão do cliente, com o regime (a aba "Regras por UF" da Operação lista só estas; D-16,
 * Q-04). Uma UF com emissores dos dois regimes fica com o do primeiro em ordem de nome.
 */
export function demoIssuerUfs(): { uf: string; regime: IssuerRegime }[] {
  const seen = new Map<string, IssuerRegime>();
  for (const issuer of demoFiscalIssuers()) if (!seen.has(issuer.uf)) seen.set(issuer.uf, issuer.regime);
  return [...seen.entries()].map(([uf, regime]) => ({ uf, regime })).sort((a, b) => a.uf.localeCompare(b.uf));
}

/**
 * Onda F6 (03/12/2026): o emissor da NF-e, inteiro (série padrão, inscrição, ambiente, certificado e fazenda), para
 * o simulador de notas (`nfeDemo.ts`). Cópia: quem lê não muda o emissor.
 */
export interface DemoNfeIssuer {
  uuid: string;
  /** Nome no documento (razão social ou nome do produtor). */
  legal_name: string;
  /** Nome de exibição (fantasia, quando houver). */
  name: string;
  document: string;
  uf: string | null;
  city: string | null;
  regime: IssuerRegime | null;
  environment: IssuerDetailView['environment'];
  certificate_valid_until: string | null;
  state_registration: string | null;
  series: IssuerSeriesView[];
  default_series: { number: number; last_number: number } | null;
  farm_uuid: string | null;
  icms_relief: boolean;
  has_test_invoice: boolean;
  issues_invoice: boolean;
  is_enabled: boolean;
}

function nfeIssuerOf(issuer: IssuerDetailView): DemoNfeIssuer {
  const main = issuer.series.find((s) => s.is_active && s.is_default) ?? null;
  return {
    uuid: issuer.uuid,
    legal_name: issuer.name,
    name: label(issuer),
    document: issuer.document,
    uf: issuer.uf,
    city: issuer.city,
    regime: issuer.regime,
    environment: issuer.environment,
    certificate_valid_until: issuer.certificate?.valid_until ?? null,
    state_registration: issuer.state_registrations[0] ?? null,
    series: issuer.series.map((s) => ({ ...s })),
    default_series: main ? { number: main.number, last_number: main.last_number } : null,
    farm_uuid: issuer.farm_uuids[0] ?? null,
    icms_relief: issuer.icms_relief,
    has_test_invoice: !!issuer.test_invoice,
    issues_invoice: issuer.issues_invoice,
    is_enabled: issuer.is_enabled,
  };
}

/** Onda F6: um emissor para a nota; `null` quando não existe. */
export function demoNfeIssuer(uuid: string | null | undefined): DemoNfeIssuer | null {
  const issuer = uuid ? find(uuid) : undefined;
  return issuer ? nfeIssuerOf(issuer) : null;
}

/** Onda F6: os emissores ativos que emitem nota, em ordem de nome (a troca de emissor da nota lista estes). */
export function demoNfeIssuers(): DemoNfeIssuer[] {
  return visible()
    .filter((i) => i.is_enabled && i.issues_invoice)
    .map(nfeIssuerOf)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** Onda F6: o emissor padrão de quem emite (o mesmo de `/prototype/issuers/default`). */
export function demoDefaultNfeIssuerUuid(): string | null {
  return defaultIssuer()?.uuid ?? null;
}

/**
 * Onda F6: reserva o próximo número da série (o último usado + 1) e marca a série como usada. `null` quando o
 * emissor ou a série não existe ou a série está desativada.
 */
export function demoTakeNextNfeNumber(uuid: string, seriesNumber: number): number | null {
  const issuer = find(uuid);
  const target = issuer?.series.find((s) => s.number === seriesNumber && s.is_active);
  if (!issuer || !target) return null;
  target.last_number += 1;
  target.in_use = true;
  if (issuer.environment === 'producao') {
    target.production_last = target.last_number;
    authorized.set(uuid, [...(authorized.get(uuid) ?? []), todayYmd()]);
  }
  return target.last_number;
}

/** Onda F6: guarda a nota de teste do emissor em homologação (a primeira autorizada); libera a ativação da produção. */
export function demoMarkNfeTestInvoice(uuid: string, number: number, authorizedAt: string): void {
  const issuer = find(uuid);
  if (!issuer || issuer.environment !== 'homologacao' || issuer.test_invoice) return;
  issuer.test_invoice = { number, authorized_at: authorizedAt.slice(0, 10) };
}

/**
 * Onda F6: depois de inutilizar uma faixa acima do último número usado, a série pula a faixa (a próxima nota sai
 * com o número seguinte ao fim dela).
 */
export function demoSkipNfeNumbers(uuid: string, seriesNumber: number, end: number): void {
  const issuer = find(uuid);
  const target = issuer?.series.find((s) => s.number === seriesNumber);
  if (target && end > target.last_number) {
    target.last_number = end;
    target.in_use = true;
    if (issuer?.environment === 'producao') target.production_last = end;
  }
}

/** Onda F6: as notas em digitação do emissor acompanham as da nota (impacto, C-03). */
export function demoSetNfeDraftCount(uuid: string, count: number): void {
  const issuer = find(uuid);
  if (issuer) issuer.draft_invoices = Math.max(0, count);
}

/** Volta ao começo (testes). */
export function resetIssuersDemo(): void {
  issuers = initial();
  counter = issuers.length;
  accountants = initialAccountants();
  conditions = initialConditions();
  authorized = initialAuthorized();
  farmDefaults = initialFarmDefaults();
}

// ---- Onda F9 (03/12/2026): assistente de implantação fiscal (`fiscalSetupDemo.ts`) ------------------------------

/** O emissor inteiro (cópia), de qualquer contratante; `null` quando não existe. */
export function demoIssuerDetail(uuid: string | null | undefined): IssuerDetailView | null {
  const issuer = uuid ? find(uuid) : undefined;
  return issuer ? clone(issuer) : null;
}

/** Os emissores do contratante de quem entra (cópias), em ordem de nome. */
export function demoVisibleIssuers(): IssuerDetailView[] {
  return visible()
    .map(clone)
    .sort((a, b) => label(a).localeCompare(label(b), 'pt-BR'));
}

/** O emissor é do contratante de quem entra. */
export const demoIssuerVisible = (uuid: string | null | undefined): boolean => !!uuid && visible().some((i) => i.uuid === uuid);

/** Os contadores do contratante de quem entra. */
export const demoIssuerAccountants = (): IssuerAccountant[] => visibleAccountants();

/**
 * O passo 1 do assistente: quem emite, "Vai emitir nota fiscal pelo Cerne?", regime, UF, município, inscrição estadual e,
 * desde 29/12/2026, endereço, contato e alíquotas de PIS e COFINS (o que não vier fica como estava).
 */
export interface DemoSetupIssuerInput {
  street?: string;
  street_number?: string;
  district?: string;
  zip_code?: string;
  phone?: string;
  email?: string;
  perc_pis_padrao?: number | null;
  perc_cofins_padrao?: number | null;
  name: string;
  trade_name: string;
  document: string;
  issues_invoice: boolean;
  regime: IssuerRegime | null;
  uf: string | null;
  city: string | null;
  /** A fazenda do emissor (07/12/2026): vira a fazenda vinculada e a padrão de emissão. */
  farm_uuid?: string | null;
  state_registration: string;
}

/**
 * Cria (nasce em homologação, sem certificado, série 1 como padrão, marcado com o contratante) ou atualiza o emissor
 * do assistente. Quem confere é o simulador do assistente, com a regra pura do passo 1.
 */
export function demoSaveSetupIssuer(uuid: string | null, input: DemoSetupIssuerInput): IssuerDetailView {
  const current = uuid ? find(uuid) : undefined;
  const registrations = input.issues_invoice && input.state_registration.trim() ? [input.state_registration.trim()] : [];
  const contact = {
    street: input.street?.trim() ?? current?.street ?? '',
    street_number: input.street_number?.trim() ?? current?.street_number ?? '',
    district: input.district?.trim() ?? current?.district ?? '',
    zip_code: input.zip_code?.trim() ?? current?.zip_code ?? '',
    phone: input.phone?.trim() ?? current?.phone ?? '',
    email: input.email?.trim() ?? current?.email ?? '',
    perc_pis_padrao: input.perc_pis_padrao !== undefined ? input.perc_pis_padrao : (current?.perc_pis_padrao ?? null),
    perc_cofins_padrao: input.perc_cofins_padrao !== undefined ? input.perc_cofins_padrao : (current?.perc_cofins_padrao ?? null),
  };
  if (current) {
    Object.assign(current, contact);
    current.name = input.name.trim();
    current.trade_name = input.trade_name.trim();
    current.document = input.document.trim();
    current.issues_invoice = input.issues_invoice;
    if (input.issues_invoice) {
      current.regime = input.regime;
      current.state_registrations = registrations;
      if (!current.series.length) current.series = [series(1, 0, { is_default: true, in_use: false })];
      if (input.farm_uuid && !current.farm_uuids.includes(input.farm_uuid)) current.farm_uuids = [input.farm_uuid, ...current.farm_uuids];
    }
    current.uf = input.uf;
    current.city = input.city;
    return clone(current);
  }
  counter += 1;
  const created: StoredIssuer = {
    ...EMPTY_EXTRAS,
    ...contact,
    uuid: issuerUuid(counter + 100),
    name: input.name.trim(),
    trade_name: input.trade_name.trim(),
    document: input.document.trim(),
    uf: input.uf,
    city: input.city,
    issues_invoice: input.issues_invoice,
    regime: input.issues_invoice ? input.regime : null,
    environment: 'homologacao',
    certificate: null,
    test_invoice: null,
    series: input.issues_invoice ? [series(1, 0, { is_default: true, in_use: false })] : [],
    state_registrations: registrations,
    farm_uuids: input.issues_invoice && input.farm_uuid ? [input.farm_uuid] : [],
    accountant_uuid: null,
    capture_time: '06:00',
    icms_relief: false,
    is_enabled: true,
    draft_invoices: 0,
    ...demoTenantTag(),
  };
  issuers = [...issuers, created];
  return clone(created);
}

/** O passo 2: o certificado verificado (nome e validade) e a série padrão com o último número usado. */
export function demoSetSetupCertificate(
  uuid: string,
  certificate: { name: string; valid_until: string },
  main: { number: number; last_number: number }
): IssuerDetailView | null {
  const issuer = find(uuid);
  if (!issuer) return null;
  issuer.certificate = { ...certificate };
  const previous = issuer.series.find((s) => s.number === main.number);
  const others = issuer.series.filter((s) => s.number !== main.number).map((s) => ({ ...s, is_default: false }));
  issuer.series = [
    {
      number: main.number,
      last_number: main.last_number,
      is_default: true,
      is_active: true,
      in_use: previous?.in_use ?? main.last_number > 0,
      ...(previous?.production_last === undefined ? {} : { production_last: previous.production_last }),
    },
    ...others,
  ].sort((a, b) => a.number - b.number);
  return clone(issuer);
}

/** O passo 5: o contador do emissor (`null` = depois). */
export function demoSetIssuerAccountant(uuid: string, accountantUuid: string | null): void {
  const issuer = find(uuid);
  if (issuer) issuer.accountant_uuid = accountantUuid;
}

/** O contador convidado (nome e e-mail); o mesmo e-mail no mesmo contratante não repete. */
export function demoInviteAccountant(input: { name: string; email: string }): IssuerAccountant {
  const email = input.email.trim().toLowerCase();
  const existing = accountants.filter(inCurrentDemoTenant).find((a) => a.email.toLowerCase() === email);
  if (existing) return { uuid: existing.uuid, name: existing.name, email: existing.email };
  const created: StoredAccountant = {
    uuid: `demo-accountant-${String(accountants.length + 1).padStart(3, '0')}`,
    name: input.name.trim(),
    email,
    ...demoTenantTag(),
  };
  accountants = [...accountants, created];
  return { uuid: created.uuid, name: created.name, email: created.email };
}

export const issuersDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/issuers$/,
    handler: ({ params }) => {
      seedHistory();
      const search = norm(params.search);
      const view = params.view as string | undefined;
      const today = todayYmd();
      const rows = visible()
        .filter((issuer) => !search || norm(`${issuer.name} ${issuer.trade_name} ${issuer.document}`).includes(search))
        .filter((issuer) => {
          if (view === 'homologation') return issuer.issues_invoice && issuer.environment === 'homologacao';
          if (view === 'attention') return issuer.issues_invoice && certificateStatus(issuer.certificate?.valid_until, today).status !== 'valid';
          return true;
        })
        .map(toRow)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      const perPage = Number(params.per_page) || 25;
      const page = Number(params.page) || 1;
      return {
        body: rows.slice((page - 1) * perPage, page * perPage),
        meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/issuers\/options$/,
    handler: () => ({ body: { farms: FARMS, accountants: visibleAccountants() } }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/issuers\/default$/,
    handler: () => {
      const chosen = defaultIssuer();
      return { body: chosen ? { uuid: chosen.uuid } : null };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/issuers\/([0-9a-f-]{36})$/,
    handler: ({ match }) => {
      seedHistory();
      const issuer = find(match[1]);
      return issuer ? { body: clone(issuer) } : MISSING;
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/issuers\/([0-9a-f-]{36})$/,
    handler: ({ match, body }) => {
      seedHistory();
      const issuer = find(match[1]);
      if (!issuer) return MISSING;
      const input = parseBody(body);
      const next = readEditable(input.issuer, issuer);
      const message = firstIssuerFormMessage(next, issuer.series, FORM_TEXTS);
      if (message) {
        const errors = issuerFormErrors(next, issuer.series, FORM_TEXTS);
        const fields: Record<string, string[]> = {};
        if (errors.name) fields.name = [errors.name];
        if (errors.document) fields.document = [errors.document];
        if (errors.regime) fields.regime = [errors.regime];
        if (errors.capture_time) fields.capture_time = [errors.capture_time];
        Object.entries(errors.fields).forEach(([field, phrase]) => {
          fields[field] = [phrase];
        });
        return refuse(message, fields);
      }
      // Série com nota emitida não sai da lista (ESP-12, regra 8).
      const removedInUse = issuer.series.find((s) => s.in_use && !next.series.some((n) => n.number === s.number));
      if (removedInUse) return refuse(PT.errors.seriesInUse.replace('{number}', String(removedInUse.number)));

      const recorded = recordDemoChange({
        area: 'issuer',
        record_uuid: issuer.uuid,
        record_label: label(issuer),
        before: readable(issuer),
        after: readable(next),
        fields: HISTORY_FIELDS,
        reason: input.reason ?? null,
        effective_from: input.effective_from ?? todayYmd(),
      });
      if ('error' in recorded) return refuse(recorded.error);
      Object.assign(issuer, next);
      return { body: clone(issuer) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/issuers\/([0-9a-f-]{36})\/regime-impact$/,
    handler: ({ match, params }) => {
      const issuer = find(match[1]);
      if (!issuer) return MISSING;
      const changes = params.regime !== issuer.regime;
      return {
        body: {
          operations: changes ? demoOutboundOperations().length : 0,
          products: changes ? demoProductsWithIcmsTaxation() : 0,
          drafts: issuer.draft_invoices,
        },
      };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/issuers\/([0-9a-f-]{36})\/activate-production$/,
    handler: ({ match, body }) => {
      seedHistory();
      const issuer = find(match[1]);
      if (!issuer) return MISSING;
      const blocked = firstProductionBlockerMessage(activationInput(issuer), ACTIVATION_TEXTS);
      if (blocked) return refuse(blocked);
      const input = parseBody(body);
      const reason = String(input.reason ?? '').trim();
      if (!reason) return refuse(REASON_REQUIRED, { reason: [REASON_REQUIRED] });
      // 29/12/2026: a primeira ativação diz com que número a primeira nota em produção sai.
      const main = issuer.series.find((s) => s.is_active && s.is_default) as IssuerSeriesView;
      const asks = asksProductionNumber(main);
      if (asks) {
        const problem = productionNumberProblem(input.production_next_number, productionFloor(main));
        if (problem) {
          const phrase = PT.activation.productionNumber.errors[problem].replace('{floor}', String(productionFloor(main)));
          return refuse(phrase, { production_next_number: [phrase] });
        }
      }
      const next = asks ? Number(input.production_next_number) : null;
      const recorded = recordDemoChange({
        area: 'issuer',
        record_uuid: issuer.uuid,
        record_label: label(issuer),
        before: { environment: PT.environment.homologacao, ...(next ? { production_next_number: null } : {}) },
        after: { environment: PT.environment.producao, ...(next ? { production_next_number: String(next) } : {}) },
        fields: next ? ['environment', 'production_next_number'] : ['environment'],
        reason,
        effective_from: todayYmd(),
      });
      if ('error' in recorded) return refuse(recorded.error);
      issuer.environment = 'producao';
      if (next) main.production_last = next - 1;
      // A numeração de teste não conta: cada série que já começou em produção volta ao último número de produção.
      issuer.series.forEach((s) => {
        if (s.production_last !== null && s.production_last !== undefined) s.last_number = s.production_last;
      });
      return { body: clone(issuer) };
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/issuers\/([0-9a-f-]{36})\/back-to-homologation$/,
    handler: ({ match, body }) => {
      seedHistory();
      const issuer = find(match[1]);
      if (!issuer) return MISSING;
      if (issuer.environment !== 'producao') return { body: clone(issuer) };
      const reason = String(parseBody(body).reason ?? '').trim();
      if (!reason) return refuse(REASON_REQUIRED, { reason: [REASON_REQUIRED] });
      const recorded = recordDemoChange({
        area: 'issuer',
        record_uuid: issuer.uuid,
        record_label: label(issuer),
        before: { environment: PT.environment.producao },
        after: { environment: PT.environment.homologacao },
        fields: ['environment'],
        reason,
        effective_from: todayYmd(),
      });
      if ('error' in recorded) return refuse(recorded.error);
      issuer.environment = 'homologacao';
      // A nota de teste já autorizada continua valendo: voltar à produção é "Ativar produção" de novo, com as
      // mesmas travas (certificado válido e série padrão; premissa PF4-14).
      return { body: clone(issuer) };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/issuers\/([0-9a-f-]{36})\/ibs-cbs-condition$/,
    handler: ({ match, params }) => {
      const issuer = find(match[1]);
      return issuer ? { body: ibsCbsStateOf(issuer.uuid, params.since ? String(params.since) : null) } : MISSING;
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/issuers\/([0-9a-f-]{36})\/ibs-cbs-condition$/,
    handler: ({ match, body }) => {
      seedHistory();
      const issuer = find(match[1]);
      if (!issuer) return MISSING;
      const raw = parseBody(body);
      const input: IbsCbsConditionInput = {
        condition: isIbsCbsCondition(raw.condition) ? raw.condition : null,
        basis: ibsCbsBasisRule(raw.basis)?.basis ?? null,
        event_date: raw.event_date ? String(raw.event_date) : null,
        valid_from: raw.valid_from ? String(raw.valid_from) : null,
        reason: String(raw.reason ?? '').trim(),
      };
      const rows = conditions.get(issuer.uuid) ?? [];
      const today = todayYmd();
      const problems = Object.entries(ibsCbsConditionProblems(input, rows, today)).map(([field, key]) => [field, PT.ibsCbs.errors[key]] as const);
      if (problems.length) return refuse(problems[0][1], Object.fromEntries(problems.map(([field, phrase]) => [field, [phrase]])));
      const from = inputEffectiveFrom(input) as string;
      const condition = input.condition as IbsCbsConditionRow['condition'];
      const before = conditionOn(rows, from);
      const recorded = recordDemoChange({
        area: 'issuer',
        record_uuid: issuer.uuid,
        record_label: label(issuer),
        before: { ibs_cbs_condition: before ? PT.ibsCbs.conditions[before.condition] : null },
        after: { ibs_cbs_condition: PT.ibsCbs.scheduledFrom.replace('{label}', PT.ibsCbs.conditions[condition]).replace('{date}', dateBr(from)) },
        fields: ['ibs_cbs_condition'],
        reason: input.reason,
        effective_from: from < today ? today : from,
      });
      if ('error' in recorded) return refuse(recorded.error);
      const eventBased = ibsCbsBasisRule(input.basis)?.event;
      conditions.set(issuer.uuid, [
        ...rows,
        { condition, basis: input.basis, valid_from: from, event_date: eventBased ? input.event_date : null, reason: input.reason },
      ]);
      return { body: ibsCbsStateOf(issuer.uuid, null) };
    },
  },
  {
    method: 'get',
    pattern: /^\/farms\/([\w-]+)\/issuer-defaults$/,
    handler: ({ match }) => ({ body: farmDefaultsOf(match[1]) }),
  },
  {
    method: 'put',
    pattern: /^\/farms\/([\w-]+)\/issuer-defaults\/(farm|me)$/,
    handler: ({ match, body }) => {
      const [, farmUuid, scope] = match;
      const target = farmDefaults[scope as 'farm' | 'me'];
      const uuid = parseBody(body).issuer_uuid;
      if (!uuid) target.delete(farmUuid);
      else {
        const issuer = visible().find((i) => i.uuid === uuid);
        const reason = issuer ? defaultReason(issuer, farmUuid) : 'not_linked';
        if (reason) return refuse(PT.farmDefaults.reasons[reason], { issuer_uuid: [PT.farmDefaults.reasons[reason]] });
        target.set(farmUuid, String(uuid));
      }
      return { body: farmDefaultsOf(farmUuid) };
    },
  },
  {
    // O cadastro de produção (`/cadastros-base/emissores/novo`) grava aqui, em homologação e sem certificado. Desde a
    // F9, o "Novo" da lista abre o assistente de implantação; esta rota fica para quem abre o cadastro direto.
    method: 'post',
    pattern: /^\/issuers$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      counter += 1;
      const created: StoredIssuer = {
        ...EMPTY_EXTRAS,
        email: String(input.email ?? '').trim(),
        phone: String(input.telefone ?? '').trim(),
        zip_code: String(input.cep ?? '').trim(),
        street: String(input.rua ?? '').trim(),
        street_number: String(input.numero ?? '').trim(),
        district: String(input.bairro ?? '').trim(),
        uuid: issuerUuid(counter + 100),
        name: String(input.razao_social ?? '').trim(),
        trade_name: String(input.nome_fantasia ?? '').trim(),
        document: String(input.cpf_cnpj ?? '').trim(),
        uf: null,
        city: null,
        issues_invoice: input.issues_nfe === true,
        regime: input.regime === 'simples_nacional' ? 'simples' : input.regime === 'normal' ? 'normal' : null,
        environment: 'homologacao',
        certificate: null,
        test_invoice: null,
        series: Array.isArray(input.nfe_series)
          ? input.nfe_series.map((s: Record<string, any>) =>
              series(Number(s.serie), Number(s.ultimo_numero) || 0, { is_default: s.is_default === true, is_active: s.is_active !== false, in_use: false })
            )
          : [],
        state_registrations: strings(input.numbers).filter((n) => n !== ''),
        farm_uuids: strings(input.farm_uuids).filter((uuid) => FARMS.some((f) => f.uuid === uuid)),
        accountant_uuid: null,
        capture_time: '06:00',
        icms_relief: false,
        // 21/12/2026: o cadastro de produção manda `perc_pis_padrao`/`perc_cofins_padrao` (contrato oficial).
        perc_pis_padrao: input.issues_nfe === true ? rateFrom(input.perc_pis_padrao) : null,
        perc_cofins_padrao: input.issues_nfe === true ? rateFrom(input.perc_cofins_padrao) : null,
        is_enabled: input.is_enabled !== false,
        draft_invoices: 0,
        ...demoTenantTag(),
      };
      issuers = [...issuers, created];
      return {
        status: 201,
        body: {
          uuid: created.uuid,
          razao_social: created.name,
          nome_fantasia: created.trade_name,
          cpf_cnpj: created.document,
          issues_nfe: created.issues_invoice,
          is_enabled: created.is_enabled,
        },
      };
    },
  },
];
