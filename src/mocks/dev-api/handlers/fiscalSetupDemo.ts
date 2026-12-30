// src/mocks/dev-api/handlers/fiscalSetupDemo.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL, onda F9 (03/12/2026): o ASSISTENTE DE IMPLANTAÇÃO FISCAL e o CHECKLIST
// DE CONFIGURAÇÃO (ESP-14; T-02, T-03, H-03; ESP-13 aceite 2). Ligado por `FISCAL_PROTOTYPE`. Tudo em memória, por
// contratante (`demoTenant.ts`): o login `implantacao@cerne-demo.test` entra na Fazenda Nova Esperança, sem emissor,
// sem Operação e sem mensagem.
//
//   - cada emissor em implantação tem o seu progresso (passo atual e o mais adiantado), retomado ao voltar; quem
//     começou e quem mexeu por último ficam registrados;
//   - passo 1 grava o emissor (nasce em homologação); "não vou emitir nota" encerra a implantação dele;
//   - passo 2: o certificado é verificado pelo nome do arquivo (premissa PF9-6): com "vencido" no nome, vence há 12
//     dias e é recusado; sem senha, recusa; a senha nunca é guardada;
//   - passos 3 e 4: as atividades (do contratante) viram a sugestão do pacote (`ACTIVITY_PACKAGE`); aceitar cria as
//     Operações e as mensagens-modelo já ligadas a elas (reaplicar não duplica);
//   - passo 5: contador existente, convidado (e-mail `.test`) ou depois;
//   - passo 6: a nota de teste vai pelo simulador da NF-e (`nfeDemo.ts`): a SEFAZ (simulada) rejeita a inscrição
//     estadual do emissor que não confere com o cadastro dela e autoriza a certa;
//   - passo 7: a produção é ativada pela ação de sempre do emissor (`issuersDemo.ts`, C-05 reforçada, Q-12);
//   - checklist: a regra pura `fiscalSetupChecklist` com os fatos de cada mock; "não se aplica" pela regra pura
//     `notApplicableProblem` (administrador, motivo, nunca em item obrigatório), com a mesma frase da tela.
// Pessoas, documentos e e-mails fictícios.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalIssuers } from '@/constants/languages/languagePtBr/languageFiscalIssuers';
import { languageFiscalSetup } from '@/constants/languages/languagePtBr/languageFiscalSetup';

import {
  defaultPackageSelection,
  FARM_ACTIVITIES,
  type FarmActivity,
  firstActivitiesMessage,
  firstPackageSelectionMessage,
  normalizeActivities,
  type PackageSuggestion,
  suggestFromActivities,
} from '@/utils/activityToOperations';
import { todayYmd } from '@/utils/fiscalCodeRules';
import {
  type ChecklistFacts,
  type ChecklistIssuerFacts,
  type ChecklistItemKey,
  type ChecklistManualMark,
  firstSetupAccountantMessage,
  firstSetupCertificateMessage,
  firstSetupIssuerMessage,
  fiscalSetupChecklist,
  isChecklistItemKey,
  isSetupStep,
  notApplicableMessage,
  notApplicableProblem,
  type SetupAccountantChoice,
  type SetupIssuerInput,
  type SetupRegime,
  type SetupStep,
  SETUP_STEPS,
  setupIssuerErrors,
  setupStateRegistration,
} from '@/utils/fiscalSetupChecklist';
import { addDaysYmd, certificateStatus } from '@/utils/issuerActivation';

import {
  activityPackageTexts,
  notApplicableTexts,
  setupAccountantTexts,
  setupCertificateTexts,
  setupIssuerTexts,
} from '@/pages/Fiscal/prototype/fiscalSetupTexts';
import type {
  FiscalSetupView,
  SetupPackageView,
  SetupProgressRef,
  SetupTestInvoice,
} from '@/pages/Fiscal/prototype/fiscalSetupService';
import type { IssuerDetailView } from '@/pages/Fiscal/prototype/issuerService';

