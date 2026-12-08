// src/mocks/dev-api/handlers/suppliersDemoStore.ts
// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — o CADASTRO ÚNICO de fornecedores de demonstração (decisão do dono de 08/12/2026): a ficha
// do fornecedor, a ficha do produto (vínculos D-50), a Solicitação, a Cotação, a Ordem de compra e a nota de entrada
// leem daqui. Antes havia duas cópias (`PROVIDERS` em `purchaseOrdersDemo.ts` e `DEMO_SUPPLIERS` em
// `productCatalogDemoData.ts`); as duas agora são vistas deste cadastro, com os MESMOS uuids e nomes de antes.
//
// Só dados e estado (sem rotas e sem depender de outro simulador): quem serve as telas é `suppliersDemo.ts`.
// Tudo fictício: razões sociais inventadas, CNPJ e CPF inventados com dígito verificador válido, e-mails `.test`,
// telefones, contas e chaves Pix inventados. Os 4 primeiros dígitos do documento são a senha do link público de
// cotação (Onda 3), por isso os documentos dos 8 fornecedores de antes não mudaram.
// -----------------------------------------------------------------------------

import {
  cnpjWithCheckDigits,
  cpfWithCheckDigits,
  type SupplierAccountKind,
  type SupplierAddressKind,
  type SupplierCategory,
  type SupplierFreight,
  type SupplierPixKind,
  type SupplierRecordData,
  type SupplierTaxRegime,
} from '@/utils/supplierRecordRules';
import type { ChangeLogEntry } from '@/utils/changeLogRules';

type AddressSeed = [kind: SupplierAddressKind, zip: string, street: string, number: string, district: string, city: string, state: string];
type ContactSeed = [uuid: string, name: string, role: string, email: string | null, phone: string | null, receivesQuotation?: boolean];
type BankSeed = [bank: string, agency: string, account: string, kind: SupplierAccountKind, pixKind: SupplierPixKind | null, pixKey: string | null];

interface SupplierSeed {
  uuid: string;
  code: string;
  name: string;
  nickname: string;
  /** CNPJ (14 dígitos com máscara) ou CPF; a pessoa sai do tamanho. */
  document: string;
  stateRegistration: string | null;
  regime: SupplierTaxRegime;
  enabled?: boolean;
  categories: SupplierCategory[];
  email: string;
  phone: string;
  addresses: AddressSeed[];
  contacts: ContactSeed[];
  commercial?: [payment: string, leadDays: number, freight: SupplierFreight, minimum: number | null, acceptsPartial?: boolean];
  bank?: BankSeed[];
  updated?: [at: string, by: string];
}

/**
 * Os fornecedores de demonstração, pela chave usada nas sementes dos outros simuladores. As 8 primeiras são as de
 * antes (uuid, nome, documento, e-mail, telefone e vendedores iguais); as demais entraram em 08/12/2026.
 */
