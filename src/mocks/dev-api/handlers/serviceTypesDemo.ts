// -----------------------------------------------------------------------------
// DEV MOCKS — Tipos de serviço e Serviços de DEMONSTRAÇÃO (protótipo, 27/11/2026, revisto em 02/12/2026;
// não portar).
//
// Contrato no formato da API oficial (esteira 115 de 25-26/11/2026): `ServiceTypeResource` (id, uuid, name,
// description, is_enabled, order, grouper_id, grouper_uuid, grouper_name) e `ServiceResource` (uuid, name,
// description, is_enabled, vl_hectare, type, type_label, service_type_uuid, service_type, created_at,
// updated_at), com as regras dela:
//   - um Tipo de serviço por Serviço (`service_type_uuid` obrigatório); um Tipo tem N Serviços;
//   - Tipo com Serviço ligado não é excluído (422, `DeleteServiceTypeAction`);
//   - Serviço já usado em lançamentos não troca de Tipo (422 no campo, `AssertServiceTypeChangeAllowedAction`);
//   - Serviço: Nome até 50 e único, Descrição até 50, Valor/Hectare >= 0.
// MAIS os campos do protótipo, que a API ainda não tem (proposta, decisão do dono de 02/12/2026): os
// parâmetros do Apontamento e o "Gera execução" no Tipo de serviço, e `services_count` na lista de tipos.
// O "Uso" saiu (02/12/2026). 07/12/2026 (D5): "Exige validação" (`requires_validation`) ligado em Pulverização,
// Tratos Culturais, Colheita Mecanizada e Identificação Animal; entra no `typeView` e no POST/PUT pelas chaves de
// `DEFAULT_SERVICE_TYPE_PARAMS`, como os outros parâmetros.
// Decisão do dono de 02/12/2026 (D-21): ~~Tipo de custo obrigatório~~ — o Serviço tem "Categoria financeira
// padrão" (`financial_category_uuid`, obrigatória, proposta) e o `type`/`type_label` do recurso passam a ser
// DERIVADOS da classificação dela (Custeio → custeio/1, Investimento → investimento/2; sem categoria, só em
// dado antigo, → a_definir/3 = "não classificado"). O `type` que chega no corpo é ignorado. Filtro
// `classification` (custeio, investimento, nao_classificado); o `type` do caminho oficial continua.
// Categorias: `DEMO_FINANCIAL_CATEGORY` de `fiscalOperationsDemo.ts`.
//
// Caminhos:
//   /prototype/service-types   (lista, detalhe, criar, editar, excluir, /options, /grouper-options, /next-order)
//   /prototype/services        (lista, detalhe, criar, editar, excluir)
// e, só leitura, os caminhos OFICIAIS que o Apontamento usa (`serviceTypesApiReadRoutes`):
//   GET /service-types e GET /services (filtro `service_type_uuid`), com os mesmos dados.
// Tudo em memória (recarregar a página volta ao início). Nomes fictícios.
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import type { ServiceCostTypeSlug } from '@/@types/v2/Services';

import {
  SERVICE_LIMITS,
  serviceCostTypeFromClassification,
} from '@/pages/CadastrosBase/ServicosAgricolas/serviceRules';
import {
  DEFAULT_SERVICE_TYPE_PARAMS,
  SERVICE_TYPE_LIMITS,
  type ServiceTypeParams,
} from '@/pages/CadastrosBase/TiposServico/serviceTypeParams';

import { DEMO_FINANCIAL_CATEGORY, demoFinancialCategory } from './fiscalOperationsDemo';

interface DemoGrouper {
  id: number;
  uuid: string;
  code: string;
  name: string;
}

const GROUPERS: Record<'coe' | 'inv' | 'rb', DemoGrouper> = {
  coe: { id: 1, uuid: 'demo-grp-coe', code: '01', name: 'Custo Operacional Efetivo - COE' },
  inv: { id: 2, uuid: 'demo-grp-inv', code: '02', name: 'Investimentos - I' },
  rb: { id: 3, uuid: 'demo-grp-rb', code: '03', name: 'Receita Bruta - RB' },
};

