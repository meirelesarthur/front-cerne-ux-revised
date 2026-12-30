// src/utils/fiscalSetupChecklist.ts
// -----------------------------------------------------------------------------
// Regras PURAS do assistente de implantação fiscal e do checklist de configuração (ESP-14, regras 2 a 4, 9 e 10;
// aceites 3, 5 e 6; T-02 e T-03). Onda F9 da fila fiscal (03/12/2026). Portável: não depende de tela nem de mock.
// Usada pelo assistente, pelo checklist e pelo simulador (`mocks/dev-api/handlers/fiscalSetupDemo.ts`), que recusa
// o mesmo que a tela, com a mesma frase (critério geral 11). Reaproveita `documentNumberRules` (CPF ou CNPJ com
// dígito, inscrição estadual) e `issuerActivation` (certificado e séries).
//
//   - os sete passos, nesta ordem (regra 2); "não vou emitir nota" encerra no passo 1 (regra 3);
//   - passo 1: nome, documento com dígito, "Vai emitir nota?" e, quando emite, regime, município, fazenda, inscrição
//     estadual (vazia herda a da fazenda), endereço e PIS e COFINS (T-02; front oficial, 29/12/2026);
//   - passo 2: certificado válido (o vencido impede seguir, com a correção; aceite 3) e uma série padrão (T-02);
//   - checklist por área, com situação (feito, pendente, não se aplica) e consequência; "Resolver" leva ao lugar certo;
//     100% só com emissor ativo, pacote aceito, nota de teste autorizada e produção ativada, ou com "não vou emitir
//     nota" (aceite 5); "Não se aplica" exige motivo, é do administrador e não vale para item obrigatório (aceite 6).
// -----------------------------------------------------------------------------

import {
  type DocumentNumberTexts,
  documentKind,
  documentNumberMessage,
  documentNumberProblem,
  stateRegistrationMessage,
  stateRegistrationProblems,
} from './documentNumberRules';
import { todayYmd } from './fiscalCodeRules';
import {
  type CertificateStatus,
  certificateStatus,
  certificateUsable,
  type IssuerSeries,
  type SeriesProblem,
  seriesProblems,
} from './issuerActivation';

// ---- passos do assistente -------------------------------------------------------------------------------------------

/** Os sete passos do F-01 (ESP-14, regra 2), na ordem. */
export const SETUP_STEPS = [
  'issuer',
  'certificate',
  'activities',
  'package',
  'accountant',
  'test_invoice',
  'production',
] as const;

export type SetupStep = (typeof SETUP_STEPS)[number];

export const isSetupStep = (value: unknown): value is SetupStep =>
  (SETUP_STEPS as readonly unknown[]).includes(value);

/** Número do passo (1 a 7). */
export const setupStepNumber = (step: SetupStep): number => SETUP_STEPS.indexOf(step) + 1;

/** O passo seguinte; `null` no último. */
export const nextSetupStep = (step: SetupStep): SetupStep | null =>
  SETUP_STEPS[SETUP_STEPS.indexOf(step) + 1] ?? null;

/** O passo anterior; `null` no primeiro. */
export const previousSetupStep = (step: SetupStep): SetupStep | null =>
  SETUP_STEPS[SETUP_STEPS.indexOf(step) - 1] ?? null;

/** Até onde a pessoa pode ir: o passo mais adiantado já alcançado. Quem não emite nota fica no passo 1 (regra 3). */
export function reachableSetupStep(reached: SetupStep, issuesInvoice: boolean | null): SetupStep {
  return issuesInvoice === false ? 'issuer' : reached;
}

// ---- passo 1: emissor e regime -------------------------------------------------------------------------------------

export type SetupRegime = 'simples' | 'normal';

