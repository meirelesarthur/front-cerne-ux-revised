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
// 07/12/2026 — NENHUMA ABA VAZIA (regra do dono): toda aba que a visualização ou a edição mostram tem conteúdo.
// MO, Máquinas, Insumos e Ocorrências aparecem sempre (a regra só as marca com * quando o tipo pede), então todo
// apontamento tem ao menos um lançamento em cada uma; Produção só nos tipos com "Gera produção"; Registro de campo
// só onde o tipo pede foto ou assinatura; Execução só na origem app. Conferido em `appropriationsDemo.test.ts`.
// Novos: AP-0155 Revisão de máquinas (tipo novo "Manutenção de Máquinas": peças e horímetro), AP-0156 Adubação de
// cobertura (E, do app, realizado ABAIXO do previsto) e AP-0157 Aplicação de fungicida (R, recusado).
//
// Caminhos (antes do mock sintético):
//   GET    /appropriations (status, area_uuid, start_date, end_date, page, per_page)
//   GET    /appropriations/:uuid · DELETE /appropriations/:uuid (só os uuids desta demonstração, `da0a0000-…`)
//   PATCH  /appropriations/:uuid/finish | /appropriate | /revert-status (troca a situação e grava o histórico)
// Criar e editar seguem no mock sintético (a resposta não volta para esta lista). Tudo em memória; recarregar a
// página volta ao início. Nomes, áreas e pessoas fictícios.
//
// 07/12/2026 — VALIDAÇÃO DO QUE VEM DO APP (decisões do dono D1–D8; regras em
// `pages/Operacional/Appropriations/appropriationValidation.ts`). Campos novos (proposta): `origin` (app/web),
// `execution` (quem, início, fim, local, problemas), `planned` (cópia do planejado no despacho, D4) e `reviews`
// (rodadas de validação). Situações novas E (Executado), C (Correção pedida) e R (Recusado). Demonstração:
//   AP-0141 Pulverização — E, do app, previsto ≠ realizado (glifosato 2,0 × 2,5 L/ha; pulverizador 7 × 8,4 h);
//   AP-0145 Capina (Tratos Culturais) — C, do app, correção pedida (falta foto da quadra 4);
//   AP-0142 Colheita Mecanizada — A, do app, correção na rodada 1 e validado na rodada 2 (nota 5);
//   AP-0156 Adubação de cobertura (Tratos Culturais) — E, do app, abaixo do previsto (KCl 120 × 100 kg/ha);
//   AP-0157 Aplicação de fungicida (Pulverização) — R, do app, recusado (vento acima do limite);
//   AP-0143 Brincagem — O, criado no web (despachado); os demais, origem web.
// Rotas novas (só em E; outra situação → 422):
//   PATCH /appropriations/:uuid/validate (grade?, comment?) → F · /request-correction (reason, items?) → C ·
//   /reject (reason) → R. D3: na API, a baixa de estoque passa a acontecer na validação; aqui só troca a situação.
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

import type {
  AppropriationReviewDecision,
  PrototypeAppropriationExecution,
  PrototypeAppropriationExtras,
  PrototypeAppropriationPlanned,
  PrototypeAppropriationReview,
} from '@/pages/Operacional/Appropriations/appropriationServiceTypeLayout';
import {
  REVIEW_DECISION_STATUS,
  validateReviewForm,
} from '@/pages/Operacional/Appropriations/appropriationValidation';

import { DEMO_OCCURRENCE_TYPE, demoOccurrenceTypeRef } from './occurrenceTypesDemo';
import { demoCatalogProducts } from './productFiscalDemo';
import { DEMO_PEOPLE } from './purchaseParametersDemo';
import { demoServiceWithType } from './serviceTypesDemo';

type DemoAppropriation = AppropriationDetail & PrototypeAppropriationExtras;

