// src/pages/Planos/Contratacao/moduleAreas.ts
// -----------------------------------------------------------------------------
// Organização dos módulos POR ÁREA e POR ATIVIDADE (08/12/2026, Criar conta e contratação).
//
// O catálogo (API ou seed) diz o preço e em que plano cada módulo vem; ele não diz a que parte da fazenda o módulo
// serve. Este mapa é da apresentação, como o `MODULE_ICON` do configurador:
//  - `MODULE_AREA`: o grupo em que o módulo aparece (a pessoa procura por assunto, não por plano);
//  - `MODULE_ACTIVITY`: a atividade a que o módulo serve (pecuária, agricultura ou qualquer uma), usada para pôr
//    primeiro o que faz sentido para a fazenda escolhida e recolher o resto;
//  - `RECOMMENDED_BY_ACTIVITY`: no máximo 3 sugestões por atividade (poucas de propósito: oferta demais na entrada
//    aumenta a desistência).
// Módulo que a API mandar e não estiver aqui cai em "Outros" e vale para qualquer atividade (nada some da tela).
// -----------------------------------------------------------------------------

import type { CatalogModule, SizeUnit } from './catalog';

export type ModuleArea = 'management' | 'livestock' | 'crops' | 'operation' | 'other';

/** Ordem das áreas na tela. */
export const MODULE_AREA_ORDER: readonly ModuleArea[] = [
  'management',
  'livestock',
  'crops',
  'operation',
  'other',
];

export const MODULE_AREA: Record<string, ModuleArea> = {
  dre: 'management',
  ofx: 'management',
  orc: 'management',
  dom: 'management',
  cte: 'management',
  emi: 'management',
  rep: 'livestock',
  conf: 'livestock',
  fab: 'livestock',
  bal: 'crops',
  car: 'crops',
  sup: 'operation',
  ven: 'operation',
  os: 'operation',
  pes: 'operation',
  doc: 'operation',
  ras: 'operation',
};

/** Atividade a que o módulo serve: `cab` (pecuária), `ha` (agricultura e fruta) ou `all`. */
export const MODULE_ACTIVITY: Record<string, 'cab' | 'ha' | 'all'> = {
  rep: 'cab',
  conf: 'cab',
  fab: 'cab',
  bal: 'ha',
  car: 'ha',
};

/** Sugestões por atividade (até 3; só módulos vendidos avulso, para a pessoa poder marcar). */
export const RECOMMENDED_BY_ACTIVITY: Record<SizeUnit, readonly string[]> = {
  cab: ['conf', 'rep', 'ofx'],
  ha: ['bal', 'orc', 'ofx'],
  mix: ['conf', 'bal', 'orc'],
};

export const moduleArea = (key: string): ModuleArea => MODULE_AREA[key] ?? 'other';

/** O módulo serve à atividade escolhida? Na mista, todos servem. */
export function servesActivity(key: string, unit: SizeUnit): boolean {
  const activity = MODULE_ACTIVITY[key] ?? 'all';
  return activity === 'all' || unit === 'mix' || activity === unit;
}

export interface ModuleAreaGroup {
  area: ModuleArea;
  items: CatalogModule[];
}

/** Agrupa por área, na ordem de `MODULE_AREA_ORDER`, mantendo a ordem do catálogo dentro de cada área. */
export function groupByArea(modules: readonly CatalogModule[]): ModuleAreaGroup[] {
  return MODULE_AREA_ORDER.map((area) => ({
    area,
    items: modules.filter((m) => moduleArea(m.key) === area),
  })).filter((g) => g.items.length > 0);
}
