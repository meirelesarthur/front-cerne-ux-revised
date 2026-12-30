// -----------------------------------------------------------------------------
// DEV MOCKS — REGRAS FISCAIS (29/12/2026; não portar). O cadastro de Nome e Status do front oficial, no lugar das
// ~~Exceções fiscais~~. Mesmo contrato da API (`services/v2/TaxRules/tax-rule-service.ts`):
//   GET    /tax-rules (search, page, per_page) · GET /tax-rules/options · GET /tax-rules/entity-options (search)
//   GET    /tax-rules/{uuid} · GET /tax-rules/{uuid}/fiscal-defaults
//   POST   /tax-rules · PUT /tax-rules/{uuid} · DELETE /tax-rules/{uuid}
// Recusa a modalidade Pauta (`modality_bc` = 1) e os códigos de tamanho fixo incompletos (CEST 7, cClassTrib 6, CST do
// IS 3), com as frases da tela. Em memória. Nomes fictícios; códigos das listas oficiais (`fiscalCatalogsDemo`).
// "Venda de grãos (pauta antiga)" já tem a Pauta gravada: a ficha mostra o aviso para trocar.
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { languageTaxRules } from '@/constants/languages/languagePtBr/languageTaxRules';

import type { FiscalCodeKind } from '@/utils/fiscalCodeRules';
import { isModalityBcPauta } from '@/utils/modalityBcPauta';

import type { TaxRuleData, TaxRuleOptionsData } from '@/@types/v2/TaxRules';

import { DEMO_FISCAL_CATALOGS } from './fiscalCatalogsDemo';

const form = languageTaxRules.taxRule.form;

const codes = (kind: FiscalCodeKind) =>
  (DEMO_FISCAL_CATALOGS[kind] ?? []).map((entry) => ({ value: entry.code, label: `${entry.code} - ${entry.description}` }));

const OPTIONS: TaxRuleOptionsData = {
  cst_csosn: [...codes('cst_icms'), ...codes('csosn')],
  cst_pis_cofins: codes('cst_pis_cofins'),
  cst_ipi: codes('cst_ipi'),
  cenq_ipi: [{ value: '999', label: '999 - Tributação normal do IPI; outros' }],
  origem: codes('origem'),
  modality_bc: [
    { value: 0, label: '0 - Margem Valor Agregado (%)' },
    { value: 1, label: '1 - Pauta (Valor)' },
    { value: 2, label: '2 - Preço Tabelado Máx. (valor)' },
    { value: 3, label: '3 - Valor da operação' },
  ],
  cst_ibs_cbs: [
    { value: '000', label: '000 - Tributação integral' },
    { value: '200', label: '200 - Alíquota reduzida' },
    { value: '410', label: '410 - Imunidade e não incidência' },
    { value: '515', label: '515 - Diferimento com redução de alíquota' },
  ],
  tp_cred_pres_ibs_zfm: [
    { value: 0, label: '0 - Sem Crédito Presumido' },
    { value: 1, label: '1 - Bens de consumo final (55%)' },
    { value: 2, label: '2 - Bens de capital (75%)' },
    { value: 3, label: '3 - Bens intermediários (90,25%)' },
    { value: 4, label: '4 - Bens de informática e outros definidos em legislação (100%)' },
  ],
};

const BLANK_REFORM = {
  c_class_trib: null,
  cst_ibs_cbs: null,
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
  ad_rem_ibs: null,
  ad_rem_cbs: null,
  tp_cred_pres_ibs_zfm: null,
  ind_doacao: null,
} as const;