export interface SetupIssuerInput {
  name: string;
  document: string;
  /** `null` = ainda não respondeu "Vai emitir nota?". */
  issues_invoice: boolean | null;
  regime: SetupRegime | null;
  uf: string | null;
  /**
   * A fazenda do emissor (07/12/2026, decisão do dono): no produtor a inscrição estadual é da propriedade, então quem
   * emite escolhe a fazenda junto com a inscrição. `null` = não escolheu (recusa); ausente = quem chama não pede.
   */
  farm_uuid?: string | null;
  /** Inscrição cadastrada na fazenda escolhida (29/12/2026): a inscrição vazia herda esta. */
  farm_state_registration?: string | null;
  state_registration: string;
  /**
   * 29/12/2026 (front oficial): município, endereço e PIS e COFINS, obrigatórios para quem emite (0 vale nas alíquotas;
   * telefone e e-mail são opcionais). Ausentes = quem chama não pede (chamada antiga não é recusada).
   */
  city?: string | null;
  street?: string;
  street_number?: string;
  district?: string;
  zip_code?: string;
  email?: string;
  perc_pis_padrao?: number | null;
  perc_cofins_padrao?: number | null;
}

/** Os campos que chegaram com o front oficial (29/12/2026), na ordem da tela. */
export const SETUP_ISSUER_ADDRESS_FIELDS = ['zip_code', 'street', 'street_number', 'district', 'email'] as const;
export const SETUP_ISSUER_RATE_FIELDS = ['perc_pis_padrao', 'perc_cofins_padrao'] as const;

type SetupIssuerExtraField =
  'city' | (typeof SETUP_ISSUER_ADDRESS_FIELDS)[number] | (typeof SETUP_ISSUER_RATE_FIELDS)[number];

export type SetupIssuerField =
  | 'name'
  | 'document'
  | 'issues_invoice'
  | 'regime'
  | 'uf'
  | 'farm_uuid'
  | 'state_registration'
  | SetupIssuerExtraField;

export interface SetupIssuerTexts {
  name: string;
  issues_invoice: string;
  regime: string;
  uf: string;
  /** "Escolha a fazenda." (ausente = usa a frase da UF). */
  farm?: string;
  document: DocumentNumberTexts;
  extra: Record<SetupIssuerExtraField, string>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Alíquota de 0 a 100, com até 2 casas (0 vale). */
export const setupRateValid = (value: number | null | undefined): boolean =>
  typeof value === 'number' && value >= 0 && value <= 100 && Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

/** A inscrição que vale: a digitada ou, vazia, a da fazenda. */
export const setupStateRegistration = (input: Pick<SetupIssuerInput, 'state_registration' | 'farm_state_registration'>): string =>
  input.state_registration?.trim() || input.farm_state_registration?.trim() || '';

/** A inscrição digitada é diferente da cadastrada na fazenda (só avisa). */
export function setupRegistrationDiffers(input: Pick<SetupIssuerInput, 'state_registration' | 'farm_state_registration'>): boolean {
  const digits = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '');
  const typed = digits(input.state_registration);
  const farm = digits(input.farm_state_registration);
  return !!typed && !!farm && typed !== farm;
}

function extraIssuerErrors(input: SetupIssuerInput, texts: SetupIssuerTexts): SetupIssuerErrors {
  const errors: SetupIssuerErrors = {};
  if (input.city !== undefined && (!input.city?.trim() || !input.uf)) errors.city = texts.extra.city;
  for (const field of ['street', 'street_number', 'district'] as const)
    if (input[field] !== undefined && !input[field]?.trim()) errors[field] = texts.extra[field];
  if (input.zip_code !== undefined && input.zip_code.replace(/\D/g, '').length !== 8) errors.zip_code = texts.extra.zip_code;
  if (input.email?.trim() && !EMAIL_PATTERN.test(input.email.trim())) errors.email = texts.extra.email;
  for (const field of SETUP_ISSUER_RATE_FIELDS)
    if (input[field] !== undefined && !setupRateValid(input[field])) errors[field] = texts.extra[field];
  return errors;
}

export type SetupIssuerErrors = Partial<Record<SetupIssuerField, string>>;

