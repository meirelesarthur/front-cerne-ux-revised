// src/mocks/dev-api/handlers/productGroupsDemoStore.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — PROTÓTIPO FISCAL (04/12/2026): os Grupos de produto de demonstração, com o tipo de
// produto fiscal de cada um (decisão do dono: o tipo vem do grupo; o produto só guarda o próprio quando é
// diferente). Só os dados, em memória: o simulador dos produtos (`productFiscalDemo.ts`) e as rotas dos grupos
// (`productGroupsDemo.ts`) leem daqui, sem um depender do outro. Nomes fictícios.
// -----------------------------------------------------------------------------

import type { FiscalProductType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';

export interface DemoProductGroup {
  uuid: string;
  description: string;
  is_enabled: boolean;
  /** Tipo de produto fiscal que os produtos do grupo usam (`null` = o grupo não define). */
  product_type: FiscalProductType | null;
  created_at: string;
  updated_at: string;
}

const groupUuid = (key: string) => `0f4d00${key}-0000-4000-8000-000000000000`;
const SEEDED_AT = '2026-11-01T12:00:00.000Z';

const group = (key: string, description: string, productType: FiscalProductType | null): DemoProductGroup => ({
  uuid: groupUuid(key),
  description,
  is_enabled: true,
  product_type: productType,
  created_at: SEEDED_AT,
  updated_at: SEEDED_AT,
});

/** Os grupos de demonstração, pela chave usada nos produtos (o tipo de cada um é o que os produtos já usavam). */
export const DEMO_GROUP_UUIDS = {
  producao: groupUuid('01'),
  insumos: groupUuid('02'),
  combustiveis: groupUuid('03'),
  maquinas: groupUuid('04'),
  servicos: groupUuid('05'),
  revenda: groupUuid('06'),
  pecas: groupUuid('07'),
} as const;

const INITIAL: DemoProductGroup[] = [
  group('01', 'Produção', 'producao_propria'),
  group('02', 'Insumos', 'insumo'),
  group('03', 'Combustíveis e lubrificantes', 'uso_consumo'),
  group('04', 'Máquinas e implementos', 'imobilizado'),
  group('05', 'Serviços', 'servico'),
  // Presunção 5 (04/12/2026): a mercadoria de revenda é insumo; quem diz que é revenda é a Operação.
  group('06', 'Revenda', 'insumo'),
  group('07', 'Peças e manutenção', 'uso_consumo'),
];

let groups: DemoProductGroup[] = INITIAL.map((g) => ({ ...g }));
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

export function createDemoProductGroup(input: Pick<DemoProductGroup, 'description' | 'is_enabled' | 'product_type'>): DemoProductGroup {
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

export function updateDemoProductGroup(
  uuid: string,
  input: Pick<DemoProductGroup, 'description' | 'is_enabled' | 'product_type'>
): DemoProductGroup | null {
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
  groups = INITIAL.map((g) => ({ ...g }));
  counter = 0;
}
