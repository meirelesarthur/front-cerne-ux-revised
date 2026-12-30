// Simulador da Operação completa (onda F5 da fila fiscal, 03/12/2026; não portar): T-05 (lista por intenção, grupos
// e filtros), ESP-08 (parecidas, incompletas, cenário não suportado, excluir só sem uso), ESP-13 (pacote sem
// duplicar), T-06 (gravar com motivo, comparar e restaurar, prévia com a origem de cada valor) e as recusas com a
// mesma frase da tela (critério geral 11).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageOperationFiscal as PT } from '@/constants/languages/languagePtBr/languageOperationFiscal';

import { languageOperationRecord as RT } from '@/constants/languages/languagePtBr/languageOperationRecord';
import { INTENT_GROUPS } from '@/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules';
import {
  blankOperationDraft,
  draftOfOperation,
  operationPayload,
} from '@/pages/CadastrosBase/OperacoesFiscais/prototype/operationFiscalForm';
import type {
  OperationCompareRow,
  OperationFiscalDetail,
  OperationFiscalEditable,
  OperationFiscalOptions,
  OperationImpact,
  OperationIntentRow,
  OperationItemPreview,
  OperationPackageItem,
} from '@/pages/Fiscal/prototype/operationFiscalService';
import { todayYmd } from '@/utils/fiscalCodeRules';
import type { TaxField, TaxValues } from '@/utils/taxPrecedence';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { demoOperations, resetFiscalOperationsDemo } from './fiscalOperationsDemo';
import { resetNoteMessagesDemo } from './noteMessagesDemo';
import { operationFiscalDemoRoutes, resetOperationFiscalDemo } from './operationFiscalDemo';

// O simulador só roda com o protótipo fiscal ligado: as Operações 15 a 20 e os modelos 28 a 38 só existem com a flag.
vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const TO_ISSUER = '0f4e0000-0000-4000-8000-000000000001';
const GO_ISSUER = '0f4e0000-0000-4000-8000-000000000002';
const SOJA = '0f4d0000-0000-4000-8000-000000000001';
const MILHO = '0f4d0000-0000-4000-8000-000000000002';
const REASON = 'Conferido com o contador.';

const op = (n: number) => `demo-op-${String(n).padStart(3, '0')}`;
const template = (n: number) => `demo-om-${String(n).padStart(3, '0')}`;

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = operationFiscalDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

const BASE = '/prototype/fiscal-operations';
const list = (params: Record<string, unknown> = {}) => call('get', `${BASE}/by-intent`, null, params).body as OperationIntentRow[];
const detail = (uuid: string) => call('get', `${BASE}/${uuid}/fiscal`).body as OperationFiscalDetail;
const packageItems = () => call('get', `${BASE}/package`).body as OperationPackageItem[];
const preview = (uuid: string, issuer: string, product: string, destination: string) =>
  call('post', `${BASE}/${uuid}/preview`, { issuer_uuid: issuer, product_uuid: product, destination_uf: destination, on: todayYmd() })
    .body as OperationItemPreview;

const editableOf = (d: OperationFiscalDetail): OperationFiscalEditable => operationPayload(draftOfOperation(d));

/** Troca um valor do padrão do regime. */
const withDefault = (current: OperationFiscalEditable, regime: 'normal' | 'simples', values: TaxValues): OperationFiscalEditable => ({
  ...current,
  taxation: current.taxation.map((row) => (row.regime === regime && row.uf === null ? { ...row, values: { ...row.values, ...values } } : row)),
});
const defaultOf = (d: OperationFiscalDetail, regime: 'normal' | 'simples') =>
  d.taxation.find((row) => row.regime === regime && row.uf === null);

const save = (uuid: string, operation: OperationFiscalEditable, reason: string | null = REASON) =>
  call('put', `${BASE}/${uuid}/fiscal`, { operation, reason, effective_from: todayYmd() });

