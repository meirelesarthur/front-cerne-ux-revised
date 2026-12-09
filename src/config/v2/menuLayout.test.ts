// Arranjo do menu por processo: nada do catálogo se perde, nada se repete e ninguém passa de 3 níveis.
import { describe, expect, it } from 'vitest';

import { MENU_DROPPED_IDS, MENU_LEADING_MODULE_IDS, MENU_TRAILING_MODULE_IDS, menuLayout } from './menuLayout';
import { navigationPermissions } from './navigationPermissions';
import { catalogModules, menuModules } from './navigationTree';

const KEPT = [...MENU_LEADING_MODULE_IDS, ...MENU_TRAILING_MODULE_IDS];
const catalogItems = catalogModules
  .filter((m) => !KEPT.includes(m.id))
  .flatMap((m) => [...(m.flatItems ?? []), ...(m.groups?.flatMap((g) => g.items) ?? [])]);
const catalogIds = catalogItems.flatMap((i) => [i.id, ...(i.children ?? []).map((c) => c.id)]);
const placedIds = menuLayout.flatMap((m) =>
  m.groups.flatMap((g) => [...g.items, ...(g.sections ?? []).flatMap((s) => s.items)]),
);

describe('arranjo do menu por processo', () => {
  it('toda tela do catálogo tem lugar no arranjo ou motivo para sair', () => {
    const lost = catalogIds.filter((id) => !placedIds.includes(id) && !(id in MENU_DROPPED_IDS));
    expect(lost).toEqual([]);
  });

  it('nenhuma tela aparece em dois lugares', () => {
    const repeated = placedIds.filter((id, index) => placedIds.indexOf(id) !== index);
    expect(repeated).toEqual([]);
    expect(placedIds.filter((id) => id in MENU_DROPPED_IDS)).toEqual([]);
  });

  it('o menu tem no máximo 3 níveis e nenhum endereço repetido', () => {
    const byProcess = menuModules.filter((m) => !KEPT.includes(m.id));
    const items = byProcess.flatMap((m) => m.groups?.flatMap((g) => g.items) ?? []);
    expect(byProcess.every((m) => !m.flatItems)).toBe(true);
    expect(items.filter((i) => i.children?.length)).toEqual([]);
    const paths = items.map((i) => i.path);
    expect(paths.filter((p, index) => paths.indexOf(p) !== index)).toEqual([]);
  });

  it('ids de grupo são únicos (a central genérica acha o grupo pelo id)', () => {
    const ids = menuLayout.flatMap((m) => m.groups.map((g) => g.id));
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it('nenhuma central mostra dois cartões com o mesmo ícone', () => {
    const repeated = menuModules
      .filter((m) => !KEPT.includes(m.id))
      .flatMap((m) => m.groups ?? [])
      .flatMap((g) => {
        const icons = g.items.map((i) => i.icon);
        return g.items.filter((i, index) => i.icon && icons.indexOf(i.icon) !== index).map((i) => `${g.id}: ${i.id}`);
      });
    expect(repeated).toEqual([]);
  });

  it('linha-título separa telas dentro do grupo sem criar nível', () => {
    const compras = menuModules.find((m) => m.id === 'comercial')?.groups?.find((g) => g.id === 'adm-suprimentos');
    const withSection = compras?.items.filter((i) => i.section) ?? [];
    expect(withSection.length).toBeGreaterThan(0);
    expect(withSection.every((i) => i.section?.id === 'com-compras-param' && !i.children)).toBe(true);
    // As telas com linha-título vêm todas depois das telas sem ela.
    const firstWithSection = compras!.items.findIndex((i) => i.section);
    expect(compras!.items.slice(firstWithSection).every((i) => i.section)).toBe(true);
    expect(menuModules.some((m) => m.groups?.some((g) => g.id === 'com-regras-compra'))).toBe(false);
  });

  it('o trilho segue a ordem combinada', () => {
    expect(menuModules.map((m) => m.id)).toEqual([
      'painel',
      'favoritos',
      'dashboards',
      'cadastros',
      'comercial',
      'agricultura',
      'pecuaria',
      'financeiro',
      'fiscal',
      'administrativo',
      'configuracoes',
      'relatorios',
    ]);
  });

  it('item que virou grupo não levava permissão que os filhos não têm', () => {
    const parents = catalogItems.filter((i) => i.children?.length && i.id in MENU_DROPPED_IDS);
    const unprotected = parents
      .filter((p) => navigationPermissions[p.id])
      .flatMap((p) => (p.children ?? []).filter((c) => !navigationPermissions[c.id]).map((c) => c.id));
    expect(unprotected).toEqual([]);
  });
});
