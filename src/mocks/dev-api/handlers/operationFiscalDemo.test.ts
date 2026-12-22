// Simulador da Operação completa (onda F5 da fila fiscal, 03/12/2026; não portar): T-05 (lista por intenção, grupos
// e filtros), ESP-08 (parecidas, incompletas, cenário não suportado, excluir só sem uso), ESP-13 (pacote sem
// duplicar), T-06 (gravar com motivo, comparar e restaurar, prévia com a origem de cada valor) e as recusas com a
// mesma frase da tela (critério geral 11).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageOperationFiscal as PT } from '@/constants/languages/languagePtBr/languageOperationFiscal';

import { INTENT_GROUPS } from '@/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules';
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
import type { TaxField } from '@/utils/taxPrecedence';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { demoOperations, resetFiscalOperationsDemo } from './fiscalOperationsDemo';
import { resetNoteMessagesDemo } from './noteMessagesDemo';
import { operationFiscalDemoRoutes, resetOperationFiscalDemo } from './operationFiscalDemo';
import { resetTaxExceptionsDemo } from './taxExceptionsDemo';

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

const editableOf = (d: OperationFiscalDetail): OperationFiscalEditable => ({
  name: d.name,
  description: d.description,
  is_enabled: d.is_enabled,
  finality: d.finality,
  cfop: { ...d.cfop },
  financial_category_uuid: d.financial_category?.uuid ?? null,
  requires_purchase_order: d.requires_purchase_order,
  uf_rules: d.uf_rules.flatMap((r) => (r.values ? [{ uf: r.uf, values: { ...r.values } }] : [])),
  message_uuids: d.messages.map((m) => m.uuid),
});

const save = (uuid: string, operation: OperationFiscalEditable, reason: string | null = REASON) =>
  call('put', `${BASE}/${uuid}/fiscal`, { operation, reason, effective_from: todayYmd() });

const taxOf = (p: OperationItemPreview, field: TaxField) => p.taxes.find((t) => t.field === field);

