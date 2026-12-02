import { describe, expect, it } from 'vitest';

import {
  type Approver,
  approverValidAt,
  eligibleApprovers,
  filterApprovers,
  hasSupervisorChain,
  requestersLeftWithoutSupervisor,
  supervisorsOf,
  validateApprover,
} from './approvers';

const SANTA_RITA = 'santa-rita';
const BOA_VISTA = 'boa-vista';

const approvers: Approver[] = [
  { user_uuid: 'joao', name: 'João', active: true, farm_uuids: [SANTA_RITA, BOA_VISTA], expense_organizer: false, supervises: ['ux', 'ana'] },
  { user_uuid: 'ana', name: 'Ana', active: true, farm_uuids: [BOA_VISTA], expense_organizer: true, supervises: ['carlos'] },
  { user_uuid: 'marina', name: 'Marina', active: true, farm_uuids: [SANTA_RITA, BOA_VISTA], expense_organizer: true, supervises: ['joao'] },
  { user_uuid: 'carlos', name: 'Carlos', active: false, farm_uuids: [BOA_VISTA], expense_organizer: false, supervises: ['ux'] },
];

describe('ficha do aprovador', () => {
  const draft = { user_uuid: 'rafael', farm_uuids: [SANTA_RITA], supervises: [] as string[] };

  it('pede a pessoa, sem repetir, e ao menos uma fazenda', () => {
    expect(validateApprover(draft, approvers)).toBeNull();
    expect(validateApprover({ ...draft, user_uuid: '' }, approvers)).toBe('person');
    expect(validateApprover({ ...draft, user_uuid: 'joao' }, approvers)).toBe('duplicate');
    expect(validateApprover({ ...draft, farm_uuids: [] }, approvers)).toBe('farms');
  });

  it('não é encarregado de si mesmo', () => {
    expect(validateApprover({ ...draft, supervises: ['rafael'] }, approvers)).toBe('self');
  });
});

describe('encarregados do solicitante', () => {
  it('são os aprovadores ativos com o solicitante em "É encarregado de"', () => {
    expect(supervisorsOf(approvers, 'ux').map((a) => a.user_uuid)).toEqual(['joao']);
    expect(supervisorsOf(approvers, 'ana').map((a) => a.user_uuid)).toEqual(['joao']);
    expect(supervisorsOf(approvers, 'joao').map((a) => a.user_uuid)).toEqual(['marina']);
  });

  it('solicitante sem encarregado (ou só com encarregado inativo): nenhum', () => {
    expect(supervisorsOf(approvers, 'marina')).toEqual([]);
    expect(supervisorsOf(approvers, null)).toEqual([]);
  });

  it('pode ter vários encarregados', () => {
    const both = approvers.map((a) => (a.user_uuid === 'marina' ? { ...a, supervises: ['joao', 'ux'] } : a));
    expect(supervisorsOf(both, 'ux').map((a) => a.user_uuid)).toEqual(['joao', 'marina']);
  });

  it('avisa quem fica sem encarregado ao tirar da lista, desativar ou excluir', () => {
    const removed = approvers.map((a) => (a.user_uuid === 'joao' ? { ...a, supervises: ['ux'] } : a));
    expect(requestersLeftWithoutSupervisor(approvers, removed)).toEqual(['ana']);
    const inactive = approvers.map((a) => (a.user_uuid === 'marina' ? { ...a, active: false } : a));
    expect(requestersLeftWithoutSupervisor(approvers, inactive)).toEqual(['joao']);
    expect(requestersLeftWithoutSupervisor(approvers, approvers.filter((a) => a.user_uuid !== 'ana'))).toEqual(['carlos']);
    // Ainda tem outro encarregado: sem aviso.
    const another = approvers.map((a) => (a.user_uuid === 'marina' ? { ...a, supervises: ['joao', 'ana'] } : a));
    const moved = another.map((a) => (a.user_uuid === 'joao' ? { ...a, supervises: ['ux'] } : a));
    expect(requestersLeftWithoutSupervisor(another, moved)).toEqual([]);
  });
});

describe('cadeia de encarregados (dupla aprovação, 02/12)', () => {
  it('conta só encarregados ativos, sem repetir ninguém', () => {
    expect(hasSupervisorChain(approvers, 'ux', 0)).toBe(true);
    expect(hasSupervisorChain(approvers, 'ux', 1)).toBe(true); // João (Carlos, inativo, não conta)
    expect(hasSupervisorChain(approvers, 'ux', 2)).toBe(true); // João → Marina
    expect(hasSupervisorChain(approvers, 'ux', 3)).toBe(false); // ninguém acima da Marina
    expect(hasSupervisorChain(approvers, 'marina', 1)).toBe(false);
    const cycle = approvers.map((a) => (a.user_uuid === 'joao' ? { ...a, supervises: ['ux', 'ana', 'marina'] } : a));
    expect(hasSupervisorChain(cycle, 'joao', 1)).toBe(true); // Marina
    expect(hasSupervisorChain(cycle, 'joao', 3)).toBe(false); // Marina → João: não volta em quem já está na cadeia
  });
});

describe('aprovadores elegíveis pela fazenda', () => {
  it('vale só ativo e na fazenda que controla', () => {
    expect(approverValidAt(approvers[0], SANTA_RITA)).toBe(true);
    expect(approverValidAt(approvers[1], SANTA_RITA)).toBe(false);
    expect(approverValidAt(approvers[3], BOA_VISTA)).toBe(false);
    expect(approverValidAt(undefined, SANTA_RITA)).toBe(false);
    expect(approverValidAt(approvers[0], null)).toBe(false);
  });

  it('separa os da faixa que valem na fazenda dos que ficam de fora, na ordem da faixa', () => {
    expect(eligibleApprovers(['marina', 'joao', 'ana'], approvers, SANTA_RITA)).toEqual({
      eligible: ['marina', 'joao'],
      excluded: ['ana'],
    });
    expect(eligibleApprovers(['ana', 'carlos', 'sumiu'], approvers, BOA_VISTA)).toEqual({
      eligible: ['ana'],
      excluded: ['carlos', 'sumiu'],
    });
  });
});

describe('lista', () => {
  it('busca pela pessoa e pelas fazendas', () => {
    const rows = [
      { name: 'João Batista', farm_names: ['Fazenda Santa Rita'] },
      { name: 'Ana Paula', farm_names: ['Fazenda Boa Vista'] },
    ];
    expect(filterApprovers(rows, 'joão')).toHaveLength(1);
    expect(filterApprovers(rows, 'boa vista')[0].name).toBe('Ana Paula');
    expect(filterApprovers(rows, '  ')).toHaveLength(2);
  });
});