const taxOf = (p: OperationItemPreview, field: TaxField) => p.taxes.find((t) => t.field === field);

beforeEach(() => {
  resetFiscalOperationsDemo();
  resetOperationFiscalDemo();
  resetNoteMessagesDemo();
});

describe('lista por intenção (T-05)', () => {
  it('tem 9 grupos e lista na ordem do grupo, depois do nome', () => {
    expect(INTENT_GROUPS).toEqual(['vender', 'comprar', 'remessas', 'parceria', 'armazem', 'ativo', 'devolucoes', 'bonificacoes', 'outras']);
    const rows = list();
    expect(rows.length).toBe(demoOperations().length);
    const order = rows.map((r) => INTENT_GROUPS.indexOf(r.intent_group));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    for (let i = 1; i < rows.length; i += 1) {
      if (rows[i].intent_group === rows[i - 1].intent_group) {
        expect(rows[i - 1].name.localeCompare(rows[i].name, 'pt-BR')).toBeLessThanOrEqual(0);
      }
    }
    // O pacote cobre os 9 grupos, na mesma ordem.
    const groups = [...new Set(packageItems().map((item) => item.intent_group))];
    expect(groups).toEqual([...INTENT_GROUPS]);
  });

  it('marca as parecidas (op 15, 17 e 18) com a mesma chave; a inativa (op 9) fica fora', () => {
    const rows = list();
    const keyOf = (uuid: string) => rows.find((r) => r.uuid === uuid)?.similar_key;
    expect(keyOf(op(15))).toBeTruthy();
    expect(keyOf(op(17))).toBe(keyOf(op(15)));
    expect(keyOf(op(18))).toBe(keyOf(op(15)));
    expect(keyOf(op(9))).toBeNull();
    expect(rows.filter((r) => r.similar_key === keyOf(op(15))).map((r) => r.uuid).sort()).toEqual([op(15), op(17), op(18)]);
    expect(detail(op(17)).similar.map((s) => s.uuid).sort()).toEqual([op(15), op(18)]);
  });

  it('a op 13 nasce incompleta (sem regra para GO) e o filtro "incompletas" mostra só as incompletas', () => {
    const incomplete = list({ incomplete: 'true' });
    expect(incomplete.map((r) => r.uuid)).toContain(op(13));
    expect(incomplete.every((r) => r.missing.length > 0)).toBe(true);
    expect(list().find((r) => r.uuid === op(13))?.missing).toEqual([{ kind: 'uf_rule', uf: 'GO' }]);
    // Sem padrão para o regime do emissor de GO (Simples), a tributação vem do produto.
    expect(defaultOf(detail(op(13)), 'simples')).toBeUndefined();
  });

  it('o filtro "sem uso" mostra só as Operações sem notas em 90 dias', () => {
    const unused = list({ unused: 'true' });
    // Onda F8: a devolução de venda (op 23) ainda sem nota.
    // 22/12/2026: as saídas do orçamento (901 e 902) estão em orçamentos, não em notas; o frete de saída (903, R3)
    // ainda sem CT-e.
    expect(unused.map((r) => r.uuid).sort()).toEqual([op(20), op(5), op(9), op(23), op(901), op(902), op(903)].sort());
    expect(unused.every((r) => r.usage_90d === 0)).toBe(true);
  });

  it('busca sem acento e filtra por direção, grupo e situação', () => {
    expect(list({ search: 'goias' }).map((r) => r.uuid)).toEqual([op(18)]);
    expect(list({ direction: 'saida' }).every((r) => r.direction === 'saida')).toBe(true);
    expect(list({ group: 'vender' }).map((r) => r.uuid).sort()).toEqual([op(15), op(17), op(18), op(9), op(901), op(902), op(903)].sort());
    expect(list({ status: 'inactive' }).map((r) => r.uuid)).toEqual([op(9)]);
  });

  it('opções da prévia: emissores, produtos, UFs com o exterior e mensagens', () => {
    const options = call('get', `${BASE}/fiscal-options`).body as OperationFiscalOptions;
    expect(options.issuers.map((i) => i.uf).sort()).toEqual(['GO', 'TO']);
    expect(options.ufs).toHaveLength(28);
    expect(options.ufs.at(-1)).toBe('EX');
    expect(options.products.some((p) => p.uuid === SOJA)).toBe(true);
    expect(options.messages.length).toBeGreaterThan(0);
  });
});

