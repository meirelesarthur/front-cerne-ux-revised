// -----------------------------------------------------------------------------
// DEV MOCKS — PARAMETRIZAÇÕES DE COMPRA de demonstração (Onda 6, 02/12/2026; não portar).
//
// Reunião de Suprimentos (01/12): três parametrizações separadas — Fluxo de compra (perfil e
// aprovação automática), Faixas de cotação (mínimo de cotações respondidas por faixa de valor) e
// Alçadas de aprovação (por tipo de operação: faixas, aprovadores e quantos precisam aprovar).
// Fusão com Autorizadores (decisões do dono de 02/12/2026): o cadastro de APROVADORES (pessoa,
// ativo, fazendas que controla, ordenador de despesas e "É encarregado de") mora aqui, com CRUD,
// e substitui Cadastros Base › Pessoas › Autorizadores no protótipo.
// Tudo em memória (recarregar a página volta ao inicial). Rotas só deste simulador:
//   GET|PUT          /prototype/purchase-parameters/flow
//   GET|PUT          /prototype/purchase-parameters/quote-bands
//   GET|PUT          /prototype/purchase-parameters/approval-rules
//   GET|POST         /prototype/purchase-parameters/approvers
//   GET|PUT|DELETE   /prototype/purchase-parameters/approvers/{user_uuid}
//   GET              /prototype/purchase-parameters/approver-options
//   GET              /prototype/cost-centers/options?farm_uuid=   (02/12/2026: rateio da Ordem)
// As regras (validação, faixa de um valor, decisão ao finalizar, encarregados, fazendas) são as da
// tela: `pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.ts` e `approvers.ts`.
// Pessoas, fazendas e aprovadores FICTÍCIOS.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import type { AutoApprovalRule } from '@/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow';
import type { PurchaseOrderFlowProfile } from '@/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps';

import { type Approver, validateApprover } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/approvers';
import {
  type ApprovalRule,
  normalizeBands,
  type QuoteBand,
  tiersMissingSupervisor,
  validateApprovalRules,
  validateQuoteBands,
} from '@/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters';

import { DEMO_OPERATION_TYPE } from './fiscalOperationsDemo';

/** Pessoas de demonstração (as mesmas das Solicitações, Cotações e Ordens). */
export const DEMO_PEOPLE = {
  ME: { uuid: '00000000-0000-4000-8000-0000000000aa', name: 'Usuário UX (dev)' },
  ANA: { uuid: 'demo-user-ana', name: 'Ana Paula Ribeiro' },
  JOAO: { uuid: 'demo-user-joao', name: 'João Batista Lima' },
  CARLOS: { uuid: 'demo-user-carlos', name: 'Carlos Menezes' },
  MARINA: { uuid: 'demo-user-marina', name: 'Marina Duarte' },
  // 02/12: Beatriz (aprovadora só da Boa Vista) e Rafael (aprovador inativo) entram no cadastro de
  // Aprovadores; Paulo ainda não é aprovador, para o "Novo aprovador" ter quem escolher.
  BEATRIZ: { uuid: 'demo-user-beatriz', name: 'Beatriz Lemos' },
  RAFAEL: { uuid: 'demo-user-rafael', name: 'Rafael Nogueira' },
  PAULO: { uuid: 'demo-user-paulo', name: 'Paulo Henrique Souza' },
};

/** Fazendas de demonstração (as mesmas das Solicitações, Cotações e Ordens). */
export const DEMO_FARMS = {
  SANTA_RITA: { uuid: '00000000-0000-4000-8000-000000000001', description: 'Fazenda Santa Rita' },
  BOA_VISTA: { uuid: 'demo-farm-boa-vista', description: 'Fazenda Boa Vista' },
};

/**
 * Centros de custo de demonstração por fazenda (decisões do dono de 02/12/2026: o centro do rateio da
 * Ordem vem da FAZENDA da Ordem, nunca da Operação). Premissa: cada fazenda tem um centro PADRÃO
 * ("Geral — <fazenda>"), que nasce no rateio; o ordenador de despesas redistribui para os outros na
 * aprovação. Nomes fictícios. Rota: `GET /prototype/cost-centers/options?farm_uuid=`.
 */