interface DemoServiceType extends ServiceTypeParams {
  id: number;
  uuid: string;
  name: string;
  description: string | null;
  grouper_uuid: string | null;
  order: number;
  is_enabled: boolean;
}

interface DemoService {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  vl_hectare: number;
  /** Categoria financeira padrão (D-21); `null` só em dado antigo ("não classificado"). */
  financial_category_uuid: string | null;
  service_type_uuid: string;
  /** Já usado em lançamentos (Apontamento, OS, Pastagem…): não troca de Tipo de serviço. Não sai na resposta. */
  used: boolean;
  created_at: string;
  updated_at: string;
}

const COST_TYPE_LABEL: Record<ServiceCostTypeSlug, string> = {
  custeio: 'Custeio',
  investimento: 'Investimento',
  a_definir: 'À Definir',
};

const SEED_DATE = '2026-11-27T12:00:00.000Z';

const typeUuid = (n: number) => `demo-st-${String(n).padStart(3, '0')}`;
const serviceUuid = (n: number) => `demo-sv-${String(n).padStart(3, '0')}`;

type TypeSeed = Partial<ServiceTypeParams> & {
  n: number;
  name: string;
  order: number;
  grouper: keyof typeof GROUPERS;
  description?: string;
  is_enabled?: boolean;
};

const TYPE_SEEDS: TypeSeed[] = [
  { n: 1, name: 'Abertura Áreas de Produção', order: 18, grouper: 'inv', requires_used_area: true, tab_machines: 'required', min_photos: 1, description: 'Limpeza e preparo de áreas novas.' },
  { n: 2, name: 'Armazenagem', order: 8, grouper: 'coe', requires_harvest: true, requires_cultivation: true, generates_execution: false, description: 'Guarda e secagem da produção.' },
  { n: 3, name: 'Colheita', order: 6, grouper: 'coe', requires_harvest: true, requires_cultivation: true, requires_used_area: true, tab_machines: 'required', tab_production: 'required' },
  { n: 4, name: 'Conservação do Solo', order: 2, grouper: 'coe', requires_used_area: true, tab_inputs: 'none', tab_machines: 'required' },
  { n: 5, name: 'Construção Instalações', order: 17, grouper: 'inv', min_photos: 2, generates_execution: false, is_enabled: false },
  { n: 6, name: 'Gradagem', order: 20, grouper: 'rb', requires_used_area: true, tab_machines: 'required' },
  { n: 7, name: 'Identificação Animal', order: 13, grouper: 'coe', requires_batch: true, tab_machines: 'none', tab_labor: 'required', requires_validation: true },
  { n: 8, name: 'Manutenção Culturas Perenes', order: 15, grouper: 'coe', requires_cultivation: true, requires_used_area: true, tab_labor: 'required' },
  { n: 9, name: 'Manutenção Instalações', order: 14, grouper: 'coe', generates_execution: false },
  { n: 10, name: 'Plantio', order: 21, grouper: 'coe', requires_harvest: true, requires_cultivation: true, requires_used_area: true, tab_inputs: 'required' },
  { n: 11, name: 'Preparo do Solo', order: 4, grouper: 'coe', requires_harvest: true, requires_used_area: true, tab_machines: 'required' },
  { n: 12, name: 'Pulverização', order: 7, grouper: 'coe', requires_harvest: true, requires_cultivation: true, requires_used_area: true, tab_inputs: 'required', tab_machines: 'required', tab_occurrences: 'required', notify_on_finish: true, text_min: 20, requires_validation: true },
  { n: 13, name: 'Tratos Culturais', order: 5, grouper: 'coe', requires_harvest: true, requires_cultivation: true, requires_used_area: true, tab_labor: 'required', min_photos: 1, text_max: 300, requires_validation: true },
  { n: 14, name: 'Colheita Mecanizada', order: 9, grouper: 'coe', requires_harvest: true, requires_cultivation: true, requires_used_area: true, tab_labor: 'required', tab_machines: 'required', tab_production: 'required', requires_signature: true, requires_validation: true },
  // Sem serviço ligado: pode ser excluído (mostra a diferença para os demais).
  { n: 15, name: 'Irrigação', order: 22, grouper: 'coe', requires_used_area: true, tab_machines: 'required', description: 'Tipo novo, ainda sem serviços.' },
  // 07/12/2026 (dono: nenhuma aba vazia no Apontamento): manutenção de máquina com peças e horímetro.
  { n: 16, name: 'Manutenção de Máquinas', order: 23, grouper: 'coe', tab_machines: 'required', tab_inputs: 'required', description: 'Revisões e consertos da frota própria.' },
];