/** Conferência do passo 1, campo a campo (na ordem da tela). */
export function setupIssuerErrors(
  input: SetupIssuerInput,
  texts: SetupIssuerTexts
): SetupIssuerErrors {
  const errors: SetupIssuerErrors = {};
  if (!input.name?.trim()) errors.name = texts.name;
  const document = documentNumberProblem(input.document);
  if (document) errors.document = documentNumberMessage(document, texts.document);
  if (input.issues_invoice === null) errors.issues_invoice = texts.issues_invoice;
  if (input.issues_invoice === true) {
    if (!input.regime) errors.regime = texts.regime;
    // Com o município (busca), a UF vem junto; sem ele (chamada antiga), a UF é conferida sozinha.
    if (input.city === undefined && !input.uf) errors.uf = texts.uf;
    if (input.farm_uuid !== undefined && !input.farm_uuid) errors.farm_uuid = texts.farm ?? texts.uf;
    Object.assign(errors, extraIssuerErrors(input, texts));
    const registrations = stateRegistrationProblems([setupStateRegistration(input)], true);
    if (registrations.list)
      errors.state_registration = stateRegistrationMessage('required', texts.document);
    else if (registrations.items[0])
      errors.state_registration = stateRegistrationMessage(registrations.items[0], texts.document);
  }
  return errors;
}

const FIELD_ORDER: SetupIssuerField[] = [
  'name',
  'document',
  'issues_invoice',
  'regime',
  'uf',
  'city',
  'farm_uuid',
  'state_registration',
  ...SETUP_ISSUER_ADDRESS_FIELDS,
  ...SETUP_ISSUER_RATE_FIELDS,
];

/** A primeira recusa do passo 1; `null` = pode seguir. */
export function firstSetupIssuerMessage(
  input: SetupIssuerInput,
  texts: SetupIssuerTexts
): string | null {
  const errors = setupIssuerErrors(input, texts);
  const field = FIELD_ORDER.find((f) => errors[f]);
  return field ? (errors[field] as string) : null;
}

/** Pessoa física (CPF) ou jurídica (CNPJ), para o rótulo do nome. */
export const setupIssuerKind = (document: string) => documentKind(document);

// ---- passo 2: certificado e séries ---------------------------------------------------------------------------------

export interface SetupCertificateInput {
  /** Validade do certificado verificado (AAAA-MM-DD); `null` = nenhum enviado. */
  certificate_valid_until: string | null;
  series: readonly IssuerSeries[];
}

export type SetupCertificateProblem = 'certificate_missing' | 'certificate_expired';

export interface SetupCertificateTexts {
  certificate_missing: string;
  /** `{date}` = o último dia de validade (DD/MM/AAAA). */
  certificate_expired: string;
  series: Record<SeriesProblem, string>;
}

const ymdToBr = (ymd: string) => ymd.split('-').reverse().join('/');

/** O que impede o certificado de seguir; `null` = válido (vencendo ainda serve). */
export function setupCertificateProblem(
  validUntil: string | null,
  today: string = todayYmd()
): SetupCertificateProblem | null {
  const { status } = certificateStatus(validUntil, today);
  if (status === 'missing') return 'certificate_missing';
  return certificateUsable(status) ? null : 'certificate_expired';
}

export function setupCertificateMessage(
  problem: SetupCertificateProblem,
  validUntil: string | null,
  texts: SetupCertificateTexts
): string {
  return problem === 'certificate_expired'
    ? texts.certificate_expired.replace('{date}', validUntil ? ymdToBr(validUntil) : '')
    : texts.certificate_missing;
}

/** A primeira recusa do passo 2 (certificado, depois séries); `null` = pode seguir (aceite 3). */
export function firstSetupCertificateMessage(
  input: SetupCertificateInput,
  texts: SetupCertificateTexts,
  today: string = todayYmd()
): string | null {
  const certificate = setupCertificateProblem(input.certificate_valid_until, today);
  if (certificate)
    return setupCertificateMessage(certificate, input.certificate_valid_until, texts);
  const series = seriesProblems(input.series, true);
  if (series.list) return texts.series.default_count;
  const first = Object.keys(series.items)
    .map(Number)
    .sort((a, b) => a - b)[0];
  return first === undefined ? null : texts.series[series.items[first]];
}

// ---- passo 5: contador ---------------------------------------------------------------------------------------------

export type SetupAccountantChoice = 'existing' | 'invite' | 'later';

export interface SetupAccountantInput {
  choice: SetupAccountantChoice;
  accountant_uuid: string | null;
  name: string;
  email: string;
}

