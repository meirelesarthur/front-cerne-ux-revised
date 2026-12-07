// -----------------------------------------------------------------------------
// DEV MOCKS — Apontamentos de DEMONSTRAÇÃO, um por Tipo de serviço (protótipo, 07/12/2026; não portar). Só com
// `PURCHASE_ORDER_PROTOTYPE` (mesma chave dos Tipos de serviço). Pedido do dono (07/12): o time que olha o
// ambiente de revisão precisa ver o Apontamento mudar conforme o Tipo de serviço (parâmetros decididos em
// 02/12/2026; regras em `pages/Operacional/Appropriations/appropriationServiceTypeLayout.ts`).
//
// Cada apontamento é coerente com o que o seu tipo pede (`serviceTypesDemo.ts`): Pulverização tem insumos,
// máquina e ocorrência; Colheita Mecanizada tem produção e assinatura; Identificação Animal tem lote e só mão de
// obra; Manutenção Instalações não pede nada. Formato do recurso oficial (`AppropriationDetail`) MAIS os campos
// que a API ainda não tem (lote, fotos de campo e assinatura; proposta, `PrototypeAppropriationExtras`).
//
// Caminhos (antes do mock sintético):
//   GET    /appropriations (status, area_uuid, start_date, end_date, page, per_page)
//   GET    /appropriations/:uuid · DELETE /appropriations/:uuid (só os uuids desta demonstração, `da0a0000-…`)
//   PATCH  /appropriations/:uuid/finish | /appropriate | /revert-status (troca a situação e grava o histórico)
// Criar e editar seguem no mock sintético (a resposta não volta para esta lista). Tudo em memória; recarregar a
// página volta ao início. Nomes, áreas e pessoas fictícios.
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import type {
  AppropriationDetail,
  AppropriationEquipmentItemResponse,
  AppropriationLaborItemResponse,
  AppropriationMovement,
  AppropriationOccurrenceItemResponse,
  AppropriationProductionItemResponse,
  AppropriationStatusValue,
  AppropriationStockItemResponse,
} from '@/@types/v2/Appropriations';

import type { PrototypeAppropriationExtras } from '@/pages/Operacional/Appropriations/appropriationServiceTypeLayout';

import { DEMO_PEOPLE } from './purchaseParametersDemo';
import { demoServiceWithType } from './serviceTypesDemo';

type DemoAppropriation = AppropriationDetail & PrototypeAppropriationExtras;

const STATUS_LABEL: Record<AppropriationStatusValue, string> = { O: 'Aberto', F: 'Finalizado', A: 'Apropriado' };
const STATUS_COLOR: Record<AppropriationStatusValue, string> = { O: 'red', F: 'green', A: 'blue' };

// ---- cadastros fictícios ------------------------------------------------------------------------------

const ref = (uuid: string, description: string) => ({ uuid, description });
const named = (uuid: string, name: string) => ({ uuid, name });