describe('detalhe e gravação (T-06)', () => {
  it('a op 17 traz o código, a regra por UF de TO, o CFOP de exportação e o histórico semeado', () => {
    const d = detail(op(17));
    expect(d.code).toBe('17');
    expect(d.taxation.find((row) => row.uf === 'TO')).toEqual({ regime: 'normal', uf: 'TO', values: expect.objectContaining({ icms_rate: 7 }) });
    expect(defaultOf(d, 'normal')?.values.icms_rate).toBe(12);
    expect(d.special_cfops.map((row) => row.kind)).toEqual(['export']);
    // O cenário que a NF-e lê sai dos dois CFOPs de contribuinte e da linha de Exportação.
    expect(d.cfop).toEqual({ inside: '5101', outside: '6101', export: '7101', export_enabled: true });
    expect(d.usage_by_kind.total).toBe(d.usage_90d);
    expect(d.missing).toEqual([]);
    // A semente é a entrada mais antiga da op 17.
    const history = demoChangesOf('operation', op(17));
    expect(history.at(-1)?.changes).toEqual([{ field: 'tax.TO.icms_rate', before: '12%', after: '7%' }]);
    expect(history.at(-1)?.author.name).toBe('Helena Prado');
  });

  it('grava a alteração com o motivo e registra o valor legível', () => {
    const current = editableOf(detail(op(15)));
    const before = demoChangesOf('operation', op(15)).length;
    const result = save(op(15), withDefault(current, 'normal', { icms_rate: 7 }));
    expect(result.status).toBeUndefined();
    expect(defaultOf(result.body as OperationFiscalDetail, 'normal')?.values.icms_rate).toBe(7);
    // O registro de alterações não volta ao começo entre os testes: conta-se o que entrou.
    const history = demoChangesOf('operation', op(15));
    expect(history).toHaveLength(before + 1);
    expect(history[0].reason).toBe(REASON);
    expect(history[0].changes).toEqual([{ field: 'tax_default.normal.icms_rate', before: '12%', after: '7%' }]);
  });

  it('grava o resto da ficha: vínculos, SPED, CFOP de não contribuinte, CFOP especial e PIS/COFINS', () => {
    const current = editableOf(detail(op(15)));
    const result = save(op(15), {
      ...current,
      settings: { ...current.settings, requires_vehicle_link: true, stock_control_code: 2 },
      financial_tax: { ...current.financial_tax, sends_to_reinf: false },
      pis_cofins: { ...current.pis_cofins, calculates: false },
      cfops: { ...current.cfops, outside_non_contributor: '6107' },
      special_cfops: [
        { kind: 'st', inside_contributor: '5401', inside_non_contributor: null, outside_contributor: '6401', outside_non_contributor: null },
      ],
    });
    expect(result.errors).toBeUndefined();
    const d = result.body as OperationFiscalDetail;
    expect(d.settings).toMatchObject({ requires_vehicle_link: true, stock_control_code: 2 });
    expect(d.financial_tax.sends_to_reinf).toBe(false);
    expect(d.pis_cofins.calculates).toBe(false);
    expect(d.cfops.outside_non_contributor).toBe('6107');
    expect(d.special_cfops.map((row) => row.kind)).toEqual(['st']);
    expect(demoChangesOf('operation', op(15))[0].changes.map((change) => change.field).sort()).toEqual(
      ['cfop_outside_non_contributor', 'financial_tax.sends_to_reinf', 'pis_cofins.calculates', 'settings.requires_vehicle_link', 'settings.stock_control_code', 'special_cfops.st'].sort()
    );
  });

  it('recusa o CFOP de entrada numa saída e o CFOP vazio com a frase da tela', () => {
    const current = editableOf(detail(op(15)));
    const result = save(op(15), { ...current, cfops: { ...current.cfops, inside: '1101' } });
    expect(result.status).toBe(422);
    expect(result.errors?.['cfops.inside']).toEqual([RT.validation.cfopDirection]);
    expect(result.message).toBe(RT.validation.cfopDirection);
    const empty = save(op(15), { ...current, cfops: { ...current.cfops, outside: null } });
    expect(empty.errors?.['cfops.outside']).toEqual([RT.validation.required]);
    expect(detail(op(15)).cfops.inside).toBe('5101');
  });

  it('recusa o CFOP de importação num campo de dentro do estado', () => {
    const current = editableOf(detail(op(2)));
    const result = save(op(2), { ...current, cfops: { ...current.cfops, inside: '3101' } });
    expect(result.status).toBe(422);
    expect(result.errors?.['cfops.inside']).toEqual([RT.validation.cfopDirection]);
  });

  it('recusa o nome repetido sem diferença de acento nem de maiúsculas', () => {
    const current = editableOf(detail(op(15)));
    const result = save(op(15), { ...current, name: 'VENDA DE SOJA — GOIAS' });
    expect(result.status).toBe(422);
    expect(result.message).toBe(PT.errors.nameTaken);
    expect(result.errors?.name).toEqual([PT.errors.nameTaken]);
  });

  it('recusa a UF vazia ou repetida e a alíquota fora de 0% a 100%', () => {
    const current = editableOf(detail(op(15)));
    const withRows = (rows: OperationFiscalEditable['taxation']) =>
      save(op(15), { ...current, taxation: [...current.taxation, ...rows] }).errors ?? {};
    const at = (index: number) => current.taxation.length + index;
    expect(withRows([{ regime: 'normal', uf: '', values: {} }])[`taxation.${at(0)}.uf`]).toEqual([RT.validation.required]);
    expect(
      withRows([
        { regime: 'normal', uf: 'TO', values: { icms_rate: 7 } },
        { regime: 'normal', uf: 'TO', values: { icms_rate: 8 } },
      ])[`taxation.${at(1)}.uf`]
    ).toEqual([RT.validation.duplicatedTaxation]);
    expect(withRows([{ regime: 'normal', uf: 'TO', values: { icms_rate: 120 } }])[`taxation.${at(0)}.icms_rate`]).toEqual([RT.validation.rate]);
  });

  it('a substituição tributária grava: quem decide é a nota (igual ao front oficial, 29/12/2026)', () => {
    const current = editableOf(detail(op(15)));
    expect(save(op(15), withDefault(current, 'normal', { icms_cst: '60' })).status).toBeUndefined();
    expect(detail(op(15)).unsupported).toBe('substitution');
  });

  it('exige o motivo e não grava sem ele', () => {
    const current = editableOf(detail(op(15)));
    const before = demoChangesOf('operation', op(15)).length;
    const result = save(op(15), { ...current, name: 'Venda de milho da safrinha' }, null);
    expect(result.status).toBe(422);
    expect(result.message).toBe(KIT.changeLog.errors.reason);
    expect(detail(op(15)).name).toBe(current.name);
    expect(demoChangesOf('operation', op(15))).toHaveLength(before);
  });

  it('retirar a regra por UF volta para o padrão do regime e vira uma linha no histórico', () => {
    const current = editableOf(detail(op(17)));
    const result = save(op(17), { ...current, taxation: current.taxation.filter((row) => row.uf !== 'TO') });
    expect(result.status).toBeUndefined();
    expect((result.body as OperationFiscalDetail).missing).toEqual([]);
    expect(taxOf(preview(op(17), TO_ISSUER, SOJA, 'TO'), 'icms_rate')?.value).toBe(12);
    expect(demoChangesOf('operation', op(17))[0].changes).toEqual([
      { field: 'uf_rule.TO', before: PT.historyValues.ruleOn, after: PT.historyValues.ruleOff },
    ]);
  });

  it('impacto: notas em digitação e mensagens ligadas', () => {
    const impact = call('get', `${BASE}/${op(17)}/impact`).body as OperationImpact;
    expect(impact).toEqual({ drafts: 2, messages: 2, draft_link: '/fiscal/nfe-emitidas' });
    const none = call('get', `${BASE}/${op(20)}/impact`).body as OperationImpact;
    expect(none.drafts).toBe(0);
    expect(none.draft_link).toBeNull();
  });
});

