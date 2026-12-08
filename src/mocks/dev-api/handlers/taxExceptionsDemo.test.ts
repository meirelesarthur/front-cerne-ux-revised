// Simulador das Regras Fiscais como camada de exceção (onda F5 da fila fiscal, 03/12/2026; não portar): ESP-10
// aceites 2 e 3 (prévia dos itens afetados e conflito bloqueado), ESP-04 aceites 2 a 4 na exceção (histórico, motivo
// obrigatório no campo, impacto) e as recusas com a mesma frase da tela (critério geral 11).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageTaxExceptions as PT } from '@/constants/languages/languagePtBr/languageTaxExceptions';

import type {
  TaxExceptionDetail,
  TaxExceptionEditable,
  TaxExceptionOptions,
  TaxExceptionPreview,
  TaxExceptionRow,
} from '@/pages/Fiscal/prototype/taxExceptionService';
import { todayYmd } from '@/utils/fiscalCodeRules';
import { addDaysYmd } from '@/utils/issuerActivation';
import { exceptionFor } from '@/utils/taxExceptionScope';

import type { MockRequest, MockResult } from '../index';
import { demoChangesOf } from './changeLogDemo';
import { DEMO_TAX_EXCEPTION, demoExceptionsCoveringOperation, demoTaxExceptions, resetTaxExceptionsDemo, taxExceptionsDemoRoutes } from './taxExceptionsDemo';

// O simulador só roda com o protótipo fiscal ligado: as Operações de venda (op 15 e 17) só existem com a flag.
vi.mock('@/config/v2/fiscalPrototype', () => ({ FISCAL_PROTOTYPE: true }));

const SOJA = '0f4d0000-0000-4000-8000-000000000001';
const MILHO = '0f4d0000-0000-4000-8000-000000000002';
const REASON = 'Conferido com o contador.';

function call(method: MockRequest['method'], path: string, body: unknown = null, params: Record<string, unknown> = {}): MockResult {
  const route = taxExceptionsDemoRoutes.find((r) => r.method === method && r.pattern.test(path));
  if (!route) throw new Error(`sem rota ${method} ${path}`);
  const match = path.match(route.pattern) as RegExpMatchArray;
  return route.handler({ method, path, params, body, match, header: () => undefined });
}

const list = (params: Record<string, unknown> = {}) => call('get', '/prototype/tax-exceptions', null, params).body as TaxExceptionRow[];
const detail = (uuid: string) => call('get', `/prototype/tax-exceptions/${uuid}`).body as TaxExceptionDetail;
const options = () => call('get', '/prototype/tax-exceptions/options').body as TaxExceptionOptions;

const draft = (over: Partial<TaxExceptionEditable> = {}): TaxExceptionEditable => ({
  name: 'Isenção do ICMS — milho em grão (TO)',
  description: null,
  scope: { product_uuids: [MILHO], product_types: [], operation_uuids: [], ufs: ['TO'] },
  values: { icms_cst: '40' },
  valid_until: null,
  is_enabled: true,
  ...over,
});

const create = (exception: TaxExceptionEditable, reason: string | null = REASON, effective_from: string | null = null) =>
  call('post', '/prototype/tax-exceptions', { exception, reason, effective_from });

const editableOf = (d: TaxExceptionDetail): TaxExceptionEditable => ({
  name: d.name,
  description: d.description,
  scope: d.scope,
  values: d.values,
  valid_until: d.valid_until,
  is_enabled: d.is_enabled,
});

beforeEach(() => resetTaxExceptionsDemo());

describe('lista e situações', () => {
  it('mostra as quatro situações e filtra pela situação', () => {
    const rows = list();
    const byUuid = Object.fromEntries(rows.map((r) => [r.uuid, r.status]));
    expect(byUuid).toMatchObject({
      [DEMO_TAX_EXCEPTION.sojaTo]: 'active',
      [DEMO_TAX_EXCEPTION.milhoEnded]: 'ended',
      [DEMO_TAX_EXCEPTION.npkScheduled]: 'scheduled',
      [DEMO_TAX_EXCEPTION.racaoInactive]: 'inactive',
    });
    expect(list({ status: 'active' }).map((r) => r.uuid)).toEqual([DEMO_TAX_EXCEPTION.sojaTo]);
    expect(list({ search: 'racao' }).map((r) => r.uuid)).toEqual([DEMO_TAX_EXCEPTION.racaoInactive]);
  });

  it('as opções trazem as UFs dos emissores com o regime', () => {
    expect(options().uf_regimes).toEqual([
      { uf: 'GO', regime: 'simples' },
      { uf: 'TO', regime: 'normal' },
    ]);
  });
});