beforeEach(() => {
  resetFiscalOperationsDemo();
  resetOperationFiscalDemo();
  resetNoteMessagesDemo();
  resetTaxExceptionsDemo();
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
    const go = detail(op(13)).uf_rules.find((r) => r.uf === 'GO');
    expect(go?.values).toBeNull();
    expect(go?.complete).toBe(false);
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
  it('a op 17 mostra a alíquota de TO alterada, quem alterou e o histórico semeado', () => {
    const d = detail(op(17));
    const to = d.uf_rules.find((r) => r.uf === 'TO');
    expect(to?.values?.icms_rate).toBe(7);
    expect(to?.origins.icms_rate).toBe('changed');
    expect(to?.origins.icms_cst).toBe('package');
    expect(to?.changed_by.icms_rate?.name).toBe('Helena Prado');
    expect(d.cfop.export_enabled).toBe(true);
    expect(d.missing).toEqual([]);
    // A semente é a entrada mais antiga da op 17.
    const history = demoChangesOf('operation', op(17));
    expect(history.at(-1)?.changes).toEqual([{ field: 'tax.TO.icms_rate', before: '12%', after: '7%' }]);
    expect(history.at(-1)?.author.name).toBe('Helena Prado');
  });

  it('grava a alteração com o motivo, marca "Alterado por você" e registra o valor legível', () => {
    const current = editableOf(detail(op(15)));
    const before = demoChangesOf('operation', op(15)).length;
    const rules = current.uf_rules.map((r) => (r.uf === 'TO' ? { ...r, values: { ...r.values, icms_rate: 7 } } : r));
    const result = save(op(15), { ...current, uf_rules: rules });
    expect(result.status).toBeUndefined();
    const to = (result.body as OperationFiscalDetail).uf_rules.find((r) => r.uf === 'TO');
    expect(to?.origins.icms_rate).toBe('changed');
    expect(to?.changed_by.icms_rate?.name).toBe('Helena Prado');
    // O registro de alterações não volta ao começo entre os testes: conta-se o que entrou.
    const history = demoChangesOf('operation', op(15));
    expect(history).toHaveLength(before + 1);
    expect(history[0].reason).toBe(REASON);
    expect(history[0].changes).toEqual([{ field: 'tax.TO.icms_rate', before: '12%', after: '7%' }]);
  });

  it('recusa o CFOP de entrada numa saída com a frase do seletor', () => {
    const current = editableOf(detail(op(15)));
    const result = save(op(15), { ...current, cfop: { ...current.cfop, inside: '1101' } });
    expect(result.status).toBe(422);
    expect(result.errors?.['cfop.inside']).toEqual([KIT.codeSelect.problems.direction]);
    expect(result.message).toBe(KIT.codeSelect.problems.direction);
    expect(detail(op(15)).cfop.inside).toBe('5101');
  });

  it('recusa o CFOP de importação como cenário que o Cerne não emite', () => {
    const current = editableOf(detail(op(2)));
    const result = save(op(2), { ...current, cfop: { ...current.cfop, inside: '3101' } });
    expect(result.status).toBe(422);
    expect(result.errors?.['cfop.inside']).toEqual([PT.errors.unsupported]);
  });

  it('recusa o nome repetido sem diferença de acento nem de maiúsculas', () => {
    const current = editableOf(detail(op(15)));
    const result = save(op(15), { ...current, name: 'VENDA DE SOJA — GOIAS' });
    expect(result.status).toBe(422);
    expect(result.message).toBe(PT.errors.nameTaken);
    expect(result.errors?.name).toEqual([PT.errors.nameTaken]);
  });

  it('recusa o campo obrigatório vazio na regra da UF, com a UF na frase', () => {
    const current = editableOf(detail(op(15)));
    const rules = current.uf_rules.map((r) => (r.uf === 'GO' ? { ...r, values: { ...r.values, pis_cst: null } } : r));
    const result = save(op(15), { ...current, uf_rules: rules });
    expect(result.status).toBe(422);
    expect(result.errors?.['uf_rules.GO.pis_cst']).toEqual([PT.errors.taxRequired.replace('{uf}', 'GO')]);
  });

  it('recusa a alíquota fora de 0% a 100% com a frase da tela', () => {
    const current = editableOf(detail(op(15)));
    const rules = current.uf_rules.map((r) => (r.uf === 'TO' ? { ...r, values: { ...r.values, icms_rate: 120 } } : r));
    const result = save(op(15), { ...current, uf_rules: rules });
    expect(result.status).toBe(422);
    expect(result.errors?.['uf_rules.TO.icms_rate']).toEqual([PT.errors.rate]);
  });

  it('recusa a substituição tributária na regra da UF', () => {
    const current = editableOf(detail(op(15)));
    const rules = current.uf_rules.map((r) => (r.uf === 'TO' ? { ...r, values: { ...r.values, icms_cst: '60' } } : r));
    const result = save(op(15), { ...current, uf_rules: rules });
    expect(result.status).toBe(422);
    expect(result.errors?.['uf_rules.TO.icms_cst']).toContain(PT.errors.unsupported);
  });

  it('exige o motivo e não grava sem ele', () => {
    const current = editableOf(detail(op(15)));
    const before = demoChangesOf('operation', op(15)).length;
    const result = save(op(15), { ...current, description: 'Milho da safrinha.' }, null);
    expect(result.status).toBe(422);
    expect(result.message).toBe(KIT.changeLog.errors.reason);
    expect(detail(op(15)).description).toBeNull();
    expect(demoChangesOf('operation', op(15))).toHaveLength(before);
  });

  it('retirar a regra da UF faz a UF usar a tributação do produto', () => {
    const current = editableOf(detail(op(15)));
    const result = save(op(15), { ...current, uf_rules: current.uf_rules.filter((r) => r.uf !== 'GO') });
    expect(result.status).toBeUndefined();
    const d = result.body as OperationFiscalDetail;
    expect(d.uf_rules.find((r) => r.uf === 'GO')?.values).toBeNull();
    expect(d.missing).toEqual([{ kind: 'uf_rule', uf: 'GO' }]);
    const history = demoChangesOf('operation', op(15));
    expect(history[0].changes).toEqual([{ field: 'uf_rule.GO', before: PT.historyValues.ruleOn, after: PT.historyValues.ruleOff }]);
  });

  it('impacto: notas em digitação, exceções ativas ou agendadas e mensagens ligadas', () => {
    const impact = call('get', `${BASE}/${op(17)}/impact`).body as OperationImpact;
    // 3 exceções: a ativa da soja, a agendada do NPK e a agendada do grupo Insumos agrícolas (07/12/2026).
    expect(impact).toEqual({ drafts: 2, exceptions: 3, messages: 2, draft_link: '/fiscal/nfe-emitidas' });
    const none = call('get', `${BASE}/${op(20)}/impact`).body as OperationImpact;
    expect(none.drafts).toBe(0);
    expect(none.draft_link).toBeNull();
  });
});