function rule(n: number, name: string, over: Partial<TaxRuleData> = {}): TaxRuleData {
  return {
    uuid: `7a1e0000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    name,
    is_enabled: true,
    cfop_saida_interno: '5101',
    cfop_saida_externo: '6101',
    cst_csosn: '51',
    cst_csosn_exp: null,
    cst_pis: '06',
    cst_cofins: '06',
    cst_ipi: '53',
    perc_icms: 0,
    perc_pis: 0,
    perc_cofins: 0,
    perc_ipi: 0,
    percent_reduction: 0,
    mot_des_icms: null,
    perc_dif: null,
    perc_fcp: null,
    origem: '0',
    cest: null,
    modality_bc: 3,
    cenq_ipi: '999',
    cbenef: null,
    ...BLANK_REFORM,
    ...over,
  };
}

let rules: TaxRuleData[] = [
  rule(1, 'Soja em grão — ICMS diferido', { perc_dif: 100, cst_ibs_cbs: '200', c_class_trib: '200038' }),
  rule(2, 'Milho em grão — venda interna', { cst_csosn: '00', perc_icms: 12, cst_pis: '01', cst_cofins: '01', perc_pis: 1.65, perc_cofins: 7.6 }),
  rule(3, 'Insumos agrícolas — revenda', { cfop_saida_interno: '5102', cfop_saida_externo: '6102', cst_csosn: '20', perc_icms: 12, percent_reduction: 30 }),
  rule(4, 'Venda de grãos (pauta antiga)', { cst_csosn: '00', perc_icms: 12, modality_bc: 1 }),
  rule(5, 'Venda pelo Simples Nacional', { cst_csosn: '102', cst_pis: '49', cst_cofins: '49' }),
  rule(6, 'Ração animal — isenta', { cst_csosn: '40', is_enabled: false }),
];
let sequence = rules.length;

const parseBody = (body: unknown): Partial<TaxRuleData> => {
  if (typeof body !== 'string') return (body as Partial<TaxRuleData>) ?? {};
  try {
    return JSON.parse(body) as Partial<TaxRuleData>;
  } catch {
    return {};
  }
};

const notFound: MockResult = { status: 404, asError: true, message: 'Regra Fiscal não encontrada.' };

function refusal(input: Partial<TaxRuleData>): MockResult | null {
  const errors: Record<string, string[]> = {};
  const exact = (key: 'cest' | 'c_class_trib' | 'cst_is', length: number, message: string) => {
    const value = input[key];
    if (value && !(String(value).length === length && /^\d+$/.test(String(value)))) errors[key] = [message];
  };
  if (!String(input.name ?? '').trim()) errors.name = [form.validation.nameRequired];
  if (isModalityBcPauta(input.modality_bc)) errors.modality_bc = [form.fields.modalityBcPautaDisabled];
  exact('cest', 7, form.validation.cestDigits);
  exact('c_class_trib', 6, form.validation.cClassTribDigits);
  exact('cst_is', 3, form.validation.cstIsDigits);
  const [first] = Object.values(errors);
  return first ? { status: 422, asError: true, message: first[0], errors } : null;
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const search = (value: unknown) => {
  const term = plain(String(value ?? '').trim());
  return rules.filter((item) => !term || plain(item.name).includes(term));
};

export const taxRulesDemoRoutes: MockRoute[] = [
  { method: 'get', pattern: /^\/tax-rules\/options$/, handler: () => ({ body: OPTIONS }) },
  {
    method: 'get',
    pattern: /^\/tax-rules\/entity-options$/,
    handler: ({ params }) => ({ body: search(params.search).filter((item) => item.is_enabled).map((item) => ({ uuid: item.uuid, label: item.name })) }),
  },
  {
    method: 'get',
    pattern: /^\/tax-rules$/,
    handler: ({ params }) => {
      const found = search(params.search);
      const perPage = Number(params.per_page) || 10;
      const page = Number(params.page) || 1;
      const from = (page - 1) * perPage;
      const slice = found.slice(from, from + perPage);
      return {
        body: slice.map(({ uuid, name, is_enabled }) => ({ uuid, name, is_enabled })),
        meta: {
          current_page: page,
          last_page: Math.max(1, Math.ceil(found.length / perPage)),
          per_page: perPage,
          total: found.length,
          from: slice.length ? from + 1 : null,
          to: slice.length ? from + slice.length : null,
        },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/tax-rules\/([^/]+)(\/fiscal-defaults)?$/,
    handler: ({ match }) => {
      const found = rules.find((item) => item.uuid === match[1]);
      return found ? { body: { ...found } } : notFound;
    },
  },
  {
    method: 'post',
    pattern: /^\/tax-rules$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const refused = refusal(input);
      if (refused) return refused;
      sequence += 1;
      const created: TaxRuleData = { ...rule(sequence, ''), ...input };
      rules = [...rules, created];
      return { status: 201, body: { ...created } };
    },
  },
  {
    method: 'put',
    pattern: /^\/tax-rules\/([^/]+)$/,
    handler: ({ match, body }) => {
      const current = rules.find((item) => item.uuid === match[1]);
      if (!current) return notFound;
      const input = parseBody(body);
      const refused = refusal(input);
      if (refused) return refused;
      const saved: TaxRuleData = { ...current, ...input, uuid: current.uuid };
      rules = rules.map((item) => (item.uuid === saved.uuid ? saved : item));
      return { body: { ...saved } };
    },
  },
  {
    method: 'delete',
    pattern: /^\/tax-rules\/([^/]+)$/,
    handler: ({ match }) => {
      if (!rules.some((item) => item.uuid === match[1])) return notFound;
      rules = rules.filter((item) => item.uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];
