// -----------------------------------------------------------------------------
// DEV MOCKS — OPERAÇÃO COMPLETA de DEMONSTRAÇÃO (T-05, T-06, ESP-08, ESP-13; onda F5 da fila fiscal, 03/12/2026;
// não portar).
//
// A lista de Operações continua em `fiscalOperationsDemo.ts` (fonte única: nome, tipo, modelo, situação, categoria,
// "exige ordem"); aqui mora a parte fiscal de cada Operação, num `Map` por uuid criado na primeira leitura:
//   - finalidade da NF-e e CFOP do cenário vêm do modelo (`TEMPLATE_FISCAL`);
//   - uma regra por UF de emissão (TO, regime normal; GO, Simples) nasce do padrão do regime do modelo (premissa
//     PF5-4); regime sem padrão no modelo = UF sem regra (vale o produto). A Operação 13 nasce sem regra para GO
//     (a incompleta); a 17 tem a alíquota de TO alterada (7%, "Alterado por você") e exportação habilitada;
//   - uso em 90 dias e notas em digitação da semente (`OPERATION_FISCAL_SEED`); Operação nova começa sem uso.
// Recusa o mesmo que a tela, com a mesma frase (critério geral 11): `languageOperationFiscal.errors` e, nos códigos,
// `languageFiscalKit.codeSelect.problems`. Toda gravação passa pelo registro de alterações (motivo obrigatório,
// vigência sem data passada); a mudança vale na hora e a vigência fica no histórico, como na F4.
// Onda F10 (03/12/2026): quem grava é o login de demonstração por perfil; com "Exigir segunda checagem" ligada, o
// Salvar vai para a fila "Aguardando aprovação" (a resposta traz `pending_change` e a Operação não muda até outra
// pessoa aprovar); cada gravação guarda o retrato inteiro e o histórico restaura uma versão (`saveOperation`).
//
// Caminhos (todos sob /prototype/fiscal-operations; registrados ANTES de `fiscalOperationsDemoRoutes`):
//   GET    /by-intent?search&direction&group&status&incomplete&unused   lista por intenção (T-05)
//   GET    /fiscal-options                                              emissores, produtos, UFs, mensagens
//   GET    /package · POST /package/apply                               pacote padrão ("Usar modelos")
//   POST   /deactivate-copies                                           desativar cópias parecidas
//   GET    /:uuid/fiscal · PUT /:uuid/fiscal · DELETE /:uuid/fiscal     detalhe, gravar, excluir sem uso
//   GET    /:uuid/impact · GET /:uuid/compare · POST /:uuid/restore     impacto, comparar e restaurar o padrão
//   POST   /:uuid/preview                                               prévia de um item (CFOP e tributação)
//   POST   /prototype/fiscal-operations                                 criar a partir do modelo (com as recusas)
// Só com `FISCAL_PROTOTYPE`. O conteúdo fiscal é de demonstração (D-11, Q-02); pessoas fictícias.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageFiscalOperations as FO } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import { languageGovernance } from '@/constants/languages/languagePtBr/languageGovernance';
import { languageOperationFiscal } from '@/constants/languages/languagePtBr/languageOperationFiscal';