describe('comparar e restaurar o padrão', () => {
  it('compara com o modelo e restaurar tira a regra por UF, guardando o histórico', () => {
    const rows = call('get', `${BASE}/${op(17)}/compare`).body as OperationCompareRow[];
    expect(rows.filter((r) => r.differs)).toEqual([{ field: 'icms_rate', uf: 'TO', current: '7%', template: null, differs: true }]);
    expect(rows.some((r) => r.field === 'cfop_outside_non_contributor')).toBe(true);

    const refused = call('post', `${BASE}/${op(17)}/restore`, { reason: null, effective_from: todayYmd() });
    expect(refused.status).toBe(422);
    expect(refused.message).toBe(KIT.changeLog.errors.reason);

    const before = demoChangesOf('operation', op(17)).length;
    const result = call('post', `${BASE}/${op(17)}/restore`, { reason: REASON, effective_from: todayYmd() });
    expect(result.status).toBeUndefined();
    expect((result.body as OperationFiscalDetail).taxation.some((row) => row.uf !== null)).toBe(false);
    // Os CFOPs especiais não são do modelo: ficam.
    expect((result.body as OperationFiscalDetail).cfop.export_enabled).toBe(true);
    expect((result.body as OperationFiscalDetail).name).toBe('Venda de soja — Tocantins');
    const history = demoChangesOf('operation', op(17));
    expect(history).toHaveLength(before + 1);
    expect(history[0].changes).toEqual([
      { field: 'uf_rule.TO', before: PT.historyValues.ruleOn, after: PT.historyValues.ruleOff },
    ]);
    expect((call('get', `${BASE}/${op(17)}/compare`).body as OperationCompareRow[]).some((r) => r.differs)).toBe(false);
  });

  it('a op 13 restaurada ganha a regra de GO do modelo e deixa de ser incompleta', () => {
    const result = call('post', `${BASE}/${op(13)}/restore`, { reason: REASON, effective_from: todayYmd() });
    expect(result.status).toBeUndefined();
    expect((result.body as OperationFiscalDetail).missing).toEqual([]);
  });
});