describe('prévia dos itens afetados (ESP-10, regra 4 e aceite 2)', () => {
  it('a exceção ativa alcança a soja em TO e vale para o item na nota', () => {
    const soja = detail(DEMO_TAX_EXCEPTION.sojaTo);
    expect(soja.affected.products.map((p) => p.uuid)).toEqual([SOJA]);
    expect(soja.affected.ufs).toEqual(['TO']);
    expect(soja.draft_invoices).toBeGreaterThan(0);
    const today = todayYmd();
    const item = { product_uuid: SOJA, product_type: 'producao_propria' as const, operation_uuid: 'demo-op-017', uf: 'TO' };
    expect(exceptionFor(demoTaxExceptions(), item, today)?.values).toEqual({ icms_cst: '51' });
    expect(exceptionFor(demoTaxExceptions(), { ...item, uf: 'GO' }, today)).toBeNull();
  });

  it('a prévia lista os produtos antes de salvar e aponta o conflito', () => {
    const preview = call('post', '/prototype/tax-exceptions/preview', {
      scope: { product_uuids: [SOJA], product_types: [], operation_uuids: [], ufs: [] },
      is_enabled: true,
      valid_from: todayYmd(),
      valid_until: null,
    }).body as TaxExceptionPreview;
    expect(preview.affected.products.map((p) => p.uuid)).toEqual([SOJA]);
    expect(preview.conflicts.map((c) => c.exception_uuid)).toEqual([DEMO_TAX_EXCEPTION.sojaTo]);
    expect(preview.conflicts[0].uf).toBe('TO');
  });

  it('a Operação vê as exceções que a cobrem', () => {
    const covering = demoExceptionsCoveringOperation('demo-op-017').map((e) => e.uuid);
    expect(covering).toContain(DEMO_TAX_EXCEPTION.sojaTo);
    expect(covering).not.toContain(DEMO_TAX_EXCEPTION.milhoEnded);
  });
});

describe('criação', () => {
  it('cria com o início do diálogo e registra o histórico (ESP-04, aceite 2)', () => {
    const start = addDaysYmd(todayYmd(), 2);
    const result = create(draft(), REASON, start);
    expect(result.status).toBe(201);
    const created = result.body as TaxExceptionDetail;
    expect(created.valid_from).toBe(start);
    expect(created.status).toBe('scheduled');
    const history = demoChangesOf('tax_rule', created.uuid);
    expect(history).toHaveLength(1);
    expect(history[0].reason).toBe(REASON);
    expect(history[0].effective_from).toBe(start);
    expect(history[0].changes.find((c) => c.field === 'icms_cst')).toMatchObject({ before: null, after: '40 — Isenta' });
  });

  it('bloqueia a segunda exceção para o mesmo escopo, com a indicação do conflito (aceite 3)', () => {
    const result = create(draft({ name: 'Outra para a soja', scope: { product_uuids: [SOJA], product_types: [], operation_uuids: [], ufs: ['TO'] } }));
    expect(result.status).toBe(422);
    expect(result.message).toContain('Diferimento do ICMS — soja em grão (TO)');
    expect(result.message).toContain('Soja em grão');
    expect(result.message).toContain('TO');
  });

  it('desativada, a nova exceção não conflita', () => {
    const result = create(
      draft({ name: 'Rascunho da soja', is_enabled: false, scope: { product_uuids: [SOJA], product_types: [], operation_uuids: [], ufs: [] } })
    );
    expect(result.status).toBe(201);
  });

  it('recusa com a mesma frase da tela: nome, nome repetido, nenhum valor, código fora do contexto', () => {
    expect(create(draft({ name: '  ' })).message).toBe(PT.errors.name);
    expect(create(draft({ name: 'diferimento do icms — SOJA em grão (TO)' })).message).toBe(PT.errors.nameDuplicate);
    expect(create(draft({ values: {} })).message).toBe(PT.errors.values);
    // CSOSN só vale no Simples: em TO (regime normal) o campo some e não sobra valor.
    expect(create(draft({ values: { icms_csosn: '102' } })).message).toBe(PT.errors.values);
    expect(create(draft({ values: { icms_cst: '99' } })).message).toBe(KIT.codeSelect.problems.unknown);
  });

  it('PIS e COFINS só com Operações de uma direção só', () => {
    const mixed = create(draft({ values: { pis_cst: '07' } }));
    expect(mixed.message).toBe(PT.errors.values);
    const sale = create(draft({ scope: { product_uuids: [MILHO], product_types: [], operation_uuids: ['demo-op-017'], ufs: ['TO'] }, values: { pis_cst: '07' } }));
    expect(sale.status).toBe(201);
  });

  it('motivo vazio é recusado com a frase do campo do motivo (ESP-04, aceite 3)', () => {
    const result = create(draft(), null);
    expect(result.status).toBe(422);
    expect(result.message).toBe(KIT.changeLog.errors.reason);
  });

  it('fim antes do início é recusado', () => {
    const start = addDaysYmd(todayYmd(), 5);
    const result = create(draft({ valid_until: addDaysYmd(todayYmd(), 1) }), REASON, start);
    expect(result.message).toBe(PT.errors.untilBeforeStart.replace('{date}', start.split('-').reverse().join('/')));
  });
});