import {
  currentDemoTenant,
  currentDemoUser,
  DEMO_NEW_TENANT,
  DEMO_NEW_TENANT_HOLDER,
} from './demoTenant';
import { demoOperations } from './fiscalOperationsDemo';
import {
  demoFarmStateRegistration,
  demoInviteAccountant,
  demoIssuerAccountants,
  demoIssuerDetail,
  demoIssuerVisible,
  demoSaveSetupIssuer,
  demoSetIssuerAccountant,
  demoSetSetupCertificate,
  demoVisibleIssuers,
} from './issuersDemo';
import {
  demoCategoriesNeedingDre,
  demoCentersReceivingAppointment,
} from './managementStructureDemo';
import { demoEmitSetupTestInvoice } from './nfeDemo';
import {
  demoActiveNoteMessagesCount,
  demoApplyMessageTemplates,
  demoNoteMessageTemplateRefs,
} from './noteMessagesDemo';
import {
  demoApplyPackageTemplates,
  demoIncompleteOperationsCount,
  demoPackageItems,
} from './operationFiscalDemo';
import {
  ACTIVITY_PACKAGE,
  MESSAGE_TEMPLATE_LINKS,
  TEST_INVOICE_TEMPLATES,
} from './operationPackageData';
import { demoIncompleteFiscalProductsCount } from './productFiscalDemo';

const PT = languageFiscalSetup;
const ISSUER_TEXTS = setupIssuerTexts(PT, languageFiscalIssuers);
const CERTIFICATE_TEXTS = setupCertificateTexts(PT, languageFiscalIssuers);
const ACCOUNTANT_TEXTS = setupAccountantTexts(PT);
const PACKAGE_TEXTS = activityPackageTexts(PT);
const NOT_APPLICABLE_TEXTS = notApplicableTexts(PT);

/** Dias de validade do certificado de exemplo: válido por um ano; o "vencido" venceu há 12 dias. */
const VALID_DAYS = 365;
const EXPIRED_DAYS = -12;

// ---- estado (por contratante) ---------------------------------------------------------------------------------

interface Progress {
  key: string;
  issuer_uuid: string | null;
  step: SetupStep;
  reached: SetupStep;
  finished: boolean;
  not_issuing: boolean;
  accountant_choice: SetupAccountantChoice | null;
  test_invoice: SetupTestInvoice | null;
  started_by: { name: string; at: string };
  updated_by: { name: string; at: string };
}

interface TenantSetup {
  activities: FarmActivity[];
  /** O que estava marcado no passo 4 (retoma depois); `null` = o padrão da sugestão. */
  selection: string[] | null;
  package_accepted: boolean;
  marks: Partial<Record<ChecklistItemKey, ChecklistManualMark>>;
  progresses: Progress[];
  /** O progresso aberto por último (sem parâmetro, o assistente retoma este). */
  current: string | null;
}

const tenants = new Map<string, TenantSetup>();
let counter = 0;

function setupOf(): TenantSetup {
  const tenant = currentDemoTenant();
  let setup = tenants.get(tenant);
  if (!setup) {
    setup = {
      activities: [],
      selection: null,
      package_accepted: false,
      marks: {},
      progresses: [],
      current: null,
    };
    tenants.set(tenant, setup);
  }
  return setup;
}

/** Volta ao começo (testes). */
export function resetFiscalSetupDemo(): void {
  tenants.clear();
  counter = 0;
}

const stepIndex = (step: SetupStep) => SETUP_STEPS.indexOf(step);
const later = (a: SetupStep, b: SetupStep): SetupStep => (stepIndex(a) >= stepIndex(b) ? a : b);
const person = () => ({ name: currentDemoUser().name, at: new Date().toISOString() });

function newProgress(issuerUuid: string | null, reached: SetupStep = 'issuer'): Progress {
  counter += 1;
  const who = person();
  const progress: Progress = {
    key: `setup-${String(counter).padStart(3, '0')}`,
    issuer_uuid: issuerUuid,
    step: 'issuer',
    reached,
    finished: false,
    not_issuing: false,
    accountant_choice: null,
    test_invoice: null,
    started_by: who,
    updated_by: who,
  };
  setupOf().progresses.push(progress);
  return progress;
}

function touch(progress: Progress, patch: Partial<Progress> = {}): Progress {
  Object.assign(progress, patch, { updated_by: person() });
  setupOf().current = progress.key;
  return progress;
}

const findProgress = (key: string) => setupOf().progresses.find((p) => p.key === key) ?? null;