const AREA = {
  t01: ref('demo-area-t01', 'Talhão 01 — Soja'),
  t02: ref('demo-area-t02', 'Talhão 02 — Milho'),
  t05: ref('demo-area-t05', 'Talhão 05 — Café'),
  t09: ref('demo-area-t09', 'Talhão 09 — Abertura'),
  retiro: ref('demo-area-retiro', 'Retiro Boa Água'),
  sede: ref('demo-area-sede', 'Sede'),
};
const HARVEST = { h2627: ref('demo-harvest-2627', 'Safra 2026/27'), h2526: ref('demo-harvest-2526', 'Safra 2025/26') };
const CULTIVATION = {
  soja: named('demo-cult-soja', 'Soja · M 8372 IPRO'),
  milho: named('demo-cult-milho', 'Milho · AG 8480 PRO3'),
  cafe: named('demo-cult-cafe', 'Café · Catuaí 144'),
};
const BATCH = { nelore: ref('demo-batch-nel-24', 'Lote 24 — Bezerros Nelore (86 cab.)') };
const WAREHOUSE = {
  insumos: ref('demo-wh-insumos', 'Depósito de insumos'),
  graos: ref('demo-wh-graos', 'Silo de grãos'),
};
const UNIT = {
  h: { uuid: 'demo-un-h', name: 'H', description: 'Hora' },
  ha: { uuid: 'demo-un-ha', name: 'HA', description: 'Hectare' },
  l: { uuid: 'demo-un-l', name: 'L', description: 'Litro' },
  kg: { uuid: 'demo-un-kg', name: 'KG', description: 'Quilograma' },
  sc: { uuid: 'demo-un-sc', name: 'SC', description: 'Saca 60 kg' },
  un: { uuid: 'demo-un-un', name: 'UN', description: 'Unidade' },
  t: { uuid: 'demo-un-t', name: 'T', description: 'Tonelada' },
};
const PERSON = {
  ze: named('demo-emp-ze', 'José Carlos Pereira'),
  tiao: named('demo-emp-tiao', 'Sebastião Moura'),
  lu: named('demo-emp-lu', 'Luciana Freitas'),
  nego: named('demo-emp-nego', 'Antônio Rocha'),
  vaqueiro: named('demo-emp-vaq', 'Valdir Santos'),
};
const MACHINE = {
  trator: ref('demo-eq-trator', 'Trator John Deere 6125J'),
  pulv: ref('demo-eq-pulv', 'Pulverizador Jacto Uniport 3030'),
  colh: ref('demo-eq-colh', 'Colheitadeira Case 7250'),
  grade: ref('demo-eq-grade', 'Grade aradora 16 discos'),
  plant: ref('demo-eq-plant', 'Plantadeira Stara Absoluta 13 linhas'),
  esteira: ref('demo-eq-esteira', 'Trator de esteira D6'),
};

// ---- montagem dos itens ---------------------------------------------------------------------------------

const money = (value: number) => Math.round(value * 100) / 100;

function labor(person: { uuid: string; name: string }, hoursPerHa: number, area: number, rate: number): AppropriationLaborItemResponse {
  const total = money(hoursPerHa * area);
  return {
    type: 'employee',
    person,
    quantity: hoursPerHa,
    total_quantity: total,
    amount: rate,
    total_amount: money(total * rate),
    type_payment: 'Q',
    type_payment_label: 'Qtd/ha',
    expense_generated: false,
    class: 1,
    center_uuid: null,
    measurement: UNIT.h,
  };
}

function machine(equipment: { uuid: string; description: string }, start: number, end: number, rate: number, note: string | null = null): AppropriationEquipmentItemResponse {
  const hours = money(end - start);
  return {
    equipment,
    start_hour_meter: start,
    end_hour_meter: end,
    quantity: hours,
    amount: rate,
    total_amount: money(hours * rate),
    note,
    class: 1,
    center_uuid: null,
    measurement: UNIT.h,
    start_hour_photo_url: null,
    end_hour_photo_url: null,
  };
}

function input(product: { uuid: string; description: string }, perHa: number, area: number, unit: (typeof UNIT)[keyof typeof UNIT], cost: number): AppropriationStockItemResponse {
  const total = money(perHa * area);
  return {
    product,
    quantity: perHa,
    total_quantity: total,
    amount: cost,
    total_amount: money(total * cost),
    class: 1,
    center_uuid: null,
    measurement: unit,
    warehouse: WAREHOUSE.insumos,
  };
}

function production(product: { uuid: string; description: string }, quantity: number, price: number, quality: Partial<AppropriationProductionItemResponse>, note: string | null = null): AppropriationProductionItemResponse {
  return {
    product,
    quantity,
    amount: price,
    total: money(quantity * price),
    note,
    center_uuid: null,
    measurement: UNIT.sc,
    ph: 0,
    phm: 0,
    damaged: 0,
    burned: 0,
    others: 0,
    impurities: 0,
    qb_impurities: 0,
    moisture: 0,
    qb_moisture: 0,
    rate: 0,
    qb_technique: 0,
    cleaning_drying: 0,
    broken: 0,
    ...quality,
  };
}