describe('desativar cópias', () => {
  const deactivate = (body: Record<string, unknown>) =>
    call('post', `${BASE}/deactivate-copies`, { reason: REASON, effective_from: todayYmd(), ...body });

  it('mantém a escolhida e desativa as outras do grupo, com histórico', () => {
    const result = deactivate({ keep_uuid: op(15), deactivate_uuids: [op(17), op(18)] });
    expect(result.body).toEqual({ deactivated: 2 });
    const byUuid = new Map(demoOperations().map((o) => [o.uuid, o]));
    expect(byUuid.get(op(15))?.is_enabled).toBe(true);
    expect(byUuid.get(op(17))?.is_enabled).toBe(false);
    expect(byUuid.get(op(18))?.is_enabled).toBe(false);
    expect(demoChangesOf('operation', op(18))[0].changes).toEqual([
      { field: 'is_enabled', before: PT.status.active, after: PT.status.inactive },
    ]);
    expect(list().find((r) => r.uuid === op(15))?.similar_key).toBeNull();
  });

  it('recusa sem a que continua ativa, com lista vazia ou fora do grupo', () => {
    expect(deactivate({ keep_uuid: op(9), deactivate_uuids: [op(17)] }).message).toBe(PT.errors.keepRequired);
    expect(deactivate({ keep_uuid: op(15), deactivate_uuids: [] }).message).toBe(PT.errors.nothingToDeactivate);
    expect(deactivate({ keep_uuid: op(15), deactivate_uuids: [op(15)] }).message).toBe(PT.errors.nothingToDeactivate);
    expect(deactivate({ keep_uuid: op(15), deactivate_uuids: [op(2)] }).message).toBe(PT.errors.nothingToDeactivate);
  });

  it('sem motivo não desativa nenhuma', () => {
    const result = deactivate({ keep_uuid: op(15), deactivate_uuids: [op(17), op(18)], reason: null });
    expect(result.message).toBe(KIT.changeLog.errors.reason);
    expect(demoOperations().filter((o) => [op(17), op(18)].includes(o.uuid)).every((o) => o.is_enabled)).toBe(true);
  });
});

