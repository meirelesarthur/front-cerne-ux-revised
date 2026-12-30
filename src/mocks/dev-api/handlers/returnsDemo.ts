// -----------------------------------------------------------------------------
// DEV MOCKS — Devolução a partir do documento (T-14, ESP-16); onda F8 da fila fiscal (03/12/2026; não portar). Só com
// `FISCAL_PROTOTYPE`. Nenhuma chamada à SEFAZ: a transmissão é simulada como a da NF-e (F6), em menos de 2 segundos.
//
// Fonte única:
//   - a ORIGEM vem da nota de entrada (`receivedDocumentsDemo.ts`, devolução de compra) ou da NF-e emitida
//     (`nfeDemo.ts`, devolução de venda); este arquivo guarda só as devoluções e devolve a cada origem quanto já foi
//     devolvido (`registerEntryReturned`, `registerNfeReturned`), sem que elas importem este arquivo;
//   - a conferência é a MESMA regra pura da tela (`utils/returnBalance.ts`): saldo por item, impostos na proporção,
//     Operação que desfaz a da origem, troca de parceiro com permissão e motivo, motivo obrigatório (critério geral
//     11: mesma recusa, mesma frase);
//   - a devolução emitida entra na lista de NF-e (`registerExtraNfeRows`) e abre de volta na tela da devolução;
//   - cancelar a devolução autorizada devolve o saldo à origem (ESP-16, regra 6) e pede a permissão `nfe_edit`
//     (`can_cancel`; 07/12/2026, a mesma do cancelamento da NF-e).
// Sem simular SEFAZ fora do ar nem rejeição na devolução (premissa em `devolucao-a-partir-do-documento.md`).
//
// 29/12/2026 (front oficial): a devolução pode ser gravada em digitação e já reserva o saldo; ao autorizar, baixa (ou
// devolve) o estoque e leva o valor ao título da origem, e o cancelamento desfaz tudo (`utils/returnEffects.ts`). Os
// efeitos ficam na devolução: o saldo do título conta as devoluções vigentes, sem alterar Contas a pagar.
//
// Caminhos (todos sob /prototype/returns):
//   GET  /source?kind=entry|sale&uuid=   origem com o saldo, as Operações que desfazem, parceiros, emissor e devoluções
//                                        (`return_uuid` = devolução em edição: o saldo dela não conta como devolvido)
//   POST /                               confere e grava em digitação (`draft: true`) ou grava e transmite
//   PUT  /:uuid                          regrava a devolução em digitação (quantidades, motivo, frete, observação)
//   POST /:uuid/transmit                 confere de novo, numera e transmite (`processing`; GET /:uuid conclui)
//   GET  /:uuid · POST /:uuid/cancel     a devolução · cancelamento (motivo 15 a 255)
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { languageFiscalReturn as PT } from '@/constants/languages/languagePtBr/languageFiscalReturn';

import { NFE_CANCEL_MOTIVO_MAX } from '@/pages/Fiscal/NfeEmitidas/nfe-event-limits';
import type { NfeFreight, NfeRow } from '@/pages/Fiscal/prototype/nfeService';
import { returnPath, type ReturnKind } from '@/pages/Fiscal/prototype/returnRules';
// Só tipos do serviço: o serviço importa o cliente HTTP, que importa este simulador.
import type {
  ReturnIssuer,
  ReturnOperationOption,
  ReturnPartner,
  ReturnSource,
  ReturnSourceLine,
  ReturnView,
} from '@/pages/Fiscal/prototype/returnService';
import { cfopForDestination, destinationScope } from '@/utils/cfopScenario';
import {
  returnCheck,
  returnProblemText,
  type ReturnProblemTexts,
  type ReturnSourceState,
  type ReturnTaxes,
  RETURN_TAX_FIELDS,
} from '@/utils/returnBalance';
import {
  returnEffects,
  type ReturnEffectsInput,
  returnEffectsPreview,
  type ReturnTitle,
} from '@/utils/returnEffects';

