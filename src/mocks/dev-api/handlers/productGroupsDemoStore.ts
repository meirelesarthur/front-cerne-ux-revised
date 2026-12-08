// src/mocks/dev-api/handlers/productGroupsDemoStore.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL (04/12/2026): os Grupos de produto de demonstração, com o tipo de
// produto fiscal de cada um (decisão do dono: o tipo vem do grupo; o produto só guarda o próprio quando é
// diferente). Só os dados, em memória: o simulador dos produtos (`productFiscalDemo.ts`) e as rotas dos grupos
// (`productGroupsDemo.ts`) leem daqui, sem um depender do outro. Nomes fictícios.
//
// 07/12/2026 (decisões do dono):
//   - D-52, grupos-padrão de uma fazenda, um tipo fiscal por grupo: Insumos agrícolas, Insumos pecuários e Insumos
//     de industrialização → insumo; Insumos gerais → uso e consumo; Máquinas, equipamentos e veículos →
//     imobilizado; Peças e manutenção → uso e consumo; Combustíveis e lubrificantes → uso e consumo; Produção →
//     produção própria; Serviços → serviço. Sem "Revenda" nem "Exportação" (o grupo "Revenda" de antes virou
//     "Insumos pecuários", mesma chave de uuid `06`);
//   - D-51, tributação padrão no grupo: origem, unidade tributável e situações e alíquota de ICMS, PIS, COFINS e
//     IPI. Os códigos são de DEMONSTRAÇÃO (conferir com o especialista fiscal).
// -----------------------------------------------------------------------------

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { GroupFiscalDefaults, GroupTaxation } from '@/utils/productFiscalCompleteness';

export interface DemoProductGroup {
  uuid: string;
  description: string;
  is_enabled: boolean;
  /** Tipo de produto fiscal que os produtos do grupo usam (`null` = o grupo não define). */
  product_type: FiscalProductType | null;
  /** Tributação padrão (D-51): o produto herda e só guarda a exceção. `null` = o grupo não define. */
  taxation: GroupTaxation | null;
  created_at: string;
  updated_at: string;
}

const groupUuid = (key: string) => `0f4d00${key}-0000-4000-8000-000000000000`;
const SEEDED_AT = '2026-11-01T12:00:00.000Z';

const group = (key: string, description: string, productType: FiscalProductType | null, taxation: GroupTaxation | null): DemoProductGroup => ({
  uuid: groupUuid(key),
  description,
  is_enabled: true,
  product_type: productType,
  taxation,
  created_at: SEEDED_AT,
  updated_at: SEEDED_AT,
});

/** Os grupos de demonstração, pela chave usada nos produtos. */
export const DEMO_GROUP_UUIDS = {
  producao: groupUuid('01'),
  insumos: groupUuid('02'),
  combustiveis: groupUuid('03'),
  maquinas: groupUuid('04'),
  servicos: groupUuid('05'),
  pecuarios: groupUuid('06'),
  pecas: groupUuid('07'),
  industrializacao: groupUuid('08'),
  gerais: groupUuid('09'),
} as const;

const INITIAL: DemoProductGroup[] = [
  group('01', 'Produção', 'producao_propria', { origin: '0', tax_unit: 'KG', icms_cst: '51', icms_csosn: '102', pis_cst: '06', cofins_cst: '06' }),
  group('02', 'Insumos agrícolas', 'insumo', { origin: '0', tax_unit: 'KG', icms_cst: '40', icms_csosn: '300', pis_cst: '06', cofins_cst: '06' }),
  group('03', 'Combustíveis e lubrificantes', 'uso_consumo', { origin: '0', tax_unit: 'L', icms_cst: '60', icms_csosn: '500', pis_cst: '04', cofins_cst: '04' }),
  group('04', 'Máquinas, equipamentos e veículos', 'imobilizado', { origin: '0', tax_unit: 'UN', icms_cst: '20', ipi_cst: '50' }),
  group('05', 'Serviços', 'servico', null),
  group('06', 'Insumos pecuários', 'insumo', { origin: '0', tax_unit: 'KG', icms_cst: '40', icms_csosn: '300', pis_cst: '06', cofins_cst: '06' }),
  group('07', 'Peças e manutenção', 'uso_consumo', { origin: '0', tax_unit: 'UN', icms_cst: '00', icms_csosn: '102', pis_cst: '01', cofins_cst: '01' }),
  group('08', 'Insumos de industrialização', 'insumo', { origin: '0', tax_unit: 'UN', icms_cst: '00', icms_csosn: '102', pis_cst: '01', cofins_cst: '01' }),
  group('09', 'Insumos gerais', 'uso_consumo', { origin: '0', tax_unit: 'UN', icms_cst: '00', icms_csosn: '102', pis_cst: '01', cofins_cst: '01' }),
];

const copy = (g: DemoProductGroup): DemoProductGroup => ({ ...g, taxation: g.taxation ? { ...g.taxation } : null });

let groups: DemoProductGroup[] = INITIAL.map(copy);
let counter = 0;

/** Todos os grupos, em ordem de descrição. */
export function demoProductGroups(): DemoProductGroup[] {
  return [...groups].sort((a, b) => a.description.localeCompare(b.description, 'pt-BR'));
}

export function demoProductGroup(uuid: string | null | undefined): DemoProductGroup | null {
  return groups.find((g) => g.uuid === uuid) ?? null;
}

/** O tipo de produto fiscal do grupo (`null` quando o grupo não existe ou não define). */
export function demoGroupProductType(uuid: string | null | undefined): FiscalProductType | null {
  return demoProductGroup(uuid)?.product_type ?? null;
}

/** O que o grupo dá ao produto: o tipo e a tributação padrão (D-51). */
export function demoGroupFiscalDefaults(uuid: string | null | undefined): GroupFiscalDefaults {
  const found = demoProductGroup(uuid);
  return { product_type: found?.product_type ?? null, taxation: found?.taxation ? { ...found.taxation } : null };
}

type GroupInput = Pick<DemoProductGroup, 'description' | 'is_enabled' | 'product_type' | 'taxation'>;

export function createDemoProductGroup(input: GroupInput): DemoProductGroup {
  counter += 1;
  const now = new Date().toISOString();
  const created: DemoProductGroup = {
    uuid: `0f4d0100-0000-4000-8000-${String(counter).padStart(12, '0')}`,
    ...input,
    created_at: now,
    updated_at: now,
  };
  groups = [...groups, created];
  return created;
}

export function updateDemoProductGroup(uuid: string, input: GroupInput): DemoProductGroup | null {
  const current = demoProductGroup(uuid);
  if (!current) return null;
  Object.assign(current, input, { updated_at: new Date().toISOString() });
  return current;
}

export function deleteDemoProductGroup(uuid: string): boolean {
  const before = groups.length;
  groups = groups.filter((g) => g.uuid !== uuid);
  return groups.length < before;
}

/** Volta ao começo (testes). */
export function resetProductGroupsDemo(): void {
  groups = INITIAL.map(copy);
  counter = 0;
}