export interface DemoCostCenter {
  uuid: string;
  name: string;
  farm_uuid: string;
  is_default: boolean;
}

const costCenter = (n: number, name: string, farmUuid: string, isDefault = false): DemoCostCenter => ({
  uuid: `demo-cc-${String(n).padStart(3, '0')}`,
  name,
  farm_uuid: farmUuid,
  is_default: isDefault,
});

export const DEMO_COST_CENTERS: readonly DemoCostCenter[] = [
  costCenter(1, 'Geral — Santa Rita', DEMO_FARMS.SANTA_RITA.uuid, true),
  costCenter(2, 'Soja — Santa Rita', DEMO_FARMS.SANTA_RITA.uuid),
  costCenter(3, 'Milho — Santa Rita', DEMO_FARMS.SANTA_RITA.uuid),
  costCenter(4, 'Máquinas e oficina — Santa Rita', DEMO_FARMS.SANTA_RITA.uuid),
  costCenter(5, 'Administração — Santa Rita', DEMO_FARMS.SANTA_RITA.uuid),
  costCenter(6, 'Geral — Boa Vista', DEMO_FARMS.BOA_VISTA.uuid, true),
  costCenter(7, 'Café — Boa Vista', DEMO_FARMS.BOA_VISTA.uuid),
  costCenter(8, 'Máquinas e oficina — Boa Vista', DEMO_FARMS.BOA_VISTA.uuid),
  costCenter(9, 'Administração — Boa Vista', DEMO_FARMS.BOA_VISTA.uuid),
];

const costCenterRef = (c: DemoCostCenter) => ({ uuid: c.uuid, name: c.name });

/** Centro de custo PADRÃO da fazenda (uuid e nome); `null` quando a fazenda não tem. */
export function demoFarmDefaultCostCenter(farmUuid: string | null | undefined): { uuid: string; name: string } | null {
  const found = DEMO_COST_CENTERS.find((c) => c.farm_uuid === farmUuid && c.is_default);
  return found ? costCenterRef(found) : null;
}

/** Centro de custo da fazenda pelo uuid; `null` quando não existe ou é de outra fazenda. */
export function demoCostCenterOfFarm(
  uuid: string | null | undefined,
  farmUuid: string | null | undefined
): { uuid: string; name: string } | null {
  const found = DEMO_COST_CENTERS.find((c) => c.uuid === uuid && c.farm_uuid === farmUuid);
  return found ? costCenterRef(found) : null;
}

const PEOPLE = Object.values(DEMO_PEOPLE);
const FARMS = Object.values(DEMO_FARMS);
const { ME, ANA, JOAO, CARLOS, MARINA, BEATRIZ, RAFAEL } = DEMO_PEOPLE;
const { SANTA_RITA, BOA_VISTA } = DEMO_FARMS;

export const personName = (uuid: string) => PEOPLE.find((p) => p.uuid === uuid)?.name ?? uuid;

/**
 * Aprovadores de demonstração (02/12): os 5 aprovadores fixos da Onda 6 viram registros do cadastro,
 * coerentes com os solicitantes das Solicitações de demonstração, mais Beatriz e Rafael:
 *   - João (encarregado de campo): Santa Rita e Boa Vista; encarregado do Usuário UX e da Ana.
 *   - Ana (gerente da Boa Vista): só Boa Vista; ordenadora; encarregada do Carlos e da Beatriz.
 *   - Marina (diretoria): as duas fazendas; ordenadora; encarregada do João. Ela não tem encarregado
 *     (as Cotações dela no Completo pulam a ciência).
 *   - Carlos (comprador): as duas fazendas; aprova na faixa de cima de insumos (encarregada: Ana).
 *   - Beatriz: só Boa Vista; na faixa de cima de insumos (encarregada: Ana) — fica de fora na Santa Rita.
 *   - Rafael: inativo (não aparece para escolha nas alçadas).
 *   - Usuário UX: Santa Rita.
 * Dupla aprovação (regra vigente de 02/12): a 2ª é do encarregado de quem aprovou primeiro — João →
 * Marina; Carlos → Ana (a Ana não controla a Santa Rita: a Cotação avisa e não bloqueia).
 * ~~Papel fixo ("Encarregado", "Gerente da fazenda"…) e o nível do Autorizador~~: a ficha não tem mais.
 */