const buildTypes = (): DemoServiceType[] =>
  TYPE_SEEDS.map(({ n, name, order, grouper, description, is_enabled, ...params }) => ({
    ...DEFAULT_SERVICE_TYPE_PARAMS,
    ...params,
    id: n,
    uuid: typeUuid(n),
    name,
    description: description ?? null,
    grouper_uuid: GROUPERS[grouper].uuid,
    order,
    is_enabled: is_enabled ?? true,
  }));

type CategoryKey = keyof typeof DEMO_FINANCIAL_CATEGORY;

// [nome, descrição, nº do Tipo de serviço (TYPE_SEEDS.n), valor/hectare, categoria financeira padrão (null =
// dado antigo, "não classificado"), usado em lançamentos?, inativo?]. 02/12/2026 (D-21): a categoria entra
// no lugar do ~~tipo de custo~~; quem era Custeio ganhou categoria de custeio, quem era Investimento, de
// investimento, e os dois "À Definir" ficaram sem categoria.
type ServiceSeed = [string, string | null, number, number, CategoryKey | null, boolean?, boolean?];

const SERVICE_SEEDS: ServiceSeed[] = [
  ['Adubação Cobertura Manual', null, 13, 95, 'maoDeObra'],
  ['Adubação de Cobertura Mecanizada', null, 13, 140, 'servicosTerceiros', true],
  ['Adubação de Covas Manual', 'Adubação de Covas', 10, 120, 'maoDeObra'],
  ['Adubação Foliar', null, 13, 85.5, 'servicosTerceiros'],
  ['Adubação Orgânica Manual', null, 10, 110, 'maoDeObra'],
  ['Adubação Orgânica Mecanizada', null, 11, 160, 'servicosTerceiros'],
  ['Aplicação de herbicida', 'Controle de plantas daninhas', 12, 75, 'servicosTerceiros', true],
  ['Aplicação de fungicida', null, 12, 82, 'servicosTerceiros', true],
  ['Aplicação de inseticida', null, 12, 78.9, 'servicosTerceiros'],
  ['Calagem', 'Correção da acidez do solo', 11, 210, 'formacaoLavoura'],
  ['Gradagem pesada', null, 6, 190, 'servicosTerceiros'],
  ['Gradagem leve', null, 6, 130, 'servicosTerceiros'],
  ['Plantio mecanizado', null, 10, 230, 'servicosTerceiros', true],
  ['Plantio manual', null, 10, 180, 'maoDeObra'],
  ['Capina manual', null, 13, 60, 'maoDeObra'],
  ['Roçada', 'Corte de mato entre as linhas', 13, 55, 'maoDeObra', false, true],
  ['Poda', null, 8, 140, 'maoDeObra'],
  ['Colheita mecanizada de grãos', null, 14, 310, 'servicosTerceiros', true],
  ['Colheita manual', null, 3, 260, 'maoDeObra'],
  ['Transporte interno da produção', null, 3, 45, null],
  ['Secagem e limpeza de grãos', null, 2, 38, 'servicosTerceiros'],
  ['Construção de curral', null, 5, 0, 'benfeitorias'],
  ['Reforma de cerca', 'Troca de mourões e arame', 9, 0, null],
  ['Manutenção de bebedouros', null, 9, 0, 'maoDeObra'],
  ['Brincagem de animais', 'Colocação de brinco de identificação', 7, 0, 'maoDeObra'],
  ['Terraceamento', null, 4, 420, 'formacaoLavoura'],
  ['Destocamento', null, 1, 950, 'formacaoLavoura'],
  ['Enleiramento', null, 1, 380, 'formacaoLavoura'],
  ['Revisão de máquinas', 'Revisão periódica pelo horímetro', 16, 0, 'maoDeObra'],
];

