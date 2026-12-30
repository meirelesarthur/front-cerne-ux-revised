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
//
// Onda F10 da fila fiscal (03/12/2026; só com `FISCAL_PROTOTYPE`): faixas de cotação e alçadas ganham
// VIGÊNCIA (C-15: a versão nova vale a partir da data escolhida, sem efeito retroativo; o que está em
// vigor hoje é o que a Cotação e a Ordem usam) e HISTÓRICO (C-04: cada gravação entra no histórico de
// alterações, com quem, quando, o antes e o depois legíveis e o motivo opcional). O PUT aceita `reason` e
// `effective_from` (padrão hoje). Restaurar pelo histórico grava uma versão nova com o conteúdo antigo.
//   GET   /prototype/purchase-parameters/schedule   em vigor desde, versões agendadas e compras aguardando
//                                                   aprovação (o impacto ao salvar as alçadas)
// Com a flag desligada, o PUT grava como antes (vale na hora, sem histórico).
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import type { AutoApprovalRule } from '@/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow';
import type { PurchaseOrderFlowProfile } from '@/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { languageGovernance } from '@/constants/languages/languagePtBr/languageGovernance';
import { languageRequestPurchases } from '@/constants/languages/languagePtBr/languageRequestPurchases';
import { type Approver, validateApprover } from '@/pages/Administrativo/OrdensCompra/parametrizacoes/approvers';
import {
  type ApprovalRule,
  arrangeBands,
  bandRange,
  bandStart,
  normalizeBands,
  type QuoteBand,
  tiersMissingSupervisor,
  validateApprovalRules,
  validateQuoteBands,
} from '@/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters';
import {
  addVersion,
  type ChangeAuthor,
  type ChangeLogEntry,
  type EffectiveVersion,
  scheduledVersions,
  versionInForce,
} from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import {
  demoChangeAuthor,
  demoSnapshotOfVersion,
  recordDemoChange,
  registerDemoRestorer,
  rememberDemoSnapshot,
  seedDemoChanges,
} from './changeLogDemo';
import { DEMO_OPERATION_TYPE } from './fiscalOperationsDemo';

/** Pessoas de demonstração (as mesmas das Solicitações, Cotações e Ordens). */
export const DEMO_PEOPLE = {
  ME: { uuid: '00000000-0000-4000-8000-0000000000aa', name: 'Rodrigo Albuquerque' },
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
 *   - João (encarregado de campo): Santa Rita e Boa Vista; encarregado do Rodrigo e da Ana.
 *   - Ana (gerente da Boa Vista): só Boa Vista; ordenadora; encarregada do Carlos e da Beatriz.
 *   - Marina (diretoria): as duas fazendas; ordenadora; encarregada do João. Ela não tem encarregado
 *     (as Cotações dela no Completo pulam a ciência).
 *   - Carlos (comprador): as duas fazendas; aprova na faixa de cima de insumos (encarregada: Ana).
 *   - Beatriz: só Boa Vista; na faixa de cima de insumos (encarregada: Ana) — fica de fora na Santa Rita.
 *   - Rafael: inativo (não aparece para escolha nas alçadas).
 *   - Rodrigo: Santa Rita.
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
  auto_approval: { enabled: true, value: 15000, period: 'mensal', counting: 'fechado' },
};