let approvers: Approver[] = [
  {
    user_uuid: JOAO.uuid,
    name: JOAO.name,
    active: true,
    farm_uuids: [SANTA_RITA.uuid, BOA_VISTA.uuid],
    expense_organizer: false,
    supervises: [ME.uuid, ANA.uuid],
  },
  {
    user_uuid: ANA.uuid,
    name: ANA.name,
    active: true,
    farm_uuids: [BOA_VISTA.uuid],
    expense_organizer: true,
    supervises: [CARLOS.uuid, BEATRIZ.uuid],
  },
  {
    user_uuid: MARINA.uuid,
    name: MARINA.name,
    active: true,
    farm_uuids: [SANTA_RITA.uuid, BOA_VISTA.uuid],
    expense_organizer: true,
    supervises: [JOAO.uuid],
  },
  {
    user_uuid: CARLOS.uuid,
    name: CARLOS.name,
    active: true,
    farm_uuids: [SANTA_RITA.uuid, BOA_VISTA.uuid],
    expense_organizer: false,
    supervises: [],
  },
  {
    user_uuid: BEATRIZ.uuid,
    name: BEATRIZ.name,
    active: true,
    farm_uuids: [BOA_VISTA.uuid],
    expense_organizer: false,
    supervises: [],
  },
  {
    user_uuid: RAFAEL.uuid,
    name: RAFAEL.name,
    active: false,
    farm_uuids: [BOA_VISTA.uuid],
    expense_organizer: false,
    supervises: [],
  },
  {
    user_uuid: ME.uuid,
    name: ME.name,
    active: true,
    farm_uuids: [SANTA_RITA.uuid],
    expense_organizer: false,
    supervises: [],
  },
];

export interface DemoFlowParameters {
  profile: PurchaseOrderFlowProfile;
  auto_approval: AutoApprovalRule;
}

// Aprovação automática até R$ 15.000 no mês (período fechado): a Cotação direta 0023 (lubrificantes,
// ~R$ 11 mil; ~~COT-0004~~ até o objeto único de 02/12) gera direto; a 0022 (~R$ 82 mil, insumos) vai
// para a alçada.
let flow: DemoFlowParameters = {
  profile: 'padrao',
  auto_approval: { value: 15000, period: 'mensal', counting: 'fechado' },
};

// Faixas de cotação: até R$ 10.000, 1 cotação; até R$ 50.000, 2; acima, 3.
let quoteBands: QuoteBand[] = [
  { up_to: 10000, min_quotes: 1 },
  { up_to: 50000, min_quotes: 2 },
  { up_to: null, min_quotes: 3 },
];

// Alçadas: insumos em três faixas, consumo em duas e serviço tomado numa só. Frete e imobilizado ficam
// sem alçada (a Cotação acusa e não finaliza). 02/12 (regras vigentes):
//   - acima de R$ 50.000 em insumos: João, Carlos e Beatriz, DUPLA aprovação — a 1ª de um deles, a 2ª
//     do encarregado de quem aprovou (João → Marina; Carlos → Ana). A Beatriz (só Boa Vista) fica de
//     fora numa Cotação da Santa Rita;
//   - de R$ 10.000 a R$ 50.000: João ou Marina, 1 necessário — como a Marina é encarregada do João, o
//     João é quem está liberado; com a 1ª aprovação a rodada termina (não sobe).
let approvalRules: ApprovalRule[] = [
  {
    operation_type_uuid: DEMO_OPERATION_TYPE.insumos,
    tiers: [
      { up_to: 10000, approver_uuids: [JOAO.uuid], required: 1 },
      { up_to: 50000, approver_uuids: [JOAO.uuid, MARINA.uuid], required: 1 },
      { up_to: null, approver_uuids: [JOAO.uuid, CARLOS.uuid, BEATRIZ.uuid], required: 2 },
    ],
  },
  {
    operation_type_uuid: DEMO_OPERATION_TYPE.consumo,
    tiers: [
      { up_to: 20000, approver_uuids: [JOAO.uuid], required: 1 },
      { up_to: null, approver_uuids: [ANA.uuid, MARINA.uuid], required: 1 },
    ],
  },
  {
    operation_type_uuid: DEMO_OPERATION_TYPE.servico,
    tiers: [{ up_to: null, approver_uuids: [ANA.uuid], required: 1 }],
  },
];

