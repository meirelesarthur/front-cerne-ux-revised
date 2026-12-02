// -----------------------------------------------------------------------------
// DEV MOCKS — PARAMETRIZAÇÕES DE COMPRA de demonstração (Onda 6, 02/12/2026; não portar).
//
// Reunião de Suprimentos (01/12): três parametrizações separadas — Fluxo de compra (perfil e
// aprovação automática), Faixas de cotação (mínimo de cotações respondidas por faixa de valor) e
// Alçadas de aprovação (por tipo de operação: faixas, aprovadores e quantos precisam aprovar).
// Tudo em memória (recarregar a página volta ao inicial). Rotas só deste simulador:
//   GET|PUT /prototype/purchase-parameters/flow
//   GET|PUT /prototype/purchase-parameters/quote-bands
//   GET|PUT /prototype/purchase-parameters/approval-rules
//   GET     /prototype/purchase-parameters/approvers
// As regras (validação, faixa de um valor, decisão ao finalizar) são as da tela:
// `pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.ts`.
// Pessoas e autorizadores FICTÍCIOS.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import type { AutoApprovalRule } from '@/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow';
import type { PurchaseOrderFlowProfile } from '@/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps';

import {
  type ApprovalRule,
  normalizeBands,
  type QuoteBand,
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
};

/**
 * Autorizadores de demonstração: quem pode aprovar compra (o que o cadastro "Autorizadores",
 * `cad-pes-aut`, guarda hoje — a pessoa, as fazendas e o nível). A alçada (faixa e quantidade) passa
 * a morar nas Alçadas de aprovação; ver `docs/ux/funcionalidades/parametrizacoes-de-compra.md`.
 */
const AUTHORIZERS = [
  { ...DEMO_PEOPLE.JOAO, role: 'Encarregado' },
  { ...DEMO_PEOPLE.ANA, role: 'Gerente da fazenda' },
  { ...DEMO_PEOPLE.MARINA, role: 'Diretoria' },
  { ...DEMO_PEOPLE.CARLOS, role: 'Comprador' },
  { ...DEMO_PEOPLE.ME, role: 'Usuário da demonstração' },
];

export const personName = (uuid: string) => AUTHORIZERS.find((a) => a.uuid === uuid)?.name ?? uuid;

export interface DemoFlowParameters {
  profile: PurchaseOrderFlowProfile;
  auto_approval: AutoApprovalRule;
}

// Aprovação automática até R$ 15.000 no mês (período fechado): a COT-0004 (lubrificantes, ~R$ 11 mil)
// gera direto; a Cotação da 0022 (~R$ 82 mil, insumos) vai para a dupla aprovação.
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

// Alçadas: insumos em três faixas (acima de R$ 50.000, dupla aprovação), consumo em duas e
// serviço tomado numa só. Frete e imobilizado ficam sem alçada (a Cotação acusa e não finaliza).
let approvalRules: ApprovalRule[] = [
  {
    operation_type_uuid: DEMO_OPERATION_TYPE.insumos,
    tiers: [
      { up_to: 10000, approver_uuids: [DEMO_PEOPLE.JOAO.uuid], required: 1 },
      { up_to: 50000, approver_uuids: [DEMO_PEOPLE.JOAO.uuid, DEMO_PEOPLE.MARINA.uuid], required: 1 },
      { up_to: null, approver_uuids: [DEMO_PEOPLE.MARINA.uuid, DEMO_PEOPLE.JOAO.uuid], required: 2 },
    ],
  },
  {
    operation_type_uuid: DEMO_OPERATION_TYPE.consumo,
    tiers: [
      { up_to: 20000, approver_uuids: [DEMO_PEOPLE.JOAO.uuid], required: 1 },
      { up_to: null, approver_uuids: [DEMO_PEOPLE.ANA.uuid, DEMO_PEOPLE.MARINA.uuid], required: 1 },
    ],
  },
  {
    operation_type_uuid: DEMO_OPERATION_TYPE.servico,
    tiers: [{ up_to: null, approver_uuids: [DEMO_PEOPLE.ANA.uuid], required: 1 }],
  },
];

/** Estado atual (lido pela Cotação ao finalizar e no detalhe). */
export const purchaseParameters = {
  flow: () => flow,
  quoteBands: () => quoteBands,
  approvalRules: () => approvalRules,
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
        const rules: ApprovalRule[] = (Array.isArray(input.rules) ? input.rules : []).map((rule: Record<string, any>) => ({
          operation_type_uuid: String(rule.operation_type_uuid ?? ''),
          tiers: normalizeBands(
            (Array.isArray(rule.tiers) ? rule.tiers : []).map((tier: Record<string, any>) => ({
              up_to: num(tier.up_to),
              required: num(tier.required),
              approver_uuids: (Array.isArray(tier.approver_uuids) ? tier.approver_uuids : []).map(String),
            }))
          ),
        }));
        if (validateApprovalRules(rules)) return invalid('Alçadas de aprovação inválidas.');
        approvalRules = rules;
        return { body: approvalRules };
      },
    },
    {
      method: 'get',
      pattern: /^\/prototype\/purchase-parameters\/approvers$/,
      handler: () => ({ body: AUTHORIZERS }),
    },
  ];
}
