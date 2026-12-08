import { describe, expect, it } from 'vitest';

import permissionsCatalog from '@/config/v2/permissionsCatalog.json';

import { demoProfileByEmail, permissionsForProfile } from './dev-demo-profiles';

const catalog = permissionsCatalog as string[];

describe('usuários de demonstração por perfil (base da ESP-05)', () => {
  it('o e-mail escolhe o perfil, sem caixa e sem espaços; outro e-mail não tem perfil', () => {
    expect(demoProfileByEmail(' Contador@Cerne-Demo.test ')?.key).toBe('contador');
    expect(demoProfileByEmail('faturista@cerne-demo.test')?.key).toBe('faturista');
    expect(demoProfileByEmail('ux.dev@local.test')).toBeNull();
    expect(demoProfileByEmail(undefined)).toBeNull();
  });

  it('Contador: só consulta — nenhuma permissão de criar, editar ou excluir (ESP-05, aceite 3)', () => {
    const perms = permissionsForProfile('contador', catalog);
    expect(perms).toContain('natop_view');
    expect(perms).toContain('nfe_view');
    expect(perms.some((p) => /_(create|edit|delete)$/.test(p))).toBe(false);
  });

  it('Faturista: opera os documentos fiscais e não altera Operações (ESP-05, aceite 1)', () => {
    const perms = permissionsForProfile('faturista', catalog);
    expect(perms).toContain('nfe_create');
    expect(perms).toContain('natop_view');
    expect(perms).not.toContain('natop_edit');
    expect(perms).not.toContain('natop_create');
    expect(perms).not.toContain('tax-rules_edit');
    // 07/12/2026: "Alterar tributação na nota" é permissão própria, só do Responsável fiscal.
    expect(perms).toContain('nfe_edit');
    expect(perms).not.toContain('nfe_tax_edit');
    expect(permissionsForProfile('contador', catalog)).not.toContain('nfe_tax_edit');
    expect(permissionsForProfile('gerente', catalog)).not.toContain('nfe_tax_edit');
    expect(permissionsForProfile('responsavel_fiscal', catalog)).toContain('nfe_tax_edit');
  });

  it('Responsável fiscal: o catálogo inteiro', () => {
    expect(permissionsForProfile('responsavel_fiscal', catalog)).toHaveLength(catalog.length);
  });

  it('Gestora da plataforma (F3): papel Gestor_Plataf e o catálogo inteiro', () => {
    const profile = demoProfileByEmail('gestor.plataforma@cerne-demo.test');
    expect(profile?.key).toBe('gestor_plataforma');
    expect(profile?.role).toBe('Gestor_Plataf');
    expect(permissionsForProfile('gestor_plataforma', catalog)).toHaveLength(catalog.length);
  });

  it('Implantação (F9): administrador do contratante novo, com os Primeiros passos ligados', () => {
    const profile = demoProfileByEmail('implantacao@cerne-demo.test');
    expect(profile).toMatchObject({
      key: 'implantacao',
      role: 'Administrador',
      tenant: 'nova-esperanca',
      tour: true,
    });
    expect(permissionsForProfile('implantacao', catalog)).toHaveLength(catalog.length);
  });
});