/** Estado atual (lido pela Cotação ao finalizar e no detalhe). */
export const purchaseParameters = {
  flow: () => flow,
  quoteBands: () => quoteBands,
  approvalRules: () => approvalRules,
  approvers: () => approvers,
};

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

const num = (value: unknown) => (value === null || value === undefined || value === '' ? null : Number(value));
const PROFILES: PurchaseOrderFlowProfile[] = ['simples', 'padrao', 'completo'];
const invalid = (message: string) => ({ status: 422, body: null, asError: true, message });

const APPROVER_ERRORS = {
  person: 'Escolha a pessoa.',
  duplicate: 'Esta pessoa já é aprovadora.',
  farms: 'Marque ao menos uma fazenda: o aprovador só vale nas fazendas que controla.',
  self: 'A pessoa não pode ser encarregada de si mesma.',
};

/** Lê a ficha enviada: só pessoas e fazendas que existem, sem repetir. */
function approverFrom(input: Record<string, any>, userUuid: string): Approver {
  const known = (list: unknown, valid: string[]) =>
    [...new Set((Array.isArray(list) ? list : []).map(String))].filter((uuid) => valid.includes(uuid));
  return {
    user_uuid: userUuid,
    name: personName(userUuid),
    active: input.active !== false,
    farm_uuids: known(input.farm_uuids, FARMS.map((f) => f.uuid)),
    expense_organizer: input.expense_organizer === true,
    supervises: known(input.supervises, PEOPLE.map((p) => p.uuid)),
  };
}

const approverRoute = /^\/prototype\/purchase-parameters\/approvers\/([^/]+)$/;