export type SetupAccountantProblem = 'accountant' | 'name' | 'email';

export interface SetupAccountantTexts {
  accountant: string;
  name: string;
  email: string;
}

export function setupAccountantErrors(
  input: SetupAccountantInput,
  texts: SetupAccountantTexts
): Partial<Record<SetupAccountantProblem, string>> {
  const errors: Partial<Record<SetupAccountantProblem, string>> = {};
  if (input.choice === 'existing' && !input.accountant_uuid) errors.accountant = texts.accountant;
  if (input.choice === 'invite') {
    if (!input.name?.trim()) errors.name = texts.name;
    if (!EMAIL_PATTERN.test((input.email ?? '').trim())) errors.email = texts.email;
  }
  return errors;
}

export function firstSetupAccountantMessage(
  input: SetupAccountantInput,
  texts: SetupAccountantTexts
): string | null {
  const errors = setupAccountantErrors(input, texts);
  return errors.accountant ?? errors.name ?? errors.email ?? null;
}

// ---- checklist (T-03) ----------------------------------------------------------------------------------------------

/** Áreas do checklist, na ordem da tela. */
export const CHECKLIST_AREAS = [
  'issuer',
  'certificate',
  'operations',
  'messages',
  'products',
  'management',
] as const;

export type ChecklistArea = (typeof CHECKLIST_AREAS)[number];

/** Itens do checklist, na ordem da tela. */
export const CHECKLIST_ITEMS = [
  'issuer',
  'series',
  'accountant',
  'test_invoice',
  'production',
  'certificate',
  'operations',
  'operations_complete',
  'messages',
  'products',
  'categories',
  'cost_centers',
] as const;

export type ChecklistItemKey = (typeof CHECKLIST_ITEMS)[number];

export const isChecklistItemKey = (value: unknown): value is ChecklistItemKey =>
  (CHECKLIST_ITEMS as readonly unknown[]).includes(value);

/** Quando o item é obrigatório: sempre, só para quem emite nota, ou nunca (recomendado). */
type Requirement = 'always' | 'issuing' | 'never';

/** Só faz sentido para quem emite nota: com "não vou emitir nota", vira "não se aplica" sozinho. */
const ITEM_DEFINITION: Record<
  ChecklistItemKey,
  { area: ChecklistArea; required: Requirement; emission: boolean }
> = {
  issuer: { area: 'issuer', required: 'always', emission: false },
  series: { area: 'issuer', required: 'issuing', emission: true },
  accountant: { area: 'issuer', required: 'never', emission: true },
  test_invoice: { area: 'issuer', required: 'issuing', emission: true },
  production: { area: 'issuer', required: 'issuing', emission: true },
  certificate: { area: 'certificate', required: 'issuing', emission: true },
  operations: { area: 'operations', required: 'issuing', emission: true },
  operations_complete: { area: 'operations', required: 'never', emission: true },
  messages: { area: 'messages', required: 'never', emission: true },
  products: { area: 'products', required: 'never', emission: true },
  categories: { area: 'management', required: 'never', emission: false },
  cost_centers: { area: 'management', required: 'never', emission: false },
};

export const checklistItemArea = (key: ChecklistItemKey): ChecklistArea =>
  ITEM_DEFINITION[key].area;

/** O que o checklist sabe de cada emissor. */
export interface ChecklistIssuerFacts {
  uuid: string;
  name: string;
  is_enabled: boolean;
  issues_invoice: boolean;
  series_ok: boolean;
  certificate: CertificateStatus;
  has_accountant: boolean;
  has_test_invoice: boolean;
  in_production: boolean;
}

export interface ChecklistFacts {
  issuers: readonly ChecklistIssuerFacts[];
  /** A resposta "não vou emitir nota" no assistente. */
  not_issuing: boolean;
  /** O pacote sugerido foi aceito (passo 4). */
  package_accepted: boolean;
  operations_incomplete: number;
  messages_active: number;
  /** Produtos que saem em nota sem os dados fiscais completos. */
  products_incomplete: number;
  /** Categorias analíticas sem linha do resultado (DRE). */
  categories_needing_dre: number;
  /** Centros de custo ativos que recebem lançamento. */
  centers_receiving: number;
}