describe('pacote padrão ("Usar modelos", ESP-13)', () => {
  it('lista os 40 modelos com prontidão por regime, uso e o cenário indisponível', () => {
    const items = packageItems();
    // 22/12/2026: + o 39, prestação de serviço de pulverização (Operação 902 do orçamento), e o 40, frete de grãos
    // para terceiros (Operação 903, frete de saída do CT-e).
    expect(items).toHaveLength(40);
    const byUuid = new Map(items.map((i) => [i.uuid, i]));
    expect(byUuid.get(template(22))?.in_use).toBe(true);
    expect(byUuid.get(template(29))?.in_use).toBe(false);
    expect(byUuid.get(template(36))?.unsupported).toBe('import');
    expect(byUuid.get(template(26))?.readiness).toEqual(
      expect.arrayContaining([
        { regime: 'normal', status: 'ready' },
        { regime: 'simples', status: 'incomplete' },
      ])
    );
  });

  it('cria só o que não existe e não duplica ao reaplicar', () => {
    const name = packageItems().find((i) => i.uuid === template(29))?.name;
    const first = call('post', `${BASE}/package/apply`, { template_uuids: [template(22), template(29), template(36)] });
    expect(first.body).toEqual({ created: [{ uuid: expect.any(String), name }], skipped: 2 });
    const again = call('post', `${BASE}/package/apply`, { template_uuids: [template(29)] });
    expect(again.body).toEqual({ created: [], skipped: 1 });
    expect(demoOperations().filter((o) => o.template_uuid === template(29))).toHaveLength(1);
  });

  it('recusa a lista vazia', () => {
    const result = call('post', `${BASE}/package/apply`, { template_uuids: [] });
    expect(result.status).toBe(422);
    expect(result.message).toBe(PT.errors.packageEmpty);
  });
});