import { demoOperations, demoOperationTypeLinks } from './fiscalOperationsDemo';
import { demoDefaultNfeIssuerUuid, demoNfeIssuer, demoNfeIssuers, demoTakeNextNfeNumber } from './issuersDemo';
import {
  DEMO_NFE_TRANSMISSION,
  demoNfeAuthorizationOf,
  demoNfeEventProtocol,
  demoNfeEventTextProblem,
  demoNfeRecipients,
  demoNfeReturnSource,
  registerExtraNfeRows,
  registerNfeReturned,
} from './nfeDemo';
import { demoNfeOperation } from './operationFiscalDemo';
import { demoPayableTitleOfDocument } from './payablesDemo';
import { demoEntryReturnPartners, demoEntryReturnSource, registerEntryReturned } from './receivedDocumentsDemo';

const BASE = '\\/prototype\\/returns';
const route = (suffix: string) => new RegExp(`^${BASE}${suffix}$`);

const refuseWith = (message: string): MockResult => ({ status: 422, body: null, asError: true, message, errors: null });
const notFound = (): MockResult => ({ status: 404, body: null, asError: true, message: PT.errors.notFound, errors: null });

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

const authorOf = (body: Record<string, any>) => String(body.author?.name ?? '').trim() || 'Usuário';
const quantityText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;
const round3 = (value: number) => Math.round((Number(value) || 0) * 1000) / 1000;

/** As frases da recusa (as mesmas da tela). */
const TEXTS: ReturnProblemTexts = PT.blocks;

const FREIGHTS: NfeFreight[] = ['none', 'issuer', 'recipient', 'third_party'];

// ---- estado ---------------------------------------------------------------------------------------------------

interface StoredReturn extends Omit<ReturnView, 'transmission' | 'effects_preview'> {
  started_at: number | null;
  /** O corpo gravado: a transmissão confere de novo a devolução em digitação. */
  input: Record<string, any>;
}

let returns: StoredReturn[] = [];
let counter = 0;

/** O título da nota de origem, já sem o que as devoluções vigentes compensaram ou abateram. */
function titleOf(kind: ReturnKind, sourceUuid: string): ReturnTitle | null {
  const title = kind === 'entry' ? demoPayableTitleOfDocument(sourceUuid) : (demoNfeReturnSource(sourceUuid)?.title ?? null);
  if (!title) return null;
  const taken = returns
    .filter((stored) => stored.kind === kind && stored.source_uuid === sourceUuid)
    .flatMap((stored) => stored.effects)
    .filter((effect) => !effect.reversed && effect.installment_label !== null);
  return {
    number: title.number,
    installments: title.installments.map((row) => ({
      label: row.label,
      balance: Math.max(
        0,
        round2(
          row.balance -
            taken
              .filter((effect) => effect.installment_label === row.label)
              .reduce((sum, effect) => sum + (effect.amount ?? 0), 0)
        )
      ),
    })),
  };
}

const effectsInputOf = (stored: StoredReturn): ReturnEffectsInput => ({
  kind: stored.kind,
  total: stored.totals.total,
  lines: stored.lines.map((line) => ({ description: line.description, quantity: line.quantity })),
  title: titleOf(stored.kind, stored.source_uuid),
});

/** Conclui a transmissão simulada quando o tempo passou (ou à força, nos testes). */
function settle(stored: StoredReturn, force = false): ReturnView['transmission'] {
  if (stored.status !== 'processing' || stored.started_at === null) return null;
  const elapsed = Date.now() - stored.started_at;
  if (!force && elapsed < DEMO_NFE_TRANSMISSION.sendingMs) return 'sending';
  if (!force && elapsed < DEMO_NFE_TRANSMISSION.answerMs) return 'waiting';
  const at = new Date().toISOString();
  const issuer = stored.issuer;
  const authorization =
    issuer && stored.number !== null ? demoNfeAuthorizationOf(issuer.uuid, stored.series ?? 1, stored.number, at) : null;
  stored.status = 'authorized';
  stored.started_at = null;
  stored.authorization = {
    access_key: authorization?.access_key ?? '',
    protocol: authorization?.protocol ?? '',
    authorized_at: at,
    environment: issuer?.environment ?? 'producao',
  };
  stored.effects = returnEffects(effectsInputOf(stored));
  return null;
}