const STATUS_LABEL: Record<AppropriationStatusValue, string> = {
  O: 'Aberto',
  F: 'Finalizado',
  A: 'Apropriado',
  E: 'Executado',
  C: 'Correção pedida',
  R: 'Recusado',
  I: 'Interrompido',
};
const STATUS_COLOR: Record<AppropriationStatusValue, string> = {
  O: 'red',
  F: 'green',
  A: 'blue',
  E: 'orange',
  C: 'yellow',
  R: 'gray',
  I: 'purple',
};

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
  m3: { uuid: 'demo-un-m3', name: 'M3', description: 'Metro cúbico' },
};
const PERSON = {
  ze: named('demo-emp-ze', 'José Carlos Pereira'),
  tiao: named('demo-emp-tiao', 'Sebastião Moura'),
  lu: named('demo-emp-lu', 'Luciana Freitas'),
  nego: named('demo-emp-nego', 'Antônio Rocha'),
  vaqueiro: named('demo-emp-vaq', 'Valdir Santos'),
  mecanico: named('demo-emp-mec', 'Rogério Batista'),
};
const MACHINE = {
  trator: ref('demo-eq-trator', 'Trator John Deere 6125J'),
  pulv: ref('demo-eq-pulv', 'Pulverizador Jacto Uniport 3030'),
  colh: ref('demo-eq-colh', 'Colheitadeira Case 7250'),
  grade: ref('demo-eq-grade', 'Grade aradora 16 discos'),
  plant: ref('demo-eq-plant', 'Plantadeira Stara Absoluta 13 linhas'),
  esteira: ref('demo-eq-esteira', 'Trator de esteira D6'),
  quadri: ref('demo-eq-quadri', 'Quadriciclo Honda Fourtrax'),
  rocadeira: ref('demo-eq-rocadeira', 'Roçadeira costal Stihl FS 291'),
  esqueletadeira: ref('demo-eq-esquel', 'Esqueletadeira de café Lavrale'),
  secador: ref('demo-eq-secador', 'Secador de grãos KW 60'),
  perfurador: ref('demo-eq-perfurador', 'Perfurador de solo 12" (tratorizado)'),
  distribuidor: ref('demo-eq-distrib', 'Distribuidor de fertilizantes Lancer 1500'),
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

function production(
  product: { uuid: string; description: string },
  quantity: number,
  price: number,
  quality: Partial<AppropriationProductionItemResponse>,
  note: string | null = null,
  unit: (typeof UNIT)[keyof typeof UNIT] = UNIT.sc
): AppropriationProductionItemResponse {
  return {
    product,
    quantity,
    amount: price,
    total: money(quantity * price),
    note,
    center_uuid: null,
    measurement: unit,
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

/** Um passo do histórico (apontamentos do app, com o caminho da validação). */
function step(
  from: AppropriationStatusValue | null,
  to: AppropriationStatusValue,
  at: string,
  who: { uuid: string; name: string },
  observation: string | null
): AppropriationMovement {
  return {
    previous_status: from,
    previous_status_label: from ? STATUS_LABEL[from] : null,
    current_status: to,
    current_status_label: STATUS_LABEL[to],
    observation,
    user: who,
    created_at: at,
  };
}

const REVIEWER = DEMO_PEOPLE.ANA;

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
  /** 28/12/2026: ocorrência "Falta de material" ainda aberta (montada na leitura: usa o catálogo de produtos). */
  missing?: { note: string; at: string; by: { uuid: string; name: string }; items: [string, number, string][] };
  extras?: PrototypeAppropriationExtras;
  warehouse_production?: { uuid: string; description: string };
  /** 07/12/2026: origem (padrão `web`), execução do app, previsto, revisões e histórico próprio do caminho. */
  origin?: 'app' | 'web';
  execution?: PrototypeAppropriationExecution;
  planned?: PrototypeAppropriationPlanned;
  reviews?: PrototypeAppropriationReview[];
  movements?: AppropriationMovement[];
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
  // 07/12/2026 (dono: nenhuma aba vazia): insumos de cada serviço, fictícios.
  fungicida: ref('demo-pr-fung', 'Fungicida azoxistrobina + ciproconazol'),
  kcl: ref('demo-pr-kcl', 'Cloreto de potássio 60%'),
  inoculante: ref('demo-pr-inoc', 'Inoculante Bradyrhizobium (dose 50 kg)'),
  diesel: ref('demo-pr-diesel', 'Óleo diesel S10'),
  fio: ref('demo-pr-fio', 'Fio de nylon 3,0 mm para roçadeira'),
  mistura2t: ref('demo-pr-2t', 'Gasolina com óleo 2T'),
  pasta: ref('demo-pr-pasta', 'Pasta cicatrizante para poda'),
  sacaria: ref('demo-pr-saco', 'Saco de ráfia 60 kg'),
  lenha: ref('demo-pr-lenha', 'Lenha de eucalipto'),
  mourao: ref('demo-pr-mourao', 'Mourão de eucalipto tratado 2,2 m'),
  arame: ref('demo-pr-arame', 'Arame liso ovalado 15/17 (rolo 1.000 m)'),
  grampo: ref('demo-pr-grampo', 'Grampo para cerca 1" x 9'),
  cimento: ref('demo-pr-cimento', 'Cimento CP II 50 kg'),
  spray: ref('demo-pr-spray', 'Spray cicatrizante prata'),
  oleo: ref('demo-pr-oleo', 'Óleo de motor 15W40'),
  filtroOleo: ref('demo-pr-filtro-oleo', 'Filtro de óleo do motor'),
  filtroDiesel: ref('demo-pr-filtro-diesel', 'Filtro de combustível'),
  graxa: ref('demo-pr-graxa', 'Graxa de chassi'),
};

const SEEDS: Seed[] = [
  {
    code: 'AP-0141', service: 'Aplicação de herbicida', status: 'E', date: '2026-11-28', area: AREA.t01, used_area: 120,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.soja, employee: PERSON.ze,
    description: 'Dessecação pré-plantio com glifosato; vento abaixo de 8 km/h durante toda a aplicação.',
    equipment: [machine(MACHINE.pulv, 2310.5, 2318.9, 185, 'Bicos leque 110.02 trocados antes da saída.')],
    stock: [input(P.glifosato, 2.5, 120, UNIT.l, 28.4), input(P.adjuvante, 0.5, 120, UNIT.l, 12.9)],
    labor: [labor(PERSON.ze, 0.07, 120, 32)],
    occurrences: [occurrence('Buva resistente em reboleiras na divisa norte.', 'Repassar com 2,4-D em 7 dias nas reboleiras marcadas.', '1')],
    origin: 'app',
    execution: {
      executed_by: PERSON.ze,
      started_at: '2026-11-28T07:12:00',
      ended_at: '2026-11-28T15:36:00',
      start_location: { latitude: -17.79312, longitude: -50.91874 },
      end_location: { latitude: -17.80155, longitude: -50.9261 },
      problems: 'Bico 7 da barra direita entupiu duas vezes; parada de 20 min para limpeza. Buva resistente na divisa norte.',
      corrective_actions: 'Bico trocado e filtro de linha limpo. Faixa da barra direita repassada na divisa norte, o que aumentou a dose.',
    },
    planned: {
      labor: [{ person_uuid: PERSON.ze.uuid, quantity: 0.07, total_quantity: 8.4 }],
      equipment: [{ equipment_uuid: MACHINE.pulv.uuid, quantity: 7 }],
      stock: [
        { product_uuid: P.glifosato.uuid, quantity: 2, total_quantity: 240 },
        { product_uuid: P.adjuvante.uuid, quantity: 0.5, total_quantity: 60 },
      ],
    },
    movements: [
      step(null, 'O', '2026-11-27T16:00:00', REVIEWER, 'Despachado para José Carlos Pereira.'),
      step('O', 'E', '2026-11-28T15:40:00', PERSON.ze, 'Enviado pelo aplicativo.'),
    ],
  },
  {
    code: 'AP-0142', service: 'Colheita mecanizada de grãos', status: 'A', date: '2026-03-14', area: AREA.t02, used_area: 85,
    harvest: HARVEST.h2526, cultivation: CULTIVATION.milho, employee: PERSON.tiao, warehouse_production: WAREHOUSE.graos,
    description: 'Colheita do milho safrinha, talhão inteiro.',
    labor: [labor(PERSON.tiao, 0.12, 85, 32), labor(PERSON.nego, 0.12, 85, 28)],
    equipment: [machine(MACHINE.colh, 1840, 1851.2, 420), machine(MACHINE.trator, 4780.3, 4791.1, 165, 'Transbordo.')],
    stock: [input(P.diesel, 1.6, 85, UNIT.l, 6.1)],
    production: [
      production(P.milho, 9350, 58.5, { moisture: 14.5, qb_moisture: 0.6, impurities: 1.2, qb_impurities: 0.2, broken: 2.1, damaged: 0.8 }),
      production(P.milho, 6.4, 610, { moisture: 22, qb_moisture: 3.1, impurities: 3.5, qb_impurities: 1.8 }, 'Carga da baixada, separada para secagem.', UNIT.t),
    ],
    occurrences: [occurrence('Acamamento em cerca de 3 ha na baixada.', 'Reduzir a velocidade e baixar a plataforma na baixada; separar a carga.', '0')],
    extras: { signature: { name: PERSON.tiao.name, signed_at: '2026-03-15T10:55:00' } },
    origin: 'app',
    execution: {
      executed_by: PERSON.tiao,
      started_at: '2026-03-14T06:30:00',
      ended_at: '2026-03-14T17:20:00',
      start_location: { latitude: -17.81204, longitude: -50.90233 },
      end_location: { latitude: -17.81877, longitude: -50.89512 },
      problems: null,
      corrective_actions: null,
    },
    planned: {
      labor: [
        { person_uuid: PERSON.tiao.uuid, quantity: 0.12, total_quantity: 10.2 },
        { person_uuid: PERSON.nego.uuid, quantity: 0.12, total_quantity: 10.2 },
      ],
      equipment: [
        { equipment_uuid: MACHINE.colh.uuid, quantity: 11 },
        { equipment_uuid: MACHINE.trator.uuid, quantity: 11 },
      ],
      stock: [{ product_uuid: P.diesel.uuid, quantity: 1.5, total_quantity: 127.5 }],
    },
    reviews: [
      {
        round: 1, decision: 'correction', reason: 'Faltou a assinatura do responsável pela colheita.', items: ['fieldRecord'],
        user: REVIEWER, at: '2026-03-15T08:30:00',
      },
      {
        round: 2, decision: 'validated', grade: 5, comment: 'Colheita bem feita, perdas dentro do esperado.',
        user: REVIEWER, at: '2026-03-15T14:00:00',
      },
    ],
    movements: [
      step(null, 'O', '2026-03-13T17:00:00', REVIEWER, 'Despachado para Sebastião Moura.'),
      step('O', 'E', '2026-03-14T17:45:00', PERSON.tiao, 'Enviado pelo aplicativo.'),
      step('E', 'C', '2026-03-15T08:30:00', REVIEWER, 'Correção pedida: Faltou a assinatura do responsável pela colheita.'),
      step('C', 'E', '2026-03-15T11:00:00', PERSON.tiao, 'Reenviado pelo aplicativo.'),
      step('E', 'F', '2026-03-15T14:00:00', REVIEWER, 'Validado com nota 5/5.'),
      step('F', 'A', '2026-03-16T10:00:00', REVIEWER, 'Conferido pelo escritório.'),
    ],
  },
  {
    code: 'AP-0143', service: 'Brincagem de animais', status: 'O', date: '2026-12-03', area: AREA.retiro,
    employee: PERSON.vaqueiro, description: 'Identificação do lote de bezerros desmamados.',
    labor: [labor(PERSON.vaqueiro, 6, 1, 26), labor(PERSON.nego, 6, 1, 26)],
    stock: [input(P.brinco, 86, 1, UNIT.un, 4.9), input(P.spray, 2, 1, UNIT.un, 38.5)],
    occurrences: [occurrence('Dois bezerros com bicheira no umbigo.', 'Tratar com spray e separar no piquete enfermaria por 5 dias.', '1')],
    extras: { batch: BATCH.nelore },
  },
  {
    code: 'AP-0144', service: 'Plantio mecanizado', status: 'F', date: '2026-10-21', area: AREA.t01, used_area: 118.5,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.soja, employee: PERSON.ze,
    description: 'Plantio da soja com adubação no sulco.',
    equipment: [machine(MACHINE.plant, 980.2, 994.6, 240), machine(MACHINE.trator, 5098, 5112.4, 165)],
    stock: [
      input(P.semente, 55, 118.5, UNIT.kg, 9.8),
      input(P.npk, 0.32, 118.5, UNIT.t, 3480),
      input(P.inoculante, 1, 118.5, UNIT.un, 14.2),
    ],
    labor: [labor(PERSON.ze, 0.12, 118.5, 32), labor(PERSON.nego, 0.12, 118.5, 28)],
    occurrences: [occurrence('Falha de plantio em 4 linhas na cabeceira sul (disco entupido).', 'Replantio manual da cabeceira em até 3 dias.', '1')],
  },
  {
    code: 'AP-0145', service: 'Capina manual', status: 'C', date: '2026-12-05', area: AREA.t05, used_area: 12,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.cafe, employee: PERSON.lu,
    description: 'Capina nas linhas do café, quadras 3 e 4; mato baixo, sem rebrota de braquiária.',
    labor: [labor(PERSON.lu, 8, 12, 24), labor(PERSON.tiao, 8, 12, 24)],
    equipment: [machine(MACHINE.rocadeira, 210, 226.5, 18, 'Usada nos carreadores e no pé das plantas.')],
    stock: [input(P.fio, 0.05, 12, UNIT.kg, 62), input(P.mistura2t, 1.2, 12, UNIT.l, 7.4)],
    occurrences: [occurrence('Reboleira de braquiária na quadra 4, perto da cerca.', 'Aplicar herbicida dirigido na próxima operação.', '0')],
    extras: { field_photos: [photo('Quadra 3 depois da capina', 'field', '2026-12-05T15:20:00')] },
    origin: 'app',
    execution: {
      executed_by: PERSON.lu,
      started_at: '2026-12-05T07:05:00',
      ended_at: '2026-12-05T15:50:00',
      start_location: { latitude: -17.77421, longitude: -50.93107 },
      end_location: { latitude: -17.77689, longitude: -50.93354 },
      problems: 'Chuva rápida às 11 h; parada de 40 min.',
      corrective_actions: null,
    },
    planned: {
      labor: [
        { person_uuid: PERSON.lu.uuid, quantity: 8, total_quantity: 96 },
        { person_uuid: PERSON.tiao.uuid, quantity: 7, total_quantity: 84 },
      ],
      equipment: [{ equipment_uuid: MACHINE.rocadeira.uuid, quantity: 18 }],
      stock: [
        { product_uuid: P.fio.uuid, quantity: 0.05, total_quantity: 0.6 },
        { product_uuid: P.mistura2t.uuid, quantity: 1.5, total_quantity: 18 },
      ],
    },
    reviews: [
      {
        round: 1, decision: 'correction', reason: 'Falta a foto da quadra 4.', items: ['fieldRecord'],
        user: REVIEWER, at: '2026-12-06T09:15:00',
      },
    ],
    movements: [
      step(null, 'O', '2026-12-04T17:00:00', REVIEWER, 'Despachado para Luciana Freitas.'),
      step('O', 'E', '2026-12-05T15:55:00', PERSON.lu, 'Enviado pelo aplicativo.'),
      step('E', 'C', '2026-12-06T09:15:00', REVIEWER, 'Correção pedida: Falta a foto da quadra 4.'),
    ],
  },
  {
    code: 'AP-0146', service: 'Poda', status: 'F', date: '2026-08-12', area: AREA.t05, used_area: 42,
    cultivation: CULTIVATION.cafe, employee: PERSON.lu, description: 'Esqueletamento das quadras 1 a 4.',
    labor: [labor(PERSON.lu, 4, 42, 24), labor(PERSON.nego, 4, 42, 24)],
    equipment: [
      machine(MACHINE.trator, 5020.4, 5048.2, 165),
      machine(MACHINE.esqueletadeira, 615, 642.8, 95, 'Corte a 40 cm do tronco.'),
    ],
    stock: [input(P.pasta, 0.6, 42, UNIT.kg, 41)],
    occurrences: [occurrence('Ramos com broca-do-café na quadra 2.', 'Amostrar 100 frutos por quadra e avaliar o controle.', '1')],
  },
  {
    code: 'AP-0147', service: 'Colheita manual', status: 'A', date: '2026-06-20', area: AREA.t05, used_area: 42,
    harvest: HARVEST.h2526, cultivation: CULTIVATION.cafe, employee: PERSON.lu, warehouse_production: WAREHOUSE.graos,
    description: 'Derriça no pano, quadras 1 a 4.',
    equipment: [machine(MACHINE.trator, 4870, 4879.5, 165, 'Carreta de café.')],
    labor: [labor(PERSON.lu, 10, 42, 24), labor(PERSON.tiao, 10, 42, 24)],
    stock: [input(P.sacaria, 30, 42, UNIT.un, 2.3)],
    production: [production(ref('demo-pr-cafe', 'Café em coco'), 1260, 1150, { moisture: 12, others: 0.4 })],
    occurrences: [occurrence('Grãos verdes acima de 15% na quadra 1.', 'Deixar a quadra 1 para a segunda passada, em 15 dias.', '0')],
  },
  {
    code: 'AP-0148', service: 'Calagem', status: 'A', date: '2026-07-30', area: AREA.t02, used_area: 85,
    harvest: HARVEST.h2627, employee: PERSON.nego, description: 'Correção com 2 t/ha conforme análise de solo.',
    equipment: [machine(MACHINE.trator, 5010, 5019.8, 165, 'Distribuidor a lanço.')],
    stock: [input(P.calcario, 2, 85, UNIT.t, 145)],
    labor: [labor(PERSON.nego, 0.12, 85, 28)],
    occurrences: [occurrence('Distribuição irregular na cabeceira por causa do vento.', 'Repassar uma faixa de 12 m na cabeceira com 1 t/ha.', '0')],
  },
  {
    code: 'AP-0149', service: 'Gradagem pesada', status: 'F', date: '2026-08-05', area: AREA.t09, used_area: 60,
    employee: PERSON.nego, description: 'Duas passadas cruzadas na área de abertura.',
    equipment: [machine(MACHINE.grade, 300, 312.5, 210)],
    stock: [input(P.diesel, 14, 60, UNIT.l, 6.1)],
    labor: [labor(PERSON.nego, 0.21, 60, 28)],
    occurrences: [occurrence('Torrões grandes na baixada úmida.', 'Gradagem leve depois de 5 dias sem chuva.', '0')],
  },
  {
    code: 'AP-0150', service: 'Terraceamento', status: 'O', date: '2026-12-02', area: AREA.t09, used_area: 60,
    employee: PERSON.nego, description: 'Terraços de base larga em nível, espaçamento 40 m.',
    equipment: [machine(MACHINE.esteira, 7720, 7736, 380)],
    labor: [labor(PERSON.nego, 0.27, 60, 28)],
    occurrences: [occurrence('Grota no canto sudeste da área.', 'Fazer bacia de contenção antes do primeiro terraço.', '2')],
  },
  {
    code: 'AP-0151', service: 'Destocamento', status: 'F', date: '2026-07-10', area: AREA.t09, used_area: 60,
    employee: PERSON.nego, description: 'Retirada de tocos e enleiramento parcial.',
    equipment: [machine(MACHINE.esteira, 7650, 7684, 380)],
    stock: [input(P.diesel, 11, 60, UNIT.l, 6.1)],
    labor: [labor(PERSON.nego, 0.57, 60, 28), labor(PERSON.tiao, 0.4, 60, 24)],
    occurrences: [occurrence('Raízes que ficaram em cerca de 3 ha.', 'Catação manual antes da gradagem.', '1')],
    extras: { field_photos: [photo('Área destocada, vista da estrada', 'soil', '2026-07-10T16:05:00')] },
  },
  {
    code: 'AP-0152', service: 'Secagem e limpeza de grãos', status: 'A', date: '2026-03-18', area: AREA.sede,
    harvest: HARVEST.h2526, cultivation: CULTIVATION.milho, employee: PERSON.tiao,
    description: 'Secagem do milho da safrinha até 13% de umidade.',
    labor: [labor(PERSON.tiao, 9, 1, 30)],
    equipment: [machine(MACHINE.secador, 2204, 2222.5, 60, 'Duas cargas de 45 t.')],
    stock: [input(P.lenha, 24, 1, UNIT.m3, 85)],
    occurrences: [occurrence('Umidade de entrada acima de 22% em duas cargas.', 'Secar em duas passadas, com no máximo 80 °C na massa.', '1')],
  },
  {
    code: 'AP-0153', service: 'Construção de curral', status: 'O', date: '2026-11-30', area: AREA.retiro,
    employee: PERSON.vaqueiro, description: 'Curral de manejo com tronco e embarcadouro.',
    labor: [labor(PERSON.vaqueiro, 40, 1, 26), labor(PERSON.nego, 32, 1, 26)],
    equipment: [machine(MACHINE.trator, 5160.2, 5166.7, 165), machine(MACHINE.perfurador, 88, 94.5, 40, 'Covas de 1 m para os mourões.')],
    stock: [input(P.mourao, 64, 1, UNIT.un, 48), input(P.cimento, 18, 1, UNIT.un, 39.9)],
    occurrences: [occurrence('Solo encharcado no ponto do embarcadouro.', 'Fazer dreno de brita antes da laje do embarcadouro.', '2')],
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
    equipment: [machine(MACHINE.trator, 5150, 5152.7, 165, 'Carreta com mourões e esticador.')],
    stock: [input(P.mourao, 40, 1, UNIT.un, 48), input(P.arame, 1, 1, UNIT.un, 389), input(P.grampo, 3, 1, UNIT.kg, 21)],
    occurrences: [occurrence('Cupim nos mourões antigos da divisa.', 'Trocar por mourão tratado e tratar o solo nas covas.', '1')],
  },
  {
    code: 'AP-0155', service: 'Revisão de máquinas', status: 'F', date: '2026-12-01', area: AREA.sede,
    employee: PERSON.mecanico, description: 'Revisão de 500 h do trator 6125J: óleo, filtros e lubrificação.',
    labor: [labor(PERSON.mecanico, 6, 1, 38)],
    equipment: [machine(MACHINE.trator, 5166.7, 5167.5, 0, 'Teste depois da revisão; próxima revisão em 5.667 h.')],
    stock: [
      input(P.oleo, 16, 1, UNIT.l, 24.9),
      input(P.filtroOleo, 1, 1, UNIT.un, 96),
      input(P.filtroDiesel, 2, 1, UNIT.un, 74),
      input(P.graxa, 1.5, 1, UNIT.kg, 32),
    ],
    occurrences: [occurrence('Folga no terminal de direção dianteiro esquerdo.', 'Trocar o terminal na próxima parada; peça pedida.', '2')],
  },
  {
    code: 'AP-0156', service: 'Adubação de Cobertura Mecanizada', status: 'E', date: '2026-12-04', area: AREA.t01, used_area: 118.5,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.soja, employee: PERSON.nego,
    description: 'Cobertura com cloreto de potássio a lanço, faixa de 24 m.',
    labor: [labor(PERSON.nego, 0.07, 118.5, 28)],
    equipment: [
      machine(MACHINE.trator, 5167.5, 5175.1, 165),
      machine(MACHINE.distribuidor, 1290, 1297.6, 35, 'Regulado para 100 kg/ha por falta de produto.'),
    ],
    stock: [input(P.kcl, 100, 118.5, UNIT.kg, 3.45)],
    occurrences: [occurrence('Adubo empedrado travou o distribuidor no segundo abastecimento.', 'Peneirar o KCl antes de abastecer; conferir a umidade do lote no depósito.', '1')],
    extras: { field_photos: [photo('Faixa de aplicação no talhão 01', 'field', '2026-12-04T11:40:00')] },
    origin: 'app',
    execution: {
      executed_by: PERSON.nego,
      started_at: '2026-12-04T06:50:00',
      ended_at: '2026-12-04T15:10:00',
      start_location: { latitude: -17.79288, longitude: -50.91802 },
      end_location: { latitude: -17.80011, longitude: -50.92477 },
      problems: 'Faltou cloreto no depósito: aplicados 100 kg/ha dos 120 previstos.',
      corrective_actions: 'Pedido de compra do saldo para completar na próxima semana.',
    },
    planned: {
      labor: [{ person_uuid: PERSON.nego.uuid, quantity: 0.08, total_quantity: 9.48 }],
      equipment: [
        { equipment_uuid: MACHINE.trator.uuid, quantity: 9 },
        { equipment_uuid: MACHINE.distribuidor.uuid, quantity: 9 },
      ],
      stock: [{ product_uuid: P.kcl.uuid, quantity: 120, total_quantity: 14220 }],
    },
    movements: [
      step(null, 'O', '2026-12-03T17:00:00', REVIEWER, 'Despachado para Antônio Rocha.'),
      step('O', 'E', '2026-12-04T15:20:00', PERSON.nego, 'Enviado pelo aplicativo.'),
    ],
  },
  {
    code: 'AP-0157', service: 'Aplicação de fungicida', status: 'R', date: '2026-12-01', area: AREA.t01, used_area: 120,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.soja, employee: PERSON.ze,
    description: 'Fungicida preventivo para ferrugem-asiática no estádio R1 da soja.',
    labor: [labor(PERSON.ze, 0.05, 120, 32)],
    equipment: [machine(MACHINE.pulv, 2318.9, 2324.4, 185)],
    stock: [input(P.fungicida, 0.5, 120, UNIT.l, 96), input(P.adjuvante, 0.25, 120, UNIT.l, 12.9)],
    occurrences: [occurrence('Ferrugem-asiática no terço inferior, reboleira na baixada.', 'Reaplicar em 14 dias e monitorar a baixada a cada 3 dias.', '2')],
    origin: 'app',
    execution: {
      executed_by: PERSON.ze,
      started_at: '2026-12-01T13:05:00',
      ended_at: '2026-12-01T18:35:00',
      start_location: { latitude: -17.79312, longitude: -50.91874 },
      end_location: { latitude: -17.79966, longitude: -50.92301 },
      problems: 'Vento acima de 15 km/h a partir das 15 h.',
      corrective_actions: null,
    },
    planned: {
      labor: [{ person_uuid: PERSON.ze.uuid, quantity: 0.05, total_quantity: 6 }],
      equipment: [{ equipment_uuid: MACHINE.pulv.uuid, quantity: 6 }],
      stock: [
        { product_uuid: P.fungicida.uuid, quantity: 0.5, total_quantity: 60 },
        { product_uuid: P.adjuvante.uuid, quantity: 0.3, total_quantity: 36 },
      ],
    },
    reviews: [
      {
        round: 1, decision: 'rejected', reason: 'Aplicação com vento acima do limite; será refeita em outro apontamento.',
        user: REVIEWER, at: '2026-12-02T08:40:00',
      },
    ],
    movements: [
      step(null, 'O', '2026-11-30T17:00:00', REVIEWER, 'Despachado para José Carlos Pereira.'),
      step('O', 'E', '2026-12-01T18:50:00', PERSON.ze, 'Enviado pelo aplicativo.'),
      step('E', 'R', '2026-12-02T08:40:00', REVIEWER, 'Recusado: Aplicação com vento acima do limite; será refeita em outro apontamento.'),
    ],
  },
  // 28/12/2026 (dono): faltou adubo no meio da execução; o campo registrou a ocorrência e o apontamento parou.
  {
    code: 'AP-0158', service: 'Adubação de Cobertura Mecanizada', status: 'I', date: '2026-12-28', area: AREA.t02, used_area: 85,
    harvest: HARVEST.h2627, cultivation: CULTIVATION.milho, employee: PERSON.nego,
    description: 'Cobertura do milho com cloreto de potássio a lanço.',
    labor: [labor(PERSON.nego, 0.04, 85, 28)],
    equipment: [machine(MACHINE.distribuidor, 1312, 1315.4, 35)],
    stock: [input(P.kcl, 48, 85, UNIT.kg, 3.45)],
    missing: {
      note: 'O cloreto do depósito acabou com 40 ha feitos.',
      at: '2026-12-28T10:35:00',
      by: PERSON.nego,
      items: [['Cloreto de potássio (KCl 60%)', 5400, 'kg']],
    },
    extras: { field_photos: [photo('Fim da faixa aplicada no talhão 02', 'field', '2026-12-28T10:32:00')] },
    origin: 'app',
    execution: {
      executed_by: PERSON.nego,
      started_at: '2026-12-28T07:05:00',
      ended_at: null,
      start_location: { latitude: -17.79288, longitude: -50.91802 },
      end_location: null,
      problems: null,
      corrective_actions: null,
    },
    planned: {
      labor: [{ person_uuid: PERSON.nego.uuid, quantity: 0.08, total_quantity: 6.8 }],
      equipment: [{ equipment_uuid: MACHINE.distribuidor.uuid, quantity: 7 }],
      stock: [{ product_uuid: P.kcl.uuid, quantity: 120, total_quantity: 10200 }],
    },
    movements: [
      step(null, 'O', '2026-12-27T17:00:00', REVIEWER, 'Despachado para Antônio Rocha.'),
      step('O', 'I', '2026-12-28T10:35:00', PERSON.nego, 'Falta de material: O cloreto do depósito acabou com 40 ha feitos.'),
    ],
  },
];

/** Produto do catálogo de demonstração (o mesmo da Solicitação de compra), pela descrição. */
function catalogRef(description: string) {
  const found = demoCatalogProducts().find((p) => p.description === description);
  if (!found) throw new Error(`Produto de demonstração não encontrado: ${description}`);
  return ref(found.uuid, found.description);
}

/** GUID válido (a tela recusa outro formato), com prefixo só da demonstração: `da0a0000-…-00000000<nº>`. */
const UUID_PREFIX = 'da0a0000-0000-4000-8000-';
const demoAppropriationUuid = (code: string) => `${UUID_PREFIX}${code.slice(3).padStart(12, '0')}`;
const demoPath = (suffix: string) => new RegExp(`^/appropriations/(da0a0000-0000-4000-8000-[0-9]{12})${suffix}$`);

function missingOccurrence({ note, at, by, items }: NonNullable<Seed['missing']>): AppropriationOccurrenceItemResponse {
  return {
    ...occurrence(note, '', '2'),
    recommendation: null,
    uuid: 'demo-occ-0158',
    type: demoOccurrenceTypeRef(DEMO_OCCURRENCE_TYPE.material),
    items: items.map(([description, quantity, measurement]) => ({ product: catalogRef(description), quantity, measurement })),
    registered_at: at,
    registered_by: by,
    purchase_request: null,
    resolved_at: null,
    resolution: null,
  };
}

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
    occurrences: [...(seed.occurrences ?? []), ...(seed.missing ? [missingOccurrence(seed.missing)] : [])],
    movements: seed.movements ?? history(seed.status, seed.date, seed.employee),
    batch: seed.extras?.batch ?? null,
    field_photos: seed.extras?.field_photos ?? [],
    signature: seed.extras?.signature ?? null,
    origin: seed.origin ?? 'web',
    execution: seed.execution ?? null,
    planned: seed.planned ?? null,
    reviews: seed.reviews ?? [],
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
  // `origin` fica no item da lista (etiqueta "App" na coluna de código).
  const {
    labor_items, equipment_items, stock_items, production_items, occurrences, movements, batch, field_photos, signature,
    execution, planned, reviews, ...item
  } = a;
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

function move(
  uuid: string,
  to: AppropriationStatusValue,
  observation: string | null,
  newReview?: Omit<PrototypeAppropriationReview, 'round' | 'user' | 'at'>
): MockResult {
  const found = all().find((a) => a.uuid === uuid);
  if (!found) return MISSING;
  const at = new Date().toISOString().slice(0, 19);
  const reviews = found.reviews ?? [];
  const round = reviews.reduce((max, r) => Math.max(max, r.round), 0) + 1;
  const updated: DemoAppropriation = {
    ...found,
    status: to,
    status_label: STATUS_LABEL[to],
    status_color: STATUS_COLOR[to],
    reviews: newReview ? [...reviews, { ...newReview, round, user: DEMO_PEOPLE.ME, at }] : reviews,
    movements: [
      ...found.movements,
      {
        previous_status: found.status,
        previous_status_label: STATUS_LABEL[found.status],
        current_status: to,
        current_status_label: STATUS_LABEL[to],
        observation,
        user: DEMO_PEOPLE.ME,
        created_at: at,
      },
    ],
  };
  appropriations = all().map((a) => (a.uuid === uuid ? updated : a));
  return { body: updated };
}

const REVERT_TO: Record<AppropriationStatusValue, AppropriationStatusValue | null> = {
  O: null,
  F: 'O',
  A: 'F',
  E: null,
  C: null,
  R: null,
  I: null,
};

const NOT_EXECUTED: MockResult = {
  status: 422,
  body: null,
  asError: true,
  message: 'Só um apontamento executado no aplicativo, aguardando validação, pode ser validado, corrigido ou recusado.',
};

const REASON_REQUIRED: MockResult = {
  status: 422,
  body: null,
  asError: true,
  message: 'O motivo é obrigatório.',
  errors: { reason: ['O motivo é obrigatório.'] },
};

/**
 * Validar, pedir correção ou recusar (só em E). D3: na API, a baixa de estoque passa para a validação (aqui só a
 * situação muda); a recusa não mexe no estoque.
 */
function review(uuid: string, decision: AppropriationReviewDecision, rawBody: unknown): MockResult {
  const found = all().find((a) => a.uuid === uuid);
  if (!found) return MISSING;
  if (found.status !== 'E') return NOT_EXECUTED;
  const input = parseBody(rawBody);
  const reason = String(input.reason ?? '').trim();
  const grade = input.grade === null || input.grade === undefined || input.grade === '' ? null : Number(input.grade);
  const comment = String(input.comment ?? '').trim() || null;
  const items: string[] = Array.isArray(input.items) ? input.items.map(String) : [];
  const mode = decision === 'validated' ? 'validate' : decision === 'correction' ? 'correction' : 'reject';
  const errors = validateReviewForm(mode, { grade, comment: comment ?? '', reason, items });
  if (errors.includes('reasonRequired')) return REASON_REQUIRED;
  if (errors.includes('gradeOutOfRange')) {
    return { status: 422, body: null, asError: true, message: 'A nota vai de 1 a 5.', errors: { grade: ['A nota vai de 1 a 5.'] } };
  }
  const to = REVIEW_DECISION_STATUS[decision];
  if (decision === 'validated') {
    const observation = [grade ? `Validado com nota ${grade}/5.` : 'Validado.', comment].filter(Boolean).join(' ');
    return move(uuid, to, observation, { decision, grade, comment });
  }
  if (decision === 'correction') {
    return move(uuid, to, `Correção pedida: ${reason}`, { decision, reason, items });
  }
  return move(uuid, to, `Recusado: ${reason}`, { decision, reason });
}

/** Muda uma ocorrência do apontamento, sem mexer na situação (quem retoma é o campo). */
function changeOccurrence(
  uuid: string,
  occurrenceUuid: string,
  observation: string,
  change: Partial<AppropriationOccurrenceItemResponse>
): MockResult {
  const found = all().find((a) => a.uuid === uuid);
  const target = found?.occurrences.find((o) => o.uuid === occurrenceUuid);
  if (!found || !target) return MISSING;
  if (target.resolved_at) {
    return { status: 422, body: null, asError: true, message: 'Esta ocorrência já foi resolvida.' };
  }
  const updated: DemoAppropriation = {
    ...found,
    occurrences: found.occurrences.map((o) => (o === target ? { ...o, ...change } : o)),
    movements: [
      ...found.movements,
      step(found.status, found.status, new Date().toISOString().slice(0, 19), DEMO_PEOPLE.ME, observation),
    ],
  };
  appropriations = all().map((a) => (a.uuid === uuid ? updated : a));
  return { body: updated };
}

/** O apontamento cuja ocorrência abriu a solicitação de compra (o link de volta, na Solicitação). */
export function demoAppropriationOfRequest(requestUuid: string): { uuid: string; code: string } | null {
  const found = all().find((a) => a.occurrences.some((o) => o.purchase_request?.uuid === requestUuid));
  return found ? { uuid: found.uuid, code: found.code } : null;
}

export const isDemoOccurrenceTypeUsed = (typeUuid: string) =>
  all().some((a) => a.occurrences.some((o) => o.type?.uuid === typeUuid));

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
  {
    method: 'patch',
    pattern: demoPath('/validate'),
    handler: ({ match, body }) => review(match[1], 'validated', body),
  },
  {
    method: 'patch',
    pattern: demoPath('/request-correction'),
    handler: ({ match, body }) => review(match[1], 'correction', body),
  },
  {
    method: 'patch',
    pattern: demoPath('/reject'),
    handler: ({ match, body }) => review(match[1], 'rejected', body),
  },
  // 28/12/2026: ocorrência que interrompe — resolver (motivo obrigatório) e ligar a solicitação de compra.
  {
    method: 'patch',
    pattern: demoPath('/occurrences/([^/]+)/resolve'),
    handler: ({ match, body }) => {
      const resolution = String(parseBody(body).resolution ?? '').trim();
      if (!resolution) {
        return { status: 422, body: null, asError: true, message: 'Informe como foi resolvida.', errors: { resolution: ['Informe como foi resolvida.'] } };
      }
      return changeOccurrence(match[1], match[2], `Ocorrência resolvida: ${resolution}`, {
        resolution,
        resolved_at: new Date().toISOString().slice(0, 19),
      });
    },
  },
  {
    method: 'patch',
    pattern: demoPath('/occurrences/([^/]+)/purchase-request'),
    handler: ({ match, body }) => {
      const { uuid, code } = parseBody(body);
      const linked = all().find((a) => a.uuid === match[1])?.occurrences.find((o) => o.uuid === match[2])?.purchase_request;
      if (linked) {
        return { status: 422, body: null, asError: true, message: `Esta ocorrência já tem a solicitação ${linked.code}.` };
      }
      return changeOccurrence(match[1], match[2], `Solicitação de compra ${code} aberta.`, { purchase_request: { uuid, code } });
    },
  },
];