/** Foto fictícia (SVG embutido): o ambiente de revisão não tem backend nem arquivos. */
function photo(caption: string, tone: 'field' | 'soil' | 'build', takenAt: string) {
  const palette = { field: ['#4f7a3a', '#9cc06b'], soil: ['#7a5a3a', '#c9a27a'], build: ['#5a6670', '#aab4bc'] }[tone];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">` +
    `<rect width="320" height="200" fill="${palette[0]}"/><path d="M0 140 Q80 110 160 135 T320 125 V200 H0Z" fill="${palette[1]}"/>` +
    `<circle cx="260" cy="45" r="22" fill="#f3e3a1"/></svg>`;
  return { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, caption, taken_at: takenAt };
}

function occurrence(diagnosis: string, recommendation: string, priority: '0' | '1' | '2'): AppropriationOccurrenceItemResponse {
  const label = { '0': 'Baixa', '1': 'Média', '2': 'Alta' }[priority];
  return { diagnosis, recommendation, priority, priority_label: label, images: [] };
}

function history(status: AppropriationStatusValue, date: string, who: { uuid: string; name: string }): AppropriationMovement[] {
  const at = (h: number) => `${date}T${String(h).padStart(2, '0')}:10:00`;
  const rows: AppropriationMovement[] = [
    { previous_status: null, previous_status_label: null, current_status: 'O', current_status_label: STATUS_LABEL.O, observation: null, user: who, created_at: at(7) },
  ];
  if (status !== 'O') rows.push({ previous_status: 'O', previous_status_label: STATUS_LABEL.O, current_status: 'F', current_status_label: STATUS_LABEL.F, observation: null, user: who, created_at: at(17) });
  if (status === 'A') rows.push({ previous_status: 'F', previous_status_label: STATUS_LABEL.F, current_status: 'A', current_status_label: STATUS_LABEL.A, observation: 'Conferido pelo escritório.', user: DEMO_PEOPLE.ANA, created_at: at(18) });
  return rows;
}

// ---- um apontamento por Tipo de serviço -------------------------------------------------------------------

interface Seed {
  code: string;
  service: string;
  status: AppropriationStatusValue;
  date: string;
  area: { uuid: string; description: string };
  used_area?: number;
  harvest?: { uuid: string; description: string };
  cultivation?: { uuid: string; name: string };
  employee: { uuid: string; name: string };
  description: string;
  labor?: AppropriationLaborItemResponse[];
  equipment?: AppropriationEquipmentItemResponse[];
  stock?: AppropriationStockItemResponse[];
  production?: AppropriationProductionItemResponse[];
  occurrences?: AppropriationOccurrenceItemResponse[];
  extras?: PrototypeAppropriationExtras;
  warehouse_production?: { uuid: string; description: string };
}

const P = {
  glifosato: ref('demo-pr-glif', 'Glifosato 480 SL'),
  adjuvante: ref('demo-pr-adj', 'Óleo mineral adjuvante'),
  semente: ref('demo-pr-sem-soja', 'Semente soja M 8372 IPRO'),
  npk: ref('demo-pr-npk', 'NPK 20-05-20'),
  calcario: ref('demo-pr-calc', 'Calcário dolomítico'),
  soja: ref('demo-pr-grao-soja', 'Soja em grão'),
  milho: ref('demo-pr-grao-milho', 'Milho em grão'),
  brinco: ref('demo-pr-brinco', 'Brinco de identificação SISBOV'),
};