/** Até onde um emissor que já existe chega no assistente: todos os passos abertos. */
const reachedOfExisting = (issuer: IssuerDetailView): SetupStep =>
  issuer.issues_invoice ? 'production' : 'issuer';

// ---- leitura ---------------------------------------------------------------------------------------------------

const issuerLabel = (issuer: IssuerDetailView | null) =>
  issuer ? issuer.trade_name || issuer.name : null;

/** A Operação da nota de teste: a venda da produção que o pacote criou (ESP-13, aceite 2). */
function testInvoiceOperation(): { uuid: string; name: string } | null {
  const operations = demoOperations().filter((op) => op.is_enabled && op.template_uuid);
  for (const template of TEST_INVOICE_TEMPLATES) {
    const found = operations.find((op) => op.template_uuid === template);
    if (found) return { uuid: found.uuid, name: found.name };
  }
  return null;
}

function progressRef(progress: Progress): SetupProgressRef {
  const issuer = demoIssuerDetail(progress.issuer_uuid);
  return {
    key: progress.key,
    issuer_uuid: progress.issuer_uuid,
    issuer_name: issuerLabel(issuer),
    step: progress.step,
    finished: progress.finished,
    not_issuing: progress.not_issuing,
  };
}

function viewOf(progress: Progress): FiscalSetupView {
  const setup = setupOf();
  const issuer = demoIssuerDetail(progress.issuer_uuid);
  const accountants = demoIssuerAccountants();
  const accountant = issuer?.accountant_uuid
    ? (accountants.find((a) => a.uuid === issuer.accountant_uuid) ?? null)
    : null;
  const visibleProgresses = setup.progresses.filter(
    (p) => !p.issuer_uuid || demoIssuerVisible(p.issuer_uuid)
  );
  return {
    key: progress.key,
    step: progress.step,
    reached: progress.reached,
    finished: progress.finished,
    not_issuing: progress.not_issuing,
    started_by: { ...progress.started_by },
    updated_by: { ...progress.updated_by },
    issuer,
    holder:
      !issuer && currentDemoTenant() === DEMO_NEW_TENANT && demoVisibleIssuers().length === 0
        ? { ...DEMO_NEW_TENANT_HOLDER }
        : null,
    activities: [...setup.activities],
    activity_catalog: FARM_ACTIVITIES.map((activity) => ({
      activity,
      unsupported: ACTIVITY_PACKAGE[activity].unsupported ?? null,
    })),
    package_accepted: setup.package_accepted,
    accountant:
      progress.accountant_choice || accountant
        ? { choice: progress.accountant_choice ?? 'existing', accountant }
        : null,
    accountants,
    test_invoice: progress.test_invoice ? { ...progress.test_invoice } : null,
    test_invoice_operation: testInvoiceOperation(),
    progresses: visibleProgresses.map(progressRef),
  };
}

/** A implantação a abrir: a do emissor pedido, uma nova, a última aberta ou a primeira sem terminar. */
function resolveProgress(params: Record<string, unknown>): Progress {
  const setup = setupOf();
  const issuerUuid = typeof params.issuer === 'string' && params.issuer ? params.issuer : null;
  if (issuerUuid && demoIssuerVisible(issuerUuid)) {
    const existing = setup.progresses.find((p) => p.issuer_uuid === issuerUuid);
    if (existing) return existing;
    const issuer = demoIssuerDetail(issuerUuid) as IssuerDetailView;
    const created = newProgress(issuerUuid, reachedOfExisting(issuer));
    created.not_issuing = !issuer.issues_invoice;
    return created;
  }
  if (params.novo)
    return setup.progresses.find((p) => !p.issuer_uuid && !p.finished) ?? newProgress(null);
  const current = setup.current ? findProgress(setup.current) : null;
  if (current && (!current.issuer_uuid || demoIssuerVisible(current.issuer_uuid))) return current;
  const open = setup.progresses.find(
    (p) => !p.finished && (!p.issuer_uuid || demoIssuerVisible(p.issuer_uuid))
  );
  return open ?? newProgress(null);
}

// ---- pacote (passos 3 e 4) ----------------------------------------------------------------------------------