// Faixas de cotação: até R$ 10.000, 1 cotação; até R$ 50.000, 2; acima, 3.
const INITIAL_QUOTE_BANDS: QuoteBand[] = [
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
// F10: a dupla aprovação acima de R$ 50.000 em insumos vale desde 28/11/2026 (antes, 1 aprovação); a
// mudança está no histórico de alterações (C-04) e a versão anterior, na vigência (C-15).
const approvalRulesWith = (insumosTopRequired: number): ApprovalRule[] => [
  {
    operation_type_uuid: DEMO_OPERATION_TYPE.insumos,
    tiers: [
      { up_to: 10000, approver_uuids: [JOAO.uuid], required: 1 },
      { up_to: 50000, approver_uuids: [JOAO.uuid, MARINA.uuid], required: 1 },
      { up_to: null, approver_uuids: [JOAO.uuid, CARLOS.uuid, BEATRIZ.uuid], required: insumosTopRequired },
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

// ---- Onda F10 (03/12/2026): vigência (C-15) e histórico (C-04) das faixas e das alçadas ------------------

/** Início das parametrizações de demonstração (a primeira versão de cada uma). */
const FIRST_VERSION = { effective_from: '2026-01-02', at: '2026-01-02T12:00:00.000Z' };
const TIERS_CHANGE = { effective_from: '2026-11-28', at: '2026-11-28T09:15:00.000Z' };

let quoteBandVersions: EffectiveVersion<QuoteBand[]>[] = [{ ...FIRST_VERSION, value: INITIAL_QUOTE_BANDS }];
let approvalRuleVersions: EffectiveVersion<ApprovalRule[]>[] = [
  { ...FIRST_VERSION, value: approvalRulesWith(1) },
  { ...TIERS_CHANGE, value: approvalRulesWith(2) },
];

/** A versão em vigor hoje (a que a Cotação e a Ordem usam); sem nenhuma em vigor, a mais antiga. */
const inForceToday = <T,>(versions: EffectiveVersion<T>[]): T =>
  (versionInForce(versions, todayYmd()) ?? versions[0]).value;

/** Estado atual (lido pela Cotação ao finalizar e no detalhe). */
export const purchaseParameters = {
  flow: () => flow,
  quoteBands: () => inForceToday(quoteBandVersions),
  approvalRules: () => inForceToday(approvalRuleVersions),
  approvers: () => approvers,
  // F10: todas as versões, com a vigência (o simulador escolhe a da data).
  quoteBandVersions: () => quoteBandVersions,
  approvalRuleVersions: () => approvalRuleVersions,
};

const BAND_TEXT = languageRequestPurchases.requestPurchase.form.prototype.parameters;
const FLOW_TEXT = languageRequestPurchases.requestPurchase.form.prototype.settings;
const GOV = languageGovernance.history;

/** Texto de uma faixa, como a tela mostra ("Até R$ X", "De R$ X a R$ Y", "Acima de R$ X"). */
function bandText(range: { from: number | null; to: number | null }): string {
  if (range.from === null && range.to === null) return BAND_TEXT.anyValue;
  if (range.from === null) return BAND_TEXT.upTo.replace('{value}', formatCurrencyBRL(range.to ?? 0));
  if (range.to === null) return BAND_TEXT.above.replace('{value}', formatCurrencyBRL(range.from));
  // 07/12/2026: o "De" é um centavo acima do fim da anterior (`bandStart`), como na tela.
  return BAND_TEXT.between.replace('{from}', formatCurrencyBRL(bandStart(range.from))).replace('{to}', formatCurrencyBRL(range.to));
}

/** As faixas de cotação em uma linha legível (o valor do campo no histórico). */
export const quoteBandsText = (bands: QuoteBand[]): string =>
  bands.map((band, index) => `${bandText(bandRange(bands, index))}: ${band.min_quotes ?? 0}`).join(' · ');

/** A alçada de um tipo em uma linha legível: faixa, aprovadores e quantos precisam aprovar. */
export const approvalRuleText = (rule: ApprovalRule): string =>
  rule.tiers
    .map(
      (tier, index) =>
        `${bandText(bandRange(rule.tiers, index))}: ${tier.approver_uuids.map(personName).join(', ')} (${tier.required ?? 0})`
    )
    .join(' · ');

/** Um campo por tipo de operação (`rule.<uuid do tipo>`). */
const approvalRulesRecord = (rules: ApprovalRule[]): Record<string, string> =>
  Object.fromEntries(rules.map((rule) => [`rule.${rule.operation_type_uuid}`, approvalRuleText(rule)]));

/** Registros do histórico (um só por parametrização). */
export const QUOTE_BANDS_RECORD = { uuid: 'quote-bands', label: 'Faixas de cotação' };
export const APPROVAL_RULES_RECORD = { uuid: 'approval-rules', label: 'Alçadas de aprovação' };

// A semente do histórico: a dupla aprovação da faixa de cima de insumos (28/11), com o retrato da versão
// inteira antes e depois (restaurar a versão 0 volta a 1 aprovação).
{
  const before = approvalRuleVersions[0].value;
  const after = approvalRuleVersions[1].value;
  const beforeRecord = approvalRulesRecord(before);
  const afterRecord = approvalRulesRecord(after);
  const [seeded] = seedDemoChanges([
    {
      area: 'approval_tier',
      record_uuid: APPROVAL_RULES_RECORD.uuid,
      record_label: APPROVAL_RULES_RECORD.label,
      changes: Object.keys(afterRecord)
        .filter((field) => beforeRecord[field] !== afterRecord[field])
        .map((field) => ({ field, before: beforeRecord[field] ?? null, after: afterRecord[field] })),
      author: { uuid: MARINA.uuid, name: MARINA.name },
      at: TIERS_CHANGE.at,
      effective_from: TIERS_CHANGE.effective_from,
      reason: 'Compras grandes de insumos passam a ter duas aprovações (decisão da diretoria).',
    },
  ]);
  rememberDemoSnapshot(seeded.uuid, before, after);
}

interface VersionMeta {
  reason?: string | null;
  effective_from?: string | null;
  author?: ChangeAuthor;
  restored_version?: number | null;
}

type SaveResult<T> = { value: T; entry: ChangeLogEntry | null } | { error: string };

/**
 * Grava uma versão nova das faixas de cotação. Com o protótipo fiscal: entra no histórico (a mesma
 * conferência: nada mudou, vigência no passado) e vale a partir da data; sem ele, vale na hora.
 */
function saveQuoteBandVersion(bands: QuoteBand[], meta: VersionMeta = {}): SaveResult<QuoteBand[]> {
  const at = new Date().toISOString();
  if (!FISCAL_PROTOTYPE) {
    quoteBandVersions = addVersion(quoteBandVersions, { effective_from: todayYmd(), at, value: bands });
    return { value: bands, entry: null };
  }
  const effectiveFrom = meta.effective_from || todayYmd();
  const before = (versionInForce(quoteBandVersions, effectiveFrom) ?? quoteBandVersions[0]).value;
  const result = recordDemoChange({
    area: 'purchase_parameters',
    record_uuid: QUOTE_BANDS_RECORD.uuid,
    record_label: QUOTE_BANDS_RECORD.label,
    before: { bands: quoteBandsText(before) },
    after: { bands: quoteBandsText(bands) },
    reason: meta.reason ?? null,
    effective_from: effectiveFrom,
    author: meta.author ?? demoChangeAuthor(),
    restored_version: meta.restored_version ?? null,
  });
  if ('error' in result) return result;
  rememberDemoSnapshot(result.entry.uuid, before, bands);
  quoteBandVersions = addVersion(quoteBandVersions, { effective_from: result.entry.effective_from, at: result.entry.at, value: bands });
  return { value: bands, entry: result.entry };
}

/**
 * Alçadas lidas do pedido: só pessoas do cadastro de Aprovadores, níveis na ordem do valor. 29/12/2026 (front
 * oficial): o limite do último nível vale (teto da alçada); ~~o último era sempre gravado aberto~~.
 */
function rulesFrom(list: unknown): ApprovalRule[] {
  const registered = new Set(approvers.map((a) => a.user_uuid));
  return (Array.isArray(list) ? list : []).map((rule: Record<string, any>) => ({
    operation_type_uuid: String(rule.operation_type_uuid ?? ''),
    tiers: (Array.isArray(rule.tiers) ? rule.tiers : []).map((tier: Record<string, any>) => ({
      up_to: num(tier.up_to),
      required: num(tier.required),
      // 02/12: só pessoas do cadastro de Aprovadores.
      approver_uuids: (Array.isArray(tier.approver_uuids) ? tier.approver_uuids : [])
        .map(String)
        .filter((uuid: string) => registered.has(uuid)),
    })),
  }));
}

/** A recusa das alçadas (a mesma da tela), ou `null`. */
function approvalRulesProblem(rules: ApprovalRule[]): string | null {
  if (validateApprovalRules(rules)) return 'Alçadas de aprovação inválidas.';
  // 02/12 (regra vigente): na dupla aprovação, todo aprovador da faixa precisa de encarregado.
  const missing = tiersMissingSupervisor(rules, approvers);
  if (missing.length) {
    return `${personName(missing[0].user_uuid)} precisa de um encarregado vinculado: esta faixa exige dupla aprovação.`;
  }
  return null;
}

/** Grava uma versão nova das alçadas (como `saveQuoteBandVersion`). */
function saveApprovalRuleVersion(rules: ApprovalRule[], meta: VersionMeta = {}): SaveResult<ApprovalRule[]> {
  const problem = approvalRulesProblem(rules);
  if (problem) return { error: problem };
  const at = new Date().toISOString();
  if (!FISCAL_PROTOTYPE) {
    approvalRuleVersions = addVersion(approvalRuleVersions, { effective_from: todayYmd(), at, value: rules });
    return { value: rules, entry: null };
  }
  const effectiveFrom = meta.effective_from || todayYmd();
  const before = (versionInForce(approvalRuleVersions, effectiveFrom) ?? approvalRuleVersions[0]).value;
  const beforeRecord = approvalRulesRecord(before);
  const afterRecord = approvalRulesRecord(rules);
  const result = recordDemoChange({
    area: 'approval_tier',
    record_uuid: APPROVAL_RULES_RECORD.uuid,
    record_label: APPROVAL_RULES_RECORD.label,
    before: beforeRecord,
    after: afterRecord,
    fields: [...new Set([...Object.keys(beforeRecord), ...Object.keys(afterRecord)])],
    reason: meta.reason ?? null,
    effective_from: effectiveFrom,
    author: meta.author ?? demoChangeAuthor(),
    restored_version: meta.restored_version ?? null,
  });
  if ('error' in result) return result;
  rememberDemoSnapshot(result.entry.uuid, before, rules);
  approvalRuleVersions = addVersion(approvalRuleVersions, {
    effective_from: result.entry.effective_from,
    at: result.entry.at,
    value: rules,
  });
  return { value: rules, entry: result.entry };
}

if (FISCAL_PROTOTYPE) {
  // Restaurar pelo histórico (ESP-04, regra 6): uma versão nova com o conteúdo inteiro daquela versão.
  registerDemoRestorer('purchase_parameters', ({ versions, plan, reason, effective_from, author }) => {
    const value = demoSnapshotOfVersion<QuoteBand[]>(versions, plan.version);
    if (!value) return { error: GOV.errors.restoreSnapshot };
    const result = saveQuoteBandVersion(value, { reason, effective_from, author, restored_version: plan.version });
    return 'error' in result ? result : { entry: result.entry as ChangeLogEntry };
  });
  registerDemoRestorer('approval_tier', ({ versions, plan, reason, effective_from, author }) => {
    const value = demoSnapshotOfVersion<ApprovalRule[]>(versions, plan.version);
    if (!value) return { error: GOV.errors.restoreSnapshot };
    // Só quem ainda está no cadastro de Aprovadores (a recusa é a mesma da tela).
    const result = saveApprovalRuleVersion(rulesFrom(value), { reason, effective_from, author, restored_version: plan.version });
    return 'error' in result ? result : { entry: result.entry as ChangeLogEntry };
  });
}

/** Em vigor desde e versões agendadas (a mais próxima primeiro), sem o conteúdo. */
function scheduleOf<T>(versions: EffectiveVersion<T>[]) {
  const today = todayYmd();
  return {
    in_force_from: versionInForce(versions, today)?.effective_from ?? null,
    scheduled: scheduledVersions(versions, today).map((v) => ({ effective_from: v.effective_from, at: v.at })),
  };
}

/** Volta as faixas e as alçadas ao começo (testes). */
export function resetPurchaseParametersVersions(): void {
  quoteBandVersions = [{ ...FIRST_VERSION, value: INITIAL_QUOTE_BANDS }];
  approvalRuleVersions = [
    { ...FIRST_VERSION, value: approvalRulesWith(1) },
    { ...TIERS_CHANGE, value: approvalRulesWith(2) },
  ];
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

const num = (value: unknown) => (value === null || value === undefined || value === '' ? null : Number(value));
const PROFILES: PurchaseOrderFlowProfile[] = ['simples', 'padrao', 'completo'];
const invalid = (message: string) => ({ status: 422, body: null, asError: true, message });

/** A recusa ao excluir um aprovador em uso (a frase do front oficial, 29/12/2026). */
export const APPROVER_IN_USE =
  'Este aprovador está em uma alçada ou em aprovação em andamento. Tire-o das alçadas ou desative-o.';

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
const approverRoutes = (isDeciding: (userUuid: string) => boolean): MockRoute[] => [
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
      // Quem está em alguma alçada não sai: tire das alçadas antes (ou desative). F10: vale também para a
      // versão agendada (a que ainda vai valer).
      // 29/12/2026 (front oficial): quem está numa aprovação em andamento também não sai.
      const current = [purchaseParameters.approvalRules(), ...scheduledVersions(approvalRuleVersions, todayYmd()).map((v) => v.value)];
      if (current.some((rules) => rules.some((rule) => rule.tiers.some((tier) => tier.approver_uuids.includes(match[1])))) || isDeciding(match[1])) {
        return invalid(APPROVER_IN_USE);
      }
      approvers = approvers.filter((a) => a.user_uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];

/**
 * Rotas das parametrizações. `onProfileChange`: a Cotação aplica o perfil novo ao que está pendente
 * ("o que está pendente segue no fluxo novo", premissa P6-2). `awaitingApproval` (F10): quantas compras
 * aguardam aprovação agora (seguem com a alçada de quando foram enviadas). `isDeciding` (29/12/2026): a
 * pessoa é aprovadora de uma compra que espera aprovação agora (não pode ser excluída).
 */
export function purchaseParametersRoutes(
  onProfileChange: (profile: PurchaseOrderFlowProfile) => number | void,
  awaitingApproval: () => number = () => 0,
  isDeciding: (userUuid: string) => boolean = () => false
): MockRoute[] {
  return [
    ...(FISCAL_PROTOTYPE
      ? [
          {
            method: 'get',
            pattern: /^\/prototype\/purchase-parameters\/schedule$/,
            handler: () => ({
              body: {
                quote_bands: scheduleOf(quoteBandVersions),
                approval_rules: scheduleOf(approvalRuleVersions),
                awaiting_approval: awaitingApproval(),
              },
            }),
          } satisfies MockRoute,
        ]
      : []),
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
        // 29/12/2026 (front oficial): chave liga/desliga. Ligada exige valor maior que zero; desligar guarda o
        // valor, o prazo e a contagem para quando religar.
        const enabled = auto.enabled ?? flow.auto_approval.enabled ?? true;
        const value = num(auto.value) ?? flow.auto_approval.value;
        if (enabled && !(value !== null && value > 0)) return invalid(FLOW_TEXT.autoValueRequired);
        flow = {
          profile,
          auto_approval: {
            enabled: !!enabled,
            value,
            period: auto.period ?? flow.auto_approval.period,
            counting: auto.counting ?? flow.auto_approval.counting,
          },
        };
        // Quantas cotações abertas ou em análise passaram ao perfil novo (o aviso da tela).
        const moved = changed ? (onProfileChange(profile) ?? 0) : 0;
        return { body: { ...flow, pending_moved: moved } };
      },
    },
    {
      method: 'get',
      pattern: /^\/prototype\/purchase-parameters\/quote-bands$/,
      handler: () => ({ body: purchaseParameters.quoteBands() }),
    },
    {
      method: 'put',
      pattern: /^\/prototype\/purchase-parameters\/quote-bands$/,
      handler: ({ body }) => {
        const input = parseBody(body);
        // 07/12/2026: o servidor também reorganiza pelo valor e junta limite repetido (`arrangeBands`), como a tela.
        const bands = arrangeBands(
          normalizeBands(
            (Array.isArray(input.bands) ? input.bands : []).map((band: Record<string, unknown>) => ({
              up_to: num(band.up_to),
              min_quotes: num(band.min_quotes),
            }))
          )
        );
        if (validateQuoteBands(bands)) return invalid('Faixas de cotação inválidas.');
        // F10: motivo (opcional) e "vale a partir de" (padrão hoje); devolve as faixas em vigor hoje.
        const result = saveQuoteBandVersion(bands, { reason: input.reason ?? null, effective_from: input.effective_from ?? null });
        if ('error' in result) return invalid(result.error);
        return { body: purchaseParameters.quoteBands() };
      },
    },
    {
      method: 'get',
      pattern: /^\/prototype\/purchase-parameters\/approval-rules$/,
      handler: () => ({ body: purchaseParameters.approvalRules() }),
    },
    {
      method: 'put',
      pattern: /^\/prototype\/purchase-parameters\/approval-rules$/,
      handler: ({ body }) => {
        const input = parseBody(body);
        // F10: motivo (opcional) e "vale a partir de" (padrão hoje); devolve as alçadas em vigor hoje.
        const result = saveApprovalRuleVersion(rulesFrom(input.rules), {
          reason: input.reason ?? null,
          effective_from: input.effective_from ?? null,
        });
        if ('error' in result) return invalid(result.error);
        return { body: purchaseParameters.approvalRules() };
      },
    },
    ...approverRoutes(isDeciding),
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