describe('edição', () => {
  it('desativar vale na hora e fica no histórico com antes e depois', () => {
    const current = detail(DEMO_TAX_EXCEPTION.sojaTo);
    const before = demoChangesOf('tax_rule', current.uuid).length;
    const result = call('put', `/prototype/tax-exceptions/${current.uuid}`, {
      exception: { ...editableOf(current), is_enabled: false },
      reason: 'Fim do diferimento.',
      effective_from: null,
    });
    expect((result.body as TaxExceptionDetail).status).toBe('inactive');
    const history = demoChangesOf('tax_rule', current.uuid);
    expect(history).toHaveLength(before + 1);
    expect(history[0].changes).toEqual([{ field: 'is_enabled', before: PT.historyValues.enabled, after: PT.historyValues.disabled }]);
  });

  it('a encerrada aceita editar a descrição sem mexer no fim passado', () => {
    const ended = detail(DEMO_TAX_EXCEPTION.milhoEnded);
    const result = call('put', `/prototype/tax-exceptions/${ended.uuid}`, {
      exception: { ...editableOf(ended), description: 'Safra 25/26.' },
      reason: REASON,
      effective_from: null,
    });
    expect(result.status).toBeUndefined();
    expect((result.body as TaxExceptionDetail).valid_until).toBe('2026-07-31');
  });

  it('mudar o fim para o passado é recusado', () => {
    const current = detail(DEMO_TAX_EXCEPTION.sojaTo);
    const result = call('put', `/prototype/tax-exceptions/${current.uuid}`, {
      exception: { ...editableOf(current), valid_until: '2026-11-25' },
      reason: REASON,
      effective_from: null,
    });
    expect(result.message).toBe(PT.errors.untilPast);
  });

  it('reativar a desativada que conflita é bloqueado', () => {
    const racao = detail(DEMO_TAX_EXCEPTION.racaoInactive);
    // Cria uma ativa para o mesmo produto em GO; reativar a da ração passa a conflitar.
    const other = create(
      draft({ name: 'Ração em Goiás', scope: { product_uuids: [racao.scope.product_uuids[0]], product_types: [], operation_uuids: [], ufs: ['GO'] }, values: { icms_csosn: '102' } })
    );
    expect(other.status).toBe(201);
    const result = call('put', `/prototype/tax-exceptions/${racao.uuid}`, {
      exception: { ...editableOf(racao), is_enabled: true },
      reason: REASON,
      effective_from: null,
    });
    expect(result.status).toBe(422);
    expect(result.message).toContain('Ração em Goiás');
  });
});

describe('decisões de 07/12/2026: escopo por grupo e conflito só no mesmo campo', () => {
  // Com a Operação de venda no escopo, a direção é saída e os campos de PIS e COFINS valem.
  const SOJA_TO = { product_uuids: [SOJA], product_types: [], operation_uuids: ['demo-op-017'], ufs: ['TO'] };

  it('exceção de PIS e COFINS convive com a de ICMS no mesmo produto, Operação e UF', () => {
    const result = create(draft({ name: 'Isenção de PIS e COFINS — soja (TO)', scope: SOJA_TO, values: { pis_cst: '07', cofins_cst: '07' } }));
    expect(result.status).toBe(201);
    const item = { product_uuid: SOJA, product_type: 'producao_propria' as const, operation_uuid: 'demo-op-017', uf: 'TO' };
    // Na nota valem as duas, cada qual nos seus campos.
    const active = demoTaxExceptions().filter((e) => e.is_enabled && e.scope.product_uuids.includes(SOJA) && e.valid_from <= todayYmd());
    expect(active.map((e) => Object.keys(e.values).sort().join('+')).sort()).toEqual(['cofins_cst+pis_cst', 'icms_cst']);
    expect(exceptionFor(demoTaxExceptions(), item, todayYmd())).not.toBeNull();
  });

  it('a prévia com os valores do rascunho só acusa conflito quando o campo é o mesmo', () => {
    const preview = (values: Record<string, string>) =>
      (call('post', '/prototype/tax-exceptions/preview', { scope: SOJA_TO, values, is_enabled: true, valid_from: todayYmd(), valid_until: null })
        .body as TaxExceptionPreview).conflicts;
    expect(preview({ pis_cst: '07' })).toEqual([]);
    expect(preview({ icms_cst: '40' }).map((c) => c.exception_uuid)).toEqual([DEMO_TAX_EXCEPTION.sojaTo]);
    expect(preview({ icms_cst: '40' })[0].fields).toEqual(['icms_cst']);
  });

  it('o escopo aceita grupo de produto: as opções trazem os grupos e a exceção do grupo alcança os produtos dele', () => {
    expect(options().product_groups.length).toBeGreaterThan(0);
    const byGroup = detail(DEMO_TAX_EXCEPTION.insumosGroup);
    expect(byGroup.status).toBe('scheduled');
    expect(byGroup.scope.product_group_uuids).toHaveLength(1);
    expect(byGroup.affected.products.length).toBeGreaterThan(0);
    expect(byGroup.affected.products.some((p) => p.uuid === SOJA)).toBe(false);
  });
});