/** CRUD do cadastro de Aprovadores (02/12/2026). */
const approverRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-parameters\/approver-options$/,
    handler: () => ({ body: { people: PEOPLE, farms: FARMS } }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/purchase-parameters\/approvers$/,
    handler: () => ({ body: approvers }),
  },
  {
    method: 'post',
    pattern: /^\/prototype\/purchase-parameters\/approvers$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const userUuid = PEOPLE.some((p) => p.uuid === input.user_uuid) ? String(input.user_uuid) : '';
      const approver = approverFrom(input, userUuid);
      const error = validateApprover(approver, approvers);
      if (error) return invalid(APPROVER_ERRORS[error]);
      approvers = [...approvers, approver];
      return { status: 201, body: approver };
    },
  },
  {
    method: 'get',
    pattern: approverRoute,
    handler: ({ match }) => {
      const approver = approvers.find((a) => a.user_uuid === match[1]);
      return approver ? { body: approver } : { status: 404, body: null, asError: true, message: 'Aprovador não encontrado.' };
    },
  },
  {
    method: 'put',
    pattern: approverRoute,
    handler: ({ match, body }) => {
      if (!approvers.some((a) => a.user_uuid === match[1])) {
        return { status: 404, body: null, asError: true, message: 'Aprovador não encontrado.' };
      }
      // A pessoa não muda depois de criado (a ficha é da pessoa).
      const approver = approverFrom(parseBody(body), match[1]);
      const error = validateApprover(
        approver,
        approvers.filter((a) => a.user_uuid !== match[1])
      );
      if (error) return invalid(APPROVER_ERRORS[error]);
      approvers = approvers.map((a) => (a.user_uuid === match[1] ? approver : a));
      return { body: approver };
    },
  },
  {
    method: 'delete',
    pattern: approverRoute,
    handler: ({ match }) => {
      if (!approvers.some((a) => a.user_uuid === match[1])) {
        return { status: 404, body: null, asError: true, message: 'Aprovador não encontrado.' };
      }
      // Quem está em alguma alçada não sai: tire das alçadas antes (ou desative).
      if (approvalRules.some((rule) => rule.tiers.some((tier) => tier.approver_uuids.includes(match[1])))) {
        return invalid('Este aprovador está em alçadas de aprovação: tire-o das alçadas antes de excluir, ou desative.');
      }
      approvers = approvers.filter((a) => a.user_uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];

/**
 * Rotas das parametrizações. `onProfileChange`: a Cotação aplica o perfil novo ao que está pendente
 * ("o que está pendente segue no fluxo novo", premissa P6-2).
 */
export function purchaseParametersRoutes(onProfileChange: (profile: PurchaseOrderFlowProfile) => void): MockRoute[] {
  return [
    {
      method: 'get',
      pattern: /^\/prototype\/purchase-parameters\/flow$/,
      handler: () => ({ body: flow }),
    },
    {
      method: 'put',
      pattern: /^\/prototype\/purchase-parameters\/flow$/,
      handler: ({ body }) => {
        const input = parseBody(body);
        const profile = PROFILES.includes(input.profile) ? (input.profile as PurchaseOrderFlowProfile) : flow.profile;
        const auto = input.auto_approval ?? {};
        const changed = profile !== flow.profile;
        flow = {
          profile,
          auto_approval: {
            value: num(auto.value) ?? flow.auto_approval.value,
            period: auto.period ?? flow.auto_approval.period,
            counting: auto.counting ?? flow.auto_approval.counting,
          },
        };
        if (changed) onProfileChange(profile);
        return { body: flow };
      },
    },
    {
      method: 'get',
      pattern: /^\/prototype\/purchase-parameters\/quote-bands$/,
      handler: () => ({ body: quoteBands }),
    },
    {
      method: 'put',
      pattern: /^\/prototype\/purchase-parameters\/quote-bands$/,
      handler: ({ body }) => {
        const input = parseBody(body);
        const bands = normalizeBands(
          (Array.isArray(input.bands) ? input.bands : []).map((band: Record<string, unknown>) => ({
            up_to: num(band.up_to),
            min_quotes: num(band.min_quotes),
          }))
        );
        if (validateQuoteBands(bands)) return invalid('Faixas de cotação inválidas.');
        quoteBands = bands;
        return { body: quoteBands };
      },
    },
    {
      method: 'get',
      pattern: /^\/prototype\/purchase-parameters\/approval-rules$/,
      handler: () => ({ body: approvalRules }),
    },
    {
      method: 'put',
      pattern: /^\/prototype\/purchase-parameters\/approval-rules$/,
      handler: ({ body }) => {
        const input = parseBody(body);
        const registered = new Set(approvers.map((a) => a.user_uuid));
        const rules: ApprovalRule[] = (Array.isArray(input.rules) ? input.rules : []).map((rule: Record<string, any>) => ({
          operation_type_uuid: String(rule.operation_type_uuid ?? ''),
          tiers: normalizeBands(
            (Array.isArray(rule.tiers) ? rule.tiers : []).map((tier: Record<string, any>) => ({
              up_to: num(tier.up_to),
              required: num(tier.required),
              // 02/12: só pessoas do cadastro de Aprovadores.
              approver_uuids: (Array.isArray(tier.approver_uuids) ? tier.approver_uuids : [])
                .map(String)
                .filter((uuid: string) => registered.has(uuid)),
            }))
          ),
        }));
        if (validateApprovalRules(rules)) return invalid('Alçadas de aprovação inválidas.');
        // 02/12 (regra vigente): na dupla aprovação, todo aprovador da faixa precisa de encarregado.
        const missing = tiersMissingSupervisor(rules, approvers);
        if (missing.length) {
          return invalid(
            `${personName(missing[0].user_uuid)} precisa de um encarregado vinculado: esta faixa exige dupla aprovação.`
          );
        }
        approvalRules = rules;
        return { body: approvalRules };
      },
    },
    ...approverRoutes,
    // 02/12/2026: centros de custo da fazenda (o rateio da Ordem de compra escolhe entre eles).
    {
      method: 'get',
      pattern: /^\/prototype\/cost-centers\/options$/,
      handler: ({ params }) => ({
        body: DEMO_COST_CENTERS.filter((c) => !params.farm_uuid || c.farm_uuid === params.farm_uuid).map((c) => ({
          ...costCenterRef(c),
          is_default: c.is_default,
        })),
      }),
    },
  ];
}