const buildServices = (): DemoService[] =>
  SERVICE_SEEDS.map(([name, description, typeNumber, vlHectare, categoryKey, used, inactive], index) => ({
    uuid: serviceUuid(index + 1),
    name,
    description,
    is_enabled: !inactive,
    vl_hectare: vlHectare,
    financial_category_uuid: categoryKey ? DEMO_FINANCIAL_CATEGORY[categoryKey] : null,
    service_type_uuid: typeUuid(typeNumber),
    used: !!used,
    created_at: SEED_DATE,
    updated_at: SEED_DATE,
  }));

let types = buildTypes();
let services = buildServices();
let typeCounter = 100;
let serviceCounter = 100;

/**
 * Apontamentos de demonstração (07/12/2026): o Serviço pelo nome e o Tipo dele, com os parâmetros do Apontamento
 * (`appropriationsDemo.ts`). Lê o estado atual: trocar um parâmetro no cadastro muda o Apontamento na hora.
 */
export function demoServiceWithType(serviceName: string) {
  const service = services.find((s) => s.name === serviceName);
  const type = service ? types.find((t) => t.uuid === service.service_type_uuid) : undefined;
  if (!service || !type) return null;
  return {
    service: { uuid: service.uuid, name: service.name },
    service_type: { uuid: type.uuid, name: type.name },
    requires_validation: type.requires_validation,
  };
}

