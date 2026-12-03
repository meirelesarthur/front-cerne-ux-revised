import { describe, expect, it } from 'vitest';

import {
  accountClassOf,
  accountRemovalMode,
  accountStanding,
  applyCatalogChanges,
  type CatalogAccount,
  type CatalogChange,
  catalogAfter,
  catalogCodeProblems,
  codeFormatOk,
  copyCatalogForTenant,
  draftFingerprint,
  editedAccount,
  editLeavesCatalog,
  isCatalogDefault,
  nextChildCode,
  previewReach,
  reachOf,
  revertToCatalog,
  type TenantPlan,
} from './chartOfAccountsSync';

const acc = (code: string, name: string, over: Partial<CatalogAccount> = {}): CatalogAccount => ({
  id: `cat:${code}`,
  code,
  name,
  nature: 'debit',
  active: true,
  ...over,
});

const CATALOG: CatalogAccount[] = [
  acc('4', 'CUSTOS E DESPESAS'),
  acc('4.1', 'Custos de produção'),
  acc('4.1.3', 'Custos comuns da produção'),
  acc('4.1.3.02', 'Máquinas, veículos e instalações'),
  acc('4.1.3.02.001', 'Combustíveis e lubrificantes'),
  acc('4.1.3.02.002', 'Manutenção de máquinas e implementos'),
  acc('4.1.1', 'Custos da agricultura'),
  acc('4.1.1.01', 'Insumos agrícolas'),
  acc('4.1.1.01.004', 'Outros insumos agrícolas'),
];

let counter = 0;
const uuid = () => `t-${(counter += 1)}`;
const fresh = (): TenantPlan => copyCatalogForTenant(CATALOG, uuid);
const find = (plan: TenantPlan, code: string) => plan.accounts.find((a) => a.code === code)!;

describe('código e classe pelo sistema (ESP-32, regra 19; aceite 10)', () => {
  it('cinco níveis com larguras 1, 1, 1, 2 e 3; só o quinto é analítico', () => {
    expect(codeFormatOk('4.1.3.02.001')).toBe(true);
    expect(codeFormatOk('4.1')).toBe(true);
    expect(codeFormatOk('4.2.1.001')).toBe(false);
    expect(codeFormatOk('4.1.3.2.001')).toBe(false);
    expect(codeFormatOk('4.1.3.02.0001')).toBe(false);
    expect(codeFormatOk('4.1.3.02.001.1')).toBe(false);
    expect(accountClassOf('4.1.3.02.001')).toBe('analytic');
    expect(accountClassOf('4.1.3.02')).toBe('synthetic');
  });

  it('próximo código livre no grupo, com a largura do nível', () => {
    const used = CATALOG.map((a) => a.code);
    expect(nextChildCode('4.1.3.02', used)).toBe('4.1.3.02.003');
    expect(nextChildCode('4.1.3', used)).toBe('4.1.3.03');
    expect(nextChildCode('4.1.9', used)).toBe('4.1.9.01');
    expect(nextChildCode('4.1.3.02.001', used)).toBeNull();
    expect(nextChildCode('4.1.3.02', ['4.1.3.02.999'])).toBeNull();
  });

  it('o catálogo não tem código repetido nem fora do formato (aceite 10)', () => {
    expect(catalogCodeProblems(CATALOG.map((a) => a.code))).toEqual([]);
    expect(catalogCodeProblems(['4', '4.1', '4.1', '4.2.1.001', '4.3.1'])).toEqual([
      { code: '4.1', problem: 'duplicate' },
      { code: '4.2.1.001', problem: 'format' },
      { code: '4.3.1', problem: 'parent_missing' },
    ]);
  });
});