describe('comparar e restaurar o padrão', () => {
  it('compara com o modelo e restaura a alíquota, guardando o histórico', () => {
    const rows = call('get', `${BASE}/${op(17)}/compare`).body as OperationCompareRow[];
    expect(rows.filter((r) => r.differs)).toEqual([{ field: 'icms_rate', uf: 'TO', current: '7%', template: '12%', differs: true }]);
    expect(rows.some((r) => r.field === 'cfop_export')).toBe(true);

    const refused = call('post', `${BASE}/${op(17)}/restore`, { reason: null, effective_from: todayYmd() });
    expect(refused.status).toBe(422);
    expect(refused.message).toBe(KIT.changeLog.errors.reason);

    const before = demoChangesOf('operation', op(17)).length;
    const result = call('post', `${BASE}/${op(17)}/restore`, { reason: REASON, effective_from: todayYmd() });
    expect(result.status).toBeUndefined();
    const to = (result.body as OperationFiscalDetail).uf_rules.find((r) => r.uf === 'TO');
    expect(to?.values?.icms_rate).toBe(12);
    expect(to?.origins.icms_rate).toBe('package');
    expect(to?.changed_by).toEqual({});
    expect((result.body as OperationFiscalDetail).cfop.export_enabled).toBe(true);
    expect((result.body as OperationFiscalDetail).name).toBe('Venda de soja — Tocantins');
    const history = demoChangesOf('operation', op(17));
    expect(history).toHaveLength(before + 1);
    expect(history[0].changes).toEqual([{ field: 'tax.TO.icms_rate', before: '7%', after: '12%' }]);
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
    expect(d.cfop.inside).toBe('5101');
    expect(d.usage_90d).toBe(0);
    expect(d.uf_rules.every((r) => r.values !== null)).toBe(true);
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

  it('UF com regra: os valores vêm da Operação, com a UF', () => {
    const p = preview(op(15), TO_ISSUER, MILHO, 'TO');
    expect(p.cfop).toBe('5101');
    expect(taxOf(p, 'icms_cst')).toMatchObject({ origin: 'operation', uf: 'TO', value: '00' });
    expect(p.product_not_accepted).toBe(false);
  });

  it('a exceção de soja em TO vence a regra da Operação no campo que ela define (decisão de 07/12/2026); o CFOP segue o destino', () => {
    const p = preview(op(17), TO_ISSUER, SOJA, 'GO');
    expect(p.scope).toBe('fora');
    expect(p.cfop).toBe('6101');
    // CST do ICMS: da exceção "Diferimento do ICMS — soja em grão (TO)", com o nome dela para a etiqueta.
    expect(taxOf(p, 'icms_cst')).toMatchObject({ origin: 'exception', value: '51' });
    expect(taxOf(p, 'icms_cst')?.exception?.name).toContain('soja em grão');
    // Os campos que a exceção não define seguem a regra da Operação para a UF.
    expect(taxOf(p, 'icms_rate')).toMatchObject({ origin: 'operation', uf: 'TO', value: 7 });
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