function viewOf(stored: StoredReturn): ReturnView {
  const transmission = settle(stored);
  const { started_at: _startedAt, input: _input, ...rest } = stored;
  return {
    ...rest,
    transmission,
    effects: stored.effects.map((effect) => ({ ...effect })),
    effects_preview: stored.status === 'draft' ? returnEffectsPreview(effectsInputOf(stored)) : null,
    operation: { ...stored.operation },
    partner: { ...stored.partner },
    issuer: stored.issuer ? { ...stored.issuer } : null,
    lines: stored.lines.map((line) => ({ ...line, taxes: { ...line.taxes } })),
    totals: { ...stored.totals },
    authorization: stored.authorization ? { ...stored.authorization } : null,
    cancellation: stored.cancellation ? { ...stored.cancellation } : null,
  };
}

/** Conclui todas as transmissões em andamento (testes). */
export function finishReturnsDemoTransmissions(): void {
  returns.forEach((stored) => settle(stored, true));
}

/** A devolução em edição: o que ela mesma reservou não conta como devolvido enquanto é conferida. */
let editing: string | null = null;

/** Quanto já foi devolvido de cada item da origem: em digitação, no envio e autorizadas (a cancelada não conta). */
function returnedFor(kind: ReturnKind, sourceUuid: string): Record<string, { quantity: number; taxes: ReturnTaxes }> {
  const out: Record<string, { quantity: number; taxes: ReturnTaxes }> = {};
  returns
    .filter((stored) => stored.kind === kind && stored.source_uuid === sourceUuid && stored.uuid !== editing)
    .filter((stored) => ['draft', 'processing', 'authorized'].includes(stored.status))
    .forEach((stored) =>
      stored.lines.forEach((line) => {
        const current = out[line.key] ?? { quantity: 0, taxes: { icms: 0, ipi: 0, pis: 0, cofins: 0 } };
        current.quantity = round3(current.quantity + line.quantity);
        RETURN_TAX_FIELDS.forEach((field) => {
          current.taxes[field] = round2(current.taxes[field] + line.taxes[field]);
        });
        out[line.key] = current;
      })
    );
  return out;
}

registerEntryReturned((uuid) => returnedFor('entry', uuid));
registerNfeReturned((uuid) => returnedFor('sale', uuid));
registerExtraNfeRows(() =>
  returns.map(
    (stored): NfeRow => {
      const view = viewOf(stored);
      return {
        uuid: view.uuid,
        status: view.status,
        number: view.number,
        series: view.series,
        recipient: view.partner.name,
        operation: view.operation.name,
        issuer: view.issuer?.name ?? null,
        total: view.totals.total,
        date: (view.authorization?.authorized_at ?? view.created_at).slice(0, 10),
        environment: view.issuer?.environment ?? null,
        return_path: returnPath(view.kind, view.source_uuid, view.uuid),
      };
    }
  )
);

// ---- a origem ---------------------------------------------------------------------------------------------------

interface SourceFacts {
  kind: ReturnKind;
  uuid: string;
  label: string;
  number: string;
  series: string | null;
  access_key: string | null;
  partner: ReturnPartner;
  issued_at: string;
  farm: { uuid: string; name: string } | null;
  value: number;
  state: ReturnSourceState;
  operation_types: string[];
  issuer_uuid: string | null;
  items: ReturnSourceLine[];
}

/** A origem; `returnUuid` é a devolução em edição, cujo saldo reservado volta para a conta. */
function sourceFacts(kind: ReturnKind, uuid: string, returnUuid: string | null = null): SourceFacts | null {
  editing = returnUuid;
  try {
    return readSourceFacts(kind, uuid);
  } finally {
    editing = null;
  }
}