import {
  INTENT_GROUPS,
  isIntentGroup,
  type IntentGroup,
  operationMissing,
  operationOriginKind,
  templateReadiness,
  unsupportedCfopReason,
  unsupportedScenario,
  unsupportedTaxReason,
  type UnsupportedReason,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules';
import type { OperationDirection, OperationLinkKind } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { findSimilarOperations, type SimilarCandidate, similarOperationGroups, similarityKey } from '@/pages/CadastrosBase/OperacoesFiscais/similarOperations';
import type {
  OperationCompareRow,
  OperationFiscalDetail,
  OperationFiscalEditable,
  OperationFiscalOptions,
  OperationImpact,
  OperationIntentRow,
  OperationItemPreview,
  OperationPackageItem,
  OperationUfRuleView,
} from '@/pages/Fiscal/prototype/operationFiscalService';
import {
  type ChangeAuthor,
  type ChangeLogEntry,
  type ChangeValue,
  type RestorePlan,
  secondCheckApplies,
} from '@/utils/changeLogRules';
import {
  CFOP_FIELD_SCOPE,
  type CfopScenario,
  type CfopScenarioField,
  cfopForDestination,
  cfopScenarioFields,
  destinationScope,
  EMPTY_CFOP_SCENARIO,
  mainCfop,
  sanitizeCfopScenario,
} from '@/utils/cfopScenario';
import {
  checkFiscalCode,
  describeFiscalCode,
  type FiscalCodeContext,
  type FiscalCodeEntry,
  type FiscalCodeKind,
  type FiscalCodeProblem,
  fiscalCodeLabel,
  type TaxRegime,
  todayYmd,
} from '@/utils/fiscalCodeRules';
import { assembleItemMessages, type NoteMessageValues } from '@/utils/noteMessages';
import { exceptionsFor } from '@/utils/taxExceptionScope';
import {
  type OperationUfRule,
  pickRegimeFields,
  requiredTaxFields,
  resolveTaxation,
  ruleValueOrigin,
  type TaxField,
  taxFieldsFor,
  type TaxValue,
  type TaxValues,
} from '@/utils/taxPrecedence';

import {
  DEMO_CHANGE_AUTHOR,
  demoChangeAuthor,
  type DemoChangeInput,
  demoChangeLogSettings,
  demoLastChange,
  demoSnapshotOfVersion,
  queueDemoChange,
  recordDemoChange,
  registerDemoRestorer,
  rememberDemoSnapshot,
  seedDemoChanges,
} from './changeLogDemo';
import { DEMO_FISCAL_CATALOGS } from './fiscalCatalogsDemo';
import {
  addDemoOperationFromTemplate,
  DEMO_FINANCIAL_CATEGORIES,
  type DemoOperation,
  type DemoOperationTemplate,
  demoFinancialCategory,
  demoOperations,
  demoOperationTemplates,
  demoOperationTypeByUuid,
  demoOperationTypeLinks,
  demoOperationView,
  patchDemoOperation,
  removeDemoOperation,
} from './fiscalOperationsDemo';
import { demoFiscalIssuers, demoIssuerUfs } from './issuersDemo';
import { demoMessagesOfOperation, demoNoteMessageChoices, demoNoteMessageRules, setDemoOperationMessages } from './noteMessagesDemo';
import { OPERATION_FISCAL_SEED, TEMPLATE_FISCAL, type TemplateFiscalContent } from './operationPackageData';
import { demoFiscalProducts } from './productFiscalDemo';
import { demoExceptionsCoveringOperation, demoTaxExceptions } from './taxExceptionsDemo';

const PT = languageOperationFiscal;
const KIT = languageFiscalKit;

/** Todas as listas fiscais numa só (a conferência dos códigos lê daqui; fonte única). */
const ENTRIES: FiscalCodeEntry[] = Object.values(DEMO_FISCAL_CATALOGS).flat();

/** O código de cada campo de imposto na lista oficial. */
const TAX_FIELD_KIND: Record<Exclude<TaxField, 'icms_rate'>, FiscalCodeKind> = {
  icms_cst: 'cst_icms',
  icms_csosn: 'csosn',
  pis_cst: 'cst_pis_cofins',
  cofins_cst: 'cst_pis_cofins',
  ipi_cst: 'cst_ipi',
};

/** Destinatário fictício da prévia (variável {destinatario}). */
const PREVIEW_RECIPIENT = 'Cerealista Horizonte Ltda';
/** Quantidade de exemplo da prévia (variável {quantidade}). */
const PREVIEW_QUANTITY = '30.000';

// ---- estado fiscal por Operação ----------------------------------------------------------------------------------

interface FiscalState {
  finality: string | null;
  cfop: CfopScenario;
  /** Só as UFs com regra (UF ausente = vale o produto). */
  rules: Map<string, TaxValues>;
  /** Quem alterou cada valor e quando (dica da etiqueta "Alterado por você"). */
  changed_by: Map<string, Partial<Record<TaxField, { name: string; at: string }>>>;
  usage_90d: number;
  draft_invoices: number;
}

const states = new Map<string, FiscalState>();

/** Alteração da alíquota de TO na Operação 17 (semente do histórico e da etiqueta "Alterado por você"). */
const SEED_CHANGE_AT = '2026-11-20T14:10:00.000Z';

const numberOf = (uuid: string | null | undefined, prefix: string): number | null => {
  const match = uuid ? new RegExp(`^${prefix}-(\\d{3})$`).exec(uuid) : null;
  return match ? Number(match[1]) : null;
};

const templateOf = (op: Pick<DemoOperation, 'template_uuid'>): DemoOperationTemplate | null =>
  demoOperationTemplates().find((t) => t.uuid === op.template_uuid) ?? null;

const contentOfTemplate = (template: Pick<DemoOperationTemplate, 'uuid'> | null): TemplateFiscalContent | null => {
  const n = numberOf(template?.uuid, 'demo-om');
  return n ? (TEMPLATE_FISCAL[n] ?? null) : null;
};

const contentOf = (op: Pick<DemoOperation, 'template_uuid'>) => contentOfTemplate(templateOf(op));

/** 19/12/2026 (decisão 22): a direção é da Operação, não do Tipo. */
const directionOf = (op: Pick<DemoOperation, 'direction'>): OperationDirection | null => op.direction ?? null;

const regimeOfUf = (uf: string): TaxRegime | null => demoIssuerUfs().find((i) => i.uf === uf)?.regime ?? null;

/** A regra que o pacote daria para a UF (premissa PF5-4): só os campos do regime; sem padrão = sem regra. */
function packageRule(content: TemplateFiscalContent | null, regime: TaxRegime): TaxValues | null {
  const defaults = content?.regime_defaults[regime];
  return defaults ? pickRegimeFields(regime, defaults) : null;
}

let historySeeded = false;

/** Histórico inicial da Operação 17 (a alíquota de TO alterada), uma vez só. */
function seedHistory(): void {
  if (historySeeded) return;
  historySeeded = true;
  const seeds: Omit<ChangeLogEntry, 'uuid'>[] = [];
  for (const [n, seed] of Object.entries(OPERATION_FISCAL_SEED)) {
    if (!seed.changed_rule) continue;
    const uuid = `demo-op-${String(n).padStart(3, '0')}`;
    const op = demoOperations().find((o) => o.uuid === uuid);
    const regime = regimeOfUf(seed.changed_rule.uf);
    if (!op || !regime) continue;
    const base = packageRule(contentOf(op), regime) ?? {};
    const changes = (Object.keys(seed.changed_rule.values) as TaxField[]).map((field) => ({
      field: `tax.${seed.changed_rule?.uf}.${field}`,
      before: readableTax(field, base[field]),
      after: readableTax(field, seed.changed_rule?.values[field]),
    }));
    seeds.push({
      area: 'operation',
      record_uuid: uuid,
      record_label: op.name,
      changes,
      author: DEMO_CHANGE_AUTHOR,
      at: SEED_CHANGE_AT,
      effective_from: SEED_CHANGE_AT.slice(0, 10),
      reason: 'Alíquota interna da soja conferida com o contador da fazenda.',
    });
  }
  seedDemoChanges(seeds);
}

function initialState(op: DemoOperation): FiscalState {
  const content = contentOf(op);
  const seed = OPERATION_FISCAL_SEED[numberOf(op.uuid, 'demo-op') ?? -1];
  const direction = directionOf(op);
  const rules = new Map<string, TaxValues>();
  const changedBy = new Map<string, Partial<Record<TaxField, { name: string; at: string }>>>();
  for (const { uf, regime } of demoIssuerUfs()) {
    if (seed?.without_rule_for?.includes(uf)) continue;
    const values = packageRule(content, regime);
    if (!values) continue;
    if (seed?.changed_rule?.uf === uf) {
      Object.assign(values, seed.changed_rule.values);
      changedBy.set(
        uf,
        Object.fromEntries(Object.keys(seed.changed_rule.values).map((field) => [field, { name: DEMO_CHANGE_AUTHOR.name, at: SEED_CHANGE_AT }]))
      );
    }
    rules.set(uf, values);
  }
  return {
    finality: content?.finality ?? null,
    cfop: content
      ? { ...content.cfop, export_enabled: direction === 'saida' && !!seed?.export_enabled }
      : { ...EMPTY_CFOP_SCENARIO },
    rules,
    changed_by: changedBy,
    usage_90d: seed?.usage_90d ?? 0,
    draft_invoices: seed?.draft_invoices ?? 0,
  };
}

function stateOf(op: DemoOperation): FiscalState {
  seedHistory();
  let state = states.get(op.uuid);
  if (!state) {
    state = initialState(op);
    states.set(op.uuid, state);
  }
  return state;
}

const findOperation = (uuid: string) => demoOperations().find((o) => o.uuid === uuid) ?? null;

/** As regras da Operação no formato da regra pura (só UFs de emissão com regra). */
function rulesOf(state: FiscalState): OperationUfRule[] {
  return demoIssuerUfs().flatMap(({ uf, regime }) => {
    const values = state.rules.get(uf);
    return values ? [{ uf, regime, values }] : [];
  });
}

/** O cenário que o Cerne não emite (modelo declarado, CFOP de importação ou ICMS com substituição). */
function unsupportedOf(op: DemoOperation, state: FiscalState): UnsupportedReason | null {
  const declared = contentOf(op)?.unsupported ?? null;
  if (declared) return declared;
  const byCfop = unsupportedCfopReason(state.cfop.inside) ?? unsupportedCfopReason(state.cfop.outside);
  if (byCfop) return byCfop;
  for (const values of state.rules.values()) {
    const reason = unsupportedTaxReason(values);
    if (reason) return reason;
  }
  return null;
}

function candidateOf(op: DemoOperation): SimilarCandidate {
  return {
    uuid: op.uuid,
    name: op.name,
    is_enabled: op.is_enabled,
    operation_type_uuid: op.operation_type_uuid,
    direction: directionOf(op),
    cfop: mainCfop(stateOf(op).cfop),
  };
}

const candidates = () => demoOperations().map(candidateOf);

function missingOf(op: DemoOperation, state: FiscalState) {
  const direction = directionOf(op);
  if (!direction) return [];
  return operationMissing({ direction, cfop: state.cfop, finality: state.finality, uf_rules: rulesOf(state), issuer_ufs: demoIssuerUfs() });
}

// ---- valores legíveis (histórico e comparação) --------------------------------------------------------------------

const filled = (value: TaxValue | undefined): value is string | number =>
  value !== null && value !== undefined && String(value).trim() !== '';

const codeText = (kind: FiscalCodeKind, code: string | null | undefined): string | null => {
  if (!code) return null;
  const found = describeFiscalCode(ENTRIES, kind, code);
  return found ? fiscalCodeLabel(found.entry) : code;
};

const rateText = (value: TaxValue | undefined): string | null => (filled(value) ? `${String(Number(value)).replace('.', ',')}%` : null);

function readableTax(field: TaxField, value: TaxValue | undefined): string | null {
  if (!filled(value)) return null;
  return field === 'icms_rate' ? rateText(value) : codeText(TAX_FIELD_KIND[field], String(value));
}

const yesNo = (value: boolean) => (value ? PT.historyValues.yes : PT.historyValues.no);

interface Snapshot {
  name: string;
  description: string | null;
  is_enabled: boolean;
  /** 19/12/2026: Tipo e Entrada/Saída se editam na Operação. */
  operation_type_uuid: string;
  direction: OperationDirection;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
  finality: string | null;
  cfop: CfopScenario;
  rules: Map<string, TaxValues>;
  message_uuids: string[];
}

function snapshotOf(op: DemoOperation, state: FiscalState): Snapshot {
  return {
    name: op.name,
    description: op.description,
    is_enabled: op.is_enabled,
    operation_type_uuid: op.operation_type_uuid,
    direction: op.direction,
    financial_category_uuid: op.financial_category_uuid,
    requires_purchase_order: op.requires_purchase_order,
    finality: state.finality,
    cfop: { ...state.cfop },
    rules: new Map([...state.rules.entries()].map(([uf, values]) => [uf, { ...values }])),
    message_uuids: demoMessagesOfOperation(op.uuid).map((m) => m.uuid),
  };
}

const messageTitles = (uuids: string[]) => {
  const titles = new Map(demoNoteMessageChoices().map((m) => [m.uuid, m.name]));
  const names = uuids.map((uuid) => titles.get(uuid) ?? uuid).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return names.length ? names.join(', ') : null;
};

/** O que vai para o histórico (valores já legíveis) e os campos, na ordem da tela. */
function readable(snapshot: Snapshot, after: Snapshot): { values: Record<string, ChangeValue>; fields: string[] } {
  const values: Record<string, ChangeValue> = {
    name: snapshot.name,
    description: snapshot.description,
    is_enabled: snapshot.is_enabled ? PT.status.active : PT.status.inactive,
    operation_type: demoOperationTypeByUuid(snapshot.operation_type_uuid)?.name ?? null,
    direction: PT.directions[snapshot.direction],
    finality: codeText('finalidade_nfe', snapshot.finality),
    cfop_inside: codeText('cfop', snapshot.cfop.inside),
    cfop_outside: codeText('cfop', snapshot.cfop.outside),
    cfop_export: snapshot.cfop.export_enabled ? codeText('cfop', snapshot.cfop.export) : null,
    export_enabled: yesNo(snapshot.cfop.export_enabled),
    financial_category: demoFinancialCategory(snapshot.financial_category_uuid)?.name ?? null,
    requires_purchase_order: yesNo(snapshot.requires_purchase_order),
    messages: messageTitles(snapshot.message_uuids),
  };
  const fields = [
    'name',
    'description',
    'is_enabled',
    'operation_type',
    'direction',
    'finality',
    'cfop_inside',
    'cfop_outside',
    'cfop_export',
    'export_enabled',
    'financial_category',
    'requires_purchase_order',
  ];
  for (const { uf, regime } of demoIssuerUfs()) {
    const rule = snapshot.rules.get(uf);
    values[`uf_rule.${uf}`] = rule ? PT.historyValues.ruleOn : PT.historyValues.ruleOff;
    fields.push(`uf_rule.${uf}`);
    // Os valores de cada imposto só entram quando a UF fica com regra (regra retirada = uma linha só).
    if (!after.rules.has(uf)) continue;
    for (const field of taxFieldsFor(regime)) {
      values[`tax.${uf}.${field}`] = readableTax(field, rule?.[field]);
      fields.push(`tax.${uf}.${field}`);
    }
  }
  fields.push('messages');
  return { values, fields };
}

/** F10: quem grava, quem aprovou (segunda checagem) e a versão restaurada. */
interface ChangeExtra {
  author?: ChangeAuthor;
  approved_by?: ChangeAuthor | null;
  restored_version?: number | null;
}

function changeInput(
  op: DemoOperation,
  before: Snapshot,
  after: Snapshot,
  reason: unknown,
  effectiveFrom: unknown,
  extra: ChangeExtra = {}
): DemoChangeInput {
  const b = readable(before, after);
  const a = readable(after, after);
  return {
    area: 'operation',
    record_uuid: op.uuid,
    record_label: after.name,
    before: b.values,
    after: a.values,
    fields: a.fields,
    reason: typeof reason === 'string' ? reason : null,
    effective_from: typeof effectiveFrom === 'string' && effectiveFrom ? effectiveFrom : todayYmd(),
    // F10: quem grava é o login de demonstração por perfil (o usuário de dev grava como a Responsável fiscal).
    author: extra.author ?? demoChangeAuthor(),
    approved_by: extra.approved_by ?? null,
    restored_version: extra.restored_version ?? null,
  };
}

function recordChange(
  op: DemoOperation,
  before: Snapshot,
  after: Snapshot,
  reason: unknown,
  effectiveFrom: unknown,
  extra: ChangeExtra = {}
) {
  const result = recordDemoChange(changeInput(op, before, after, reason, effectiveFrom, extra));
  // F10: o retrato inteiro, para restaurar a versão pelo histórico.
  if (!('error' in result)) rememberDemoSnapshot(result.entry.uuid, before, after);
  return result;
}

// ---- leitura -----------------------------------------------------------------------------------------------------

function ufRuleViews(op: DemoOperation, state: FiscalState): OperationUfRuleView[] {
  const content = contentOf(op);
  const issuers = demoFiscalIssuers();
  return demoIssuerUfs().map(({ uf, regime }) => {
    const values = state.rules.get(uf) ?? null;
    const defaults = content?.regime_defaults[regime] ?? {};
    const origins: OperationUfRuleView['origins'] = {};
    const changedBy: OperationUfRuleView['changed_by'] = {};
    if (values) {
      for (const field of taxFieldsFor(regime)) {
        origins[field] = ruleValueOrigin(values[field], defaults[field]);
        const who = state.changed_by.get(uf)?.[field];
        if (origins[field] === 'changed' && who) changedBy[field] = who;
      }
    }
    return {
      uf,
      regime,
      issuers: issuers.filter((i) => i.uf === uf).map((i) => i.name),
      values: values ? { ...values } : null,
      origins,
      changed_by: changedBy,
      complete: !!values && requiredTaxFields(regime, values).every((field) => filled(values[field])),
    };
  });
}

function detailOf(op: DemoOperation): OperationFiscalDetail {
  const state = stateOf(op);
  const view = demoOperationView(op.uuid);
  const type = demoOperationTypeByUuid(op.operation_type_uuid);
  const template = templateOf(op);
  const content = contentOfTemplate(template);
  return {
    uuid: op.uuid,
    name: op.name,
    description: op.description,
    is_enabled: op.is_enabled,
    template: template
      ? {
          uuid: template.uuid,
          name: template.name,
          usage: content?.usage ?? '',
          example: content?.example ?? '',
          validated_by: content?.validated_by ? { ...content.validated_by } : null,
        }
      : null,
    origin_kind: operationOriginKind(op.name, template?.name),
    operation_type: view?.operation_type ?? null,
    type_description: type?.description ?? null,
    type_links: type ? demoOperationTypeLinks(type.uuid).map((link) => ({ ...link, kind: link.kind as OperationLinkKind })) : [],
    intent_group: content && isIntentGroup(content.intent_group) ? content.intent_group : 'outras',
    direction: directionOf(op),
    generates_financial: op.generates_financial,
    finality: state.finality,
    cfop: { ...state.cfop },
    financial_category: view?.financial_category ?? null,
    requires_purchase_order: op.requires_purchase_order,
    regime_defaults: content ? { ...content.regime_defaults } : {},
    uf_rules: ufRuleViews(op, state),
    messages: demoMessagesOfOperation(op.uuid),
    exceptions: demoExceptionsCoveringOperation(op.uuid),
    usage_90d: state.usage_90d,
    draft_invoices: state.draft_invoices,
    missing: missingOf(op, state),
    similar: findSimilarOperations(candidateOf(op), candidates()).map((o) => ({ uuid: o.uuid, name: o.name })),
    unsupported: unsupportedOf(op, state),
  };
}

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const groupIndex = (group: IntentGroup) => INTENT_GROUPS.indexOf(group);

function intentRows(params: Record<string, any>): OperationIntentRow[] {
  const keyByUuid = new Map<string, string>();
  for (const group of similarOperationGroups(candidates())) for (const op of group.operations) keyByUuid.set(op.uuid, group.key);
  const search = norm(params.search);
  const truthy = (value: unknown) => value === true || value === 'true';
  return demoOperations()
    .map((op): OperationIntentRow => {
      const state = stateOf(op);
      const type = demoOperationTypeByUuid(op.operation_type_uuid);
      const template = templateOf(op);
      const content = contentOfTemplate(template);
      return {
        uuid: op.uuid,
        name: op.name,
        description: op.description,
        template_name: template?.name ?? null,
        origin_kind: operationOriginKind(op.name, template?.name),
        intent_group: content && isIntentGroup(content.intent_group) ? content.intent_group : 'outras',
        direction: directionOf(op),
        operation_type: type ? { uuid: type.uuid, name: type.name } : null,
        cfop: mainCfop(state.cfop),
        usage_90d: state.usage_90d,
        is_enabled: op.is_enabled,
        missing: missingOf(op, state),
        similar_key: keyByUuid.get(op.uuid) ?? null,
        unsupported: unsupportedOf(op, state),
        // 07/12/2026: "Última alteração" na lista (a gravação mais nova do histórico, ou a criação).
        ...demoLastChange('operation', op.uuid),
      };
    })
    .filter((row) => !search || norm(`${row.name} ${row.description ?? ''} ${row.template_name ?? ''} ${row.operation_type?.name ?? ''} ${row.cfop ?? ''}`).includes(search))
    .filter((row) => !params.direction || row.direction === params.direction)
    .filter((row) => !params.group || row.intent_group === params.group)
    .filter((row) => !params.status || (params.status === 'active' ? row.is_enabled : !row.is_enabled))
    .filter((row) => !truthy(params.incomplete) || row.missing.length > 0)
    .filter((row) => !truthy(params.unused) || row.usage_90d === 0)
    .sort((a, b) => groupIndex(a.intent_group) - groupIndex(b.intent_group) || a.name.localeCompare(b.name, 'pt-BR'));
}

// ---- gravação ----------------------------------------------------------------------------------------------------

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

const MISSING = { status: 404, body: null };
const refuse = (message: string, errors: Record<string, string[]> | null = null) => ({ status: 422, body: null, asError: true, message, errors });

/** Frase do seletor de código (C-02) para o problema. */
function codeProblemText(kind: FiscalCodeKind, code: string, problem: FiscalCodeProblem): string {
  const until = describeFiscalCode(ENTRIES, kind, code)?.entry.valid_until;
  const date = until ? until.split('-').reverse().join('/') : '';
  return KIT.codeSelect.problems[problem].replace('{date}', date);
}

const text = (value: unknown): string | null => {
  const trimmed = String(value ?? '').trim();
  return trimmed ? trimmed : null;
};

/** Os valores que a tela mandou para uma regra (códigos como texto; alíquota como número). */
function readTaxValues(regime: TaxRegime, raw: unknown): TaxValues {
  const body = (raw ?? {}) as Record<string, unknown>;
  const values: TaxValues = {};
  for (const field of taxFieldsFor(regime)) {
    if (field === 'icms_rate') {
      const rate = body.icms_rate;
      values.icms_rate = rate === null || rate === undefined || rate === '' ? null : Number(rate);
    } else {
      values[field] = text(body[field]);
    }
  }
  return values;
}

/** Nome já usado por outra Operação (sem diferença de acento nem de maiúsculas)? */
const nameTaken = (name: string, exceptUuid: string | null) =>
  demoOperations().some((o) => o.uuid !== exceptUuid && norm(o.name) === norm(name));

interface ParsedEditable {
  editable: OperationFiscalEditable;
  rules: Map<string, TaxValues>;
  errors: Record<string, string[]>;
}

/** Confere o que a tela mandou, com as mesmas frases da tela. */
function checkEditable(op: DemoOperation, raw: unknown): ParsedEditable {
  const body = (raw ?? {}) as Record<string, any>;
  const errors: Record<string, string[]> = {};
  const add = (key: string, message: string) => {
    if (!errors[key]) errors[key] = [message];
  };
  // 19/12/2026 (decisão 22): Entrada/Saída é da Operação, obrigatória e editável; o Tipo se troca sem filtro de
  // direção (a direção contrária à natureza do Tipo só gera aviso na tela, nunca recusa).
  const sentDirection = body.direction === 'entrada' || body.direction === 'saida' ? (body.direction as OperationDirection) : null;
  if ('direction' in body && !sentDirection) add('direction', FO.operation.form.validation.directionRequired);
  const direction = sentDirection ?? directionOf(op) ?? 'saida';
  const operationTypeUuid =
    typeof body.operation_type_uuid === 'string' && demoOperationTypeByUuid(body.operation_type_uuid)
      ? body.operation_type_uuid
      : op.operation_type_uuid;

  const name = String(body.name ?? '').trim();
  if (!name) add('name', PT.errors.nameRequired);
  else if (nameTaken(name, op.uuid)) add('name', PT.errors.nameTaken);

  // CFOP: só os campos do cenário, na direção da Operação; vazio não bloqueia (a completude só indica).
  const rawCfop = (body.cfop ?? {}) as Partial<CfopScenario>;
  const cfopInput: CfopScenario = {
    inside: text(rawCfop.inside),
    outside: text(rawCfop.outside),
    export: text(rawCfop.export),
    export_enabled: direction === 'saida' && !!rawCfop.export_enabled,
  };
  for (const field of cfopScenarioFields(direction, cfopInput.export_enabled)) {
    const code = cfopInput[field];
    if (!code) continue;
    if (unsupportedCfopReason(code)) {
      add(`cfop.${field}`, PT.errors.unsupported);
      continue;
    }
    const context: FiscalCodeContext = { direction, scope: CFOP_FIELD_SCOPE[field] };
    const problem = checkFiscalCode(ENTRIES, 'cfop', code, context);
    if (problem) add(`cfop.${field}`, codeProblemText('cfop', code, problem));
  }

  const finality = text(body.finality);
  if (finality) {
    const problem = checkFiscalCode(ENTRIES, 'finalidade_nfe', finality);
    if (problem) add('finality', codeProblemText('finalidade_nfe', finality, problem));
  }

  // Regras por UF: só as UFs de emissão; campos do regime; obrigatórios quando a Operação é a fonte (regra 5).
  const rules = new Map<string, TaxValues>();
  const rawRules = Array.isArray(body.uf_rules) ? (body.uf_rules as { uf?: unknown; values?: unknown }[]) : [];
  for (const rawRule of rawRules) {
    const uf = String(rawRule?.uf ?? '').trim().toUpperCase();
    const regime = regimeOfUf(uf);
    if (!regime) {
      add(`uf_rules.${uf || '?'}`, PT.errors.ufNotIssuer);
      continue;
    }
    const values = readTaxValues(regime, rawRule?.values);
    for (const field of requiredTaxFields(regime, values)) {
      if (!filled(values[field])) add(`uf_rules.${uf}.${field}`, PT.errors.taxRequired.replace('{uf}', uf));
    }
    if (filled(values.icms_rate) && (Number.isNaN(Number(values.icms_rate)) || Number(values.icms_rate) < 0 || Number(values.icms_rate) > 100)) {
      add(`uf_rules.${uf}.icms_rate`, PT.errors.rate);
    }
    if (unsupportedTaxReason(values)) add(`uf_rules.${uf}.${regime === 'normal' ? 'icms_cst' : 'icms_csosn'}`, PT.errors.unsupported);
    for (const field of taxFieldsFor(regime)) {
      if (field === 'icms_rate' || !filled(values[field])) continue;
      const kind = TAX_FIELD_KIND[field];
      const code = String(values[field]);
      const context: FiscalCodeContext =
        field === 'icms_cst' ? { regime: 'normal' } : field === 'icms_csosn' ? { regime: 'simples' } : { direction };
      const problem = checkFiscalCode(ENTRIES, kind, code, context);
      if (problem) add(`uf_rules.${uf}.${field}`, codeProblemText(kind, code, problem));
    }
    rules.set(uf, values);
  }

  const known = new Set(demoNoteMessageChoices().map((m) => m.uuid));
  const messageUuids = Array.isArray(body.message_uuids)
    ? [...new Set((body.message_uuids as unknown[]).map((uuid) => String(uuid)).filter((uuid) => known.has(uuid)))]
    : demoMessagesOfOperation(op.uuid).map((m) => m.uuid);

  return {
    editable: {
      name,
      description: text(body.description),
      is_enabled: body.is_enabled !== false,
      direction,
      operation_type_uuid: operationTypeUuid,
      finality,
      cfop: sanitizeCfopScenario(cfopInput, direction),
      financial_category_uuid: text(body.financial_category_uuid),
      requires_purchase_order: !!body.requires_purchase_order,
      uf_rules: [...rules.entries()].map(([uf, values]) => ({ uf, values })),
      message_uuids: messageUuids,
    },
    rules,
    errors,
  };
}

const firstError = (errors: Record<string, string[]>) => Object.values(errors)[0]?.[0] ?? PT.errors.fixBefore;

/** Aplica o estado fiscal novo, marcando quem alterou cada valor que ficou diferente do pacote. */
function applyFiscal(
  op: DemoOperation,
  state: FiscalState,
  next: { finality: string | null; cfop: CfopScenario; rules: Map<string, TaxValues> },
  authorName: string = DEMO_CHANGE_AUTHOR.name
) {
  const content = contentOf(op);
  const now = new Date().toISOString();
  const changedBy = new Map<string, Partial<Record<TaxField, { name: string; at: string }>>>();
  for (const [uf, values] of next.rules) {
    const regime = regimeOfUf(uf);
    if (!regime) continue;
    const defaults = content?.regime_defaults[regime] ?? {};
    const previous = state.rules.get(uf);
    const marks: Partial<Record<TaxField, { name: string; at: string }>> = {};
    for (const field of taxFieldsFor(regime)) {
      if (ruleValueOrigin(values[field], defaults[field]) !== 'changed') continue;
      const same = !!previous && ruleValueOrigin(values[field], previous[field]) === 'package';
      const kept = same ? state.changed_by.get(uf)?.[field] : undefined;
      marks[field] = kept ?? { name: authorName, at: now };
    }
    if (Object.keys(marks).length) changedBy.set(uf, marks);
  }
  state.finality = next.finality;
  state.cfop = { ...next.cfop };
  state.rules = new Map([...next.rules.entries()].map(([uf, values]) => [uf, { ...values }]));
  state.changed_by = changedBy;
}

// ---- Onda F10 (03/12/2026): segunda checagem e restaurar pelo histórico -----------------------------------------

/** Aplica o retrato inteiro na Operação (cadastro, parte fiscal e mensagens). */
function applySnapshot(op: DemoOperation, state: FiscalState, after: Snapshot, authorName: string): DemoOperation {
  const patched = patchDemoOperation(op.uuid, {
    name: after.name,
    description: after.description,
    is_enabled: after.is_enabled,
    operation_type_uuid: after.operation_type_uuid,
    direction: after.direction,
    financial_category_uuid: after.financial_category_uuid,
    requires_purchase_order: after.requires_purchase_order,
  });
  applyFiscal(op, state, { finality: after.finality, cfop: after.cfop, rules: after.rules }, authorName);
  setDemoOperationMessages(op.uuid, after.message_uuids);
  return patched ?? op;
}

/**
 * Grava a Operação pelo "Salvar" ou pelo restaurar do histórico. Com "Exigir segunda checagem" ligada (ESP-04,
 * regra 7), a alteração vai para a fila "Aguardando aprovação" e a Operação não muda até outra pessoa aprovar; ao
 * aprovar, grava sobre o que a Operação tiver naquela hora (premissa PF10-2: "Restaurar o padrão" e "Desativar
 * cópias parecidas" seguem gravando direto).
 */
function saveOperation(
  op: DemoOperation,
  after: Snapshot,
  reason: unknown,
  effectiveFrom: unknown,
  extra: ChangeExtra = {}
): { entry: ChangeLogEntry; pending: boolean; op: DemoOperation } | { error: string } {
  const state = stateOf(op);
  const before = snapshotOf(op, state);
  const author = extra.author ?? demoChangeAuthor();
  if (secondCheckApplies(demoChangeLogSettings(), 'operation')) {
    const queued = queueDemoChange(
      changeInput(op, before, after, reason, effectiveFrom, { ...extra, author }),
      (approvedBy) => {
        const current = findOperation(op.uuid);
        if (!current) return { error: PT.errors.fixBefore };
        const currentState = stateOf(current);
        const recorded = recordChange(current, snapshotOf(current, currentState), after, reason, effectiveFrom, {
          ...extra,
          author,
          approved_by: approvedBy,
        });
        if ('error' in recorded) return recorded;
        applySnapshot(current, currentState, after, author.name);
        return recorded;
      }
    );
    return 'error' in queued ? queued : { entry: queued.entry, pending: true, op };
  }
  const recorded = recordChange(op, before, after, reason, effectiveFrom, { ...extra, author });
  if ('error' in recorded) return recorded;
  return { entry: recorded.entry, pending: false, op: applySnapshot(op, state, after, author.name) };
}

const isYes = (value: ChangeValue) => value === true || value === PT.historyValues.yes;

/**
 * Sem o retrato inteiro (gravações da semente), restaura campo a campo o que o cadastro guarda por valor: nome,
 * descrição, situação, "exige ordem" e categoria (pelo nome). Outro campo ⇒ `null` (abra a Operação).
 */
function snapshotFromPlan(current: Snapshot, plan: RestorePlan): Snapshot | null {
  const next: Snapshot = { ...current, cfop: { ...current.cfop }, rules: new Map(current.rules), message_uuids: [...current.message_uuids] };
  for (const { field, after: value } of plan.changes) {
    if (field === 'name' && typeof value === 'string') next.name = value;
    else if (field === 'description') next.description = typeof value === 'string' ? value : null;
    else if (field === 'is_enabled') next.is_enabled = value === true || value === PT.status.active;
    else if (field === 'requires_purchase_order') next.requires_purchase_order = isYes(value);
    else if (field === 'financial_category') {
      const found = value === null ? null : DEMO_FINANCIAL_CATEGORIES.find((c) => c.name === value);
      if (found === undefined) return null;
      next.financial_category_uuid = found?.uuid ?? null;
    } else return null;
  }
  return next;
}

registerDemoRestorer('operation', ({ record_uuid, versions, plan, reason, effective_from, author }) => {
  const op = findOperation(record_uuid);
  if (!op) return { error: languageGovernance.history.errors.restoreMissing };
  const saved = demoSnapshotOfVersion<Snapshot>(versions, plan.version);
  const target = saved
    ? { ...saved, cfop: { ...saved.cfop }, rules: new Map(saved.rules), message_uuids: [...saved.message_uuids] }
    : snapshotFromPlan(snapshotOf(op, stateOf(op)), plan);
  if (!target) return { error: languageGovernance.history.errors.restoreSnapshot };
  const result = saveOperation(op, target, reason, effective_from, { author, restored_version: plan.version });
  return 'error' in result ? result : { entry: result.entry, pending: result.pending };
});

/** O padrão do modelo (finalidade, códigos do CFOP e regras por UF); o interruptor de exportação fica. */
function packageDefaultsOf(op: DemoOperation, state: FiscalState) {
  const content = contentOf(op);
  if (!content) return null;
  const direction = directionOf(op) ?? 'saida';
  const rules = new Map<string, TaxValues>();
  for (const { uf, regime } of demoIssuerUfs()) {
    const values = packageRule(content, regime);
    if (values) rules.set(uf, values);
  }
  const cfop: CfopScenario = {
    inside: content.cfop.inside,
    outside: content.cfop.outside,
    export: direction === 'saida' ? content.cfop.export : null,
    export_enabled: direction === 'saida' && state.cfop.export_enabled,
  };
  return { finality: content.finality, cfop, rules };
}

// ---- pacote ------------------------------------------------------------------------------------------------------

/** Os modelos do pacote; a prontidão sai nos regimes dados (padrão: os dos emissores do contratante). */
function packageItems(forRegimes?: readonly TaxRegime[]): OperationPackageItem[] {
  const regimes = forRegimes ? [...forRegimes] : [...new Set(demoIssuerUfs().map((i) => i.regime))];
  const inUse = new Set(demoOperations().map((o) => o.template_uuid));
  return demoOperationTemplates()
    .flatMap((template): OperationPackageItem[] => {
      const content = contentOfTemplate(template);
      const type = demoOperationTypeByUuid(template.operation_type_uuid);
      if (!content || !type) return [];
      const unsupported = unsupportedScenario({ cfop: content.cfop, regime_defaults: content.regime_defaults, declared: content.unsupported });
      return [
        {
          uuid: template.uuid,
          name: template.name,
          intent_group: content.intent_group,
          operation_type: { uuid: type.uuid, name: type.name },
          // 19/12/2026: a direção com que a Operação nasce do modelo (a natureza do Tipo).
          direction: type.nature_direction ?? 'entrada',
          usage: content.usage,
          example: content.example,
          cfop: { ...content.cfop },
          validated_by: content.validated_by ? { ...content.validated_by } : null,
          unsupported,
          readiness: regimes.map((regime) => ({ regime, status: templateReadiness(content, regime) })),
          in_use: inUse.has(template.uuid),
        },
      ];
    })
    .sort((a, b) => groupIndex(a.intent_group) - groupIndex(b.intent_group) || a.name.localeCompare(b.name, 'pt-BR'));
}

/** Nome livre para o modelo: o próprio nome ou com " (2)", " (3)"… */
function freeName(base: string): string {
  if (!nameTaken(base, null)) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base} (${n})`;
    if (!nameTaken(candidate, null)) return candidate;
  }
}

// ---- prévia de um item -------------------------------------------------------------------------------------------

function previewOf(op: DemoOperation, input: Record<string, any>): OperationItemPreview | null {
  const issuer = demoFiscalIssuers().find((i) => i.uuid === input.issuer_uuid);
  const product = demoFiscalProducts().find((p) => p.uuid === input.product_uuid);
  if (!issuer || !product) return null;
  const state = stateOf(op);
  const type = demoOperationTypeByUuid(op.operation_type_uuid);
  const direction = directionOf(op) ?? 'saida';
  const destinationUf = String(input.destination_uf ?? '').trim().toUpperCase() || issuer.uf;
  const on = typeof input.on === 'string' && input.on ? input.on : todayYmd();
  const scope = destinationScope(issuer.uf, destinationUf);
  // Decisão do dono, 07/12/2026 (substitui a de 04/12/2026): a exceção fiscal em vigor que cobre o item vence a regra
  // da Operação para a UF do emissor, que vence o produto e o grupo. A prévia mostra o mesmo que a nota.
  const fiscal = product.fiscal;
  const taxes = resolveTaxation({
    regime: issuer.regime,
    issuer_uf: issuer.uf,
    rules: rulesOf(state),
    exceptions: exceptionsFor(
      demoTaxExceptions(),
      { product_uuid: product.uuid, product_type: product.product_type, product_group_uuid: product.group_uuid ?? null, operation_uuid: op.uuid, uf: issuer.uf },
      on
    ),
    product: {
      icms_cst: fiscal.icms_cst,
      icms_csosn: fiscal.icms_csosn,
      icms_rate: fiscal.icms_rate,
      pis_cst: fiscal.pis_cst,
      cofins_cst: fiscal.cofins_cst,
      ipi_cst: fiscal.ipi_cst,
    },
  });
  const noteValues: NoteMessageValues = {
    emissor: issuer.name,
    uf_emissor: issuer.uf,
    destinatario: PREVIEW_RECIPIENT,
    uf_destino: destinationUf,
    fazenda: issuer.name,
  };
  const [assembled] = assembleItemMessages(
    demoNoteMessageRules(),
    { operation_uuid: op.uuid, issuer_uf: issuer.uf, issuer_uuid: issuer.uuid, farm_uuid: null, scope, on },
    [
      {
        key: product.uuid,
        product_uuid: product.uuid,
        values: { produto: product.name, ncm: fiscal.ncm ?? '', quantidade: PREVIEW_QUANTITY, unidade: fiscal.tax_unit ?? 'UN' },
      },
    ],
    noteValues
  );
  // Compatibilidade de Compras (o Tipo não tem mais "Tipos de produto aceitos" na tela; 19/12/2026).
  const accepted = type?.compat.accepted_product_types ?? [];
  return {
    scope,
    cfop: cfopForDestination(state.cfop, direction, scope),
    regime: issuer.regime,
    issuer_uf: issuer.uf,
    taxes,
    messages: assembled?.texts ?? [],
    message_length: assembled?.length ?? 0,
    message_over_limit: assembled?.over_limit ?? false,
    product_not_accepted: !product.product_type || !accepted.includes(product.product_type),
    // Ajustes fiscais de 18–21/12/2026 (decisão do dono de 21/12): a alíquota de PIS/COFINS vem do emissor ("Do
    // emissor"); no regime normal, emissor sem ela gera a pendência (o Simples zera PIS/COFINS na linha dele).
    ...issuerPisCofins(issuer),
  };
}

/** Alíquotas de PIS/COFINS do emissor para a prévia e a pendência quando faltam (regime normal). */
function issuerPisCofins(issuer: { regime: 'normal' | 'simples'; perc_pis_padrao: number | null; perc_cofins_padrao: number | null }) {
  if (issuer.regime !== 'normal') return { issuer_rates: null, pendencies: [] as string[] };
  const missing = issuer.perc_pis_padrao === null || issuer.perc_cofins_padrao === null;
  return {
    issuer_rates: { pis_rate: issuer.perc_pis_padrao, cofins_rate: issuer.perc_cofins_padrao },
    pendencies: missing ? ['issuer_pis_cofins_rate_missing'] : [],
  };
}

// ---- NF-e (onda F6, 03/12/2026) ---------------------------------------------------------------------------------

/**
 * Onda F6: o que a NF-e precisa da Operação (fonte única da parte fiscal: CFOP do cenário, regras por UF, cenário
 * que o Cerne não emite, efeitos do tipo e a descrição de uso do modelo para o seletor por intenção). Cópia.
 */
export interface DemoNfeOperation {
  uuid: string;
  name: string;
  is_enabled: boolean;
  direction: OperationDirection | null;
  finality: string | null;
  cfop: CfopScenario;
  rules: OperationUfRule[];
  unsupported: UnsupportedReason | null;
  intent_group: IntentGroup;
  usage: string;
  example: string;
  operation_type: {
    uuid: string;
    name: string;
    generates_financial: boolean;
    moves_stock: boolean;
    /** Estoque com terceiro (armazém geral, parceria rural; presunção 3, 04/12/2026). */
    stock_with_third_party: boolean;
    accepted_product_types: string[];
  } | null;
  financial_category_uuid: string | null;
}

function nfeOperationOf(op: DemoOperation): DemoNfeOperation {
  const state = stateOf(op);
  const type = demoOperationTypeByUuid(op.operation_type_uuid);
  const content = contentOf(op);
  return {
    uuid: op.uuid,
    name: op.name,
    is_enabled: op.is_enabled,
    direction: directionOf(op),
    finality: state.finality,
    cfop: { ...state.cfop },
    rules: rulesOf(state).map((rule) => ({ ...rule, values: { ...rule.values } })),
    unsupported: unsupportedOf(op, state),
    intent_group: content && isIntentGroup(content.intent_group) ? content.intent_group : 'outras',
    usage: content?.usage ?? '',
    example: content?.example ?? '',
    // 19/12/2026: "gera financeiro" é da Operação; os tipos de produto ficam por compatibilidade (NF-e e Compras).
    operation_type: type
      ? {
          uuid: type.uuid,
          name: type.name,
          generates_financial: op.generates_financial,
          moves_stock: type.moves_stock,
          stock_with_third_party: type.moves_stock && !!type.stock_with_third_party,
          accepted_product_types: [...type.compat.accepted_product_types],
        }
      : null,
    financial_category_uuid: op.financial_category_uuid,
  };
}

/** Onda F6: uma Operação para a nota; `null` quando não existe. */
export function demoNfeOperation(uuid: string | null | undefined): DemoNfeOperation | null {
  const op = uuid ? findOperation(uuid) : null;
  return op ? nfeOperationOf(op) : null;
}

/** Onda F6: todas as Operações (ativas ou não), com a parte fiscal. */
export function demoNfeOperations(): DemoNfeOperation[] {
  return demoOperations().map(nfeOperationOf);
}

/** Onda F6: soma (ou tira) notas em digitação da Operação (impacto, C-03), sem ficar negativo. */
export function demoAddOperationDrafts(uuid: string, delta: number): void {
  const op = findOperation(uuid);
  if (!op) return;
  const state = stateOf(op);
  state.draft_invoices = Math.max(0, state.draft_invoices + delta);
}

// ---- Onda F9 (03/12/2026): assistente de implantação fiscal (`fiscalSetupDemo.ts`) -------------------------------

/** Os modelos do pacote com a prontidão nos regimes dados (o regime do emissor que está sendo configurado). */
export function demoPackageItems(regimes: readonly TaxRegime[]): OperationPackageItem[] {
  return packageItems(regimes);
}

/**
 * Cria as Operações dos modelos ("Usar modelos" e o passo 4 do assistente): reaplicar não duplica nem sobrescreve
 * (ESP-13, regra 6 e aceite 3); cenário não suportado não entra.
 */
export function demoApplyPackageTemplates(uuids: readonly string[]): { created: { uuid: string; name: string; template_uuid: string }[]; skipped: number } {
  const items = new Map(packageItems().map((item) => [item.uuid, item]));
  const created: { uuid: string; name: string; template_uuid: string }[] = [];
  let skipped = 0;
  for (const uuid of new Set(uuids)) {
    const item = items.get(uuid);
    if (!item || item.in_use || item.unsupported) {
      skipped += 1;
      continue;
    }
    const operation = addDemoOperationFromTemplate(uuid, { name: freeName(item.name) });
    if (operation) created.push({ uuid: operation.uuid, name: operation.name, template_uuid: uuid });
    else skipped += 1;
  }
  return { created, skipped };
}

/** As Operações ativas do contratante que ainda não estão prontas (C-10), para o checklist. */
export function demoIncompleteOperationsCount(): number {
  return demoOperations().filter((op) => op.is_enabled && missingOf(op, stateOf(op)).length > 0).length;
}

// ---- testes ------------------------------------------------------------------------------------------------------

/** Volta o estado fiscal ao começo (testes). O histórico semeado não se repete. */
export function resetOperationFiscalDemo(): void {
  states.clear();
}

// ---- rotas -------------------------------------------------------------------------------------------------------

const BASE = '\\/prototype\\/fiscal-operations';
const route = (suffix: string) => new RegExp(`^${BASE}${suffix}$`);

export const operationFiscalDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: route('\\/by-intent'),
    handler: ({ params }) => ({ body: intentRows(params ?? {}) }),
  },
  {
    method: 'get',
    pattern: route('\\/fiscal-options'),
    handler: (): { body: OperationFiscalOptions } => ({
      body: {
        issuers: demoFiscalIssuers().map((i) => ({ uuid: i.uuid, name: i.name, uf: i.uf, regime: i.regime })),
        products: demoFiscalProducts().map((p) => ({ uuid: p.uuid, name: p.name })),
        ufs: [...(DEMO_FISCAL_CATALOGS.uf ?? []).map((entry) => entry.code), 'EX'],
        messages: demoNoteMessageChoices(),
      },
    }),
  },
  {
    method: 'get',
    pattern: route('\\/package'),
    handler: () => ({ body: packageItems() }),
  },
  {
    method: 'post',
    pattern: route('\\/package\\/apply'),
    handler: ({ body }) => {
      const input = parseBody(body);
      const uuids: string[] = Array.isArray(input.template_uuids) ? [...new Set((input.template_uuids as unknown[]).map(String))] : [];
      if (!uuids.length) return refuse(PT.errors.packageEmpty, { template_uuids: [PT.errors.packageEmpty] });
      // Reaplicar não duplica nem sobrescreve (ESP-13, regra 6 e aceite 3); cenário não suportado não entra.
      const { created, skipped } = demoApplyPackageTemplates(uuids);
      return { body: { created: created.map(({ uuid, name }) => ({ uuid, name })), skipped } };
    },
  },
  {
    method: 'post',
    pattern: route('\\/deactivate-copies'),
    handler: ({ body }) => {
      const input = parseBody(body);
      const keep = findOperation(String(input.keep_uuid ?? ''));
      const keepKey = keep && keep.is_enabled ? similarityKey(candidateOf(keep)) : null;
      const group = keepKey ? similarOperationGroups(candidates()).find((g) => g.key === keepKey) : undefined;
      if (!keep || !group) return refuse(PT.errors.keepRequired, { keep_uuid: [PT.errors.keepRequired] });
      const wanted: string[] = Array.isArray(input.deactivate_uuids) ? [...new Set((input.deactivate_uuids as unknown[]).map(String))] : [];
      const inGroup = new Set(group.operations.map((o) => o.uuid));
      if (!wanted.length || wanted.some((uuid) => uuid === keep.uuid || !inGroup.has(uuid))) {
        return refuse(PT.errors.nothingToDeactivate, { deactivate_uuids: [PT.errors.nothingToDeactivate] });
      }
      // O registro confere motivo e vigência antes de qualquer mudança: ou desativa todas, ou nenhuma.
      const targets = wanted.map((uuid) => findOperation(uuid) as DemoOperation);
      for (const target of targets) {
        const state = stateOf(target);
        const before = snapshotOf(target, state);
        const recorded = recordChange(target, before, { ...before, is_enabled: false }, input.reason, input.effective_from);
        if ('error' in recorded) return refuse(recorded.error);
      }
      for (const target of targets) patchDemoOperation(target.uuid, { is_enabled: false });
      return { body: { deactivated: targets.length } };
    },
  },
  {
    method: 'get',
    pattern: route('\\/([^/]+)\\/fiscal'),
    handler: ({ match }) => {
      const op = findOperation(match[1]);
      return op ? { body: detailOf(op) } : MISSING;
    },
  },
  {
    method: 'put',
    pattern: route('\\/([^/]+)\\/fiscal'),
    handler: ({ match, body }) => {
      const op = findOperation(match[1]);
      if (!op) return MISSING;
      const input = parseBody(body);
      const { editable, rules, errors } = checkEditable(op, input.operation);
      if (Object.keys(errors).length) return refuse(firstError(errors), errors);

      const after: Snapshot = {
        name: editable.name,
        description: editable.description,
        is_enabled: editable.is_enabled,
        operation_type_uuid: editable.operation_type_uuid ?? op.operation_type_uuid,
        direction: editable.direction ?? op.direction,
        financial_category_uuid: editable.financial_category_uuid,
        requires_purchase_order: editable.requires_purchase_order,
        finality: editable.finality,
        cfop: editable.cfop,
        rules,
        message_uuids: editable.message_uuids,
      };
      // Categoria e "exige ordem" só valem nas Operações que aceitam: o histórico mostra o que fica gravado.
      // 19/12/2026: o "gera financeiro" é da Operação.
      if (!op.generates_financial) after.financial_category_uuid = op.financial_category_uuid;
      // F10: com a segunda checagem ligada, a alteração espera a aprovação (`pending_change`); a Operação não muda.
      const saved = saveOperation(op, after, input.reason, input.effective_from);
      if ('error' in saved) return refuse(saved.error);
      return { body: saved.pending ? { ...detailOf(op), pending_change: saved.entry } : detailOf(saved.op) };
    },
  },
  {
    method: 'delete',
    pattern: route('\\/([^/]+)\\/fiscal'),
    handler: ({ match }) => {
      const op = findOperation(match[1]);
      if (!op) return MISSING;
      const state = stateOf(op);
      // Operação com uso não é excluída, só desativada (ESP-08, regra 11).
      if (state.usage_90d > 0 || state.draft_invoices > 0) return refuse(PT.errors.inUse);
      setDemoOperationMessages(op.uuid, []);
      removeDemoOperation(op.uuid);
      states.delete(op.uuid);
      return { status: 204, body: null };
    },
  },
  {
    method: 'get',
    pattern: route('\\/([^/]+)\\/impact'),
    handler: ({ match }): { body: OperationImpact } | typeof MISSING => {
      const op = findOperation(match[1]);
      if (!op) return MISSING;
      const state = stateOf(op);
      return {
        body: {
          drafts: state.draft_invoices,
          exceptions: demoExceptionsCoveringOperation(op.uuid).filter((e) => e.status === 'active' || e.status === 'scheduled').length,
          messages: demoMessagesOfOperation(op.uuid).length,
          draft_link: state.draft_invoices > 0 ? '/fiscal/nfe-emitidas' : null,
        },
      };
    },
  },
  {
    method: 'get',
    pattern: route('\\/([^/]+)\\/compare'),
    handler: ({ match }) => {
      const op = findOperation(match[1]);
      if (!op) return MISSING;
      const state = stateOf(op);
      const defaults = packageDefaultsOf(op, state);
      if (!defaults) return { body: [] };
      const rows: OperationCompareRow[] = [];
      const push = (field: string, uf: string | null, current: string | null, template: string | null) =>
        rows.push({ field, uf, current, template, differs: (current ?? '') !== (template ?? '') });
      push('finality', null, codeText('finalidade_nfe', state.finality), codeText('finalidade_nfe', defaults.finality));
      const direction = directionOf(op) ?? 'saida';
      for (const field of cfopScenarioFields(direction, state.cfop.export_enabled) as CfopScenarioField[]) {
        push(`cfop_${field}`, null, codeText('cfop', state.cfop[field]), codeText('cfop', defaults.cfop[field]));
      }
      for (const { uf, regime } of demoIssuerUfs()) {
        const current = state.rules.get(uf);
        const template = defaults.rules.get(uf);
        if (!current && !template) continue;
        for (const field of taxFieldsFor(regime)) push(field, uf, readableTax(field, current?.[field]), readableTax(field, template?.[field]));
      }
      return { body: rows };
    },
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/restore'),
    handler: ({ match, body }) => {
      const op = findOperation(match[1]);
      if (!op) return MISSING;
      const state = stateOf(op);
      const defaults = packageDefaultsOf(op, state);
      if (!defaults) return refuse(PT.errors.noTemplate);
      const input = parseBody(body);
      const before = snapshotOf(op, state);
      const after: Snapshot = { ...before, finality: defaults.finality, cfop: defaults.cfop, rules: defaults.rules };
      const recorded = recordChange(op, before, after, input.reason, input.effective_from);
      if ('error' in recorded) return refuse(recorded.error);
      applyFiscal(op, state, defaults);
      return { body: detailOf(op) };
    },
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/preview'),
    handler: ({ match, body }) => {
      const op = findOperation(match[1]);
      if (!op) return MISSING;
      const preview = previewOf(op, parseBody(body));
      return preview ? { body: preview } : MISSING;
    },
  },
  // Criação a partir do modelo (antes da rota de `fiscalOperationsDemo.ts`): as recusas da tela, com a mesma frase.
  {
    method: 'post',
    pattern: route(''),
    handler: ({ body }) => {
      const input = parseBody(body);
      const template = demoOperationTemplates().find((t) => t.uuid === input.template_uuid) ?? null;
      if (!template) return refuse(PT.errors.templateRequired, { template_uuid: [PT.errors.templateRequired] });
      const content = contentOfTemplate(template);
      if (content && unsupportedScenario({ cfop: content.cfop, regime_defaults: content.regime_defaults, declared: content.unsupported })) {
        return refuse(PT.errors.templateUnavailable, { template_uuid: [PT.errors.templateUnavailable] });
      }
      const name = String(input.name ?? '').trim();
      if (!name) return refuse(PT.errors.nameRequired, { name: [PT.errors.nameRequired] });
      if (nameTaken(name, null)) return refuse(PT.errors.nameTaken, { name: [PT.errors.nameTaken] });
      const created = addDemoOperationFromTemplate(template.uuid, {
        name,
        description: text(input.description),
        is_enabled: input.is_enabled !== false,
        // 19/12/2026: Entrada/Saída escolhida na criação (sem ela, a natureza do Tipo do modelo).
        direction: input.direction === 'entrada' || input.direction === 'saida' ? input.direction : null,
      });
      if (!created) return refuse(PT.errors.templateRequired, { template_uuid: [PT.errors.templateRequired] });
      if (input.financial_category_uuid !== undefined || input.requires_purchase_order !== undefined) {
        patchDemoOperation(created.uuid, {
          ...(input.financial_category_uuid !== undefined ? { financial_category_uuid: text(input.financial_category_uuid) } : {}),
          ...(input.requires_purchase_order !== undefined ? { requires_purchase_order: !!input.requires_purchase_order } : {}),
        });
      }
      return { status: 201, body: demoOperationView(created.uuid) };
    },
  },
];