const SEEDS: Seed[] = [
  {
    code: 'AP-0141', service: 'Aplicação de herbicida', status: 'F', date: '2026-11-28', area: AREA.t01, used_area: 120,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.soja, employee: PERSON.ze,
    description: 'Dessecação pré-plantio com glifosato; vento abaixo de 8 km/h durante toda a aplicação.',
    equipment: [machine(MACHINE.pulv, 2310.5, 2318.9, 185, 'Bicos leque 110.02 trocados antes da saída.')],
    stock: [input(P.glifosato, 2.5, 120, UNIT.l, 28.4), input(P.adjuvante, 0.5, 120, UNIT.l, 12.9)],
    labor: [labor(PERSON.ze, 0.07, 120, 32)],
    occurrences: [occurrence('Buva resistente em reboleiras na divisa norte.', 'Repassar com 2,4-D em 7 dias nas reboleiras marcadas.', '1')],
  },
  {
    code: 'AP-0142', service: 'Colheita mecanizada de grãos', status: 'A', date: '2026-03-14', area: AREA.t02, used_area: 85,
    harvest: HARVEST.h2526, cultivation: CULTIVATION.milho, employee: PERSON.tiao, warehouse_production: WAREHOUSE.graos,
    description: 'Colheita do milho safrinha, talhão inteiro.',
    labor: [labor(PERSON.tiao, 0.12, 85, 32), labor(PERSON.nego, 0.12, 85, 28)],
    equipment: [machine(MACHINE.colh, 1840, 1851.2, 420), machine(MACHINE.trator, 5120.3, 5131.1, 165, 'Transbordo.')],
    production: [production(P.milho, 9350, 58.5, { moisture: 14.5, qb_moisture: 0.6, impurities: 1.2, qb_impurities: 0.2, broken: 2.1, damaged: 0.8 })],
    extras: { signature: { name: PERSON.tiao.name, signed_at: '2026-03-14T17:42:00' } },
  },
  {
    code: 'AP-0143', service: 'Brincagem de animais', status: 'O', date: '2026-12-03', area: AREA.retiro,
    employee: PERSON.vaqueiro, description: 'Identificação do lote de bezerros desmamados.',
    labor: [labor(PERSON.vaqueiro, 6, 1, 26), labor(PERSON.nego, 6, 1, 26)],
    stock: [input(P.brinco, 86, 1, UNIT.un, 4.9)],
    extras: { batch: BATCH.nelore },
  },
  {
    code: 'AP-0144', service: 'Plantio mecanizado', status: 'F', date: '2026-10-21', area: AREA.t01, used_area: 118.5,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.soja, employee: PERSON.ze,
    description: 'Plantio da soja com adubação no sulco.',
    equipment: [machine(MACHINE.plant, 980.2, 994.6, 240), machine(MACHINE.trator, 5098, 5112.4, 165)],
    stock: [input(P.semente, 55, 118.5, UNIT.kg, 9.8), input(P.npk, 0.32, 118.5, UNIT.t, 3480)],
  },
  {
    code: 'AP-0145', service: 'Capina manual', status: 'O', date: '2026-12-05', area: AREA.t05, used_area: 12,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.cafe, employee: PERSON.lu,
    description: 'Capina nas linhas do café, quadra 3; mato baixo, sem rebrota de braquiária.',
    labor: [labor(PERSON.lu, 8, 12, 24), labor(PERSON.tiao, 8, 12, 24)],
    extras: { field_photos: [photo('Quadra 3 depois da capina', 'field', '2026-12-05T15:20:00')] },
  },
  {
    code: 'AP-0146', service: 'Poda', status: 'F', date: '2026-08-12', area: AREA.t05, used_area: 42,
    cultivation: CULTIVATION.cafe, employee: PERSON.lu, description: 'Esqueletamento das quadras 1 a 4.',
    labor: [labor(PERSON.lu, 4, 42, 24), labor(PERSON.nego, 4, 42, 24)],
  },
  {
    code: 'AP-0147', service: 'Colheita manual', status: 'A', date: '2026-06-20', area: AREA.t05, used_area: 42,
    harvest: HARVEST.h2526, cultivation: CULTIVATION.cafe, employee: PERSON.lu, warehouse_production: WAREHOUSE.graos,
    description: 'Derriça no pano, quadras 1 a 4.',
    equipment: [machine(MACHINE.trator, 4870, 4879.5, 165, 'Carreta de café.')],
    labor: [labor(PERSON.lu, 10, 42, 24)],
    production: [production(ref('demo-pr-cafe', 'Café em coco'), 1260, 1150, { moisture: 12, others: 0.4 })],
  },
  {
    code: 'AP-0148', service: 'Calagem', status: 'A', date: '2026-07-30', area: AREA.t02, used_area: 85,
    harvest: HARVEST.h2627, employee: PERSON.nego, description: 'Correção com 2 t/ha conforme análise de solo.',
    equipment: [machine(MACHINE.trator, 5010, 5019.8, 165, 'Distribuidor a lanço.')],
    stock: [input(P.calcario, 2, 85, UNIT.t, 145)],
  },
  {
    code: 'AP-0149', service: 'Gradagem pesada', status: 'F', date: '2026-08-05', area: AREA.t09, used_area: 60,
    employee: PERSON.nego, description: 'Duas passadas cruzadas na área de abertura.',
    equipment: [machine(MACHINE.grade, 300, 312.5, 210)],
  },
  {
    code: 'AP-0150', service: 'Terraceamento', status: 'O', date: '2026-12-02', area: AREA.t09, used_area: 60,
    employee: PERSON.nego, description: 'Terraços de base larga em nível, espaçamento 40 m.',
    equipment: [machine(MACHINE.esteira, 7720, 7736, 380)],
  },
  {
    code: 'AP-0151', service: 'Destocamento', status: 'F', date: '2026-07-10', area: AREA.t09, used_area: 60,
    employee: PERSON.nego, description: 'Retirada de tocos e enleiramento parcial.',
    equipment: [machine(MACHINE.esteira, 7650, 7684, 380)],
    extras: { field_photos: [photo('Área destocada, vista da estrada', 'soil', '2026-07-10T16:05:00')] },
  },
  {
    code: 'AP-0152', service: 'Secagem e limpeza de grãos', status: 'A', date: '2026-03-18', area: AREA.sede,
    harvest: HARVEST.h2526, cultivation: CULTIVATION.milho, employee: PERSON.tiao,
    description: 'Secagem do milho da safrinha até 13% de umidade.',
    labor: [labor(PERSON.tiao, 9, 1, 30)],
  },
  {
    code: 'AP-0153', service: 'Construção de curral', status: 'O', date: '2026-11-30', area: AREA.retiro,
    employee: PERSON.vaqueiro, description: 'Curral de manejo com tronco e embarcadouro.',
    labor: [labor(PERSON.vaqueiro, 40, 1, 26)],
    extras: {
      field_photos: [
        photo('Base e mourões fincados', 'build', '2026-11-30T10:00:00'),
        photo('Tronco de contenção montado', 'build', '2026-11-30T16:30:00'),
      ],
    },
  },
  {
    code: 'AP-0154', service: 'Reforma de cerca', status: 'F', date: '2026-11-18', area: AREA.retiro,
    employee: PERSON.vaqueiro, description: 'Troca de 120 m de cerca na divisa do retiro.',
    labor: [labor(PERSON.vaqueiro, 8, 1, 26)],
  },
];