describe('cópia e edição do contratante (regras 2, 3 e 5)', () => {
  it('o contratante novo recebe o catálogo inteiro, tudo "Padrão Cerne" (aceite 1)', () => {
    const plan = copyCatalogForTenant([...CATALOG, acc('4.1.3.02.009', 'Antiga', { retired: true })], uuid);
    expect(plan.accounts).toHaveLength(CATALOG.length);
    expect(plan.accounts.every(isCatalogDefault)).toBe(true);
    expect(find(plan, '4.1.3.02.001').origin_id).toBe('cat:4.1.3.02.001');
  });

  it('a primeira edição de qualquer campo marca a conta como Personalizada; a tela avisa antes', () => {
    const account = find(fresh(), '4.1.3.02.001');
    expect(editLeavesCatalog(account, { name: 'Combustíveis e lubrificantes' })).toBe(false);
    expect(editLeavesCatalog(account, { nature: 'credit' })).toBe(true);
    const edited = editedAccount(account, { name: '  Diesel e lubrificantes da frota ' });
    expect(edited.name).toBe('Diesel e lubrificantes da frota');
    expect(edited.customized).toBe(true);
    expect(isCatalogDefault(edited)).toBe(false);
    expect(editedAccount(account, { name: account.name })).toBe(account);
  });

  it('conta em uso só desativa; grupo com contas debaixo não sai (regra 4)', () => {
    expect(accountRemovalMode({ usage_count: 3, children_count: 0 })).toBe('deactivate');
    expect(accountRemovalMode({ usage_count: 0, children_count: 0 })).toBe('delete');
    expect(accountRemovalMode({ usage_count: 0, children_count: 2 })).toBe('has_children');
  });
});

describe('alcance por conta (ESP-32, regras 5 a 8; T-31)', () => {
  const rename: CatalogChange = {
    kind: 'change',
    before: CATALOG[4],
    after: { ...CATALOG[4], name: 'Combustíveis, lubrificantes e graxas' },
  };
  const added: CatalogChange = { kind: 'new', account: acc('4.1.1.01.005', 'Inoculantes e biológicos') };

  it('igual: a conta não mexida recebe a alteração', () => {
    expect(reachOf(rename, fresh()).status).toBe('reached');
    expect(reachOf(added, fresh()).status).toBe('reached');
  });

  it('personalizada: a conta mexida não recebe', () => {
    const plan = fresh();
    plan.accounts = plan.accounts.map((a) => (a.code === '4.1.3.02.001' ? editedAccount(a, { name: 'Diesel' }) : a));
    expect(reachOf(rename, plan).status).toBe('customized');
  });

  it('excluída: a conta excluída pelo contratante não volta (aceite 3)', () => {
    const plan = fresh();
    plan.accounts = plan.accounts.filter((a) => a.code !== '4.1.3.02.001');
    plan.deleted_origin_ids = ['cat:4.1.3.02.001'];
    expect(reachOf(rename, plan).status).toBe('deleted');
    const applied = applyCatalogChanges(plan, [rename], uuid);
    expect(applied.plan.accounts.some((a) => a.origin_id === 'cat:4.1.3.02.001')).toBe(false);
  });

  it('código ocupado: a conta nova não sobrescreve a do contratante e vira aviso (aceite 4)', () => {
    const plan = fresh();
    plan.accounts.push({ uuid: 'own-1', code: '4.1.1.01.005', name: 'Inoculantes', nature: 'debit', active: true, origin_id: null, customized: false });
    expect(reachOf(added, plan)).toMatchObject({ status: 'code_taken', account: { uuid: 'own-1' } });
    const applied = applyCatalogChanges(plan, [added], uuid);
    expect(find(applied.plan, '4.1.1.01.005').name).toBe('Inoculantes');
    expect(applied.notices).toEqual([
      { catalog_id: 'cat:4.1.1.01.005', code: '4.1.1.01.005', name: 'Inoculantes e biológicos', nature: 'debit', reason: 'code_taken', occupant: { code: '4.1.1.01.005', name: 'Inoculantes' } },
    ]);
  });

  it('grupo que não existe mais: a conta nova vira aviso', () => {
    const plan = fresh();
    plan.accounts = plan.accounts.filter((a) => !a.code.startsWith('4.1.1.01'));
    expect(reachOf(added, plan).status).toBe('missing_group');
    expect(applyCatalogChanges(plan, [added], uuid).notices[0].reason).toBe('missing_group');
  });

  it('retirada do catálogo: continua em quem já copiou (regra 8) e não vai para contratante novo', () => {
    const retire: CatalogChange = { kind: 'retire', account: CATALOG[5] };
    const plan = fresh();
    expect(reachOf(retire, plan).status).toBe('kept');
    expect(applyCatalogChanges(plan, [retire], uuid).plan.accounts).toHaveLength(plan.accounts.length);
    const after = catalogAfter(CATALOG, [retire]);
    expect(copyCatalogForTenant(after, uuid).accounts.some((a) => a.code === '4.1.3.02.002')).toBe(false);
  });

  it('plano próprio fica fora (Q-24)', () => {
    const own: TenantPlan = { own_plan: true, accounts: [], deleted_origin_ids: [] };
    expect(reachOf(rename, own).status).toBe('not_linked');
  });

  it('a publicação muda só quem não mexeu e registra no histórico (aceites 2 e 6)', () => {
    const untouched = fresh();
    const customized = fresh();
    customized.accounts = customized.accounts.map((a) => (a.code === '4.1.3.02.001' ? editedAccount(a, { name: 'Diesel da frota' }) : a));
    const a = applyCatalogChanges(untouched, [rename], uuid);
    const b = applyCatalogChanges(customized, [rename], uuid);
    expect(find(a.plan, '4.1.3.02.001').name).toBe('Combustíveis, lubrificantes e graxas');
    expect(a.history).toEqual([
      expect.objectContaining({ before: expect.objectContaining({ name: 'Combustíveis e lubrificantes' }), after: expect.objectContaining({ name: 'Combustíveis, lubrificantes e graxas' }) }),
    ]);
    expect(find(b.plan, '4.1.3.02.001').name).toBe('Diesel da frota');
    expect(b.history).toEqual([]);
  });

  it('prévia: quantos contratantes e quantas contas, e o motivo do que não é alcançado', () => {
    const untouched = fresh();
    const customized = fresh();
    customized.accounts = customized.accounts.map((x) => (x.code === '4.1.3.02.001' ? editedAccount(x, { name: 'Diesel' }) : x));
    const preview = previewReach(
      [rename, added],
      [
        { uuid: 'a', name: 'A', plan: untouched },
        { uuid: 'b', name: 'B', plan: customized },
        { uuid: 'c', name: 'C', plan: { own_plan: true, accounts: [], deleted_origin_ids: [] } },
      ]
    );
    expect(preview.tenants_reached).toBe(2);
    expect(preview.accounts_reached).toBe(3);
    expect(preview.tenants_linked).toBe(2);
    expect(preview.by_tenant[1].not_reached).toEqual([
      { account_id: 'cat:4.1.3.02.001', code: '4.1.3.02.001', name: 'Combustíveis, lubrificantes e graxas', status: 'customized' },
    ]);
    expect(preview.by_change[0].counts).toEqual({ reached: 1, customized: 1, not_linked: 1 });
  });

  it('situação da conta em cada contratante (T-31: igual, personalizada, excluída)', () => {
    const plan = fresh();
    expect(accountStanding('cat:4.1.3.02.001', plan)).toBe('same');
    plan.deleted_origin_ids.push('cat:4.1.3.02.002');
    expect(accountStanding('cat:4.1.3.02.002', plan)).toBe('deleted');
  });

  it('a impressão digital muda quando o rascunho muda', () => {
    expect(draftFingerprint([rename])).not.toBe(draftFingerprint([rename, added]));
    expect(draftFingerprint([rename])).toBe(draftFingerprint([{ ...rename }]));
  });
});