const SEEDS = {
  agronutri: {
    uuid: 'demo-prov-agronutri',
    code: '0001',
    name: 'AgroNutri Insumos Ltda',
    nickname: 'AgroNutri',
    document: '41.827.365/0001-71',
    stateRegistration: '702.418.335.0019',
    regime: 'real',
    categories: ['insumos', 'servicos'],
    email: 'vendas@agronutri.test',
    phone: '(34) 99812-4410',
    addresses: [
      ['sede', '38402-018', 'Av. dos Fertilizantes', '1.250', 'Distrito Industrial', 'Uberlândia', 'MG'],
      ['cobranca', '38400-128', 'Rua Santos Dumont', '410, sala 3', 'Centro', 'Uberlândia', 'MG'],
    ],
    contacts: [
      ['demo-seller-agronutri-1', 'Fábio Antunes', 'Vendedor', 'fabio@agronutri.test', '(34) 99812-5501', true],
      ['demo-seller-agronutri-2', 'Priscila Nogueira', 'Financeiro', 'priscila@agronutri.test', '(34) 99812-5502'],
    ],
    commercial: ['30/60/90 dias', 12, 'CIF', 20000],
    bank: [
      ['Banco do Cerrado (999)', '0412', '18.274-3', 'corrente', 'documento', '41.827.365/0001-71'],
      ['Cooperativa Triângulo (998)', '3021', '90.115-8', 'corrente', 'email', 'financeiro@agronutri.test'],
    ],
    updated: ['2026-11-28T14:20:00.000Z', 'Marina Duarte'],
  },
  campoforte: {
    uuid: 'demo-prov-campoforte',
    code: '0002',
    name: 'Campo Forte Fertilizantes',
    nickname: 'Campo Forte',
    document: '27.391.486/0001-92',
    stateRegistration: '701.930.264.0086',
    regime: 'presumido',
    categories: ['insumos'],
    email: 'comercial@campoforte.test',
    phone: '(34) 99730-2215',
    addresses: [['sede', '38064-200', 'Rod. BR-050, km 178', 's/n', 'Zona Rural', 'Uberaba', 'MG']],
    contacts: [['demo-seller-campoforte-1', 'Rogério Batista', 'Gerente comercial', 'rogerio@campoforte.test', '(34) 99730-6610', true]],
    commercial: ['28 dias', 10, 'FOB', 15000],
    bank: [['Banco do Cerrado (999)', '0733', '45.902-1', 'corrente', 'documento', '27.391.486/0001-92']],
  },
  cerrado: {
    // Pessoa física (CPF), para mostrar a senha do link público pelo CPF.
    uuid: 'demo-prov-cerrado',
    code: '0003',
    name: 'Cerrado Agro Comércio',
    nickname: 'Cerrado Agro',
    document: '846.239.170-96',
    stateRegistration: null,
    regime: 'produtor_rural',
    categories: ['insumos', 'servicos'],
    email: 'pedidos@cerradoagro.test',
    phone: '(64) 99654-8832',
    addresses: [['sede', '75901-040', 'Av. Presidente Vargas', '2.310', 'Jardim Goiás', 'Rio Verde', 'GO']],
    contacts: [
      ['demo-seller-cerrado-1', 'Juliana Freitas', 'Vendedora', 'juliana@cerradoagro.test', '(64) 99654-7701', true],
      ['demo-seller-cerrado-2', 'Marcos Tavares', 'Entregas', null, '(64) 99654-7702'],
    ],
    commercial: ['30/60 dias', 8, 'CIF', 5000, true],
    bank: [['Cooperativa Sudoeste (997)', '4108', '27.640-9', 'corrente', 'telefone', '(64) 99654-8832']],
  },
  sementes: {
    uuid: 'demo-prov-sementes',
    code: '0004',
    name: 'Sementes Brasil Central',
    nickname: 'Sementes BC',
    document: '63.510.829/0001-54',
    stateRegistration: '10.482.917-6',
    regime: 'real',
    categories: ['insumos'],
    email: 'vendas@sementesbc.test',
    phone: '(62) 99421-7790',
    addresses: [
      ['sede', '74672-400', 'Rod. GO-080, km 12', 's/n', 'Polo Agroindustrial', 'Goiânia', 'GO'],
      ['entrega', '75133-600', 'Av. das Sementes', '85', 'DAIA', 'Anápolis', 'GO'],
    ],
    contacts: [
      ['demo-seller-sementes-1', 'Helena Campos', 'Vendedora', 'helena@sementesbc.test', '(62) 99421-8801', true],
      ['demo-seller-sementes-2', 'Diego Martins', 'Assistência técnica', 'diego@sementesbc.test', null],
    ],
    commercial: ['Safra (30/04)', 15, 'CIF', 30000],
    bank: [['Banco Planalto (996)', '1290', '63.510-0', 'corrente', 'documento', '63.510.829/0001-54']],
  },
  posto: {
    uuid: 'demo-prov-posto',
    code: '0005',
    name: 'Posto Estrada Real',
    nickname: 'Posto Estrada Real',
    document: '58.204.713/0001-57',
    stateRegistration: '035.771.209.0041',
    regime: 'presumido',
    categories: ['combustivel'],
    email: 'faturamento@postoestrada.test',
    phone: '(34) 99118-3301',
    addresses: [['sede', '38440-970', 'Rod. BR-050, km 37', 's/n', 'Trevo Norte', 'Araguari', 'MG']],
    contacts: [['demo-seller-posto-1', 'Sérgio Lopes', 'Faturamento', 'sergio@postoestrada.test', '(34) 99118-4402', true]],
    commercial: ['15 dias', 2, 'CIF', 1000, true],
    bank: [['Banco do Cerrado (999)', '0298', '70.336-5', 'corrente', 'aleatoria', 'c8a1f0e2-5b7d-4c39-9a16-0d4e7b2f6a31']],
  },
  tratormaq: {
    uuid: 'demo-prov-tratormaq',
    code: '0006',
    name: 'TratorMaq Peças Agrícolas',
    nickname: 'TratorMaq',
    document: '39.061.572/0001-16',
    stateRegistration: '702.066.158.0027',
    regime: 'simples',
    categories: ['pecas', 'maquinas', 'servicos'],
    email: 'pecas@tratormaq.test',
    phone: '(34) 99265-0042',
    addresses: [
      ['sede', '38405-142', 'Av. João Naves de Ávila', '5.480', 'Santa Mônica', 'Uberlândia', 'MG'],
      ['entrega', '38408-100', 'Rua do Implemento', '220', 'Distrito Industrial', 'Uberlândia', 'MG'],
    ],
    contacts: [
      ['demo-seller-tratormaq-1', 'Vinícius Araújo', 'Balcão de peças', 'vinicius@tratormaq.test', '(34) 99265-1101', true],
      ['demo-seller-tratormaq-2', 'Camila Rocha', 'Oficina', 'camila@tratormaq.test', '(34) 99265-1102'],
    ],
    commercial: ['28 dias', 4, 'FOB', 300, true],
    bank: [['Cooperativa Triângulo (998)', '3021', '39.061-4', 'corrente', 'documento', '39.061.572/0001-16']],
    updated: ['2026-12-01T09:05:00.000Z', 'Carlos Menezes'],
  },
  agrovale: {
    // Exemplo do link público `demo-22-4`: 3 contatos, um sem e-mail e um sem telefone.
    uuid: 'demo-prov-agrovale',
    code: '0007',
    name: 'AgroVale Distribuidora',
    nickname: 'AgroVale',
    document: '71.439.026/0001-89',
    stateRegistration: '480.215.907.0063',
    regime: 'real',
    categories: ['insumos', 'veterinaria', 'maquinas'],
    email: 'cotacao@agrovale.test',
    phone: '(34) 99644-1180',
    addresses: [['sede', '38706-401', 'Av. Juscelino Kubitschek', '3.100', 'Cidade Nova', 'Patos de Minas', 'MG']],
    contacts: [
      ['demo-seller-agrovale-1', 'Renata Prado', 'Vendedora', 'renata@agrovale.test', '(34) 99644-2201', true],
      ['demo-seller-agrovale-2', 'Otávio Reis', 'Motorista', null, '(34) 99644-2202'],
      ['demo-seller-agrovale-3', 'Lúcia Moraes', 'Financeiro', 'lucia@agrovale.test', null],
    ],
    commercial: ['30/60 dias', 7, 'CIF', 2500],
    bank: [['Banco Planalto (996)', '2204', '71.439-2', 'corrente', 'email', 'financeiro@agrovale.test']],
  },
  riogrande: {
    uuid: 'demo-prov-riogrande',
    code: '0008',
    name: 'Transportes Rio Grande',
    nickname: 'Rio Grande',
    document: '52.618.437/0001-97',
    stateRegistration: '701.558.420.0012',
    regime: 'simples',
    categories: ['frete'],
    email: 'operacao@riogrande.test',
    phone: '(34) 99377-5120',
    addresses: [['sede', '38200-000', 'Av. Brasil', '940', 'Pátio de Cargas', 'Frutal', 'MG']],
    contacts: [['demo-seller-riogrande-1', 'Ademir Costa', 'Operação', 'ademir@riogrande.test', '(34) 99377-6230', true]],
    commercial: ['10 dias', 3, 'CIF', null],
    bank: [['Banco do Cerrado (999)', '0615', '52.618-7', 'corrente', 'telefone', '(34) 99377-5120']],
  },
  vetcampo: {
    uuid: 'demo-prov-vetcampo',
    code: '0009',
    name: 'VetCampo Produtos Veterinários Ltda',
    nickname: 'VetCampo',
    document: cnpjWithCheckDigits('845170320001'),
    stateRegistration: '10.730.642-1',
    regime: 'simples',
    categories: ['veterinaria'],
    email: 'pedidos@vetcampo.test',
    phone: '(64) 99502-7714',
    addresses: [['sede', '75701-020', 'Rua Coronel Afonso Paranhos', '615', 'Centro', 'Catalão', 'GO']],
    contacts: [
      ['demo-seller-vetcampo-1', 'Dra. Larissa Vilela', 'Veterinária responsável', 'larissa@vetcampo.test', '(64) 99502-7720', true],
      ['demo-seller-vetcampo-2', 'Paulo Henrique Dias', 'Balcão', 'balcao@vetcampo.test', '(64) 99502-7721'],
    ],
    commercial: ['21 dias', 5, 'CIF', 800, true],
    bank: [['Cooperativa Sudoeste (997)', '4117', '84.517-0', 'corrente', 'email', 'financeiro@vetcampo.test']],
  },
  aeroagro: {
    uuid: 'demo-prov-aeroagro',
    code: '0010',
    name: 'AeroAgro Aviação Agrícola Ltda',
    nickname: 'AeroAgro',
    document: cnpjWithCheckDigits('306925810001'),
    stateRegistration: '13.642.908-5',
    regime: 'presumido',
    categories: ['servicos'],
    email: 'operacoes@aeroagro.test',
    phone: '(66) 99231-4408',
    addresses: [['sede', '78745-000', 'Estrada do Aeródromo', 'km 4', 'Zona Rural', 'Rondonópolis', 'MT']],
    contacts: [['demo-seller-aeroagro-1', 'Cmte. Rafael Siqueira', 'Coordenador de operações', 'rafael@aeroagro.test', '(66) 99231-4410', true]],
    commercial: ['À vista', 6, 'CIF', 150],
    bank: [['Banco Planalto (996)', '5031', '30.692-6', 'corrente', 'documento', cnpjWithCheckDigits('306925810001')]],
  },
  labsolo: {
    uuid: 'demo-prov-labsolo',
    code: '0011',
    name: 'LabSolo Análises Agronômicas Ltda',
    nickname: 'LabSolo',
    document: cnpjWithCheckDigits('197340560001'),
    stateRegistration: null,
    regime: 'simples',
    categories: ['servicos'],
    email: 'laudos@labsolo.test',
    phone: '(16) 99745-3302',
    addresses: [['sede', '14096-900', 'Av. do Café', '1.870', 'Vila Tibério', 'Ribeirão Preto', 'SP']],
    contacts: [['demo-seller-labsolo-1', 'Tatiane Okamoto', 'Atendimento', 'atendimento@labsolo.test', '(16) 99745-3310', true]],
    commercial: ['15 dias', 9, 'FOB', null],
    bank: [['Banco Paulista do Campo (995)', '0182', '19.734-2', 'corrente', 'email', 'financeiro@labsolo.test']],
  },
  empreiteiro: {
    // Pessoa física: empreiteiro de colheita, sem inscrição estadual.
    uuid: 'demo-prov-empreiteiro',
    code: '0012',
    name: 'José Raimundo Alves',
    nickname: 'Zé Raimundo (turma de colheita)',
    document: cpfWithCheckDigits('302715846'),
    stateRegistration: null,
    regime: 'pessoa_fisica',
    categories: ['servicos'],
    email: 'jose.raimundo@turmacolheita.test',
    phone: '(34) 99908-1265',
    addresses: [['sede', '38500-000', 'Rua das Acácias', '48', 'Boa Esperança', 'Monte Carmelo', 'MG']],
    contacts: [['demo-seller-empreiteiro-1', 'José Raimundo Alves', 'Empreiteiro', null, '(34) 99908-1265', true]],
    commercial: ['Semanal (sexta-feira)', 2, 'CIF', null],
    bank: [['Cooperativa Triângulo (998)', '3055', '30.271-5', 'poupanca', 'telefone', '(34) 99908-1265']],
  },
  casafazendeiro: {
    // Inativo: deixou de atender a região; segue ligado ao produto que fornecia.
    uuid: 'demo-prov-casafazendeiro',
    code: '0013',
    name: 'Casa do Fazendeiro Ferragens Ltda',
    nickname: 'Casa do Fazendeiro',
    document: cnpjWithCheckDigits('620483170001'),
    stateRegistration: '342.905.118.0054',
    regime: 'simples',
    enabled: false,
    categories: ['pecas'],
    email: 'vendas@casadofazendeiro.test',
    phone: '(34) 99480-2236',
    addresses: [['sede', '38300-070', 'Av. Dezessete', '1.020', 'Centro', 'Ituiutaba', 'MG']],
    contacts: [['demo-seller-casafazendeiro-1', 'Neusa Carvalho', 'Vendedora', 'neusa@casadofazendeiro.test', '(34) 99480-2240', true]],
    commercial: ['À vista', 3, 'FOB', null],
    bank: [['Banco do Cerrado (999)', '0540', '62.048-3', 'corrente', null, null]],
    updated: ['2026-10-14T16:40:00.000Z', 'Marina Duarte'],
  },
  horizonte: {
    // O escritório de contabilidade do Contas a pagar (`payablesDemo.ts`): não fornece produto nem entra em cotação
    // — as abas "Produtos fornecidos" e "Cotações e ordens" não aparecem (nenhuma aba visível vazia).
    uuid: 'demo-prov-horizonte',
    code: '0014',
    name: 'Horizonte Contabilidade Rural',
    nickname: 'Horizonte Contabilidade',
    document: cnpjWithCheckDigits('758216040001'),
    stateRegistration: null,
    regime: 'simples',
    categories: ['servicos'],
    email: 'atendimento@horizontecontabil.test',
    phone: '(34) 99316-5507',
    addresses: [['sede', '38010-200', 'Rua Artur Machado', '233, sala 12', 'Centro', 'Uberaba', 'MG']],
    contacts: [['demo-seller-horizonte-1', 'Wagner Sampaio', 'Contador responsável', 'wagner@horizontecontabil.test', '(34) 99316-5507', true]],
    commercial: ['Mensal (dia 10)', 1, 'CIF', null],
    bank: [['Banco do Cerrado (999)', '0733', '75.821-6', 'corrente', 'email', 'financeiro@horizontecontabil.test']],
    updated: ['2026-12-01T09:00:00.000Z', 'Marina Duarte'],
  },
  agroconsult: {
    // A assistência técnica do Contas a pagar (`payablesDemo.ts`); também faz análise de solo.
    uuid: 'demo-prov-agroconsult',
    code: '0015',
    name: 'AgroConsult Assistência Técnica',
    nickname: 'AgroConsult',
    document: cnpjWithCheckDigits('914037250001'),
    stateRegistration: null,
    regime: 'mei',
    categories: ['servicos'],
    email: 'contato@agroconsult.test',
    phone: '(64) 99873-0416',
    addresses: [['sede', '75905-310', 'Rua Rui Barbosa', '1.480', 'Setor Central', 'Rio Verde', 'GO']],
    contacts: [['demo-seller-agroconsult-1', 'Eng. Agr. Bruno Teles', 'Responsável técnico', 'bruno@agroconsult.test', '(64) 99873-0416', true]],
    commercial: ['28 dias', 5, 'CIF', null],
    bank: [['Cooperativa Sudoeste (997)', '4108', '91.403-7', 'corrente', 'documento', cnpjWithCheckDigits('914037250001')]],
  },
} satisfies Record<string, SupplierSeed>;