/** GUID válido (a tela recusa outro formato), com prefixo só da demonstração: `da0a0000-…-00000000<nº>`. */
const UUID_PREFIX = 'da0a0000-0000-4000-8000-';
const demoAppropriationUuid = (code: string) => `${UUID_PREFIX}${code.slice(3).padStart(12, '0')}`;
const demoPath = (suffix: string) => new RegExp(`^/appropriations/(da0a0000-0000-4000-8000-[0-9]{12})${suffix}$`);

function build(seed: Seed): DemoAppropriation | null {
  const link = demoServiceWithType(seed.service);
  if (!link) return null;
  const uuid = demoAppropriationUuid(seed.code);
  return {
    uuid,
    code: seed.code,
    status: seed.status,
    status_label: STATUS_LABEL[seed.status],
    status_color: STATUS_COLOR[seed.status],
    date: seed.date,
    description: seed.description,
    used_area: seed.used_area ?? null,
    area: seed.area,
    service: link.service,
    service_type: link.service_type,
    cultivation: seed.cultivation ?? null,
    harvest: seed.harvest ?? null,
    warehouse_production: seed.warehouse_production ?? null,
    employee: seed.employee,
    user: DEMO_PEOPLE.ANA,
    labor_items: seed.labor ?? [],
    equipment_items: seed.equipment ?? [],
    stock_items: seed.stock ?? [],
    production_items: seed.production ?? [],
    occurrences: seed.occurrences ?? [],
    movements: history(seed.status, seed.date, seed.employee),
    batch: seed.extras?.batch ?? null,
    field_photos: seed.extras?.field_photos ?? [],
    signature: seed.extras?.signature ?? null,
  };
}