function packageOf(progress: Progress): { view: SetupPackageView; suggestion: PackageSuggestion } {
  const setup = setupOf();
  const issuer = demoIssuerDetail(progress.issuer_uuid);
  const regime = issuer?.regime ?? null;
  const items = demoPackageItems(regime ? [regime] : []);
  const suggestion = suggestFromActivities({
    activities: setup.activities,
    map: ACTIVITY_PACKAGE,
    templates: items.map((item) => ({
      uuid: item.uuid,
      in_use: item.in_use,
      unsupported: item.unsupported,
      readiness: item.readiness,
    })),
    regime,
  });
  const suggested = new Set(suggestion.operations.map((o) => o.template_uuid));
  const selectable = new Set(
    suggestion.operations.filter((o) => o.state === 'selectable').map((o) => o.template_uuid)
  );
  const selection = (setup.selection ?? defaultPackageSelection(suggestion)).filter((uuid) =>
    selectable.has(uuid)
  );
  return {
    suggestion,
    view: {
      regime,
      items: items.filter((item) => suggested.has(item.uuid)),
      suggestion,
      selection,
      messages: demoNoteMessageTemplateRefs(suggestion.message_templates),
    },
  };
}

/** Cria as Operações marcadas e as mensagens sugeridas, ligadas às Operações do pacote que existem agora. */
function acceptPackage(
  selection: string[],
  suggestion: PackageSuggestion
): { created: number; messages: number } {
  const applied = demoApplyPackageTemplates(selection);
  const byTemplate = new Map<string, string[]>();
  for (const op of demoOperations()) {
    if (!op.template_uuid) continue;
    byTemplate.set(op.template_uuid, [...(byTemplate.get(op.template_uuid) ?? []), op.uuid]);
  }
  const links: Record<string, string[]> = {};
  for (const message of suggestion.message_templates) {
    const operations = (MESSAGE_TEMPLATE_LINKS[message] ?? []).flatMap(
      (template) => byTemplate.get(template) ?? []
    );
    if (operations.length) links[message] = operations;
  }
  const messages = demoApplyMessageTemplates(Object.keys(links), links);
  return { created: applied.created.length, messages: messages.created.length };
}

// ---- checklist ------------------------------------------------------------------------------------------------

function checklistFacts(): ChecklistFacts {
  const setup = setupOf();
  const today = todayYmd();
  const issuers: ChecklistIssuerFacts[] = demoVisibleIssuers().map((issuer) => ({
    uuid: issuer.uuid,
    name: issuer.trade_name || issuer.name,
    is_enabled: issuer.is_enabled,
    issues_invoice: issuer.issues_invoice,
    series_ok: issuer.series.some((s) => s.is_active && s.is_default),
    certificate: certificateStatus(issuer.certificate?.valid_until ?? null, today).status,
    has_accountant: !!issuer.accountant_uuid,
    has_test_invoice: !!issuer.test_invoice,
    in_production: issuer.environment === 'producao',
  }));
  return {
    issuers,
    not_issuing: setup.progresses.some((p) => p.not_issuing),
    // O contratante que já tinha Operações (Santa Rita) conta como pacote aceito.
    package_accepted: setup.package_accepted || demoOperations().length > 0,
    operations_incomplete: demoIncompleteOperationsCount(),
    messages_active: demoActiveNoteMessagesCount(),
    products_incomplete: demoIncompleteFiscalProductsCount(),
    categories_needing_dre: demoCategoriesNeedingDre(),
    centers_receiving: demoCentersReceivingAppointment(),
  };
}

function checklistView() {
  const facts = checklistFacts();
  return { result: fiscalSetupChecklist(facts, setupOf().marks), facts };
}

// ---- recusas e corpo ------------------------------------------------------------------------------------------

const MISSING = { status: 404, body: null };
const refuse = (message: string, errors: Record<string, string[]> | null = null) => ({
  status: 422,
  body: null,
  asError: true,
  message,
  errors,
});

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body ?? {}) as Record<string, any>;
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const rateOf = (value: unknown): number | null => (typeof value === 'number' ? value : null);
const regimeOf = (value: unknown): SetupRegime | null =>
  value === 'simples' || value === 'normal' ? value : null;