/** Onda F2 da fila fiscal (02/12/2026): Serviços com a categoria como padrão ("Onde é usada", ESP-31). */
export function demoServicesUsingCategory(categoryUuid: string): { uuid: string; name: string }[] {
  return services
    .filter((s) => s.financial_category_uuid === categoryUuid)
    .map((s) => ({ uuid: s.uuid, name: s.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

// ---- utilidades -------------------------------------------------------------

const parseBody = (body: unknown) => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body ?? {}) as Record<string, any>;
};

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt-BR');

function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 10;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  const data = rows.slice(start, start + perPage);
  return {
    body: data,
    meta: {
      current_page: page,
      last_page: Math.max(1, Math.ceil(rows.length / perPage)),
      per_page: perPage,
      total: rows.length,
      from: rows.length ? start + 1 : null,
      to: rows.length ? start + data.length : null,
    },
  };
}

const grouperOf = (uuid: string | null) => Object.values(GROUPERS).find((g) => g.uuid === uuid) ?? null;

const servicesCount = (typeId: string) => services.filter((s) => s.service_type_uuid === typeId).length;

/** `ServiceTypeResource` oficial. */
const typeResource = (t: DemoServiceType) => {
  const grouper = grouperOf(t.grouper_uuid);
  return {
    id: t.id,
    uuid: t.uuid,
    name: t.name,
    description: t.description,
    is_enabled: t.is_enabled,
    order: t.order,
    grouper_id: grouper?.id ?? null,
    grouper_uuid: grouper?.uuid ?? null,
    grouper_name: grouper?.name ?? null,
  };
};

/** Recurso oficial + parâmetros do protótipo (proposta) + quantos Serviços estão ligados. */
const typeView = (t: DemoServiceType) => {
  const params = (Object.keys(DEFAULT_SERVICE_TYPE_PARAMS) as (keyof ServiceTypeParams)[]).reduce(
    (acc, key) => ({ ...acc, [key]: t[key] }),
    {} as ServiceTypeParams
  );
  return { ...typeResource(t), ...params, services_count: servicesCount(t.uuid) };
};

/**
 * `ServiceResource` oficial (o `used` fica de fora, como na API) MAIS a categoria padrão (proposta). O `type`
 * é DERIVADO da classificação da categoria (D-21).
 */
const serviceView = (s: DemoService) => {
  const type = types.find((t) => t.uuid === s.service_type_uuid);
  const financialCategory = demoFinancialCategory(s.financial_category_uuid);
  const costType = serviceCostTypeFromClassification(financialCategory?.classification);
  return {
    uuid: s.uuid,
    name: s.name,
    description: s.description,
    is_enabled: s.is_enabled,
    vl_hectare: s.vl_hectare,
    type: costType,
    type_label: COST_TYPE_LABEL[costType],
    financial_category_uuid: financialCategory?.uuid ?? null,
    financial_category: financialCategory,
    service_type_uuid: type?.uuid ?? null,
    service_type: type ? { uuid: type.uuid, name: type.name } : null,
    created_at: s.created_at,
    updated_at: s.updated_at,
  };
};

const matchesFlag = (value: boolean, param: unknown) =>
  param === undefined || param === '' || String(value) === String(param);

const nextOrder = () => types.reduce((max, t) => Math.max(max, t.order), 0) + 1;

const MISSING: MockResult = { status: 404, body: null, asError: true, message: 'Registro não encontrado.' };

const invalid = (errors: Record<string, string[]>): MockResult => ({
  status: 422,
  body: null,
  asError: true,
  message: Object.values(errors)[0]?.[0] ?? 'Os dados informados são inválidos.',
  errors,
});

/** Mesma mensagem da API (`AssertServiceTypeChangeAllowedAction::MESSAGE`). */
const TYPE_CHANGE_BLOCKED = 'O serviço já foi usado em lançamentos e não pode mudar de tipo de serviço.';
const TYPE_DELETE_BLOCKED =
  'Este tipo de serviço tem serviços ligados e não pode ser excluído. Mude o tipo desses serviços ou exclua-os antes.';

const filterTypes = (params: Record<string, any>) => {
  const search = norm(params.search).trim();
  return types
    .filter((t) => !search || norm(`${t.name} ${t.description ?? ''} ${grouperOf(t.grouper_uuid)?.name ?? ''}`).includes(search))
    .filter((t) => !params.grouper_uuid || t.grouper_uuid === params.grouper_uuid)
    .filter((t) => matchesFlag(t.is_enabled, params.is_enabled))
    .filter((t) => matchesFlag(t.generates_execution, params.generates_execution))
    .sort(byName);
};

const filterServices = (params: Record<string, any>) => {
  const search = norm(params.search).trim();
  return services
    .map(serviceView)
    .filter((s) => !search || norm(`${s.name} ${s.description ?? ''} ${s.service_type?.name ?? ''}`).includes(search))
    .filter((s) => !params.service_type_uuid || s.service_type_uuid === params.service_type_uuid)
    .filter((s) => !params.type || s.type === params.type)
    // 02/12/2026 (D-21): classificação herdada da categoria; `nao_classificado` = sem categoria.
    .filter((s) =>
      !params.classification
        ? true
        : params.classification === 'nao_classificado'
          ? !s.financial_category
          : s.financial_category?.classification === params.classification
    )
    .filter((s) => matchesFlag(s.is_enabled, params.is_enabled))
    .sort(byName);
};

/** Regras do `ServiceRequest` oficial; `currentUuid` ignora o próprio registro na checagem de nome único. */
function validateServiceInput(input: Record<string, any>, currentUuid?: string): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  const name = String(input.name ?? '').trim();
  if (!name) errors.name = ['O nome é obrigatório.'];
  else if (name.length > SERVICE_LIMITS.name) errors.name = [`O nome deve ter no máximo ${SERVICE_LIMITS.name} caracteres.`];
  else if (services.some((s) => s.uuid !== currentUuid && norm(s.name) === norm(name))) {
    errors.name = ['Já existe um serviço com este nome.'];
  }
  if (String(input.description ?? '').length > SERVICE_LIMITS.description) {
    errors.description = [`A descrição deve ter no máximo ${SERVICE_LIMITS.description} caracteres.`];
  }
  const vlHectare = input.vl_hectare;
  if (vlHectare === null || vlHectare === undefined || vlHectare === '' || Number.isNaN(Number(vlHectare))) {
    errors.vl_hectare = ['Informe o valor por hectare.'];
  } else if (Number(vlHectare) < 0) {
    errors.vl_hectare = ['O valor por hectare não pode ser negativo.'];
  }
  // D-21: a categoria é obrigatória e o `type` vem dela (o que chega no corpo é ignorado).
  if (!input.financial_category_uuid) errors.financial_category_uuid = ['Escolha a categoria financeira padrão.'];
  else if (!demoFinancialCategory(input.financial_category_uuid)) {
    errors.financial_category_uuid = ['A categoria financeira escolhida não existe.'];
  }
  if (!input.service_type_uuid) errors.service_type_uuid = ['Escolha o tipo de serviço.'];
  else if (!types.some((t) => t.uuid === input.service_type_uuid)) {
    errors.service_type_uuid = ['O tipo de serviço escolhido não existe.'];
  }
  return errors;
}

