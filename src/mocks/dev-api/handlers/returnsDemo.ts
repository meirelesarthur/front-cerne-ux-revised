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
// Sem simular SEFAZ fora do ar nem rejeição na devolução (premissa em `devolucao-a-partir-do-documento.md`). Sem
// nota complementar (Q-14).
//
// Caminhos (todos sob /prototype/returns):
//   GET  /source?kind=entry|sale&uuid=   origem com o saldo, as Operações que desfazem, parceiros, emissor e devoluções
//   POST /                               confere de novo e transmite (responde em `processing`; GET /:uuid conclui)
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
import { demoEntryReturnPartners, demoEntryReturnSource, registerEntryReturned } from './receivedDocumentsDemo';

const BASE = '\\/prototype\\/returns';
const route = (suffix: string) => new RegExp(`^${BASE}${suffix}$`);

const refuse = (message: string): MockResult => ({ status: 422, body: null, asError: true, message, errors: null });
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

interface StoredReturn extends Omit<ReturnView, 'transmission'> {
  started_at: number | null;
}

let returns: StoredReturn[] = [];
let counter = 0;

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
  return null;
}

function viewOf(stored: StoredReturn): ReturnView {
  const transmission = settle(stored);
  const { started_at: _startedAt, ...rest } = stored;
  return {
    ...rest,
    transmission,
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

/** Quanto já foi devolvido de cada item da origem: as autorizadas e as que estão no envio (a cancelada não conta). */
function returnedFor(kind: ReturnKind, sourceUuid: string): Record<string, { quantity: number; taxes: ReturnTaxes }> {
  const out: Record<string, { quantity: number; taxes: ReturnTaxes }> = {};
  returns
    .filter((stored) => stored.kind === kind && stored.source_uuid === sourceUuid)
    .filter((stored) => stored.status === 'processing' || stored.status === 'authorized')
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
        return_path: returnPath(view.kind, view.source_uuid),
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

function sourceFacts(kind: ReturnKind, uuid: string): SourceFacts | null {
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

function createReturn(input: Record<string, any>): MockResult {
  const kind: ReturnKind = input.kind === 'sale' ? 'sale' : 'entry';
  const facts = sourceFacts(kind, String(input.source_uuid ?? ''));
  if (!facts) return notFound();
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

  const series = issuer?.series ?? 1;
  const number = issuer ? demoTakeNextNfeNumber(issuer.uuid, series) : null;
  const at = new Date().toISOString();
  counter += 1;
  const stored: StoredReturn = {
    uuid: `demo-ret-${String(counter).padStart(3, '0')}`,
    kind,
    source_uuid: facts.uuid,
    source_label: facts.label,
    number,
    series,
    status: 'processing',
    started_at: Date.now(),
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
    created_at: at,
    created_by: authorOf(input),
  };
  returns.push(stored);
  return { status: 201, body: viewOf(stored) };
}

// ---- rotas ------------------------------------------------------------------------------------------------------

export const returnsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: route('\\/source'),
    handler: ({ params }) => {
      const kind: ReturnKind = params.kind === 'sale' ? 'sale' : 'entry';
      const facts = sourceFacts(kind, String(params.uuid ?? ''));
      return facts ? { body: sourceView(facts) } : notFound();
    },
  },
  {
    method: 'post',
    pattern: route(''),
    handler: ({ body }) => createReturn(parseBody(body)),
  },
  {
    method: 'get',
    pattern: route('\\/([^/]+)'),
    handler: ({ match }) => {
      const stored = returns.find((candidate) => candidate.uuid === match[1]);
      return stored ? { body: viewOf(stored) } : notFound();
    },
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/cancel'),
    handler: ({ match, body }) => {
      const stored = returns.find((candidate) => candidate.uuid === match[1]);
      if (!stored) return notFound();
      settle(stored);
      const input = parseBody(body);
      // 07/12/2026 (decisão do dono): cancelar a devolução pede `nfe_edit`, como o cancelamento da NF-e (D-42).
      if (input.can_cancel !== true) return refuse(PT.errors.cancelPermission);
      if (stored.status !== 'authorized') return refuse(PT.errors.notAuthorized);
      const reason = String(input.reason ?? '');
      const problem = demoNfeEventTextProblem(reason, NFE_CANCEL_MOTIVO_MAX);
      if (problem) return refuse(problem);
      const at = new Date().toISOString();
      stored.status = 'cancelled';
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