function withProgress(
  match: RegExpMatchArray,
  handler: (progress: Progress) => ReturnType<MockRoute['handler']>
) {
  const progress = findProgress(match[1]);
  return progress ? handler(progress) : MISSING;
}

const route = (suffix: string) =>
  new RegExp(`^\\/prototype\\/fiscal-setup\\/(setup-\\d+)${suffix}$`);

export const fiscalSetupDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-setup$/,
    handler: ({ params }) => {
      const progress = resolveProgress(params);
      const step = params.step;
      if (
        isSetupStep(step) &&
        stepIndex(step) <= stepIndex(progress.reached) &&
        !progress.not_issuing
      )
        progress.step = step;
      setupOf().current = progress.key;
      return { body: viewOf(progress) };
    },
  },
  {
    method: 'put',
    pattern: route('\\/issuer'),
    handler: ({ match, body }) =>
      withProgress(match, (progress) => {
        const raw = parseBody(body).issuer ?? {};
        const issuesInvoice =
          raw.issues_invoice === true ? true : raw.issues_invoice === false ? false : null;
        const input: SetupIssuerInput = {
          name: text(raw.name),
          document: text(raw.document),
          issues_invoice: issuesInvoice,
          regime: regimeOf(raw.regime),
          uf: text(raw.uf) || null,
          // 07/12/2026: a tela manda a fazenda (`null` = não escolheu); chamada antiga, sem a chave, não é recusada.
          ...('farm_uuid' in raw ? { farm_uuid: text(raw.farm_uuid) || null } : {}),
          farm_state_registration: demoFarmStateRegistration(text(raw.farm_uuid) || null),
          state_registration: text(raw.state_registration),
          // 29/12/2026: município, endereço e PIS e COFINS (front oficial). `zip_code` na chamada = a tela nova.
          ...('zip_code' in raw
            ? {
                city: text(raw.city) || null,
                street: text(raw.street),
                street_number: text(raw.street_number),
                district: text(raw.district),
                zip_code: text(raw.zip_code),
                email: text(raw.email),
                perc_pis_padrao: rateOf(raw.perc_pis_padrao),
                perc_cofins_padrao: rateOf(raw.perc_cofins_padrao),
              }
            : {}),
        };
        const message = firstSetupIssuerMessage(input, ISSUER_TEXTS);
        if (message) {
          const errors = setupIssuerErrors(input, ISSUER_TEXTS);
          return refuse(
            message,
            Object.fromEntries(
              Object.entries(errors).map(([field, value]) => [field, [value as string]])
            )
          );
        }
        const issuer = demoSaveSetupIssuer(progress.issuer_uuid, {
          name: input.name,
          trade_name: text(raw.trade_name),
          document: input.document,
          issues_invoice: issuesInvoice === true,
          regime: input.regime,
          uf: input.uf,
          city: text(raw.city) || null,
          farm_uuid: input.farm_uuid ?? null,
          state_registration: setupStateRegistration(input),
          ...('zip_code' in raw && issuesInvoice
            ? {
                street: input.street,
                street_number: input.street_number,
                district: input.district,
                zip_code: input.zip_code,
                phone: text(raw.phone),
                email: input.email,
                perc_pis_padrao: input.perc_pis_padrao,
                perc_cofins_padrao: input.perc_cofins_padrao,
              }
            : {}),
        });
        if (issuesInvoice === false)
          touch(progress, {
            issuer_uuid: issuer.uuid,
            not_issuing: true,
            finished: true,
            step: 'issuer',
            reached: 'issuer',
          });
        else
          touch(progress, {
            issuer_uuid: issuer.uuid,
            not_issuing: false,
            finished: false,
            step: 'certificate',
            reached: later(progress.reached, 'certificate'),
          });
        return { body: viewOf(progress) };
      }),
  },
  {
    method: 'post',
    pattern: route('\\/certificate\\/verify'),
    handler: ({ match, body }) =>
      withProgress(match, (progress) => {
        const input = parseBody(body);
        const fileName = text(input.file_name).trim();
        if (!fileName)
          return refuse(PT.certificate.errors.file, { file: [PT.certificate.errors.file] });
        if (input.has_password !== true)
          return refuse(PT.certificate.errors.password, {
            password: [PT.certificate.errors.password],
          });
        const issuer = demoIssuerDetail(progress.issuer_uuid);
        const days = /vencid/i.test(fileName) ? EXPIRED_DAYS : VALID_DAYS;
        return {
          body: {
            name: `Certificado A1 — ${issuer?.name ?? ''}`.trim(),
            valid_until: addDaysYmd(todayYmd(), days),
          },
        };
      }),
  },
  {
    method: 'put',
    pattern: route('\\/certificate'),
    handler: ({ match, body }) =>
      withProgress(match, (progress) => {
        const issuer = demoIssuerDetail(progress.issuer_uuid);
        if (!issuer) return refuse(PT.production.errors.stepLocked);
        const input = parseBody(body);
        const certificate =
          input.certificate && text(input.certificate.valid_until)
            ? {
                name: text(input.certificate.name),
                valid_until: text(input.certificate.valid_until),
              }
            : issuer.certificate;
        const number = Number(input.series?.number);
        const last = Number(input.series?.last_number);
        const main = {
          number: Number.isFinite(number) ? number : 0,
          last_number: Number.isFinite(last) ? last : -1,
        };
        const message = firstSetupCertificateMessage(
          {
            certificate_valid_until: certificate?.valid_until ?? null,
            series: [{ ...main, is_default: true, is_active: true }],
          },
          CERTIFICATE_TEXTS
        );
        if (message) return refuse(message);
        demoSetSetupCertificate(
          issuer.uuid,
          certificate as { name: string; valid_until: string },
          main
        );
        touch(progress, { step: 'activities', reached: later(progress.reached, 'activities') });
        return { body: viewOf(progress) };
      }),
  },
  {
    method: 'put',
    pattern: route('\\/activities'),
    handler: ({ match, body }) =>
      withProgress(match, (progress) => {
        const activities = Array.isArray(parseBody(body).activities)
          ? (parseBody(body).activities as unknown[])
          : [];
        const message = firstActivitiesMessage(activities, ACTIVITY_PACKAGE, PACKAGE_TEXTS);
        if (message) return refuse(message);
        const setup = setupOf();
        const next = normalizeActivities(activities);
        if (next.join() !== setup.activities.join()) setup.selection = null;
        setup.activities = next;
        touch(progress, { step: 'package', reached: later(progress.reached, 'package') });
        return { body: viewOf(progress) };
      }),
  },
  {
    method: 'get',
    pattern: route('\\/package'),
    handler: ({ match }) => withProgress(match, (progress) => ({ body: packageOf(progress).view })),
  },
  {
    method: 'put',
    pattern: route('\\/package\\/selection'),
    handler: ({ match, body }) =>
      withProgress(match, () => {
        const selection = parseBody(body).selection;
        setupOf().selection = Array.isArray(selection)
          ? selection.filter((uuid): uuid is string => typeof uuid === 'string')
          : null;
        return { body: null };
      }),
  },
  {
    method: 'post',
    pattern: route('\\/package\\/accept'),
    handler: ({ match, body }) =>
      withProgress(match, (progress) => {
        const raw = parseBody(body).selection;
        const selection = Array.isArray(raw)
          ? raw.filter((uuid): uuid is string => typeof uuid === 'string')
          : [];
        const { suggestion } = packageOf(progress);
        const message = firstPackageSelectionMessage(selection, suggestion, PACKAGE_TEXTS);
        if (message) return refuse(message);
        const result = acceptPackage(selection, suggestion);
        const setup = setupOf();
        setup.package_accepted = true;
        setup.selection = null;
        touch(progress, { step: 'accountant', reached: later(progress.reached, 'accountant') });
        return { body: { view: viewOf(progress), ...result } };
      }),
  },
  {
    method: 'put',
    pattern: route('\\/accountant'),
    handler: ({ match, body }) =>
      withProgress(match, (progress) => {
        const issuer = demoIssuerDetail(progress.issuer_uuid);
        if (!issuer) return refuse(PT.production.errors.stepLocked);
        const input = parseBody(body);
        const choice: SetupAccountantChoice =
          input.choice === 'existing' || input.choice === 'invite' ? input.choice : 'later';
        const payload = {
          choice,
          accountant_uuid: text(input.accountant_uuid) || null,
          name: text(input.name),
          email: text(input.email),
        };
        const message = firstSetupAccountantMessage(payload, ACCOUNTANT_TEXTS);
        if (message) return refuse(message);
        if (choice === 'existing') {
          if (!demoIssuerAccountants().some((a) => a.uuid === payload.accountant_uuid))
            return refuse(ACCOUNTANT_TEXTS.accountant);
          demoSetIssuerAccountant(issuer.uuid, payload.accountant_uuid);
        }
        if (choice === 'invite')
          demoSetIssuerAccountant(
            issuer.uuid,
            demoInviteAccountant({ name: payload.name, email: payload.email }).uuid
          );
        touch(progress, {
          accountant_choice: choice,
          step: 'test_invoice',
          reached: later(progress.reached, 'test_invoice'),
        });
        return { body: viewOf(progress) };
      }),
  },
  {
    method: 'post',
    pattern: route('\\/test-invoice'),
    handler: ({ match }) =>
      withProgress(match, (progress) => {
        const issuer = demoIssuerDetail(progress.issuer_uuid);
        if (!issuer || !issuer.issues_invoice) return refuse(PT.testInvoice.errors.notIssuing);
        if (issuer.environment === 'producao') return refuse(PT.testInvoice.inProduction);
        const operation = testInvoiceOperation();
        if (!operation) return refuse(PT.testInvoice.errors.noOperation);
        const sent = demoEmitSetupTestInvoice({
          issuer_uuid: issuer.uuid,
          operation_uuid: operation.uuid,
          author: currentDemoUser().name,
          nfe_uuid: progress.test_invoice?.uuid ?? null,
        });
        if ('refused' in sent) return refuse(sent.refused, { check: sent.check });
        const authorized = sent.note.status === 'authorized';
        touch(progress, {
          test_invoice: sent.note,
          reached: authorized ? later(progress.reached, 'production') : progress.reached,
        });
        return { body: viewOf(progress) };
      }),
  },
  {
    method: 'post',
    pattern: route('\\/step'),
    handler: ({ match, body }) =>
      withProgress(match, (progress) => {
        const step = parseBody(body).step;
        if (!isSetupStep(step)) return refuse(PT.production.errors.stepLocked);
        if (progress.not_issuing && step !== 'issuer')
          return refuse(PT.production.errors.stepLocked);
        if (stepIndex(step) > stepIndex(progress.reached))
          return refuse(PT.production.errors.stepLocked);
        touch(progress, { step });
        return { body: viewOf(progress) };
      }),
  },
  {
    method: 'post',
    pattern: route('\\/finish'),
    handler: ({ match }) =>
      withProgress(match, (progress) => {
        const issuer = demoIssuerDetail(progress.issuer_uuid);
        if (!issuer) return refuse(PT.production.errors.stepLocked);
        if (issuer.issues_invoice && issuer.environment !== 'producao')
          return refuse(PT.production.errors.notActive);
        touch(progress, { finished: true });
        return { body: viewOf(progress) };
      }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-setup\/checklist$/,
    handler: () => ({ body: checklistView() }),
  },
  {
    method: 'post',
    pattern: /^\/prototype\/fiscal-setup\/checklist\/([a-z_]+)\/not-applicable$/,
    handler: ({ match, body }) => {
      const key = match[1];
      if (!isChecklistItemKey(key)) return MISSING;
      const reason = text(parseBody(body).reason).trim();
      const user = currentDemoUser();
      const problem = notApplicableProblem(
        { key, reason, is_admin: user.is_admin },
        checklistFacts()
      );
      if (problem)
        return refuse(
          notApplicableMessage(problem, NOT_APPLICABLE_TEXTS),
          problem === 'reason' ? { reason: [NOT_APPLICABLE_TEXTS.reason] } : null
        );
      setupOf().marks[key] = { reason, by: user.name, at: new Date().toISOString() };
      return { body: checklistView() };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/fiscal-setup\/checklist\/([a-z_]+)\/not-applicable$/,
    handler: ({ match }) => {
      const key = match[1];
      if (!isChecklistItemKey(key)) return MISSING;
      if (!currentDemoUser().is_admin) return refuse(NOT_APPLICABLE_TEXTS.admin);
      delete setupOf().marks[key];
      return { body: checklistView() };
    },
  },
];