function validateTypeInput(input: Record<string, any>): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  const name = String(input.name ?? '').trim();
  if (!name) errors.name = ['O nome é obrigatório.'];
  else if (name.length > SERVICE_TYPE_LIMITS.name) errors.name = [`O nome deve ter no máximo ${SERVICE_TYPE_LIMITS.name} caracteres.`];
  if (String(input.description ?? '').length > SERVICE_TYPE_LIMITS.description) {
    errors.description = [`A descrição deve ter no máximo ${SERVICE_TYPE_LIMITS.description} caracteres.`];
  }
  return errors;
}

/** Só os parâmetros conhecidos do protótipo entram (o resto do corpo é ignorado, como na API). */
const pickParams = (input: Record<string, any>, base: ServiceTypeParams): ServiceTypeParams =>
  (Object.keys(DEFAULT_SERVICE_TYPE_PARAMS) as (keyof ServiceTypeParams)[]).reduce(
    (acc, key) => ({ ...acc, [key]: input[key] ?? base[key] }),
    {} as ServiceTypeParams
  );

// ---- Tipos de serviço ---------------------------------------------------------

const serviceTypeRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/service-types\/options$/,
    handler: () => ({ body: types.filter((t) => t.is_enabled).sort(byName).map((t) => ({ uuid: t.uuid, name: t.name })) }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/service-types\/grouper-options$/,
    handler: () => ({ body: Object.values(GROUPERS).map(({ uuid, code, name }) => ({ uuid, code, name })) }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/service-types\/next-order$/,
    handler: () => ({ body: { next_order: nextOrder() } }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/service-types$/,
    handler: ({ params }) => paginate(filterTypes(params).map(typeView), params),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/service-types\/([^/]+)$/,
    handler: ({ match }) => {
      const found = types.find((t) => t.uuid === match[1]);
      return found ? { body: typeView(found) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/service-types$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const errors = validateTypeInput(input);
      if (Object.keys(errors).length) return invalid(errors);
      typeCounter += 1;
      const created: DemoServiceType = {
        ...pickParams(input, DEFAULT_SERVICE_TYPE_PARAMS),
        id: typeCounter,
        uuid: `demo-st-new-${typeCounter}`,
        name: String(input.name).trim(),
        description: input.description ?? null,
        grouper_uuid: input.grouper_uuid ?? null,
        order: nextOrder(), // quem manda na ordem é o sistema, como na API oficial
        is_enabled: input.is_enabled !== false,
      };
      types = [...types, created];
      return { status: 201, body: typeView(created) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/service-types\/([^/]+)$/,
    handler: ({ match, body }) => {
      const input = parseBody(body);
      const current = types.find((t) => t.uuid === match[1]);
      if (!current) return MISSING;
      const errors = validateTypeInput({ ...current, ...input });
      if (Object.keys(errors).length) return invalid(errors);
      const updated: DemoServiceType = {
        ...current,
        ...pickParams(input, current),
        name: String(input.name ?? current.name).trim(),
        description: input.description ?? null,
        grouper_uuid: input.grouper_uuid ?? null,
        is_enabled: input.is_enabled ?? current.is_enabled,
        order: current.order, // a ordem é preservada na edição
      };
      types = types.map((t) => (t.uuid === current.uuid ? updated : t));
      return { body: typeView(updated) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/service-types\/([^/]+)$/,
    handler: ({ match }) => {
      if (!types.some((t) => t.uuid === match[1])) return MISSING;
      // Como a API oficial: Serviço ligado é vínculo ativo e bloqueia a exclusão.
      if (servicesCount(match[1]) > 0) return { status: 422, body: null, asError: true, message: TYPE_DELETE_BLOCKED };
      types = types.filter((t) => t.uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];

// ---- Serviços -----------------------------------------------------------------

const serviceRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/services$/,
    handler: ({ params }) => paginate(filterServices(params), params),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/services\/([^/]+)$/,
    handler: ({ match }) => {
      const found = services.find((s) => s.uuid === match[1]);
      return found ? { body: serviceView(found) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/services$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const errors = validateServiceInput(input);
      if (Object.keys(errors).length) return invalid(errors);
      serviceCounter += 1;
      const now = new Date().toISOString();
      const created: DemoService = {
        uuid: `demo-sv-new-${serviceCounter}`,
        name: String(input.name).trim(),
        description: input.description ?? null,
        is_enabled: input.is_enabled !== false,
        vl_hectare: Number(input.vl_hectare),
        financial_category_uuid: input.financial_category_uuid,
        service_type_uuid: input.service_type_uuid,
        used: false,
        created_at: now,
        updated_at: now,
      };
      services = [...services, created];
      return { status: 201, body: serviceView(created) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/services\/([^/]+)$/,
    handler: ({ match, body }) => {
      const input = parseBody(body);
      const current = services.find((s) => s.uuid === match[1]);
      if (!current) return MISSING;
      const merged = { ...current, ...input };
      const errors = validateServiceInput(merged, current.uuid);
      if (!errors.service_type_uuid && current.used && merged.service_type_uuid !== current.service_type_uuid) {
        errors.service_type_uuid = [TYPE_CHANGE_BLOCKED];
      }
      if (Object.keys(errors).length) return invalid(errors);
      const updated: DemoService = {
        ...current,
        name: String(merged.name).trim(),
        description: input.description ?? null,
        is_enabled: merged.is_enabled !== false,
        vl_hectare: Number(merged.vl_hectare),
        financial_category_uuid: merged.financial_category_uuid,
        service_type_uuid: merged.service_type_uuid,
        updated_at: new Date().toISOString(),
      };
      services = services.map((s) => (s.uuid === current.uuid ? updated : s));
      return { body: serviceView(updated) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/services\/([^/]+)$/,
    handler: ({ match }) => {
      if (!services.some((s) => s.uuid === match[1])) return MISSING;
      services = services.filter((s) => s.uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];

export const serviceTypesDemoRoutes: MockRoute[] = [...serviceTypeRoutes, ...serviceRoutes];

// ---- Caminhos oficiais, só leitura (seletores do Apontamento) ------------------

/**
 * `GET /service-types` e `GET /services` da API oficial, com os mesmos dados do cadastro de demonstração e
 * o recurso oficial (sem os parâmetros do protótipo). Servem o Apontamento quando não há API (no lugar de
 * `/operations` e `/activities`, que saíram da API). Ligados sempre que os mocks estão ligados.
 */
export const serviceTypesApiReadRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/service-types$/,
    handler: ({ params }) => paginate(filterTypes(params).map(typeResource), params),
  },
  {
    method: 'get',
    pattern: /^\/services$/,
    handler: ({ params }) => paginate(filterServices(params), params),
  },
];