export type DemoSupplierKey = keyof typeof SEEDS;

export const DEMO_SUPPLIER_KEYS = Object.keys(SEEDS) as DemoSupplierKey[];

/** O uuid de cada fornecedor, pela chave (fixo: as sementes dos outros simuladores apontam por aqui). */
export const DEMO_SUPPLIER_UUID = Object.fromEntries(
  DEMO_SUPPLIER_KEYS.map((key) => [key, SEEDS[key].uuid])
) as Record<DemoSupplierKey, string>;

export interface DemoSupplierRecord {
  uuid: string;
  data: SupplierRecordData;
  updated_at: string;
  updated_by: string;
}

const BORN_AT = '2026-11-20T12:00:00.000Z';

function fromSeed(seed: SupplierSeed): DemoSupplierRecord {
  const person = seed.document.replace(/\D/g, '').length === 11 ? 'PF' : 'PJ';
  const [payment, leadDays, freight, minimum, acceptsPartial] = seed.commercial ?? [null, null, null, null, false];
  return {
    uuid: seed.uuid,
    updated_at: seed.updated?.[0] ?? BORN_AT,
    updated_by: seed.updated?.[1] ?? 'Helena Prado',
    data: {
      code: seed.code,
      name: seed.name,
      nickname: seed.nickname,
      person,
      document: seed.document,
      state_registration: seed.stateRegistration,
      state_registration_exempt: person === 'PJ' && !seed.stateRegistration,
      tax_regime: seed.regime,
      is_enabled: seed.enabled ?? true,
      categories: [...seed.categories],
      email: seed.email,
      phone: seed.phone,
      addresses: seed.addresses.map(([kind, zip, street, number, district, city, state], index) => ({
        key: `${seed.uuid}-ad${index}`,
        kind,
        zip,
        street,
        number,
        district,
        city,
        state,
      })),
      contacts: seed.contacts.map(([uuid, name, role, email, phone, receives]) => ({
        key: uuid,
        name,
        role,
        email,
        phone,
        receives_quotation: receives ?? false,
      })),
      commercial: {
        payment_terms: payment,
        lead_time_days: leadDays,
        freight,
        minimum_order: minimum,
        accepts_partial: acceptsPartial ?? false,
      },
      bank_accounts: (seed.bank ?? []).map(([bank, agency, account, kind, pixKind, pixKey], index) => ({
        key: `${seed.uuid}-bk${index}`,
        bank,
        agency,
        account,
        kind,
        pix_kind: pixKind,
        pix_key: pixKey,
        is_default: index === 0,
      })),
    },
  };
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const INITIAL: DemoSupplierRecord[] = DEMO_SUPPLIER_KEYS.map((key) => fromSeed(SEEDS[key]));

export type DemoSupplierChange = Omit<ChangeLogEntry, 'area'>;

/** Histórico inicial: o cadastro de cada fornecedor e as alterações de exemplo. */
function initialHistory(): DemoSupplierChange[] {
  const born: DemoSupplierChange[] = INITIAL.map((s, index) => ({
    uuid: `demo-sup-chg-${String(index + 1).padStart(3, '0')}`,
    record_uuid: s.uuid,
    record_label: `${s.data.code} · ${s.data.name}`,
    changes: [{ field: 'name', before: null, after: s.data.name }],
    author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
    at: BORN_AT,
    effective_from: BORN_AT.slice(0, 10),
    reason: null,
  }));
  const extra: DemoSupplierChange[] = [
    {
      uuid: 'demo-sup-chg-101',
      record_uuid: SEEDS.agronutri.uuid,
      record_label: '0001 · AgroNutri Insumos Ltda',
      changes: [{ field: 'commercial.payment_terms', before: '30/60 dias', after: '30/60/90 dias' }],
      author: { uuid: 'demo-user-buyer', name: 'Marina Duarte' },
      at: '2026-11-28T14:20:00.000Z',
      effective_from: '2026-11-28',
      reason: 'Condição negociada para a safra 26/27.',
    },
    {
      uuid: 'demo-sup-chg-102',
      record_uuid: SEEDS.tratormaq.uuid,
      record_label: '0006 · TratorMaq Peças Agrícolas',
      changes: [{ field: 'commercial.accepts_partial', before: false, after: true }],
      author: { uuid: 'demo-user-buyer', name: 'Carlos Menezes' },
      at: '2026-12-01T09:05:00.000Z',
      effective_from: '2026-12-01',
      reason: null,
    },
    {
      uuid: 'demo-sup-chg-103',
      record_uuid: SEEDS.casafazendeiro.uuid,
      record_label: '0013 · Casa do Fazendeiro Ferragens Ltda',
      changes: [{ field: 'is_enabled', before: true, after: false }],
      author: { uuid: 'demo-user-buyer', name: 'Marina Duarte' },
      at: '2026-10-14T16:40:00.000Z',
      effective_from: '2026-10-14',
      reason: 'Deixou de atender a região.',
    },
    {
      uuid: 'demo-sup-chg-104',
      record_uuid: SEEDS.horizonte.uuid,
      record_label: '0014 · Horizonte Contabilidade Rural',
      changes: [{ field: 'commercial.payment_terms', before: 'Mensal (dia 5)', after: 'Mensal (dia 10)' }],
      author: { uuid: 'demo-user-buyer', name: 'Marina Duarte' },
      at: '2026-12-01T09:00:00.000Z',
      effective_from: '2026-12-01',
      reason: null,
    },
  ];
  return [...born, ...extra];
}

let suppliers: DemoSupplierRecord[] = clone(INITIAL);
let history: DemoSupplierChange[] = initialHistory();
let counter = INITIAL.length;

export function resetSuppliersDemo(): void {
  suppliers = clone(INITIAL);
  history = initialHistory();
  counter = INITIAL.length;
}

/** Todos os fornecedores, em ordem de código. */
export function demoSuppliers(): DemoSupplierRecord[] {
  return [...suppliers].sort((a, b) => (a.data.code ?? '').localeCompare(b.data.code ?? ''));
}

export function demoSupplier(uuid: string | null | undefined): DemoSupplierRecord | null {
  return suppliers.find((s) => s.uuid === uuid) ?? null;
}

export function demoSupplierByKey(key: DemoSupplierKey): DemoSupplierRecord {
  return demoSupplier(SEEDS[key].uuid) as DemoSupplierRecord;
}

export const demoSupplierName = (uuid: string | null | undefined): string | null => demoSupplier(uuid)?.data.name ?? null;

/** Opções de fornecedor para os outros cadastros (uuid, nome e documento), em ordem de nome. */
export function demoSupplierOptions(input: { onlyEnabled?: boolean } = {}): { uuid: string; name: string; document: string }[] {
  return suppliers
    .filter((s) => !input.onlyEnabled || s.data.is_enabled)
    .map((s) => ({ uuid: s.uuid, name: s.data.name, document: s.data.document ?? '' }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export const demoSupplierHistory = (uuid: string): DemoSupplierChange[] =>
  history.filter((entry) => entry.record_uuid === uuid).sort((a, b) => b.at.localeCompare(a.at));

export function demoRecordSupplierChange(entry: Omit<DemoSupplierChange, 'uuid'>): void {
  history = [...history, { ...entry, uuid: `demo-sup-chg-n${history.length + 1}` }];
}

/** Grava a ficha (o registro é o mesmo objeto: quem guarda a referência enxerga a alteração). */
export function demoSaveSupplier(uuid: string, data: SupplierRecordData, author: string): DemoSupplierRecord | null {
  const found = demoSupplier(uuid);
  if (!found) return null;
  found.data = clone({ ...data, code: found.data.code });
  found.updated_at = new Date().toISOString();
  found.updated_by = author;
  return found;
}

export function demoCreateSupplier(data: SupplierRecordData, author: string): DemoSupplierRecord {
  counter += 1;
  const created: DemoSupplierRecord = {
    uuid: `demo-prov-novo-${counter}`,
    data: clone({ ...data, code: String(counter).padStart(4, '0') }),
    updated_at: new Date().toISOString(),
    updated_by: author,
  };
  suppliers = [...suppliers, created];
  return created;
}
