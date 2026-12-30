// -----------------------------------------------------------------------------
// DEV MOCKS — OPERAÇÃO COMPLETA de DEMONSTRAÇÃO (T-05, T-06, ESP-08, ESP-13; onda F5 da fila fiscal, 03/12/2026;
// ficha igual à do front oficial em 29/12/2026; não portar).
//
// A lista de Operações continua em `fiscalOperationsDemo.ts` (fonte única: nome, tipo, modelo, situação, categoria,
// "Exige OC?"); aqui mora a ficha de cada Operação, num `Map` por uuid criado na primeira leitura:
//   - finalidade da NF-e, CFOPs e tributação padrão por regime vêm do modelo (`TEMPLATE_FISCAL`); a regra por UF só
//     existe quando alguém cria. A Operação 13 nasce sem o padrão do Simples (a incompleta, sem tributação para GO); a
//     17 tem uma regra para TO (alíquota de 7%) e o CFOP especial de Exportação;
//   - configurações e financeiro nascem da sugestão do Tipo (`suggestedSettings`, `suggestedFinancialTax`);
//   - as mensagens são as linhas de `noteMessagesDemo.ts` (a mensagem mostra as mesmas);
//   - uso em 90 dias e notas em digitação da semente (`OPERATION_FISCAL_SEED`); Operação nova começa sem uso.
// Recusa o mesmo que a tela, com a mesma frase (critério geral 11): `operationRecordErrors` com
// `languageOperationRecord.validation`, `languageOperationFiscal.errors` e, nos códigos,
// `languageFiscalKit.codeSelect.problems`. Toda gravação passa pelo registro de alterações (motivo obrigatório).
// Onda F10 (03/12/2026): quem grava é o login de demonstração por perfil; com "Exigir segunda checagem" ligada, o
// Salvar vai para a fila "Aguardando aprovação" (a resposta traz `pending_change` e a Operação não muda até outra
// pessoa aprovar); cada gravação guarda o retrato inteiro e o histórico restaura uma versão (`saveOperation`).
//
// Caminhos (todos sob /prototype/fiscal-operations; registrados ANTES de `fiscalOperationsDemoRoutes`):
//   GET    /by-intent?search&direction&group&status&incomplete&unused   lista por intenção (T-05)
//   GET    /fiscal-options                                              emissores, produtos, UFs, mensagens, fazendas
//   GET    /package · POST /package/apply                               pacote padrão ("Usar modelos")
//   POST   /deactivate-copies                                           desativar cópias parecidas
//   GET    /:uuid/fiscal · PUT /:uuid/fiscal · DELETE /:uuid/fiscal     detalhe, gravar, excluir sem uso
//   GET    /:uuid/impact · GET /:uuid/compare · POST /:uuid/restore     impacto, comparar e restaurar o padrão
//   POST   /:uuid/preview                                               prévia de um item (CFOP e tributação)
//   POST   /prototype/fiscal-operations                                 criar pela ficha (`operation`) ou pelo modelo
// Só com `FISCAL_PROTOTYPE`. O conteúdo fiscal é de demonstração (D-11, Q-02); pessoas fictícias.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalKit } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageFiscalOperations as FO } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import { languageGovernance } from '@/constants/languages/languagePtBr/languageGovernance';
import { languageOperationFiscal } from '@/constants/languages/languagePtBr/languageOperationFiscal';
import { languageOperationRecord as RT } from '@/constants/languages/languagePtBr/languageOperationRecord';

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
import {
  CREDIT_NOTE_TYPES,
  DEBIT_NOTE_TYPES,
  defaultPisCofins,
  defaultTaxRow,
  DOCUMENT_SITUATION_CODES,
  effectiveUfRules,
  emptyFourCfops,
  emptySpecialCfop,
  exportCfopOf,
  type FourCfops,
  MAIN_CFOP_FIELDS,
  OPERATION_REGIMES,
  type OperationFinancialTax,
  type OperationRecordFields,
  operationRecordErrors,
  type OperationSettings,
  type OperationSpecialCfop,
  type OperationTaxRow,
  PRICE_TYPE_CODES,
  sanitizeRecord,
  SERVICE_KINDS,
  SPECIAL_CFOP_KINDS,
  SPECIAL_CFOP_SLOTS,
  SPECIAL_CST_KINDS,
  SPED_PAYMENT_CODES,
  STOCK_CONTROL_CODES,
  STOCK_MOVEMENT_CODES,
  suggestedFinancialTax,
  suggestedSettings,
  TAX_DIRECTIONS,
  TAX_ORIGINS,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationRecordRules';
import type { OperationDirection, OperationLinkKind } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { operationCodeErrors, TAX_CODE_KIND } from '@/pages/CadastrosBase/OperacoesFiscais/prototype/operationFiscalForm';
import { findSimilarOperations, type SimilarCandidate, similarOperationGroups, similarityKey } from '@/pages/CadastrosBase/OperacoesFiscais/similarOperations';
import type {
  OperationCompareRow,
  OperationFiscalDetail,
  OperationFiscalOptions,
  OperationImpact,
  OperationIntentRow,
  OperationItemPreview,
  OperationPackageItem,
  OperationUsageByKind,
} from '@/pages/Fiscal/prototype/operationFiscalService';
import {
  type ChangeAuthor,
  type ChangeLogEntry,
  type ChangeValue,
  type RestorePlan,
  secondCheckApplies,
} from '@/utils/changeLogRules';
import { type CfopScenario, cfopForDestination, destinationScope, mainCfop } from '@/utils/cfopScenario';
import {
  describeFiscalCode,
  type FiscalCodeEntry,
  type FiscalCodeKind,
  fiscalCodeLabel,
  type TaxRegime,
  todayYmd,
} from '@/utils/fiscalCodeRules';
import { NOTE_MESSAGE_LINK_SCOPES, type NoteMessageLinkScope, type OperationMessageLine } from '@/utils/noteMessageLinks';
import { assembleItemMessages, type NoteMessageValues } from '@/utils/noteMessages';
import { type OperationUfRule, resolveTaxation, type TaxField, taxFieldsFor, type TaxValue, type TaxValues } from '@/utils/taxPrecedence';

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
  addDemoOperation,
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
import { demoMessageLinesOf, demoNoteMessageChoices, demoNoteMessageRules, setDemoMessageLines } from './noteMessagesDemo';
import { OPERATION_FISCAL_SEED, TEMPLATE_FISCAL, type TemplateFiscalContent } from './operationPackageData';
import { demoFiscalProducts } from './productFiscalDemo';
import { DEMO_FARMS } from './purchaseParametersDemo';

const PT = languageOperationFiscal;
const KIT = languageFiscalKit;

/** Todas as listas fiscais numa só (a conferência dos códigos lê daqui; fonte única). */
const ENTRIES: FiscalCodeEntry[] = Object.values(DEMO_FISCAL_CATALOGS).flat();

/** Tamanho da Descrição na ficha. */
const NAME_LIMIT = 80;
/** Destinatário fictício da prévia (variável {destinatario}). */
const PREVIEW_RECIPIENT = 'Cerealista Horizonte Ltda';
/** Quantidade de exemplo da prévia (variável {quantidade}). */
const PREVIEW_QUANTITY = '30.000';

const FARMS = Object.values(DEMO_FARMS).map((farm) => ({ uuid: farm.uuid, name: farm.description }));

// ---- estado fiscal por Operação ----------------------------------------------------------------------------------

/** A ficha guardada; as mensagens ficam em `noteMessagesDemo.ts`. */
interface FiscalState extends Omit<OperationRecordFields, 'message_lines'> {
  finality: string | null;
  usage_90d: number;
  draft_invoices: number;
}

const states = new Map<string, FiscalState>();
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** Regra de TO na Operação 17 (semente do histórico). */
const SEED_CHANGE_AT = '2026-11-20T14:10:00.000Z';

const numberOf = (uuid: string | null | undefined, prefix: string): number | null => {
  const match = uuid ? new RegExp(`^${prefix}-(\\d{3})$`).exec(uuid) : null;
  return match ? Number(match[1]) : null;
};

/** O Id que a pessoa vê; as Operações criadas na sessão seguem depois das da semente. */
const codeOf = (uuid: string): string => {
  const created = /^demo-op-new-(\d+)$/.exec(uuid);
  return String(created ? 1000 + Number(created[1]) : (numberOf(uuid, 'demo-op') ?? uuid));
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

const filled = (value: TaxValue | undefined): value is string | number =>
  value !== null && value !== undefined && String(value).trim() !== '';

/** Os quatro CFOPs do modelo: os de não contribuinte ficam vazios (repetem os de contribuinte). */
const templateCfops = (content: TemplateFiscalContent | null): FourCfops => ({
  ...emptyFourCfops(),
  inside: content?.cfop.inside ?? null,
  outside: content?.cfop.outside ?? null,
});

/** A tributação padrão do modelo, uma linha por regime com valores. */
function templateTaxation(content: TemplateFiscalContent | null): OperationTaxRow[] {
  return OPERATION_REGIMES.flatMap((regime) => {
    const defaults = content?.regime_defaults[regime];
    if (!defaults) return [];
    const values = Object.fromEntries(taxFieldsFor(regime).filter((f) => filled(defaults[f])).map((f) => [f, defaults[f]])) as TaxValues;
    return [{ regime, uf: null, values }];
  });
}

let historySeeded = false;

/** Histórico inicial da Operação 17 (a regra de TO), uma vez só. */
function seedHistory(): void {
  if (historySeeded) return;
  historySeeded = true;
  const seeds: Omit<ChangeLogEntry, 'uuid'>[] = [];
  for (const [n, seed] of Object.entries(OPERATION_FISCAL_SEED)) {
    const rule = seed.changed_rule;
    if (!rule) continue;
    const uuid = `demo-op-${String(n).padStart(3, '0')}`;
    const op = demoOperations().find((o) => o.uuid === uuid);
    const regime = regimeOfUf(rule.uf);
    if (!op || !regime) continue;
    const base = contentOf(op)?.regime_defaults[regime] ?? {};
    seeds.push({
      area: 'operation',
      record_uuid: uuid,
      record_label: op.name,
      changes: (Object.keys(rule.values) as TaxField[]).map((field) => ({
        field: `tax.${rule.uf}.${field}`,
        before: readableTax(field, base[field]),
        after: readableTax(field, rule.values[field]),
      })),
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
  const type = demoOperationTypeByUuid(op.operation_type_uuid);
  const isReturn = content?.intent_group === 'devolucoes';
  const withoutRegimes = new Set((seed?.without_rule_for ?? []).map(regimeOfUf));
  const taxation = templateTaxation(content).filter((row) => !withoutRegimes.has(row.regime));
  const changed = seed?.changed_rule;
  const changedRegime = changed ? regimeOfUf(changed.uf) : null;
  if (changed && changedRegime) taxation.push({ regime: changedRegime, uf: changed.uf, values: { ...changed.values } });
  const exportCode = direction === 'saida' && seed?.export_enabled ? (content?.cfop.export ?? null) : null;
  return {
    finality: content?.finality ?? null,
    document_situation_code: '00',
    settings: suggestedSettings(type ? { moves_stock: type.moves_stock, stock_with_third_party: type.stock_with_third_party, is_return: isReturn } : null),
    financial_tax: suggestedFinancialTax(direction, op.generates_financial, isReturn),
    pis_cofins: defaultPisCofins(),
    cfops: templateCfops(content),
    special_cfops: exportCode
      ? [{ ...emptySpecialCfop('export'), ...Object.fromEntries(SPECIAL_CFOP_SLOTS.map((slot) => [slot, exportCode])) } as OperationSpecialCfop]
      : [],
    taxation,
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

/** A tributação que vale para cada UF de emissão (regra por UF por cima do padrão do regime). */
const rulesOf = (state: Pick<FiscalState, 'taxation'>): OperationUfRule[] => effectiveUfRules(state.taxation, demoIssuerUfs());

/** O CFOP do cenário, para a nota, a devolução, a prévia e a completude. */
function scenarioOf(op: Pick<DemoOperation, 'direction'>, state: Pick<FiscalState, 'cfops' | 'special_cfops'>): CfopScenario {
  const exportCode = directionOf(op) === 'saida' ? exportCfopOf(state.special_cfops) : null;
  return { inside: state.cfops.inside, outside: state.cfops.outside, export: exportCode, export_enabled: !!exportCode };
}

/** O cenário que o Cerne não emite (modelo declarado, CFOP de importação ou ICMS com substituição). */
function unsupportedOf(op: DemoOperation, state: FiscalState): UnsupportedReason | null {
  const declared = contentOf(op)?.unsupported ?? null;
  if (declared) return declared;
  const byCfop = unsupportedCfopReason(state.cfops.inside) ?? unsupportedCfopReason(state.cfops.outside);
  if (byCfop) return byCfop;
  for (const rule of rulesOf(state)) {
    const reason = unsupportedTaxReason(rule.values);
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
    cfop: mainCfop(scenarioOf(op, stateOf(op))),
  };
}

const candidates = () => demoOperations().map(candidateOf);

function missingOf(op: DemoOperation, state: FiscalState) {
  const direction = directionOf(op);
  if (!direction) return [];
  return operationMissing({ direction, cfop: scenarioOf(op, state), finality: state.finality, uf_rules: rulesOf(state), issuer_ufs: demoIssuerUfs() });
}

/** Documentos dos últimos 90 dias por tipo: a devolução, a transferência e o frete têm o documento deles. */
function usageByKind(op: DemoOperation, state: FiscalState): OperationUsageByKind {
  const usage: OperationUsageByKind = { nfe: 0, cte: 0, transfer_nfe: 0, return: 0, total: state.usage_90d };
  const type = demoOperationTypeByUuid(op.operation_type_uuid);
  if (contentOf(op)?.intent_group === 'devolucoes') usage.return = state.usage_90d;
  else if (/^[56]35/.test(state.cfops.inside ?? '')) usage.cte = state.usage_90d;
  else if (/transfer/i.test(type?.name ?? '')) usage.transfer_nfe = state.usage_90d;
  else usage.nfe = state.usage_90d;
  return usage;
}

// ---- valores legíveis (histórico e comparação) --------------------------------------------------------------------

const codeText = (kind: FiscalCodeKind, code: string | null | undefined): string | null => {
  if (!code) return null;
  const found = describeFiscalCode(ENTRIES, kind, code);
  return found ? fiscalCodeLabel(found.entry) : code;
};

function readableTax(field: TaxField, value: TaxValue | undefined): string | null {
  if (!filled(value)) return null;
  return field === 'icms_rate' ? `${String(Number(value)).replace('.', ',')}%` : codeText(TAX_CODE_KIND[field], String(value));
}

const yesNo = (value: boolean) => (value ? PT.historyValues.yes : PT.historyValues.no);
const optionText = (options: Record<string, string>, code: string | number | null | undefined): string | null =>
  code === null || code === undefined ? null : (options[String(code)] ?? String(code));

interface Snapshot extends OperationRecordFields {
  name: string;
  is_enabled: boolean;
  /** 19/12/2026: Tipo e Entrada/Saída se editam na Operação. */
  operation_type_uuid: string;
  direction: OperationDirection;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
  finality: string | null;
}

/** A parte da ficha que o `Map` guarda. */
const recordOf = (source: Omit<OperationRecordFields, 'message_lines'>): Omit<OperationRecordFields, 'message_lines'> =>
  clone({
    document_situation_code: source.document_situation_code,
    settings: source.settings,
    financial_tax: source.financial_tax,
    pis_cofins: source.pis_cofins,
    cfops: source.cfops,
    special_cfops: source.special_cfops,
    taxation: source.taxation,
  });

function snapshotOf(op: DemoOperation, state: FiscalState): Snapshot {
  return {
    name: op.name,
    is_enabled: op.is_enabled,
    operation_type_uuid: op.operation_type_uuid,
    direction: op.direction,
    financial_category_uuid: op.financial_category_uuid,
    requires_purchase_order: op.requires_purchase_order,
    finality: state.finality,
    ...recordOf(state),
    message_lines: demoMessageLinesOf(op.uuid),
  };
}

/** As linhas de mensagem em frase: "TO · Todas · Ambos: título (Mensagem ST: título)". */
function readableMessages(lines: readonly OperationMessageLine[]): string | null {
  const titles = new Map(demoNoteMessageChoices().map((m) => [m.uuid, m.name]));
  const title = (uuid: string | null) => (uuid ? (titles.get(uuid) ?? uuid) : null);
  const text = lines.map((line) => {
    const farm = line.farm_uuid ? (FARMS.find((f) => f.uuid === line.farm_uuid)?.name ?? line.farm_uuid) : RT.messages.allFarms;
    const st = title(line.st_message_uuid);
    const messages = [title(line.message_uuid), st ? `${RT.messages.columns.stMessage}: ${st}` : null].filter(Boolean).join(' · ');
    return `${line.uf ?? RT.messages.anyUf} · ${farm} · ${RT.messages.scopes[line.scope]}: ${messages}`;
  });
  return text.length ? text.sort((a, b) => a.localeCompare(b, 'pt-BR')).join('; ') : null;
}

/** O que vai para o histórico (valores já legíveis) e os campos, na ordem da tela. */
function readable(snapshot: Snapshot, other: Snapshot): Record<string, ChangeValue> {
  const O = RT.options;
  const { settings: S, financial_tax: F } = snapshot;
  const values: Record<string, ChangeValue> = {
    name: snapshot.name,
    document_situation_code: optionText(O.documentSituation, snapshot.document_situation_code),
    operation_type: demoOperationTypeByUuid(snapshot.operation_type_uuid)?.name ?? null,
    finality: codeText('finalidade_nfe', snapshot.finality),
    direction: PT.directions[snapshot.direction],
    is_enabled: snapshot.is_enabled ? PT.status.active : PT.status.inactive,
    'settings.is_accounting': yesNo(S.is_accounting),
    'settings.is_fiscal': yesNo(S.is_fiscal),
    'settings.is_fiscal_closing': yesNo(S.is_fiscal_closing),
    requires_purchase_order: yesNo(snapshot.requires_purchase_order),
    'settings.requires_invoice_link': yesNo(S.requires_invoice_link),
    'settings.requires_order_link': yesNo(S.requires_order_link),
    'settings.requires_cte_link': yesNo(S.requires_cte_link),
    'settings.requires_vehicle_link': yesNo(S.requires_vehicle_link),
    'settings.service_kind': optionText(O.serviceKind, S.service_kind),
    'settings.price_type': optionText(O.priceType, S.price_type),
    'settings.stock_movement_code': optionText(O.stockMovement, S.stock_movement_code),
    'settings.stock_control_code': optionText(O.stockControl, S.stock_control_code),
    'financial_tax.sped_payment_code': optionText(O.spedPayment, F.sped_payment_code),
    'financial_tax.generates_payable': yesNo(F.generates_payable),
    'financial_tax.generates_receivable': yesNo(F.generates_receivable),
    financial_category: demoFinancialCategory(snapshot.financial_category_uuid)?.name ?? null,
    'financial_tax.debit_note_type': optionText(O.debitNote, F.debit_note_type),
    'financial_tax.credit_note_type': optionText(O.creditNote, F.credit_note_type),
    'financial_tax.apportions_source': yesNo(F.apportions_source),
    'financial_tax.tax_origin': optionText(O.taxOrigin, F.tax_origin),
    'financial_tax.tax_direction': optionText(O.taxDirection, F.tax_direction),
    'financial_tax.zero_simples_values': yesNo(F.zero_simples_values),
    'financial_tax.simples_return_cst': codeText('csosn', F.simples_return_cst),
    'financial_tax.sends_to_reinf': yesNo(F.sends_to_reinf),
  };
  for (const field of MAIN_CFOP_FIELDS) values[`cfop_${field}`] = codeText('cfop', snapshot.cfops[field]);
  for (const kind of SPECIAL_CFOP_KINDS) {
    const row = snapshot.special_cfops.find((candidate) => candidate.kind === kind);
    const codes = SPECIAL_CFOP_SLOTS.flatMap((slot) => (row?.[slot] ? [`${RT.cfop.slots[slot]}: ${row[slot]}`] : []));
    values[`special_cfops.${kind}`] = codes.length ? codes.join(' · ') : null;
  }
  values['pis_cofins.calculates'] = yesNo(snapshot.pis_cofins.calculates);
  for (const kind of SPECIAL_CST_KINDS) {
    const row = snapshot.pis_cofins.special_csts.find((candidate) => candidate.kind === kind);
    const codes = row ? [yesNo(row.calculates), row.pis_cst && `PIS ${row.pis_cst}`, row.cofins_cst && `COFINS ${row.cofins_cst}`] : [];
    values[`pis_cofins.special_csts.${kind}`] = codes.length ? codes.filter(Boolean).join(' · ') : null;
  }
  values.messages = readableMessages(snapshot.message_lines);
  for (const regime of OPERATION_REGIMES) {
    const row = defaultTaxRow(snapshot.taxation, regime);
    for (const field of taxFieldsFor(regime)) values[`tax_default.${regime}.${field}`] = readableTax(field, row?.values[field]);
  }
  const ufs = [...new Set([...snapshot.taxation, ...other.taxation].flatMap((row) => (row.uf ? [row.uf] : [])))].sort();
  for (const uf of ufs) {
    const rows = snapshot.taxation.filter((row) => row.uf === uf);
    values[`uf_rule.${uf}`] = rows.length ? PT.historyValues.ruleOn : PT.historyValues.ruleOff;
    // Regra retirada = uma linha só no histórico; os valores só entram quando os dois lados têm a regra ou ela nasce.
    for (const field of ['icms_cst', 'icms_csosn', 'icms_rate', 'ipi_cst', 'pis_cst', 'cofins_cst'] as TaxField[]) {
      values[`tax.${uf}.${field}`] = rows.map((row) => readableTax(field, row.values[field])).filter(Boolean).join(' / ') || null;
    }
  }
  return values;
}

/** Os campos do histórico, sem os valores de uma regra por UF retirada (uma linha só: "Sem regra por UF"). */
function historyFieldsOf(values: Record<string, ChangeValue>, after: Snapshot): string[] {
  return Object.keys(values).filter((field) => {
    const uf = /^tax\.([A-Z]{2})\./.exec(field)?.[1];
    return !uf || after.taxation.some((row) => row.uf === uf);
  });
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
  const a = readable(after, before);
  return {
    area: 'operation',
    record_uuid: op.uuid,
    record_label: after.name,
    before: readable(before, after),
    after: a,
    fields: historyFieldsOf(a, after),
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

function detailOf(op: DemoOperation): OperationFiscalDetail {
  const state = stateOf(op);
  const view = demoOperationView(op.uuid);
  const type = demoOperationTypeByUuid(op.operation_type_uuid);
  const template = templateOf(op);
  const content = contentOfTemplate(template);
  return {
    uuid: op.uuid,
    code: codeOf(op.uuid),
    name: op.name,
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
    cfop: scenarioOf(op, state),
    financial_category: view?.financial_category ?? null,
    requires_purchase_order: op.requires_purchase_order,
    ...recordOf(state),
    message_lines: demoMessageLinesOf(op.uuid),
    usage_90d: state.usage_90d,
    usage_by_kind: usageByKind(op, state),
    draft_invoices: state.draft_invoices,
    missing: missingOf(op, state),
    similar: findSimilarOperations(candidateOf(op), candidates()).map((o) => ({ uuid: o.uuid, name: o.name })),
    unsupported: unsupportedOf(op, state),
  };
}

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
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
        cfop: mainCfop(scenarioOf(op, state)),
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

const text = (value: unknown): string | null => {
  const trimmed = String(value ?? '').trim();
  return trimmed ? trimmed : null;
};

/** O valor quando está na lista; senão, o de partida (nada fora da lista fica gravado). */
const oneOf = <T extends string | number>(options: readonly T[], value: unknown, fallback: T): T =>
  options.find((option) => String(option) === String(value ?? '')) ?? fallback;
const oneOfOrNull = <T extends string | number>(options: readonly T[], value: unknown): T | null =>
  options.find((option) => String(option) === String(value ?? '')) ?? null;
const listOf = (value: unknown): Record<string, any>[] => (Array.isArray(value) ? value.map((item) => (item ?? {}) as Record<string, any>) : []);

/** Os valores que a tela mandou para uma linha de tributação (códigos como texto; alíquota como número). */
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

/** Lê a ficha do corpo; o que não vier fica como no `base`. */
function readRecord(body: Record<string, any>, base: OperationRecordFields): OperationRecordFields {
  const settings = (body.settings ?? {}) as Record<string, any>;
  const financial = (body.financial_tax ?? {}) as Record<string, any>;
  const flag = <K extends string>(source: Record<string, any>, key: K, current: Record<K, boolean>) =>
    source[key] === undefined ? current[key] : !!source[key];
  const S = base.settings;
  const F = base.financial_tax;
  const nextSettings: OperationSettings = {
    is_accounting: flag(settings, 'is_accounting', S),
    is_fiscal: flag(settings, 'is_fiscal', S),
    is_fiscal_closing: flag(settings, 'is_fiscal_closing', S),
    requires_invoice_link: flag(settings, 'requires_invoice_link', S),
    requires_order_link: flag(settings, 'requires_order_link', S),
    requires_cte_link: flag(settings, 'requires_cte_link', S),
    requires_vehicle_link: flag(settings, 'requires_vehicle_link', S),
    service_kind: 'service_kind' in settings ? oneOfOrNull(SERVICE_KINDS, settings.service_kind) : S.service_kind,
    price_type: oneOf<number>(PRICE_TYPE_CODES, settings.price_type, S.price_type),
    stock_movement_code: oneOf<number>(STOCK_MOVEMENT_CODES, settings.stock_movement_code, S.stock_movement_code),
    stock_control_code: oneOf<number>(STOCK_CONTROL_CODES, settings.stock_control_code, S.stock_control_code),
  };
  const nextFinancial: OperationFinancialTax = {
    sped_payment_code: oneOf<number>(SPED_PAYMENT_CODES, financial.sped_payment_code, F.sped_payment_code),
    generates_payable: flag(financial, 'generates_payable', F),
    generates_receivable: flag(financial, 'generates_receivable', F),
    debit_note_type: 'debit_note_type' in financial ? oneOfOrNull(DEBIT_NOTE_TYPES, financial.debit_note_type) : F.debit_note_type,
    credit_note_type: 'credit_note_type' in financial ? oneOfOrNull(CREDIT_NOTE_TYPES, financial.credit_note_type) : F.credit_note_type,
    apportions_source: flag(financial, 'apportions_source', F),
    tax_origin: 'tax_origin' in financial ? oneOfOrNull(TAX_ORIGINS, financial.tax_origin) : F.tax_origin,
    tax_direction: 'tax_direction' in financial ? oneOfOrNull(TAX_DIRECTIONS, financial.tax_direction) : F.tax_direction,
    zero_simples_values: flag(financial, 'zero_simples_values', F),
    simples_return_cst: 'simples_return_cst' in financial ? text(financial.simples_return_cst) : F.simples_return_cst,
    sends_to_reinf: flag(financial, 'sends_to_reinf', F),
  };
  const farms = new Set(FARMS.map((farm) => farm.uuid));
  return {
    document_situation_code:
      body.document_situation_code === undefined
        ? base.document_situation_code
        : (oneOfOrNull(DOCUMENT_SITUATION_CODES, body.document_situation_code) ?? ''),
    settings: nextSettings,
    financial_tax: nextFinancial,
    pis_cofins: body.pis_cofins
      ? {
          calculates: body.pis_cofins.calculates !== false,
          special_csts: listOf(body.pis_cofins.special_csts).flatMap((row) => {
            const kind = oneOfOrNull(SPECIAL_CST_KINDS, row.kind);
            return kind ? [{ kind, calculates: row.calculates !== false, pis_cst: text(row.pis_cst), cofins_cst: text(row.cofins_cst) }] : [];
          }),
        }
      : base.pis_cofins,
    cfops: body.cfops
      ? (Object.fromEntries(MAIN_CFOP_FIELDS.map((field) => [field, text(body.cfops[field])])) as FourCfops)
      : base.cfops,
    special_cfops: Array.isArray(body.special_cfops)
      ? listOf(body.special_cfops).flatMap((row) => {
          const kind = oneOfOrNull(SPECIAL_CFOP_KINDS, row.kind);
          return kind ? [{ kind, ...Object.fromEntries(SPECIAL_CFOP_SLOTS.map((slot) => [slot, text(row[slot])])) } as OperationSpecialCfop] : [];
        })
      : base.special_cfops,
    taxation: Array.isArray(body.taxation)
      ? listOf(body.taxation).flatMap((row) => {
          const regime = oneOfOrNull(OPERATION_REGIMES, row.regime);
          return regime ? [{ regime, uf: row.uf === null || row.uf === undefined ? null : String(row.uf).trim().toUpperCase(), values: readTaxValues(regime, row.values) }] : [];
        })
      : base.taxation,
    message_lines: Array.isArray(body.message_lines)
      ? listOf(body.message_lines).map((row) => ({
          uf: text(row.uf)?.toUpperCase() ?? null,
          farm_uuid: farms.has(String(row.farm_uuid ?? '')) ? String(row.farm_uuid) : null,
          scope: oneOf<NoteMessageLinkScope>(NOTE_MESSAGE_LINK_SCOPES, row.scope, 'both'),
          message_uuid: text(row.message_uuid),
          st_message_uuid: text(row.st_message_uuid),
        }))
      : base.message_lines,
  };
}

/** Nome já usado por outra Operação (sem diferença de acento nem de maiúsculas)? */
const nameTaken = (name: string, exceptUuid: string | null) =>
  demoOperations().some((o) => o.uuid !== exceptUuid && norm(o.name) === norm(name));

/** A ficha em branco de "Nova Operação". */
const blankSnapshot = (): Omit<Snapshot, 'direction'> & { direction: OperationDirection | null } => ({
  name: '',
  is_enabled: true,
  operation_type_uuid: '',
  direction: null,
  financial_category_uuid: null,
  requires_purchase_order: false,
  finality: null,
  document_situation_code: '00',
  settings: suggestedSettings(null),
  financial_tax: suggestedFinancialTax(null, false),
  pis_cofins: defaultPisCofins(),
  cfops: emptyFourCfops(),
  special_cfops: [],
  taxation: [],
  message_lines: [],
});

/** Confere o que a tela mandou, com as mesmas frases da tela. */
function checkEditable(op: DemoOperation | null, raw: unknown): { after: Snapshot; errors: Record<string, string[]> } {
  const body = (raw ?? {}) as Record<string, any>;
  const base = op ? snapshotOf(op, stateOf(op)) : blankSnapshot();
  const errors: Record<string, string[]> = {};
  const add = (key: string, message: string) => {
    if (!errors[key]) errors[key] = [message];
  };

  // 19/12/2026 (decisão 22): Entrada/Saída é da Operação, obrigatória e editável; o Tipo se troca sem filtro de
  // direção (a direção contrária à natureza do Tipo só gera aviso na tela, nunca recusa).
  const sentDirection = oneOfOrNull<OperationDirection>(['entrada', 'saida'], body.direction);
  if (!sentDirection && ('direction' in body || !op)) add('direction', FO.operation.form.validation.directionRequired);
  const direction = sentDirection ?? base.direction ?? 'saida';
  const sentType = typeof body.operation_type_uuid === 'string' && demoOperationTypeByUuid(body.operation_type_uuid) ? body.operation_type_uuid : null;
  if (!sentType && !op) add('operation_type_uuid', RT.validation.required);

  const name = String(body.name ?? base.name).trim().slice(0, NAME_LIMIT);
  if (!name) add('name', PT.errors.nameRequired);
  else if (nameTaken(name, op?.uuid ?? null)) add('name', PT.errors.nameTaken);

  const finality = 'finality' in body ? text(body.finality) : base.finality;
  const record = sanitizeRecord(readRecord(body, base), direction, finality);
  for (const [key, message] of Object.entries(operationRecordErrors(record, direction, finality, RT.validation))) add(key, message);

  // Os códigos: na lista oficial, em vigor e no contexto do campo (a mesma conferência da tela).
  for (const [key, message] of Object.entries(operationCodeErrors(record, direction, finality, ENTRIES, KIT.codeSelect.problems))) add(key, message);

  return {
    after: {
      name,
      is_enabled: body.is_enabled === undefined ? base.is_enabled : body.is_enabled !== false,
      direction,
      operation_type_uuid: sentType ?? base.operation_type_uuid,
      finality,
      financial_category_uuid: 'financial_category_uuid' in body ? text(body.financial_category_uuid) : base.financial_category_uuid,
      requires_purchase_order: 'requires_purchase_order' in body ? !!body.requires_purchase_order : base.requires_purchase_order,
      ...record,
    },
    errors,
  };
}

const firstError = (errors: Record<string, string[]>) => Object.values(errors)[0]?.[0] ?? PT.errors.fixBefore;
const generatesFinancial = (record: Pick<OperationRecordFields, 'financial_tax'>) =>
  record.financial_tax.generates_payable || record.financial_tax.generates_receivable;

// ---- Onda F10 (03/12/2026): segunda checagem e restaurar pelo histórico -----------------------------------------

/** Aplica o retrato inteiro na Operação (cadastro, ficha e mensagens). */
function applySnapshot(op: DemoOperation, state: FiscalState, after: Snapshot): DemoOperation {
  const patched = patchDemoOperation(op.uuid, {
    name: after.name,
    is_enabled: after.is_enabled,
    operation_type_uuid: after.operation_type_uuid,
    direction: after.direction,
    generates_financial: generatesFinancial(after),
    financial_category_uuid: after.financial_category_uuid,
    requires_purchase_order: after.requires_purchase_order,
  });
  Object.assign(state, recordOf(after), { finality: after.finality });
  setDemoMessageLines(op.uuid, after.message_lines);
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
        applySnapshot(current, currentState, after);
        return recorded;
      }
    );
    return 'error' in queued ? queued : { entry: queued.entry, pending: true, op };
  }
  const recorded = recordChange(op, before, after, reason, effectiveFrom, { ...extra, author });
  if ('error' in recorded) return recorded;
  return { entry: recorded.entry, pending: false, op: applySnapshot(op, state, after) };
}

const isYes = (value: ChangeValue) => value === true || value === PT.historyValues.yes;

/**
 * Sem o retrato inteiro (gravações da semente), restaura campo a campo o que o cadastro guarda por valor: nome,
 * situação, "Exige OC?" e categoria (pelo nome). A observação antiga saiu da ficha e não volta. Outro campo ⇒ `null`
 * (abra a Operação).
 */
function snapshotFromPlan(current: Snapshot, plan: RestorePlan): Snapshot | null {
  const next = clone(current);
  for (const { field, after: value } of plan.changes) {
    if (field === 'name' && typeof value === 'string') next.name = value;
    else if (field === 'description') continue;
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
  const target = saved ? clone(saved) : snapshotFromPlan(snapshotOf(op, stateOf(op)), plan);
  if (!target) return { error: languageGovernance.history.errors.restoreSnapshot };
  const result = saveOperation(op, target, reason, effective_from, { author, restored_version: plan.version });
  return 'error' in result ? result : { entry: result.entry, pending: result.pending };
});

/**
 * O padrão do modelo: finalidade, os quatro CFOPs e a tributação por regime. As regras por UF saem (elas não existem no
 * modelo); os CFOPs especiais e o resto da ficha ficam.
 */
function packageDefaultsOf(op: DemoOperation): Pick<Snapshot, 'finality' | 'cfops' | 'taxation'> | null {
  const content = contentOf(op);
  return content ? { finality: content.finality, cfops: templateCfops(content), taxation: templateTaxation(content) } : null;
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
  // 29/12/2026 (igual ao front oficial): sem exceção fiscal; vale a regra da Operação para a UF de emissão, depois o
  // padrão da Operação para o regime e, na falta, o produto ou o grupo.
  const fiscal = product.fiscal;
  const taxes = resolveTaxation({
    regime: issuer.regime,
    issuer_uf: issuer.uf,
    rules: rulesOf(state),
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
    cfop: cfopForDestination(scenarioOf(op, state), direction, scope),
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
    cfop: scenarioOf(op, state),
    rules: rulesOf(state),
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

// ---- criação -----------------------------------------------------------------------------------------------------

/** "Nova Operação" pela ficha (29/12/2026): confere tudo, cria e registra quem criou e o motivo. */
function createFromRecord(input: Record<string, any>) {
  const { after, errors } = checkEditable(null, input.operation);
  if (Object.keys(errors).length) return refuse(firstError(errors), errors);
  if (!text(input.reason)) return refuse(KIT.changeLog.errors.reason, { reason: [KIT.changeLog.errors.reason] });
  const created = addDemoOperation({
    name: after.name,
    is_enabled: after.is_enabled,
    direction: after.direction,
    generates_financial: generatesFinancial(after),
    operation_type_uuid: after.operation_type_uuid,
    financial_category_uuid: after.financial_category_uuid,
    requires_purchase_order: after.requires_purchase_order,
  });
  Object.assign(stateOf(created), recordOf(after), { finality: after.finality });
  setDemoMessageLines(created.uuid, after.message_lines);
  // O histórico da criação é uma linha (a Descrição) com o motivo; o retrato inteiro fica para restaurar.
  const recorded = recordDemoChange({
    ...changeInput(created, after, after, input.reason, todayYmd()),
    before: { name: null },
    fields: ['name'],
  });
  if (!('error' in recorded)) rememberDemoSnapshot(recorded.entry.uuid, after, after);
  return { status: 201, body: detailOf(created) };
}

/** Criação a partir do modelo: as recusas da tela, com a mesma frase. */
function createFromTemplate(input: Record<string, any>) {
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
    direction: oneOfOrNull<OperationDirection>(['entrada', 'saida'], input.direction),
  });
  if (!created) return refuse(PT.errors.templateRequired, { template_uuid: [PT.errors.templateRequired] });
  patchDemoOperation(created.uuid, {
    ...(input.financial_category_uuid !== undefined ? { financial_category_uuid: text(input.financial_category_uuid) } : {}),
    ...(input.requires_purchase_order !== undefined ? { requires_purchase_order: !!input.requires_purchase_order } : {}),
  });
  return { status: 201, body: demoOperationView(created.uuid) };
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
        farms: FARMS.map((farm) => ({ ...farm })),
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
        const before = snapshotOf(target, stateOf(target));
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
      const { after, errors } = checkEditable(op, input.operation);
      if (Object.keys(errors).length) return refuse(firstError(errors), errors);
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
      setDemoMessageLines(op.uuid, []);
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
      const messages = new Set(demoMessageLinesOf(op.uuid).flatMap((line) => [line.message_uuid, line.st_message_uuid]).filter(Boolean));
      return {
        body: {
          drafts: state.draft_invoices,
          messages: messages.size,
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
      const defaults = packageDefaultsOf(op);
      if (!defaults) return { body: [] };
      const rows: OperationCompareRow[] = [];
      const push = (field: string, uf: string | null, current: string | null, template: string | null) =>
        rows.push({ field, uf, current, template, differs: (current ?? '') !== (template ?? '') });
      push('finality', null, codeText('finalidade_nfe', state.finality), codeText('finalidade_nfe', defaults.finality));
      for (const field of MAIN_CFOP_FIELDS) push(`cfop_${field}`, null, codeText('cfop', state.cfops[field]), codeText('cfop', defaults.cfops[field]));
      for (const regime of OPERATION_REGIMES) {
        const current = defaultTaxRow(state.taxation, regime);
        const template = defaultTaxRow(defaults.taxation, regime);
        if (!current && !template) continue;
        for (const field of taxFieldsFor(regime)) {
          push(`tax_default.${regime}.${field}`, null, readableTax(field, current?.values[field]), readableTax(field, template?.values[field]));
        }
      }
      // A regra por UF não existe no modelo: aparece só o que ela preenche.
      for (const row of state.taxation) {
        if (row.uf === null) continue;
        for (const field of taxFieldsFor(row.regime)) if (filled(row.values[field])) push(field, row.uf, readableTax(field, row.values[field]), null);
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
      const defaults = packageDefaultsOf(op);
      if (!defaults) return refuse(PT.errors.noTemplate);
      const input = parseBody(body);
      const before = snapshotOf(op, state);
      const recorded = recordChange(op, before, { ...before, ...defaults }, input.reason, input.effective_from);
      if ('error' in recorded) return refuse(recorded.error);
      Object.assign(state, clone(defaults));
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
  // Criação (antes da rota de `fiscalOperationsDemo.ts`): pela ficha inteira ou a partir do modelo.
  {
    method: 'post',
    pattern: route(''),
    handler: ({ body }) => {
      const input = parseBody(body);
      return input.operation ? createFromRecord(input) : createFromTemplate(input);
    },
  },
];