let appropriations: DemoAppropriation[] | null = null;

/** Montado na primeira leitura: os Tipos de serviço já estão carregados e o nome do serviço resolve. */
function all(): DemoAppropriation[] {
  if (!appropriations) appropriations = SEEDS.map(build).filter((a): a is DemoAppropriation => !!a);
  return appropriations;
}

// ---- rotas ----------------------------------------------------------------------------------------------

const MISSING: MockResult = { status: 404, body: null, asError: true, message: 'Apontamento não encontrado.' };

function listItem(a: DemoAppropriation) {
  const { labor_items, equipment_items, stock_items, production_items, occurrences, movements, batch, field_photos, signature, ...item } = a;
  return item;
}

function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 10;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  return {
    body: rows.slice(start, start + perPage),
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(rows.length / perPage)), per_page: perPage, total: rows.length },
  };
}

function move(uuid: string, to: AppropriationStatusValue, observation: string | null): MockResult {
  const found = all().find((a) => a.uuid === uuid);
  if (!found) return MISSING;
  const updated: DemoAppropriation = {
    ...found,
    status: to,
    status_label: STATUS_LABEL[to],
    status_color: STATUS_COLOR[to],
    movements: [
      ...found.movements,
      {
        previous_status: found.status,
        previous_status_label: STATUS_LABEL[found.status],
        current_status: to,
        current_status_label: STATUS_LABEL[to],
        observation,
        user: DEMO_PEOPLE.ME,
        created_at: new Date().toISOString().slice(0, 19),
      },
    ],
  };
  appropriations = all().map((a) => (a.uuid === uuid ? updated : a));
  return { body: updated };
}

const REVERT_TO: Record<AppropriationStatusValue, AppropriationStatusValue | null> = { O: null, F: 'O', A: 'F' };

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body !== 'string') return (body ?? {}) as Record<string, any>;
  try {
    return JSON.parse(body);
  } catch {
    return {};
  }
};

export const appropriationsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/appropriations$/,
    handler: ({ params }) => {
      const rows = all()
        .filter((a) => !params.status || a.status === params.status)
        .filter((a) => !params.area_uuid || a.area?.uuid === params.area_uuid)
        .filter((a) => !params.start_date || a.date >= params.start_date)
        .filter((a) => !params.end_date || a.date <= params.end_date)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(listItem);
      return paginate(rows, params);
    },
  },
  {
    method: 'get',
    pattern: demoPath(''),
    handler: ({ match }) => {
      const found = all().find((a) => a.uuid === match[1]);
      return found ? { body: found } : MISSING;
    },
  },
  {
    method: 'delete',
    pattern: demoPath(''),
    handler: ({ match }) => {
      appropriations = all().filter((a) => a.uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
  {
    method: 'patch',
    pattern: demoPath('/finish'),
    handler: ({ match }) => move(match[1], 'F', null),
  },
  {
    method: 'patch',
    pattern: demoPath('/appropriate'),
    handler: ({ match }) => move(match[1], 'A', null),
  },
  {
    method: 'patch',
    pattern: demoPath('/revert-status'),
    handler: ({ match, body }) => {
      const found = all().find((a) => a.uuid === match[1]);
      const to = found ? REVERT_TO[found.status] : null;
      if (!found || !to) return MISSING;
      return move(found.uuid, to, parseBody(body).observation ?? null);
    },
  },
];