export type ChecklistStatus = 'done' | 'pending' | 'not_applicable';

/** Onde "Resolver" leva: um passo do assistente (com o emissor) ou uma tela. */
export type ChecklistTarget =
  | { kind: 'wizard'; step: SetupStep; issuer_uuid: string | null }
  | {
      kind: 'screen';
      screen: 'operations' | 'messages' | 'products' | 'categories' | 'cost_centers';
    };

export interface ChecklistManualMark {
  reason: string;
  by: string;
  at: string;
}

export interface ChecklistItem {
  key: ChecklistItemKey;
  area: ChecklistArea;
  status: ChecklistStatus;
  required: boolean;
  /** Quem marcou "não se aplica" (com o motivo); `null` = situação calculada. */
  manual: ChecklistManualMark | null;
  /** "Não se aplica" automático: quem não emite nota (aceite 5). */
  automatic_not_applicable: boolean;
  /** Os emissores que ainda não cumprem o item (nome), para a linha de apoio. */
  pending_issuers: string[];
  /** Quantidade que falta (Operações incompletas, produtos sem dados, categorias sem linha). */
  pending_count: number;
  target: ChecklistTarget;
}

export interface ChecklistResult {
  items: ChecklistItem[];
  done: number;
  applicable: number;
  /** 0 a 100. */
  percent: number;
  complete: boolean;
}

/** Algum emissor ativo emite nota. */
const issuing = (facts: ChecklistFacts) =>
  facts.issuers.some((i) => i.is_enabled && i.issues_invoice);

/** Sem emissor que emite e com a resposta "não vou emitir nota" (ou só emissores que não emitem). */
export function checklistNotIssuing(facts: ChecklistFacts): boolean {
  if (issuing(facts)) return false;
  return facts.not_issuing || facts.issuers.some((i) => i.is_enabled);
}

const pendingOf = (facts: ChecklistFacts, ok: (issuer: ChecklistIssuerFacts) => boolean) =>
  facts.issuers.filter((i) => i.is_enabled && i.issues_invoice && !ok(i));

function itemState(
  key: ChecklistItemKey,
  facts: ChecklistFacts
): { done: boolean; pending: ChecklistIssuerFacts[]; count: number } {
  const issuers = (ok: (issuer: ChecklistIssuerFacts) => boolean) => {
    const pending = pendingOf(facts, ok);
    return { done: issuing(facts) && pending.length === 0, pending, count: pending.length };
  };
  switch (key) {
    case 'issuer':
      return { done: facts.issuers.some((i) => i.is_enabled), pending: [], count: 0 };
    case 'series':
      return issuers((i) => i.series_ok);
    case 'accountant':
      return issuers((i) => i.has_accountant);
    case 'test_invoice':
      return issuers((i) => i.has_test_invoice || i.in_production);
    case 'production':
      return issuers((i) => i.in_production);
    case 'certificate':
      return issuers((i) => certificateUsable(i.certificate));
    case 'operations':
      return { done: facts.package_accepted, pending: [], count: 0 };
    case 'operations_complete':
      return {
        done: facts.package_accepted && facts.operations_incomplete === 0,
        pending: [],
        count: facts.operations_incomplete,
      };
    case 'messages':
      return { done: facts.messages_active > 0, pending: [], count: 0 };
    case 'products':
      return {
        done: facts.products_incomplete === 0,
        pending: [],
        count: facts.products_incomplete,
      };
    case 'categories':
      return {
        done: facts.categories_needing_dre === 0,
        pending: [],
        count: facts.categories_needing_dre,
      };
    case 'cost_centers':
      return { done: facts.centers_receiving > 0, pending: [], count: 0 };
  }
}

const WIZARD_STEP: Partial<Record<ChecklistItemKey, SetupStep>> = {
  issuer: 'issuer',
  series: 'certificate',
  certificate: 'certificate',
  accountant: 'accountant',
  test_invoice: 'test_invoice',
  production: 'production',
  operations: 'activities',
};

const SCREEN: Partial<
  Record<ChecklistItemKey, Extract<ChecklistTarget, { kind: 'screen' }>['screen']>