describe('voltar ao padrão (regra 9; aceite 5)', () => {
  it('traz os dados do catálogo e a conta volta a receber atualizações', () => {
    const plan = fresh();
    const custom = editedAccount(find(plan, '4.1.3.02.001'), { name: 'Diesel', nature: 'credit' });
    const result = revertToCatalog(custom, CATALOG[4], plan);
    expect(result).toEqual({ account: { ...custom, name: 'Combustíveis e lubrificantes', nature: 'debit', customized: false } });
  });

  it('recusa conta criada pelo contratante, conta não mexida e código ocupado', () => {
    const plan = fresh();
    const own = { uuid: 'own', code: '4.1.3.02.009', name: 'Própria', nature: 'debit' as const, active: true, origin_id: null, customized: false };
    expect(revertToCatalog(own, null, plan)).toEqual({ problem: 'not_from_catalog' });
    expect(revertToCatalog(find(plan, '4.1.3.02.001'), CATALOG[4], plan)).toEqual({ problem: 'not_customized' });
    const moved = { ...editedAccount(find(plan, '4.1.3.02.001'), { name: 'x' }), code: '4.1.3.02.010' };
    const taken = { ...plan, accounts: [...plan.accounts.filter((a) => a.code !== '4.1.3.02.001'), moved, { ...own, code: '4.1.3.02.001' }] };
    expect(revertToCatalog(moved, CATALOG[4], taken)).toEqual({ problem: 'code_taken' });
  });
});