describe('criação a partir do modelo', () => {
  const create = (body: Record<string, unknown>) => call('post', BASE, body);

  it('cria com o modelo e recusa o modelo 36 (importação), o modelo ausente e o nome repetido', () => {
    expect(create({ name: 'Compra importada', template_uuid: template(36) }).message).toBe(PT.errors.templateUnavailable);
    expect(create({ name: 'Sem modelo' }).message).toBe(PT.errors.templateRequired);
    expect(create({ name: 'venda de soja — goias', template_uuid: template(22) }).message).toBe(PT.errors.nameTaken);
    expect(create({ name: '  ', template_uuid: template(22) }).message).toBe(PT.errors.nameRequired);
    const created = create({ name: 'Venda de soja — Mato Grosso', template_uuid: template(22) });
    expect(created.status).toBe(201);
    const uuid = (created.body as { uuid: string }).uuid;
    const d = detail(uuid);
    expect(d.cfops.inside).toBe('5101');
    expect(d.usage_90d).toBe(0);
    expect(defaultOf(d, 'normal')).toBeDefined();
    expect(defaultOf(d, 'simples')).toBeDefined();
  });

  it('"Nova Operação" cria pela ficha inteira, com o motivo; sem ele ou com campo faltando, nada é criado', () => {
    const count = demoOperations().length;
    const operation: OperationFiscalEditable = {
      ...operationPayload({ ...blankOperationDraft(), direction: 'saida', operation_type_uuid: detail(op(15)).operation_type?.uuid ?? null }),
      name: 'Venda de sorgo',
      cfops: { inside: '5101', inside_non_contributor: null, outside: '6101', outside_non_contributor: '6107' },
      message_lines: [],
    };
    const invalid = create({ operation: { ...operation, name: '', direction: null }, reason: REASON });
    expect(invalid.errors).toMatchObject({ name: [PT.errors.nameRequired] });
    expect(create({ operation, reason: null }).message).toBe(KIT.changeLog.errors.reason);
    expect(demoOperations()).toHaveLength(count);
    const created = create({ operation, reason: REASON });
    expect(created.status).toBe(201);
    const d = created.body as OperationFiscalDetail;
    expect(d.template).toBeNull();
    expect(d.cfops.outside_non_contributor).toBe('6107');
    expect(demoChangesOf('operation', d.uuid)[0]).toMatchObject({ reason: REASON, changes: [{ field: 'name', before: null, after: 'Venda de sorgo' }] });
  });
});

describe('prévia de um item', () => {
  it('UF sem regra: os valores vêm do produto', () => {
    const p = preview(op(13), GO_ISSUER, MILHO, 'GO');
    expect(p.regime).toBe('simples');
    expect(p.scope).toBe('dentro');
    expect(taxOf(p, 'icms_csosn')?.origin).toBe('product');
    expect(p.taxes.every((t) => t.origin === 'product')).toBe(true);
    expect(p.product_not_accepted).toBe(true);
  });

  it('com padrão do regime na Operação, os valores vêm dela', () => {
    const p = preview(op(15), TO_ISSUER, MILHO, 'TO');
    expect(p.cfop).toBe('5101');
    expect(taxOf(p, 'icms_cst')).toMatchObject({ origin: 'operation', uf: 'TO', value: '00' });
    expect(p.product_not_accepted).toBe(false);
  });

  it('a regra por UF vence o padrão do regime campo a campo; o CFOP segue o destino (sem exceção fiscal, 29/12/2026)', () => {
    const p = preview(op(17), TO_ISSUER, SOJA, 'GO');
    expect(p.scope).toBe('fora');
    expect(p.cfop).toBe('6101');
    expect(taxOf(p, 'icms_rate')).toMatchObject({ origin: 'operation', uf: 'TO', value: 7 });
    // O que a regra por UF não preenche vem do padrão do regime.
    expect(taxOf(p, 'icms_cst')).toMatchObject({ origin: 'operation', value: '00' });
    expect(p.messages.length).toBeGreaterThan(0);
    expect(p.message_length).toBeGreaterThan(0);
    expect(preview(op(17), TO_ISSUER, SOJA, 'EX').cfop).toBe('7101');
  });
});

describe('excluir (ESP-08, regra 11)', () => {
  it('recusa excluir Operação com uso e exclui a sem uso', () => {
    const refused = call('delete', `${BASE}/${op(15)}/fiscal`);
    expect(refused.status).toBe(422);
    expect(refused.message).toBe(PT.errors.inUse);
    expect(call('delete', `${BASE}/${op(20)}/fiscal`).status).toBe(204);
    expect(call('get', `${BASE}/${op(20)}/fiscal`).status).toBe(404);
    expect(demoOperations().some((o) => o.uuid === op(20))).toBe(false);
  });
});