> = {
  operations_complete: 'operations',
  messages: 'messages',
  products: 'products',
  categories: 'categories',
  cost_centers: 'cost_centers',
};

/** O item é obrigatório para este cliente (o emissor sempre; os de emissão, para quem emite nota). */
export function checklistItemRequired(key: ChecklistItemKey, facts: ChecklistFacts): boolean {
  const { required } = ITEM_DEFINITION[key];
  if (required === 'always') return true;
  return required === 'issuing' && !checklistNotIssuing(facts);
}

/**
 * O checklist inteiro: cada item com situação, consequência (pela chave, no i18n) e destino do "Resolver"; o
 * percentual conta só os itens que se aplicam (aceite 5). `marks` = "não se aplica" marcado pelo administrador; nunca
 * vale para item obrigatório (aceite 6), mesmo que tenha sido gravado antes de o item virar obrigatório.
 */
export function fiscalSetupChecklist(
  facts: ChecklistFacts,
  marks: Partial<Record<ChecklistItemKey, ChecklistManualMark>> = {}
): ChecklistResult {
  const notIssuing = checklistNotIssuing(facts);
  const items = CHECKLIST_ITEMS.map((key): ChecklistItem => {
    const definition = ITEM_DEFINITION[key];
    const required = checklistItemRequired(key, facts);
    const state = itemState(key, facts);
    const automatic = notIssuing && definition.emission;
    const manual = !automatic && !required && !state.done ? (marks[key] ?? null) : null;
    const status: ChecklistStatus =
      automatic || manual ? 'not_applicable' : state.done ? 'done' : 'pending';
    const first = state.pending[0]?.uuid ?? facts.issuers.find((i) => i.is_enabled)?.uuid ?? null;
    const step = WIZARD_STEP[key];
    const target: ChecklistTarget = step
      ? { kind: 'wizard', step, issuer_uuid: first }
      : { kind: 'screen', screen: SCREEN[key] ?? 'operations' };
    return {
      key,
      area: definition.area,
      status,
      required,
      manual,
      automatic_not_applicable: automatic,
      pending_issuers: status === 'pending' ? state.pending.map((i) => i.name) : [],
      pending_count: status === 'pending' ? state.count : 0,
      target,
    };
  });
  const applicable = items.filter((i) => i.status !== 'not_applicable').length;
  const done = items.filter((i) => i.status === 'done').length;
  const percent = applicable === 0 ? 100 : Math.floor((done / applicable) * 100);
  return { items, done, applicable, percent, complete: done === applicable };
}

// ---- "Não se aplica" -----------------------------------------------------------------------------------------------

export type NotApplicableProblem = 'admin' | 'required' | 'reason';

export interface NotApplicableTexts {
  admin: string;
  required: string;
  reason: string;
}

/**
 * Marcar "não se aplica": só o administrador (T-03, ESP-14 "Permissões"), nunca em item obrigatório (aceite 6), sempre
 * com motivo (regra 10). A tela e o simulador recusam com a mesma frase.
 */
export function notApplicableProblem(
  input: { key: ChecklistItemKey; reason: string; is_admin: boolean },
  facts: ChecklistFacts
): NotApplicableProblem | null {
  if (!input.is_admin) return 'admin';
  if (checklistItemRequired(input.key, facts)) return 'required';
  return input.reason?.trim() ? null : 'reason';
}

export function notApplicableMessage(
  problem: NotApplicableProblem,
  texts: NotApplicableTexts
): string {
  return texts[problem];
}

/**
 * Cartão "Configuração fiscal incompleta" do Início (ESP-14, regra 11; decisão do dono de 07/12/2026): aparece
 * enquanto falta item que se aplica no checklist e diz quantos faltam. Checklist completo, ou sem item que se aplica
 * (quem não emite nota), não mostra o cartão.
 */
export function setupHomeCard(result: Pick<ChecklistResult, 'done' | 'applicable' | 'complete'>): { show: boolean; missing: number } {
  const missing = Math.max(0, result.applicable - result.done);
  return { show: !result.complete && missing > 0, missing };
}