function readSourceFacts(kind: ReturnKind, uuid: string): SourceFacts | null {
  if (kind === 'entry') {
    const source = demoEntryReturnSource(uuid);
    if (!source) return null;
    // Devolução de compra: emite quem recebeu (o emissor da fazenda do documento).
    const issuer = demoNfeIssuers().find((candidate) => candidate.farm_uuid === source.farm?.uuid) ?? null;
    return {
      kind,
      uuid: source.uuid,
      label: source.label,
      number: source.number,
      series: source.series,
      access_key: source.access_key,
      partner: source.partner,
      issued_at: source.issued_at,
      farm: source.farm,
      value: source.value,
      state: source.kind === 'nfe' ? source.state : 'notLaunched',
      operation_types: source.operation_types,
      issuer_uuid: issuer?.uuid ?? demoDefaultNfeIssuerUuid(),
      items: source.items,
    };
  }
  const source = demoNfeReturnSource(uuid);
  if (!source) return null;
  return { ...source, kind, partner: source.partner, issuer_uuid: source.issuer_uuid };
}

function issuerOf(uuid: string | null): ReturnIssuer | null {
  const issuer = demoNfeIssuer(uuid);
  if (!issuer) return null;
  return {
    uuid: issuer.uuid,
    name: issuer.name,
    uf: issuer.uf,
    environment: issuer.environment,
    series: issuer.default_series?.number ?? null,
  };
}

/** As Operações ativas cujo tipo desfaz o tipo da origem, com o CFOP para o destino (ESP-03, aceite 4). */
function undoingOperations(facts: SourceFacts, issuer: ReturnIssuer | null, partnerUf: string | null): ReturnOperationOption[] {
  return demoOperations()
    .filter((operation) => operation.is_enabled)
    .filter((operation) =>
      demoOperationTypeLinks(operation.operation_type_uuid).some(
        (link) => link.kind === 'desfaz' && facts.operation_types.includes(link.uuid)
      )
    )
    .map((operation) => {
      const fiscal = demoNfeOperation(operation.uuid);
      const scope = destinationScope(issuer?.uf ?? null, partnerUf);
      const cfop = fiscal?.direction ? cfopForDestination(fiscal.cfop, fiscal.direction, scope) : null;
      return { uuid: operation.uuid, name: operation.name, cfop };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

function partnersFor(kind: ReturnKind): { uuid: string; name: string; document: string }[] {
  if (kind === 'entry') return demoEntryReturnPartners();
  return demoNfeRecipients()
    .map((recipient) => ({ uuid: recipient.uuid, name: recipient.name, document: recipient.document ?? '' }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

function partnerOf(kind: ReturnKind, uuid: string | null): ReturnPartner | null {
  if (!uuid) return null;
  if (kind === 'entry') {
    const found = demoEntryReturnPartners().find((partner) => partner.uuid === uuid);
    return found ? { uuid: found.uuid, name: found.name, document: found.document, uf: null } : null;
  }
  const found = demoNfeRecipients().find((recipient) => recipient.uuid === uuid);
  return found ? { uuid: found.uuid, name: found.name, document: found.document ?? '', uf: found.uf } : null;
}

const returnsOf = (kind: ReturnKind, uuid: string) =>
  returns
    .filter((stored) => stored.kind === kind && stored.source_uuid === uuid)
    .map(viewOf)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

function sourceView(facts: SourceFacts): ReturnSource {
  const issuer = issuerOf(facts.issuer_uuid);
  const operations = undoingOperations(facts, issuer, facts.partner.uf);
  return {
    kind: facts.kind,
    source: {
      uuid: facts.uuid,
      label: facts.label,
      number: facts.number,
      series: facts.series,
      access_key: facts.access_key,
      partner: { ...facts.partner },
      issued_at: facts.issued_at,
      farm: facts.farm ? { ...facts.farm } : null,
      value: facts.value,
      state: facts.state,
    },
    items: facts.items.map((item) => ({ ...item, taxes: { ...item.taxes }, returned_taxes: { ...item.returned_taxes } })),
    operations,
    default_operation_uuid: operations.length === 1 ? operations[0].uuid : null,
    partners: partnersFor(facts.kind),
    issuer,
    returns: returnsOf(facts.kind, facts.uuid),
  };
}

// ---- emitir e cancelar ----------------------------------------------------------------------------------------

/** Numera e envia a devolução gravada (a autorização sai no `settle`). */
function startTransmission(stored: StoredReturn): void {
  stored.series = stored.issuer?.series ?? 1;
  stored.number = stored.issuer ? demoTakeNextNfeNumber(stored.issuer.uuid, stored.series) : null;
  stored.status = 'processing';
  stored.started_at = Date.now();
}

const findReturn = (uuid: string) => returns.find((candidate) => candidate.uuid === uuid);

/** Confere e grava a devolução em digitação: nova, ou a `existing` (a origem e a autoria não mudam). */
function saveDraft(input: Record<string, any>, existing: StoredReturn | null): { stored: StoredReturn } | { refused: MockResult } {
  const result = checkedReturn(input, existing);
  if ('refused' in result) return result;
  if (existing) Object.assign(existing, result.stored);
  else returns.push(result.stored);
  return { stored: existing ?? result.stored };
}

function checkedReturn(
  input: Record<string, any>,
  existing: StoredReturn | null
): { stored: StoredReturn } | { refused: MockResult } {
  const refuse = (message: string) => ({ refused: refuseWith(message) });
  const kind: ReturnKind = existing?.kind ?? (input.kind === 'sale' ? 'sale' : 'entry');
  const facts = sourceFacts(kind, existing?.source_uuid ?? String(input.source_uuid ?? ''), existing?.uuid ?? null);
  if (!facts) return { refused: notFound() };
  const issuer = issuerOf(facts.issuer_uuid);
  const operations = undoingOperations(facts, issuer, facts.partner.uf);
  const operationUuid = input.operation_uuid ? String(input.operation_uuid) : null;
  const allowed = operations.find((operation) => operation.uuid === operationUuid) ?? null;
  const known = operationUuid ? demoOperations().find((operation) => operation.uuid === operationUuid) : undefined;
  const partnerUuid = input.partner_uuid ? String(input.partner_uuid) : facts.partner.uuid;
  const changed = partnerUuid !== facts.partner.uuid;
  const quantities: Record<string, number | null> = {};
  Object.entries((input.quantities ?? {}) as Record<string, unknown>).forEach(([key, value]) => {
    quantities[key] = value === null || value === undefined || value === '' ? null : Number(value);
  });
  const reason = String(input.reason ?? '');
  const partnerReason = String(input.partner_reason ?? '');

  // A mesma conferência da tela (critério geral 11): recusa com a primeira frase do que impede.
  const check = returnCheck({
    state: facts.state,
    items: facts.items,
    operation: known ? { uuid: known.uuid, name: known.name, undoes: !!allowed } : null,
    quantities,
    partner: { changed, allowed: input.can_change_partner === true, reason: partnerReason },
    reason,
  });
  if (check.problems.length > 0) return refuse(returnProblemText(check.problems[0], TEXTS, quantityText).reason);
  const partner = changed ? partnerOf(kind, partnerUuid) : facts.partner;
  if (!partner || !allowed) return refuse(returnProblemText({ code: 'noOperation' }, TEXTS).reason);

  if (!existing) counter += 1;
  const stored: StoredReturn = {
    uuid: existing?.uuid ?? `demo-ret-${String(counter).padStart(3, '0')}`,
    kind,
    source_uuid: facts.uuid,
    source_label: facts.label,
    number: null,
    series: null,
    status: 'draft',
    started_at: null,
    input,
    operation: { uuid: allowed.uuid, name: allowed.name },
    cfop: allowed.cfop,
    partner: { ...partner },
    partner_reason: changed ? partnerReason.trim() : null,
    issuer,
    lines: check.lines
      .filter((line) => line.quantity > 0)
      .map((line) => ({
        key: line.key,
        description: line.item.description,
        unit: line.item.unit,
        quantity: line.quantity,
        unit_price: line.item.unit_price,
        value: line.value,
        taxes: { ...line.taxes },
      })),
    totals: { ...check.totals },
    reason: reason.trim(),
    notes: String(input.notes ?? '').trim(),
    freight: FREIGHTS.includes(input.freight) ? (input.freight as NfeFreight) : 'none',
    authorization: null,
    cancellation: null,
    effects: [],
    created_at: existing?.created_at ?? new Date().toISOString(),
    created_by: existing?.created_by ?? authorOf(input),
  };
  return { stored };
}

// ---- rotas ------------------------------------------------------------------------------------------------------

export const returnsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: route('\\/source'),
    handler: ({ params }) => {
      const kind: ReturnKind = params.kind === 'sale' ? 'sale' : 'entry';
      // Só a devolução em digitação devolve o próprio saldo à conta.
      const draft = findReturn(String(params.return_uuid ?? ''));
      const facts = sourceFacts(kind, String(params.uuid ?? ''), draft?.status === 'draft' ? draft.uuid : null);
      return facts ? { body: sourceView(facts) } : notFound();
    },
  },
  {
    method: 'post',
    pattern: route(''),
    handler: ({ body }) => {
      const input = parseBody(body);
      const result = saveDraft(input, null);
      if ('refused' in result) return result.refused;
      if (input.draft !== true) startTransmission(result.stored);
      return { status: 201, body: viewOf(result.stored) };
    },
  },
  {
    method: 'get',
    pattern: route('\\/([^/]+)'),
    handler: ({ match }) => {
      const stored = findReturn(match[1]);
      return stored ? { body: viewOf(stored) } : notFound();
    },
  },
  {
    method: 'put',
    pattern: route('\\/([^/]+)'),
    handler: ({ match, body }) => {
      const stored = findReturn(match[1]);
      if (!stored) return notFound();
      if (stored.status !== 'draft') return refuseWith(PT.errors.notDraft);
      // Gravada, a devolução só muda quantidades, motivo, frete e observação; a Operação e o parceiro ficam.
      const { quantities, reason, notes, freight } = parseBody(body);
      const result = saveDraft({ ...stored.input, quantities, reason, notes, freight }, stored);
      return 'refused' in result ? result.refused : { body: viewOf(stored) };
    },
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/transmit'),
    handler: ({ match }) => {
      const stored = findReturn(match[1]);
      if (!stored) return notFound();
      if (stored.status !== 'draft') return refuseWith(PT.errors.notDraft);
      // A origem pode ter mudado desde a gravação: confere tudo de novo antes de numerar.
      const result = saveDraft(stored.input, stored);
      if ('refused' in result) return result.refused;
      startTransmission(stored);
      return { body: viewOf(stored) };
    },
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/cancel'),
    handler: ({ match, body }) => {
      const stored = findReturn(match[1]);
      if (!stored) return notFound();
      settle(stored);
      const input = parseBody(body);
      // 07/12/2026 (decisão do dono): cancelar a devolução pede `nfe_edit`, como o cancelamento da NF-e (D-42).
      if (input.can_cancel !== true) return refuseWith(PT.errors.cancelPermission);
      if (stored.status !== 'authorized') return refuseWith(PT.errors.notAuthorized);
      const reason = String(input.reason ?? '');
      const problem = demoNfeEventTextProblem(reason, NFE_CANCEL_MOTIVO_MAX);
      if (problem) return refuseWith(problem);
      const at = new Date().toISOString();
      stored.status = 'cancelled';
      stored.effects = stored.effects.map((effect) => ({ ...effect, reversed: true }));
      stored.cancellation = {
        at,
        by: authorOf(input),
        reason: reason.trim(),
        protocol: stored.issuer ? demoNfeEventProtocol(stored.issuer.uuid, at) : '',
      };
      return { body: viewOf(stored) };
    },
  },
];

/** Volta ao começo (testes). */
export function resetReturnsDemo(): void {
  returns = [];
  counter = 0;
}
