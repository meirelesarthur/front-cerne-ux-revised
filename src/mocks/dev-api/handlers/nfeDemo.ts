// -----------------------------------------------------------------------------
// DEV MOCKS — NFe Emitidas de DEMONSTRAÇÃO: emissão (T-10, ESP-15) e eventos fiscais (T-11, ESP-17); onda F6 da
// fila fiscal (03/12/2026; não portar). Só com `FISCAL_PROTOTYPE`. Nenhuma chamada à SEFAZ: a transmissão é
// simulada em memória (envio, espera e resposta em menos de 2 segundos), com os códigos e textos oficiais da SEFAZ
// só no "detalhes". DANFE, XML e comprovantes são gerados na tela, sem conteúdo real.
//
// 07/12/2026 (decisões do dono): o rateio da receita nasce com a categoria financeira da Operação e a linha sem
// categoria é aviso, não impede a emissão. A ordem da tributação é Operação por UF, produto e grupo.
//
// 29/12/2026 (front oficial): a exceção fiscal não entra mais na nota (substitui a decisão de 07/12); a nota tem total
// a receber (com IBS e CBS na regra de 2027), vínculos exigidos pela Operação, tipo de débito ou de crédito, forma de
// pagamento, placa, pesos e guia; pode nascer de Venda, Venda de animais, Baixa ou Pesagem; e existe a nota
// complementar (`/prototype/complements`), com as regras puras de `pages/Fiscal/Complementar/complementaryRules.ts`.
//
// Fonte única: o CFOP, a tributação e as mensagens vêm da Operação (`operationFiscalDemo.ts`), do produto
// (`productFiscalDemo.ts`) e das mensagens (`noteMessagesDemo.ts`); o emissor e a série vêm de `issuersDemo.ts`. A
// pré-validação é a MESMA da tela (`nfeCheck` + `nfePreValidation`): a transmissão recusa com a mesma frase (critério
// geral 11).
//
// Clientes fictícios (CPF e CNPJ inventados, com dígito válido; e-mails `.test`), dentro e fora do estado e no
// exterior. Notas da semente (emissor de TO, série 1, último número 1248; emissor de GO em homologação):
//   - em digitação: soja para Goiás (6101), soja dentro do estado (5101), soja para o ES com saída em março de 2027
//     (total a receber com IBS e CBS), a nota com os TRÊS ERROS
//     PLANTADOS (milho sem NCM, inscrição estadual inválida e CFOP de dentro do estado numa venda para outro estado)
//     e a nota de Goiás (a primeira transmissão do emissor de GO encontra a SEFAZ fora do ar; a segunda autoriza em
//     homologação e vira a nota de teste dele);
//   - rejeitada: 1248, milho sem NCM (código 225) — "Corrigir na origem" completa o produto no painel lateral;
//   - autorizadas: 1247 (com título a receber e carta de correção), 1246 (remessa para armazém, sem financeiro),
//     1239 (remessa para depósito na cooperativa do ES: a complementar pede "Li e confirmo"), 1236 (antiga, com um
//     CFOP que não vale mais e continua legível; ESP-02, aceite 4); cancelada: 1245;
//   - inutilizada: 1240 a 1241. Uma faixa de 1244 a 1246 é recusada (1245 cancelada e 1246 autorizada).
// O cliente "Grãos do Planalto" tem inscrição que a SEFAZ (simulada) não encontra: a nota é rejeitada (233).
//
// Caminhos (todos sob /prototype/nfe):
//   GET  /                     lista (search, status, page, per_page)
//   GET  /options              Operações de saída, clientes, produtos, emissores, safras e o emissor padrão
//   POST /resolve              resolve um rascunho (emissor, cenário, CFOP e tributação com a origem, mensagens)
//   POST /                     cria o rascunho · PUT /:uuid grava · POST /:uuid/duplicate duplica
//   POST /:uuid/transmit       confere de novo e envia (responde em `processing`; GET /:uuid conclui)
//   POST /:uuid/cancel         cancelamento (motivo 15 a 255) · POST /:uuid/correction carta de correção (15 a 1.000)
//   POST /:uuid/origin-fixed   registra na nota a correção feita na origem (produto)
//   GET  /voids                emissores, números usados e faixas inutilizadas · POST /void-range inutiliza
// Nota complementar (sob /prototype/complements):
//   GET  /sources/nfe/:uuid    a NF-e de origem, com os itens, o bloqueio e os avisos
//   POST /check                confere sem gravar · POST / grava em digitação · GET /:uuid a complementar gravada
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageNfeEmission as PT } from '@/constants/languages/languagePtBr/languageNfeEmission';
import { languageOperationFiscal } from '@/constants/languages/languagePtBr/languageOperationFiscal';
import { languageProductFiscal } from '@/constants/languages/languagePtBr/languageProductFiscal';

import {
  complementaryBlock,
  complementaryLineValues,
  complementaryPath,
  complementaryProblems,
  complementaryTotals,
  COOPERATIVE_ACK_REQUIRED_CODE,
  COOPERATIVE_WARNING_CODE,
  deadlineWarnings,
} from '@/pages/Fiscal/Complementar/complementaryRules';
import {
  NFE_CANCEL_MOTIVO_MAX,
  NFE_CORRECTION_MOTIVO_MAX,
  NFE_EVENT_MOTIVO_MIN,
} from '@/pages/Fiscal/NfeEmitidas/nfe-event-limits';
import { noteTypeKind } from '@/pages/Fiscal/NfeEmitidas/prototype/noteTypes';
import {
  nfeCheck,
  type NfeCheckLabels,
  nfeIssueText,
  receivableTotal,
} from '@/pages/Fiscal/prototype/nfeCheck';
import type {
  NfeApportionmentRow,
  NfeComplementInfo,
  NfeDetail,
  NfeDraft,
  NfeDraftItem,
  NfeEvent,
  NfeFreight,
  NfeHistoryEntry,
  NfeHistoryKind,
  NfeIssuerOption,
  NfeItemIbsCbs,
  NfeItemPisCofinsRates,
  NfeOperationOption,
  NfeOptions,
  NfeProductOption,
  NfeRecipientOption,
  NfeRejection,
  NfeResolved,
  NfeResolvedItem,
  NfeResolvedValue,
  NfeRow,
  NfeSourceKind,
  NfeSourceRef,
  NfeStatus,
  NfeTaxPendency,
  NfeTotals,
  NfeVoidContext,
  NfeVoidRange,
} from '@/pages/Fiscal/prototype/nfeService';
import {
  ISSUER_PIS_COFINS_RATE_MISSING,
  taxEngineWarningText,
} from '@/pages/Fiscal/NfeEmitidas/taxEngineWarnings';
import { round2, spreadByPercent } from '@/utils/apportionmentRules';
import { cfopForDestination, destinationScope } from '@/utils/cfopScenario';
import { type FiscalCodeEntry, type TaxRegime, todayYmd } from '@/utils/fiscalCodeRules';
import {
  effectiveFiscalValue,
  type FiscalOverrides,
  ICMS_ADJUST_FIELDS,
  icmsAdjustApplies,
  OVERRIDABLE_FIELDS,
  type OverridableField,
} from '@/utils/fiscalValueOverride';
import { addDaysYmd } from '@/utils/issuerActivation';
import {
  defaultInstallments,
  financialEffect,
  type FinancialOverride,
} from '@/utils/nfeFinancialEffect';
import { blockingIssues } from '@/utils/nfePreValidation';
import { assembleItemMessages, type NoteMessageValues } from '@/utils/noteMessages';
import { productFiscalCompleteness } from '@/utils/productFiscalCompleteness';
import {
  missingTaxFields,
  resolveTaxation,
  type TaxField,
  type TaxValue,
} from '@/utils/taxPrecedence';
import {
  type UsedNumber,
  voidRangeMessage,
  voidRangeProblems,
  type VoidRangeTexts,
} from '@/utils/voidNumberingRange';

import { DEMO_CHANGE_AUTHOR } from './changeLogDemo';
import { currentDemoTenant, DEMO_DEFAULT_TENANT } from './demoTenant';
import { DEMO_FISCAL_CATALOGS } from './fiscalCatalogsDemo';
import { demoOperationTypeByUuid, demoOperationTypeLinks } from './fiscalOperationsDemo';
import {
  type DemoNfeIssuer,
  demoDefaultNfeIssuerUuid,
  demoIssuerVisible,
  demoMarkNfeTestInvoice,
  demoNfeIssuer,
  demoNfeIssuers,
  demoSetNfeDraftCount,
  demoSkipNfeNumbers,
  demoTakeNextNfeNumber,
} from './issuersDemo';
import {
  demoApportionmentCategory,
  demoCategoryDefaultShares,
  demoManagementFarmDefaultCenter,
} from './managementStructureDemo';
import { demoNoteMessageRules } from './noteMessagesDemo';
import { demoAddOperationDrafts, demoNfeOperation, demoNfeOperations } from './operationFiscalDemo';
import { demoFiscalProducts, demoSetProductDraftInvoices } from './productFiscalDemo';
import { DEMO_FARMS } from './purchaseParametersDemo';
import { demoSaleForNote, linkDemoSaleNfe } from './salesDemo';

import type {
  ComplementaryCheckResult,
  ComplementaryPayload,
  ComplementaryPayloadLine,
  ComplementarySaved,
  ComplementarySavedLine,
  ComplementarySource,
  ComplementarySourceLine,
  ComplementaryWarning,
} from '@/@types/v2/ComplementaryNfe';
import type { SaleNfeDraft } from '@/@types/v2/Sales';

const ENTRIES: FiscalCodeEntry[] = Object.values(DEMO_FISCAL_CATALOGS).flat();

/** Rótulos de PT-BR para a pré-validação do simulador (as mesmas frases da tela). */
const CHECK_LABELS: NfeCheckLabels = {
  productField: languageProductFiscal.fields,
  taxField: languageOperationFiscal.taxFields,
  apportionment: KIT.apportionment.errors,
};

const VOID_TEXTS: VoidRangeTexts = PT.void.errors;

// ---- emissores, produtos e clientes ----------------------------------------------------------------------------

const issuerUuid = (n: number) => `0f4e0000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const productUuid = (n: number) => `0f4d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const DEMO_NFE_ISSUER = { TO: issuerUuid(1), GO: issuerUuid(2) } as const;
const SOJA = productUuid(1);
const MILHO = productUuid(2);

/** Preço de referência (último preço de venda) para começar o item; só os produtos que costumam sair em nota. */
const REFERENCE_PRICE: Record<string, number> = {
  [SOJA]: 2.2,
  [MILHO]: 1.05,
  [productUuid(5)]: 85000,
};

const recipientUuid = (n: number) => `0f4c0000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** Clientes fictícios (documentos inventados com dígito válido). */
const RECIPIENTS: (NfeRecipientOption & { sefaz_unknown_ie?: boolean })[] = [
  {
    uuid: recipientUuid(1),
    name: 'Cerealista Horizonte Ltda',
    document: '38.471.529/0001-66',
    uf: 'TO',
    city: 'Palmas',
    country: 'Brasil',
    foreign: false,
    contributor: true,
    state_registration: '290012345',
    email: 'compras@cerealista-horizonte.test',
  },
  {
    uuid: recipientUuid(2),
    name: 'Cooperativa Agroindustrial Vale Verde',
    document: '51.927.364/0001-52',
    uf: 'GO',
    city: 'Rio Verde',
    country: 'Brasil',
    foreign: false,
    contributor: true,
    state_registration: '104998877',
    email: 'fiscal@valeverde.test',
  },
  {
    uuid: recipientUuid(3),
    name: 'Armazéns Serra Azul Ltda',
    document: '47.293.618/0001-50',
    uf: 'MT',
    city: 'Sorriso',
    country: 'Brasil',
    foreign: false,
    contributor: true,
    // Erro plantado (H-05): inscrição com poucos dígitos.
    state_registration: '12345',
    email: 'notas@serraazul.test',
  },
  {
    uuid: recipientUuid(4),
    name: 'Grãos do Planalto Comércio Ltda',
    document: '61.503.827/0001-02',
    uf: 'GO',
    city: 'Jataí',
    country: 'Brasil',
    foreign: false,
    contributor: true,
    state_registration: '109876543',
    email: 'compras@graosdoplanalto.test',
    sefaz_unknown_ie: true,
  },
  {
    uuid: recipientUuid(5),
    name: 'Marcos Antônio Ribeiro',
    document: '729.384.615-00',
    uf: 'TO',
    city: 'Paraíso do Tocantins',
    country: 'Brasil',
    foreign: false,
    contributor: false,
    state_registration: null,
    email: null,
  },
  {
    uuid: recipientUuid(6),
    name: 'Armazém Geral Tocantins Ltda',
    document: '73.629.148/0001-63',
    uf: 'TO',
    city: 'Porto Nacional',
    country: 'Brasil',
    foreign: false,
    contributor: true,
    state_registration: '290034567',
    email: 'expedicao@armazemtocantins.test',
  },
  {
    uuid: recipientUuid(7),
    name: 'Hamburg Agrar Handel GmbH',
    document: null,
    uf: 'EX',
    city: 'Hamburgo',
    country: 'Alemanha',
    foreign: true,
    contributor: false,
    state_registration: null,
    email: 'einkauf@hamburg-agrar.test',
  },
  {
    uuid: recipientUuid(8),
    name: 'Cooperativa Agrária Litoral Capixaba',
    document: '84.216.539/0001-72',
    uf: 'ES',
    city: 'Linhares',
    country: 'Brasil',
    foreign: false,
    contributor: true,
    state_registration: '082345671',
    email: 'notas@litoralcapixaba.test',
  },
  // Clientes das vendas de demonstração (`salesFiscalDemo.ts`), para a nota da venda já abrir com o destinatário.
  saleRecipient('demo-cli-001', 'Fazenda Boa Esperança', '41.287.330/0001-97', 'Gurupi', '290056781'),
  saleRecipient('demo-cli-002', 'Fazenda São Judas Tadeu', '318.442.906-70', 'Formoso do Araguaia', null),
  saleRecipient(
    'demo-cli-003',
    'Cooperativa Agroindustrial do Araguaia',
    '07.915.604/0001-07',
    'Araguaína',
    '290056782'
  ),
  saleRecipient('demo-cli-004', 'Fazenda Três Irmãos', '52.160.871/0001-76', 'Peixe', '290056783'),
  saleRecipient(
    'demo-cli-005',
    'Cerealista Vale do Javaés Ltda.',
    '23.604.118/0001-24',
    'Lagoa da Confusão',
    '290056784'
  ),
  saleRecipient('demo-cli-006', 'Fazenda Rio Formoso', '609.271.354-34', 'Cristalândia', null),
];

function saleRecipient(
  uuid: string,
  name: string,
  document: string,
  city: string,
  stateRegistration: string | null
): NfeRecipientOption {
  return {
    uuid,
    name,
    document,
    uf: 'TO',
    city,
    country: 'Brasil',
    foreign: false,
    contributor: stateRegistration !== null,
    state_registration: stateRegistration,
    email: null,
  };
}

export const DEMO_NFE_RECIPIENT = {
  cerealista: recipientUuid(1),
  valeVerde: recipientUuid(2),
  serraAzul: recipientUuid(3),
  planalto: recipientUuid(4),
  consumidor: recipientUuid(5),
  armazem: recipientUuid(6),
  exterior: recipientUuid(7),
  cooperativaEs: recipientUuid(8),
} as const;

const HARVESTS = ['Safra 2025/2026', 'Safra 2026/2027'];

/** As safras que a pessoa escolhe na NF-e (FE-40) e na nota de entrega futura (presunção 16, 04/12/2026). */
export function demoHarvests(): string[] {
  return [...HARVESTS];
}

const FARM_NAMES: Record<string, string> = {
  [DEMO_FARMS.SANTA_RITA.uuid]: DEMO_FARMS.SANTA_RITA.description,
  [DEMO_FARMS.BOA_VISTA.uuid]: DEMO_FARMS.BOA_VISTA.description,
};

// ---- textos oficiais da SEFAZ (só em "detalhes") ----------------------------------------------------------------

const SEFAZ = {
  authorized: { code: '100', text: 'Autorizado o uso da NF-e' },
  voided: { code: '102', text: 'Inutilização de número homologado' },
  unavailable: { code: '108', text: 'Serviço Paralisado Momentaneamente (curto prazo)' },
  event: { code: '135', text: 'Evento registrado e vinculado a NF-e' },
  schema: { code: '225', text: 'Rejeição: Falha no Schema XML do lote de NFe' },
  unknownIe: { code: '233', text: 'Rejeição: IE do destinatário não cadastrada' },
  unknownIssuerIe: { code: '230', text: 'Rejeição: IE do emitente não cadastrada' },
} as const;

/**
 * Onda F9 (03/12/2026): o cadastro da SEFAZ (simulada) dos emissores que ela conhece — documento → inscrição estadual.
 * A nota de emissor que está aqui com outra inscrição é rejeitada (230). Emissor fora desta lista não é conferido.
 * O titular do contratante novo (Antônio Carlos Mendes, MT; CPF inventado) tem a inscrição 13145896201.
 */
const SEFAZ_ISSUER_IE: Record<string, string> = { '31584279664': '13145896201' };

const digitsOf = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '');

const UF_CODE: Record<string, string> = { TO: '17', GO: '52', MT: '51', ES: '32' };

// ---- estado -----------------------------------------------------------------------------------------------------

interface StoredNfe {
  uuid: string;
  status: NfeStatus;
  transmission: 'sending' | 'waiting' | null;
  started_at: number | null;
  /** Situação antes do envio (a Operação só perde a nota em digitação quando ela sai de "em digitação"). */
  from_status?: NfeStatus;
  number: number | null;
  series: number | null;
  issuer_uuid: string | null;
  draft: NfeDraft;
  /** 29/12/2026: só na nota complementar (finalidade 2). */
  complement?: NfeComplementInfo;
  /** Congelada na autorização (ESP-09, aceite 5: alterar a mensagem não muda nota emitida). */
  frozen: NfeResolved | null;
  authorization: NfeDetail['authorization'];
  rejection: NfeRejection | null;
  unavailable: NfeDetail['unavailable'];
  receivable: NfeDetail['receivable'];
  events: NfeEvent[];
  history: NfeHistoryEntry[];
  duplicated_from: number | null;
  created_at: string;
  updated_at: string;
}

let notes: StoredNfe[] = [];
let voids: NfeVoidRange[] = [];
let counter = 0;
let protocolCounter = 0;
/** Emissores cuja primeira transmissão encontra a SEFAZ fora do ar (ESP-15, regra 13). */
let unavailableOnce = new Set<string>([DEMO_NFE_ISSUER.GO]);
let seeded = false;

/** Tempo da transmissão simulada: envio até 0,9 s; espera até 1,8 s; depois a resposta. */
const SENDING_MS = 900;
const ANSWER_MS = 1800;

const nextUuid = () => {
  counter += 1;
  return `0f4b0000-0000-4000-8000-${String(counter).padStart(12, '0')}`;
};
const nextKey = () => {
  counter += 1;
  return `it-${counter}`;
};

const authorName = (body: Record<string, any> | null | undefined) =>
  String(body?.author?.name ?? '').trim() || DEMO_CHANGE_AUTHOR.name;

function addHistory(
  note: StoredNfe,
  kind: NfeHistoryKind,
  author: string,
  params: Record<string, string> = {},
  reason: string | null = null,
  at?: string
) {
  counter += 1;
  note.history.push({
    uuid: `h-${counter}`,
    kind,
    at: at ?? new Date().toISOString(),
    author,
    params,
    reason,
  });
}

function protocolFor(uf: string | null, at: string): string {
  protocolCounter += 1;
  return `1${UF_CODE[uf ?? ''] ?? '17'}${at.slice(2, 4)}${String(4_200_000_000 + protocolCounter).padStart(10, '0')}`;
}

function mod11(digits: string): string {
  let weight = 2;
  let sum = 0;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    sum += Number(digits[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const dv = 11 - (sum % 11);
  return String(dv >= 10 ? 0 : dv);
}

/** Chave de acesso de 44 dígitos (formato oficial, dados fictícios). */
function accessKeyFor(
  issuer: Pick<DemoNfeIssuer, 'uf' | 'document'>,
  series: number,
  number: number,
  at: string
): string {
  const body =
    `${UF_CODE[issuer.uf ?? ''] ?? '17'}${at.slice(2, 4)}${at.slice(5, 7)}` +
    `${issuer.document.replace(/\D/g, '').padStart(14, '0')}55${String(series).padStart(3, '0')}` +
    `${String(number).padStart(9, '0')}1${String((number * 7919) % 100_000_000).padStart(8, '0')}`;
  return body + mod11(body);
}

// ---- resolução do rascunho ----------------------------------------------------------------------------------------

const quantityText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** ICMS próprio: só as situações que tributam (00 e 20), com alíquota. Demonstração; o cálculo real é da API. */
const ICMS_TAXED_CST = ['00', '20'];
const PIS_RATE: Record<string, number> = { '01': 1.65 };
const COFINS_RATE: Record<string, number> = { '01': 7.6 };

// ---- 22/12/2026 (ajustes fiscais de 18 a 21/12, tela 16): PIS/COFINS do emissor, IBS/CBS e pendências do motor ----
// DEMONSTRAÇÃO (não portar): o cálculo real é do motor de tributação da API. Valores plausíveis do ano-teste de 2026.

/**
 * Alíquota padrão de PIS/COFINS de cada emissor (decisão do dono de 21/12: a alíquota vem do emissor, não do
 * produto). O emissor de Goiás está sem ela: item com CST que tributa recebe a pendência
 * `taxation.issuer_pis_cofins_rate_missing` e sai sem PIS/COFINS.
 */
const ISSUER_PIS_COFINS: Record<string, { pis: number; cofins: number }> = {
  [DEMO_NFE_ISSUER.TO]: { pis: 1.65, cofins: 7.6 },
};

/**
 * Alíquotas do IBS/CBS por ano: 2026 é o ano-teste (CBS 0,9%, IBS estadual 0,1%), só informativo; na regra de 2027 a
 * CBS vale cheia (10,4%, `general-rates.csv` do oficial) e o IBS fica em 0,05% estadual e 0,05% municipal, e os dois
 * somam no total a receber.
 */
const IBS_CBS_RATES: Record<2026 | 2027, { cbs: number; ibs_state: number; ibs_municipal: number }> = {
  2026: { cbs: 0.9, ibs_state: 0.1, ibs_municipal: 0 },
  2027: { cbs: 10.4, ibs_state: 0.05, ibs_municipal: 0.05 },
};

type RulesYear = keyof typeof IBS_CBS_RATES;

/** Início das regras de 2027, como no oficial (`Reform2027Rules::DEFAULT_EFFECTIVE_FROM`). */
const RULES_2027_FROM = '2027-03-01';

/**
 * Regra do ano da nota: a de 2027 quando a saída é de 01/03/2027 em diante; sem data de saída, a de 2026 (presunção de
 * 29/12/2026 em `nfe-emissao.md`: não usa o relógio, para a demonstração não mudar sozinha na virada do ano).
 */
const rulesYearOf = (draft: Pick<NfeDraft, 'departure_date'>): RulesYear =>
  (draft.departure_date ?? '').slice(0, 10) >= RULES_2027_FROM ? 2027 : 2026;

/** Vínculos que a Operação exige na nota (29/12/2026), pelo Tipo de operação ou pela Operação. */
const TYPE_REQUIRES: Record<string, Partial<Record<'invoice' | 'order' | 'vehicle', boolean>>> = {
  // Simples remessa enviada (venda futura): a nota da venda; Venda de imobilizado: o veículo.
  'demo-ot-016': { invoice: true },
  'demo-ot-021': { vehicle: true },
};
const OPERATION_REQUIRES: typeof TYPE_REQUIRES = {
  // Venda de mercadoria para revenda: o pedido do cliente.
  'demo-op-901': { order: true },
};

function operationRequires(op: { uuid: string; operation_type: { uuid: string } | null }) {
  const found = {
    ...(TYPE_REQUIRES[op.operation_type?.uuid ?? ''] ?? {}),
    ...(OPERATION_REQUIRES[op.uuid] ?? {}),
  };
  return { invoice: !!found.invoice, order: !!found.order, vehicle: !!found.vehicle };
}

/** Tipo que a Operação de nota de débito (06, pagamento antecipado) ou de crédito (04, redução de valores) traz. */
const OPERATION_NOTE_TYPE = { debit: '06', credit: '04' } as const;

/** Operações com parâmetro CST × classe próprio (fonte "Parâmetro da Operação"); as demais vendas caem no CFOP. */
const OPERATION_RULE_OPS = new Set(['demo-op-017']);

/**
 * Alíquotas de PIS/COFINS do item: as do emissor quando o CST tributa; `null` quando não tributa. Pela regra de 2027
 * vão a zero ("Reforma 2027").
 */
export function demoPisCofinsRates(
  issuerUuid: string | null | undefined,
  values: Partial<Record<TaxField, TaxValue>>,
  year: RulesYear = 2026
): NfeItemPisCofinsRates {
  const issuerRates = issuerUuid ? ISSUER_PIS_COFINS[issuerUuid] : undefined;
  const taxes = (cst: TaxValue | undefined, rate: number | undefined) =>
    PIS_RATE[String(cst ?? '')] !== undefined || COFINS_RATE[String(cst ?? '')] !== undefined
      ? (rate ?? null)
      : null;
  if (year === 2027)
    return { pis: taxes(values.pis_cst, 0), cofins: taxes(values.cofins_cst, 0), origin: 'reform_2027' };
  return {
    pis: taxes(values.pis_cst, issuerRates?.pis),
    cofins: taxes(values.cofins_cst, issuerRates?.cofins),
    origin: 'issuer',
  };
}

/** IBS/CBS do item pela Operação (demonstração do motor): fonte, CST, classe e os três grupos. */
export function demoIbsCbsOf(
  op: { uuid: string; intent_group: string } | null,
  total: number,
  regime: TaxRegime | null,
  year: RulesYear = 2026,
  /** A regra veio da condição do emissor perante o IBS/CBS (na demonstração, o emissor de Goiás). */
  byIssuerCondition = false
): NfeItemIbsCbs | null {
  if (!op) return null;
  const rates = IBS_CBS_RATES[year];
  const mandatory = regime !== 'simples';
  // Remessa para armazém geral ou parceria: imposto suspenso (CST 550), sem valor a recolher.
  const suspended = op.intent_group === 'armazem' || op.intent_group === 'parceria';
  const source = OPERATION_RULE_OPS.has(op.uuid)
    ? 'operation_rule'
    : byIssuerCondition && !suspended
      ? 'issuer_condition'
      : op.intent_group === 'vender' || suspended
        ? 'cfop_rule'
        : 'tenant_default';
  const level = source === 'operation_rule' ? 2 : source === 'cfop_rule' ? 3 : 4;
  const group = (rate: number) => ({
    effective_rate: suspended ? 0 : rate,
    value: suspended ? 0 : round2((total * rate) / 100),
  });
  return {
    status: 'calculated',
    mandatory,
    cst: suspended ? '550' : '000',
    classification: suspended ? '550001' : '000001',
    level,
    source,
    rule_origin: source === 'operation_rule' ? 'company' : 'gb',
    rates_year: year,
    base: round2(total),
    cbs: group(rates.cbs),
    ibs_state: group(rates.ibs_state),
    ibs_municipal: group(rates.ibs_municipal),
  };
}

/** Pendências do motor no item (só aviso), com a frase da API em português. */
export function demoTaxPendencies(input: {
  issuerUuid: string | null | undefined;
  recipientUuid: string | null | undefined;
  productUuid: string;
  intentGroup: string | null;
  rates: NfeItemPisCofinsRates;
  values: Partial<Record<TaxField, TaxValue>>;
}): NfeTaxPendency[] {
  const out: { code: string; context: Record<string, unknown> }[] = [];
  const taxedPisCofins =
    PIS_RATE[String(input.values.pis_cst ?? '')] !== undefined ||
    COFINS_RATE[String(input.values.cofins_cst ?? '')] !== undefined;
  if (taxedPisCofins && (input.rates.pis === null || input.rates.cofins === null))
    out.push({ code: ISSUER_PIS_COFINS_RATE_MISSING, context: {} });
  if (input.issuerUuid === DEMO_NFE_ISSUER.GO) out.push({ code: 'ibs_cbs.rates_year_fallback', context: { year: 2026 } });
  if (input.recipientUuid === DEMO_NFE_RECIPIENT.cerealista)
    out.push({ code: 'ibs_cbs.recipient_classification_missing', context: {} });
  if (input.productUuid === MILHO) out.push({ code: 'ibs_cbs.not_calculated', context: { groups: ['presumed_credit'] } });
  if (input.intentGroup === 'armazem' || input.intentGroup === 'parceria')
    out.push({ code: 'ibs_cbs.regular_default_invalid', context: { shortcut: 'ibs-cbs-defaults' } });
  return out.map((p) => ({ ...p, message: taxEngineWarningText(p, PT) ?? p.code }));
}

function amountsOf(
  total: number,
  values: Partial<Record<OverridableField, TaxValue>>,
  rates?: NfeItemPisCofinsRates
) {
  const cst = values.icms_cst ? String(values.icms_cst) : null;
  const rate = Number(String(values.icms_rate ?? '').replace(',', '.')) || 0;
  const percent = (field: OverridableField) =>
    Math.min(100, Math.max(0, Number(String(values[field] ?? '').replace(',', '.')) || 0));
  // 29/12/2026: a redução diminui a base; no CST 51 com diferimento parcial, só a parte não diferida é devida.
  const partialDeferral = cst === '51' && percent('icms_deferral') > 0 && percent('icms_deferral') < 100;
  const taxed = !!cst && (ICMS_TAXED_CST.includes(cst) || partialDeferral) && rate > 0;
  const base = round2(total * (1 - percent('icms_reduction') / 100));
  const due = partialDeferral ? 1 - percent('icms_deferral') / 100 : 1;
  // 22/12/2026: com as alíquotas do item (do emissor), elas valem; sem elas, a tabela de antes.
  const pis = rates ? (rates.pis ?? 0) : (PIS_RATE[String(values.pis_cst ?? '')] ?? 0);
  const cofins = rates ? (rates.cofins ?? 0) : (COFINS_RATE[String(values.cofins_cst ?? '')] ?? 0);
  return {
    icms_base: taxed ? base : 0,
    icms: taxed ? round2(((base * rate) / 100) * due) : 0,
    pis: round2((total * pis) / 100),
    cofins: round2((total * cofins) / 100),
  };
}

/**
 * Rateio da receita com a categoria que a PESSOA escolheu (C-18): o rateio padrão da categoria na fazenda do emissor
 * ou, sem ele, o centro padrão da fazenda. Sem categoria (`null`), uma linha com o centro padrão e a categoria vazia.
 * Usado pela semente (notas em que quem digitou já escolheu) e pelos testes.
 */
export function demoIncomeApportionment(
  farmUuid: string | null,
  total: number,
  categoryUuid: string | null
): NfeApportionmentRow[] {
  const category = categoryUuid ? demoApportionmentCategory(categoryUuid) : null;
  const farmCenter = farmUuid ? demoManagementFarmDefaultCenter(farmUuid) : null;
  const shares =
    category && farmUuid
      ? demoCategoryDefaultShares(category.uuid, farmUuid).filter((s) => Number(s.percent) > 0)
      : [];
  const lines = shares.length
    ? spreadByPercent(
        shares.map((share) => ({
          category,
          cost_center: share.cost_center,
          value: 0,
          percent: round2(share.percent),
          origin: 'category' as const,
        })),
        total
      )
    : spreadByPercent(
        [
          {
            category,
            cost_center: farmCenter ? { uuid: farmCenter.uuid, name: farmCenter.name } : null,
            value: 0,
            percent: 100,
            origin: category ? ('category' as const) : null,
          },
        ],
        total
      );
  return lines.map((line) => ({
    category: line.category ? { uuid: line.category.uuid, name: line.category.name } : null,
    center: line.cost_center ? { uuid: line.cost_center.uuid, name: line.cost_center.name } : null,
    value: line.value,
    percent: line.percent,
    origin: line.origin,
  }));
}

/** Resolve o rascunho: emissor, cenário pelo destino, CFOP e tributação de cada item com a origem, mensagens. */
export function resolveNfeDraft(
  draft: NfeDraft,
  on: string = todayYmd(),
  current?: Pick<StoredNfe, 'number' | 'series' | 'complement'> | null
): NfeResolved {
  const year = rulesYearOf(draft);
  const complement = current?.complement ?? null;
  const issuer = demoNfeIssuer(draft.issuer_uuid ?? demoDefaultNfeIssuerUuid());
  const defaultUuid = demoDefaultNfeIssuerUuid();
  const op = demoNfeOperation(draft.operation_uuid);
  const recipient = RECIPIENTS.find((r) => r.uuid === draft.recipient_uuid) ?? null;
  const scope =
    issuer && recipient
      ? destinationScope(issuer.uf, recipient.foreign ? 'EX' : recipient.uf)
      : null;
  const direction = op?.direction ?? 'saida';
  const operationCfop = op && scope ? cfopForDestination(op.cfop, direction, scope) : null;
  const regime = issuer?.regime ?? 'normal';
  const products = demoFiscalProducts();
  const accepted = op?.operation_type?.accepted_product_types ?? [];

  const base = draft.items.flatMap((item, index) => {
    const product = products.find((p) => p.uuid === item.product_uuid);
    if (!product) return [];
    const quantity = Number(item.quantity) || 0;
    const unitPrice = Number(item.unit_price) || 0;
    // Na complementar, o valor da linha é o que ela acrescenta (preço: a diferença; imposto: zero em mercadoria).
    const added = complement?.lines.find((line) => line.item_uuid === item.key) ?? null;
    const total = added ? added.value : round2(quantity * unitPrice);
    // 29/12/2026 (front oficial; substitui a decisão de 07/12/2026): a exceção fiscal não entra mais na nota. A regra
    // da Operação para a UF do emissor vence o produto, que vence o grupo do produto.
    const taxValuesOf = (fiscal: typeof product.fiscal) => ({
      icms_cst: fiscal.icms_cst,
      icms_csosn: fiscal.icms_csosn,
      icms_rate: fiscal.icms_rate,
      pis_cst: fiscal.pis_cst,
      cofins_cst: fiscal.cofins_cst,
      ipi_cst: fiscal.ipi_cst,
    });
    const resolvedTaxes = resolveTaxation({
      regime,
      issuer_uf: issuer?.uf ?? null,
      rules: op?.rules ?? [],
      // O que o produto guarda de próprio; o que ele não guarda vem do grupo (D-51), com a origem "Do grupo".
      product: taxValuesOf(product.own_fiscal ?? product.fiscal),
      group: product.own_fiscal ? taxValuesOf(product.fiscal) : null,
    });
    const overrides: FiscalOverrides = item.overrides ?? {};
    const taxes: NfeResolvedValue[] = resolvedTaxes.map((tax) => {
      const effective = effectiveFiscalValue(tax.field, tax.value, overrides);
      // 22/12/2026: na NF-e de devolução, o que vem da Operação vem da Operação de devolução.
      const base = tax.origin;
      const origin: NfeResolvedValue['resolved_origin'] =
        op?.intent_group === 'devolucoes' && base === 'operation' ? 'return_operation' : base;
      return {
        field: tax.field,
        value: effective.value,
        resolved: tax.value,
        origin: effective.changed ? 'changed' : origin,
        resolved_origin: origin,
        uf: tax.uf,
        changed_by: effective.override?.by ?? null,
        override: effective.override,
      };
    });
    // 29/12/2026: redução, diferimento, desoneração e FCP vêm do produto (na demonstração, vazios) e aparecem só nos
    // CST que os aceitam, para poderem ser ajustados no item.
    const effectiveOf = (field: TaxField) => taxes.find((t) => t.field === field)?.value;
    for (const field of ICMS_ADJUST_FIELDS) {
      if (!icmsAdjustApplies(field, effectiveOf('icms_cst'), effectiveOf('icms_csosn'))) continue;
      const effective = effectiveFiscalValue(field, null, overrides);
      taxes.push({
        field,
        value: effective.value,
        resolved: null,
        origin: effective.changed ? 'changed' : 'product',
        resolved_origin: 'product',
        uf: null,
        changed_by: effective.override?.by ?? null,
        override: effective.override,
      });
    }
    const cfopEffective = effectiveFiscalValue('cfop', operationCfop, overrides);
    const cfop: NfeResolvedValue = {
      field: 'cfop',
      value: cfopEffective.value,
      resolved: operationCfop,
      origin: cfopEffective.changed ? 'changed' : 'operation',
      resolved_origin: 'operation',
      uf: null,
      changed_by: cfopEffective.override?.by ?? null,
      override: cfopEffective.override,
    };
    const values = Object.fromEntries(taxes.map((t) => [t.field, t.value])) as Partial<
      Record<TaxField, TaxValue>
    >;
    const completeness = productFiscalCompleteness(product.fiscal, ENTRIES, on);
    const pisCofinsRates = demoPisCofinsRates(issuer?.uuid, values, year);
    const amounts = amountsOf(total, values, pisCofinsRates);
    if (added) {
      amounts.icms_base = added.icms_base ?? 0;
      amounts.icms = added.icms_amount ?? 0;
    }
    return [
      {
        product,
        item,
        resolved: {
          key: item.key,
          position: index + 1,
          product_uuid: product.uuid,
          product_code: product.code,
          product_name: product.name,
          product_type: product.product_type,
          quantity,
          unit_price: unitPrice,
          total,
          accepted: !op || (!!product.product_type && accepted.includes(product.product_type)),
          issues_invoice: product.issues_invoice,
          fiscal: {
            ncm: product.fiscal.ncm,
            origin: product.fiscal.origin,
            tax_unit: product.fiscal.tax_unit,
          },
          fiscal_missing_fields: completeness.missing,
          cfop,
          taxes,
          tax_missing_fields: issuer ? missingTaxFields(regime, values) : [],
          messages: [] as string[],
          message_length: 0,
          message_over_limit: false as boolean,
          amounts,
          pis_cofins_rates: pisCofinsRates,
          ibs_cbs: demoIbsCbsOf(
            op,
            total,
            issuer?.regime ?? null,
            year,
            issuer?.uuid === DEMO_NFE_ISSUER.GO
          ),
          pendencies: op
            ? demoTaxPendencies({
                issuerUuid: issuer?.uuid,
                recipientUuid: draft.recipient_uuid,
                productUuid: product.uuid,
                intentGroup: op.intent_group,
                rates: pisCofinsRates,
                values,
              })
            : [],
        } satisfies NfeResolvedItem,
      },
    ];
  });

  // Mensagens por item (ESP-09): as da Operação, da UF do emissor, do destino e do produto, na data da emissão.
  if (op && issuer && scope) {
    const noteValues: NoteMessageValues = {
      emissor: issuer.name,
      uf_emissor: issuer.uf ?? '',
      destinatario: recipient?.name ?? '',
      uf_destino: recipient?.uf ?? '',
      fazenda: issuer.farm_uuid ? (FARM_NAMES[issuer.farm_uuid] ?? issuer.name) : issuer.name,
    };
    const assembled = assembleItemMessages(
      demoNoteMessageRules(),
      {
        operation_uuid: op.uuid,
        issuer_uf: issuer.uf,
        issuer_uuid: issuer.uuid,
        farm_uuid: issuer.farm_uuid,
        scope,
        on,
      },
      base.map(({ product, resolved }) => ({
        key: resolved.key,
        product_uuid: product.uuid,
        values: {
          produto: product.name,
          ncm: product.fiscal.ncm ?? '',
          quantidade: quantityText(resolved.quantity),
          unidade: product.fiscal.tax_unit ?? 'UN',
        },
      })),
      noteValues
    );
    for (const entry of base) {
      const found = assembled.find((a) => a.key === entry.resolved.key);
      entry.resolved.messages = found?.texts ?? [];
      entry.resolved.message_length = found?.length ?? 0;
      entry.resolved.message_over_limit = found?.over_limit ?? false;
    }
  }

  const items = base.map((b) => b.resolved);
  const sum = (pick: (i: NfeResolvedItem) => number) =>
    round2(items.reduce((acc, i) => acc + pick(i), 0));
  const productsTotal = sum((i) => i.total);
  const ipi = round2((complement?.lines ?? []).reduce((acc, line) => acc + (line.ipi_amount ?? 0), 0));
  const ibs = sum((i) => (i.ibs_cbs?.ibs_state?.value ?? 0) + (i.ibs_cbs?.ibs_municipal?.value ?? 0));
  const cbs = sum((i) => i.ibs_cbs?.cbs?.value ?? 0);
  const invoiceTotal = round2(productsTotal + ipi);
  const totals: NfeTotals = {
    products: productsTotal,
    icms_base: sum((i) => i.amounts.icms_base),
    icms: sum((i) => i.amounts.icms),
    pis: sum((i) => i.amounts.pis),
    cofins: sum((i) => i.amounts.cofins),
    ipi,
    ibs,
    cbs,
    total: invoiceTotal,
    // 29/12/2026 (front oficial): em 2026 o IBS e a CBS só informam; pela regra de 2027 somam no que o cliente paga.
    payable: year === 2027 ? round2(invoiceTotal + ibs + cbs) : invoiceTotal,
  };
  const receivable = receivableTotal(totals);

  // A complementar só de imposto não gera financeiro; nos outros modos vale a Operação da nota de origem.
  const operationGenerates =
    complement?.mode === 'tax' ? false : (op?.operation_type?.generates_financial ?? false);
  const effect = financialEffect(
    operationGenerates,
    draft.financial?.override ?? null,
    !!draft.source?.financial_locked
  );
  const installments = effect.generates
    ? (draft.financial?.installments ?? defaultInstallments(receivable, addDaysYmd(on, 30)))
    : [];
  // Decisão do dono, 07/12/2026 (substitui a presunção 12 de 04/12/2026): o rateio nasce com a categoria financeira
  // da Operação (ex.: "Venda de soja" → "Venda de grãos"), com a origem "Da Operação"; a Operação sem categoria deixa
  // a linha sem ela, e isso é aviso na conferência, não impede a emissão.
  const apportionment = effect.generates
    ? (draft.financial?.apportionment ??
      demoIncomeApportionment(issuer?.farm_uuid ?? null, receivable, op?.financial_category_uuid ?? null).map(
        (row) => (row.category ? { ...row, origin: 'operation' as const } : row)
      ))
    : [];

  const series = issuer?.default_series ?? null;
  const finality = complement ? '2' : (op?.finality ?? null);
  const noteKind = noteTypeKind(finality);
  const resolved: NfeResolved = {
    complement,
    links: {
      ref_nfe: draft.ref_nfe ?? null,
      order_number: draft.order_number ?? null,
      vehicle_plate: draft.vehicle_plate ?? null,
      note_type_required: noteKind !== null,
      note_type: draft.note_type ?? null,
      payment_type: draft.payment_type,
      type_guide: draft.type_guide ?? null,
      uf_guide: draft.uf_guide ?? null,
      number_guide: draft.number_guide ?? null,
    },
    issuer: issuer
      ? {
          uuid: issuer.uuid,
          name: issuer.name,
          legal_name: issuer.legal_name,
          document: issuer.document,
          uf: issuer.uf,
          city: issuer.city,
          regime: issuer.regime,
          environment: issuer.environment,
          certificate_valid_until: issuer.certificate_valid_until,
          state_registration: issuer.state_registration,
          series: current?.series ?? series?.number ?? null,
          next_number: current?.number ?? (series ? series.last_number + 1 : null),
          icms_relief: issuer.icms_relief,
          farm_uuid: issuer.farm_uuid,
          is_default: issuer.uuid === defaultUuid,
        }
      : null,
    operation: op
      ? {
          uuid: op.uuid,
          name: op.name,
          is_enabled: op.is_enabled,
          finality,
          unsupported: op.unsupported,
          // A complementar referencia a nota de origem: os vínculos da Operação já estão nela.
          requires: complement ? { invoice: false, order: false, vehicle: false } : operationRequires(op),
          note_type: noteKind ? OPERATION_NOTE_TYPE[noteKind] : null,
          generates_financial: operationGenerates,
          moves_stock: op.operation_type?.moves_stock ?? false,
          stock_with_third_party: op.operation_type?.stock_with_third_party ?? false,
          cfop: { ...op.cfop },
          intent_group: op.intent_group,
        }
      : null,
    recipient: recipient ? publicRecipient(recipient) : null,
    scope,
    operation_cfop: operationCfop,
    items,
    totals,
    financial: {
      ...effect,
      operation_generates: operationGenerates,
      installments,
      apportionment,
      apportionment_problem: null,
    },
    on,
  };
  resolved.financial.apportionment_problem =
    nfeCheck(resolved, CHECK_LABELS)
      .find((i) => i.code === 'apportionment')
      ?.params.problem?.toString() ?? null;
  return resolved;
}

function publicRecipient(r: (typeof RECIPIENTS)[number]): NfeRecipientOption {
  const { sefaz_unknown_ie: _ignored, ...rest } = r;
  return { ...rest };
}

// ---- rascunho: leitura do corpo -------------------------------------------------------------------------------------

const FREIGHTS: NfeFreight[] = ['none', 'issuer', 'recipient', 'third_party'];

function readOverride(raw: any): FinancialOverride | null {
  if (!raw || typeof raw.value !== 'boolean') return null;
  return {
    value: raw.value,
    reason: String(raw.reason ?? ''),
    by: raw.by ? { name: String(raw.by.name ?? ''), at: String(raw.by.at ?? '') } : null,
  };
}

function readOverrides(raw: any): FiscalOverrides {
  const out: FiscalOverrides = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const field of OVERRIDABLE_FIELDS) {
    const entry = raw[field];
    if (!entry) continue;
    out[field] = {
      value: entry.value ?? null,
      reason: String(entry.reason ?? ''),
      by: entry.by ? { name: String(entry.by.name ?? ''), at: String(entry.by.at ?? '') } : null,
    };
  }
  return out;
}

const SOURCE_KINDS: NfeSourceKind[] = ['sale', 'movement_sale', 'stock_writeoff', 'module_weighing'];

const readText = (value: unknown): string | null => String(value ?? '').trim() || null;
const readNumber = (value: unknown): number | null =>
  value === null || value === undefined || value === '' || !Number.isFinite(Number(value))
    ? null
    : Number(value);

function readSource(raw: any): NfeSourceRef | null {
  if (!raw?.uuid || !SOURCE_KINDS.includes(raw.kind)) return null;
  return {
    kind: raw.kind,
    uuid: String(raw.uuid),
    code: readText(raw.code),
    financial_locked: !!raw.financial_locked,
  };
}

function readDraft(raw: any): NfeDraft {
  const body = raw ?? {};
  const items: NfeDraftItem[] = Array.isArray(body.items)
    ? body.items.map((item: any) => ({
        key: String(item?.key ?? '') || nextKey(),
        product_uuid: String(item?.product_uuid ?? ''),
        quantity: Number(item?.quantity) || 0,
        unit_price: Number(item?.unit_price) || 0,
        overrides: readOverrides(item?.overrides),
      }))
    : [];
  const financial = body.financial ?? {};
  return {
    // Ausente no corpo = nota gravada antes de 29/12/2026: não vira pendência de forma de pagamento.
    ...('payment_type' in body ? { payment_type: readText(body.payment_type) } : {}),
    vehicle_plate: readText(body.vehicle_plate),
    gross_weight: readNumber(body.gross_weight),
    net_weight: readNumber(body.net_weight),
    type_guide: readText(body.type_guide),
    uf_guide: readText(body.uf_guide),
    number_guide: readText(body.number_guide),
    serie_guide: readText(body.serie_guide),
    gta: readText(body.gta),
    ref_nfe: readText(body.ref_nfe),
    order_number: readText(body.order_number),
    note_type: readText(body.note_type),
    source: readSource(body.source),
    operation_uuid: body.operation_uuid ? String(body.operation_uuid) : null,
    recipient_uuid: body.recipient_uuid ? String(body.recipient_uuid) : null,
    issuer_uuid: body.issuer_uuid ? String(body.issuer_uuid) : null,
    harvest: body.harvest ? String(body.harvest) : null,
    departure_date: body.departure_date ? String(body.departure_date) : null,
    freight: FREIGHTS.includes(body.freight) ? body.freight : 'none',
    items,
    complement: String(body.complement ?? ''),
    financial: {
      override: readOverride(financial.override),
      installments: Array.isArray(financial.installments)
        ? financial.installments.map((i: any) => ({
            due_date: i?.due_date ? String(i.due_date) : null,
            value: Number(i?.value) || 0,
          }))
        : null,
      apportionment: Array.isArray(financial.apportionment)
        ? financial.apportionment.map((row: any) => ({
            category: row?.category?.uuid
              ? { uuid: String(row.category.uuid), name: String(row.category.name ?? '') }
              : null,
            center: row?.center?.uuid
              ? { uuid: String(row.center.uuid), name: String(row.center.name ?? '') }
              : null,
            value: Number(row?.value) || 0,
            percent: Number(row?.percent) || 0,
            origin: row?.origin ?? null,
          }))
        : null,
    },
  };
}

const cloneDraft = (draft: NfeDraft): NfeDraft => JSON.parse(JSON.stringify(draft)) as NfeDraft;

// ---- detalhe e lista -----------------------------------------------------------------------------------------------

const isEditable = (note: StoredNfe) => note.status === 'draft' || note.status === 'rejected';

function resolvedOf(note: StoredNfe): NfeResolved {
  return note.frozen ?? resolveNfeDraft(note.draft, todayYmd(), note);
}

/** Conclui a transmissão simulada quando o tempo passou (ou à força, nos testes). */
function settle(note: StoredNfe, force = false) {
  if (note.status !== 'processing' || note.started_at === null) return;
  const elapsed = Date.now() - note.started_at;
  if (!force && elapsed < SENDING_MS) return;
  if (!force && elapsed < ANSWER_MS) {
    note.transmission = 'waiting';
    return;
  }
  finishTransmission(note);
}

function detailOf(note: StoredNfe): NfeDetail {
  settle(note);
  return {
    uuid: note.uuid,
    status: note.status,
    transmission: note.status === 'processing' ? note.transmission : null,
    number: note.number,
    series: note.series,
    draft: cloneDraft(note.draft),
    resolved: resolvedOf(note),
    authorization: note.authorization ? { ...note.authorization } : null,
    rejection: note.rejection ? { ...note.rejection, params: { ...note.rejection.params } } : null,
    unavailable: note.unavailable ? { ...note.unavailable } : null,
    receivable: note.receivable
      ? { ...note.receivable, installments: note.receivable.installments.map((i) => ({ ...i })) }
      : null,
    events: note.events.map((e) => ({ ...e, sefaz: { ...e.sefaz } })),
    history: note.history.map((h) => ({ ...h, params: { ...h.params } })),
    duplicated_from: note.duplicated_from,
    created_at: note.created_at,
    updated_at: note.updated_at,
    // Onda F8 (ESP-16): a nota autorizada cuja Operação tem devolução oferece "Devolver".
    returnable: noteReturnable(note),
    // 29/12/2026 (front oficial): a nota autorizada que não é complementar oferece "Emitir complementar".
    complementable: note.status === 'authorized' && !note.complement,
  };
}

function rowOf(note: StoredNfe): NfeRow {
  settle(note);
  const resolved = resolvedOf(note);
  return {
    uuid: note.uuid,
    status: note.status,
    number: note.number,
    series: note.series,
    recipient: resolved.recipient?.name ?? null,
    operation: resolved.operation?.name ?? null,
    issuer: resolved.issuer?.name ?? null,
    total: resolved.totals.total,
    date: (note.authorization?.authorized_at ?? note.updated_at).slice(0, 10),
    environment: resolved.issuer?.environment ?? null,
    // A complementar abre na tela dela até ser autorizada; depois, na nota (eventos e cancelamento).
    ...(note.complement && note.status !== 'authorized' && note.status !== 'cancelled'
      ? { return_path:complementaryPath(note.complement.source_uuid, note.uuid) }
      : {}),
  };
}

/** As notas em digitação de cada emissor acompanham a lista (impacto da troca de regime, C-03). */
function syncDraftCounts() {
  for (const issuer of demoNfeIssuers()) {
    const count = notes.filter(
      (n) => n.status === 'draft' && (n.issuer_uuid ?? demoDefaultNfeIssuerUuid()) === issuer.uuid
    ).length;
    demoSetNfeDraftCount(issuer.uuid, count);
  }
  // Impacto de salvar o produto (C-03): notas ainda editáveis que levam o produto.
  const byProduct: Record<string, number> = {};
  for (const note of notes.filter((n) => n.status === 'draft' || n.status === 'rejected')) {
    for (const uuid of new Set(note.draft.items.map((i) => i.product_uuid)))
      byProduct[uuid] = (byProduct[uuid] ?? 0) + 1;
  }
  demoSetProductDraftInvoices(byProduct);
}

// ---- transmissão ---------------------------------------------------------------------------------------------------

function finishTransmission(note: StoredNfe) {
  const at = new Date().toISOString();
  const resolved = resolveNfeDraft(note.draft, todayYmd(), note);
  const issuer = demoNfeIssuer(note.issuer_uuid);
  note.transmission = null;
  note.started_at = null;
  note.updated_at = at;
  const recipient = RECIPIENTS.find((r) => r.uuid === note.draft.recipient_uuid);

  if (issuer && unavailableOnce.has(issuer.uuid)) {
    unavailableOnce.delete(issuer.uuid);
    note.status = 'draft';
    note.unavailable = { at, ...SEFAZ.unavailable };
    addHistory(note, 'unavailable', 'SEFAZ', {}, null, at);
    syncDraftCounts();
    return;
  }

  const registeredIe = issuer ? SEFAZ_ISSUER_IE[digitsOf(issuer.document)] : undefined;
  if (issuer && registeredIe && digitsOf(issuer.state_registration) !== registeredIe) {
    note.status = 'rejected';
    note.unavailable = null;
    note.rejection = {
      ...SEFAZ.unknownIssuerIe,
      reason: 'issuer_ie',
      params: { value: issuer.state_registration ?? '', issuer: issuer.name },
      target: null,
      at,
    };
    addHistory(note, 'rejected', 'SEFAZ', { code: SEFAZ.unknownIssuerIe.code }, null, at);
    syncDraftCounts();
    return;
  }

  if (recipient?.sefaz_unknown_ie) {
    note.status = 'rejected';
    note.unavailable = null;
    note.rejection = {
      ...SEFAZ.unknownIe,
      reason: 'recipient_ie',
      params: { value: recipient.state_registration ?? '', recipient: recipient.name },
      target: { kind: 'field', field: 'state_registration' },
      at,
    };
    addHistory(note, 'rejected', 'SEFAZ', { code: SEFAZ.unknownIe.code }, null, at);
    syncDraftCounts();
    return;
  }

  // Autorizada: número e chave ficam; a nota resolvida é congelada; o título nasce se a nota gera financeiro.
  const series = note.series ?? issuer?.default_series?.number ?? 1;
  const number = note.number ?? 0;
  const wasDraft = note.from_status === 'draft';
  note.status = 'authorized';
  note.unavailable = null;
  note.rejection = null;
  note.frozen = resolved;
  note.authorization = {
    number,
    series,
    access_key: issuer ? accessKeyFor(issuer, series, number, at) : '',
    protocol: protocolFor(issuer?.uf ?? null, at),
    authorized_at: at,
    environment: issuer?.environment ?? 'producao',
  };
  note.receivable = resolved.financial.generates
    ? {
        installments: resolved.financial.installments.map((i) => ({ ...i })),
        total: receivableTotal(resolved.totals),
        cancelled: false,
      }
    : null;
  counter += 1;
  note.events.push({
    uuid: `ev-${counter}`,
    kind: 'authorization',
    at,
    protocol: note.authorization.protocol,
    sefaz: { ...SEFAZ.authorized },
    text: null,
    sequence: null,
    author: 'SEFAZ',
  });
  addHistory(note, 'authorized', 'SEFAZ', { number: String(number) }, null, at);
  if (issuer && issuer.environment === 'homologacao')
    demoMarkNfeTestInvoice(issuer.uuid, number, at);
  if (wasDraft && note.draft.operation_uuid) demoAddOperationDrafts(note.draft.operation_uuid, -1);
  if (note.draft.source?.kind === 'sale')
    linkDemoSaleNfe(note.draft.source.uuid, { uuid: note.uuid, numero_nfe: String(number) });
  syncDraftCounts();
}

/** Conclui todas as transmissões em andamento (testes). */
export function finishNfeDemoTransmissions(): void {
  notes.forEach((note) => settle(note, true));
}

// ---- histórico da gravação ---------------------------------------------------------------------------------------

const readable = (value: TaxValue | undefined) =>
  value === null || value === undefined || value === '' ? '—' : String(value);

function recordDraftChanges(
  note: StoredNfe,
  before: NfeDraft,
  after: NfeDraft,
  author: string,
  quiet = false
) {
  let recorded = false;
  if (
    before.operation_uuid !== after.operation_uuid &&
    before.operation_uuid &&
    after.operation_uuid
  ) {
    addHistory(note, 'operation_changed', author, {
      operation: demoNfeOperation(after.operation_uuid)?.name ?? '',
    });
    demoAddOperationDrafts(before.operation_uuid, -1);
    demoAddOperationDrafts(after.operation_uuid, 1);
    recorded = true;
  }
  const resolvedAfter = resolveNfeDraft(after, todayYmd(), note);
  after.items.forEach((item, index) => {
    const previous = before.items.find((p) => p.key === item.key);
    for (const field of OVERRIDABLE_FIELDS) {
      const was = previous?.overrides?.[field];
      const now = item.overrides?.[field];
      const resolvedItem = resolvedAfter.items.find((i) => i.key === item.key);
      const resolvedValue =
        field === 'cfop'
          ? resolvedItem?.cfop.resolved
          : resolvedItem?.taxes.find((t) => t.field === field)?.resolved;
      if (now && (!was || String(was.value) !== String(now.value))) {
        addHistory(
          note,
          'value_changed',
          author,
          {
            position: String(index + 1),
            field,
            before: readable(was?.value ?? resolvedValue),
            after: readable(now.value),
          },
          now.reason || null
        );
        recorded = true;
      } else if (was && !now) {
        addHistory(note, 'value_restored', author, {
          position: String(index + 1),
          field,
          after: readable(resolvedValue),
        });
        recorded = true;
      }
    }
  });
  const fo = before.financial.override;
  const fn = after.financial.override;
  if ((fo?.value ?? null) !== (fn?.value ?? null)) {
    const op = demoNfeOperation(after.operation_uuid);
    const value = fn ? fn.value : (op?.operation_type?.generates_financial ?? false);
    addHistory(
      note,
      'financial_changed',
      author,
      { after: value ? 'yes' : 'no' },
      fn?.reason || null
    );
    recorded = true;
  }
  if (!recorded && !quiet) addHistory(note, 'saved', author);
}

// ---- recusas -------------------------------------------------------------------------------------------------------

const MISSING = { status: 404, body: null, asError: true, message: PT.errors.notFound };
const refuse = (message: string, errors: Record<string, string[]> | null = null) => ({
  status: 422,
  body: null,
  asError: true,
  message,
  errors,
});
const notEditable = () => refuse(PT.errors.notEditable);

const parseBody = (body: unknown): Record<string, any> => {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return (body as Record<string, any>) ?? {};
};

const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

function eventTextProblem(text: string, max: number): string | null {
  const length = text.trim().length;
  if (length < NFE_EVENT_MOTIVO_MIN)
    return PT.events.errors.reasonMin.replace('{min}', String(NFE_EVENT_MOTIVO_MIN));
  if (length > max) return PT.events.errors.reasonMax.replace('{max}', String(max));
  return null;
}

// ---- números usados (inutilização) ---------------------------------------------------------------------------------

function usedNumbers(): Record<string, Record<number, UsedNumber[]>> {
  const out: Record<string, Record<number, UsedNumber[]>> = {};
  const push = (issuer: string, series: number, used: UsedNumber) => {
    out[issuer] ??= {};
    out[issuer][series] ??= [];
    if (!out[issuer][series].some((u) => u.number === used.number)) out[issuer][series].push(used);
  };
  for (const note of notes) {
    if (note.number === null || note.series === null || !note.issuer_uuid) continue;
    const status =
      note.status === 'authorized'
        ? 'authorized'
        : note.status === 'cancelled'
          ? 'cancelled'
          : ('rejected' as UsedNumber['status']);
    push(note.issuer_uuid, note.series, { number: note.number, status });
  }
  for (const range of voids) {
    for (let n = range.start; n <= range.end; n += 1)
      push(range.issuer_uuid, range.series, { number: n, status: 'voided' });
  }
  for (const issuer of Object.values(out))
    for (const list of Object.values(issuer)) list.sort((a, b) => a.number - b.number);
  return out;
}

function issuerOption(issuer: DemoNfeIssuer): NfeIssuerOption {
  return {
    uuid: issuer.uuid,
    name: issuer.name,
    legal_name: issuer.legal_name,
    document: issuer.document,
    uf: issuer.uf,
    city: issuer.city,
    regime: issuer.regime,
    environment: issuer.environment,
    state_registration: issuer.state_registration,
    series: issuer.series.map((s) => ({
      number: s.number,
      last_number: s.last_number,
      is_default: s.is_default,
      is_active: s.is_active,
    })),
    farm_uuid: issuer.farm_uuid,
  };
}

// ---- opções ------------------------------------------------------------------------------------------------------

/**
 * A Operação é de serviço ou de frete (características do Tipo)? Fica fora da NF-e de saída, como o recorte
 * `document=nfe_out` do oficial (22/12/2026: a prestação de serviço do orçamento, 902, não aparece na NF-e).
 * @param {string|null|undefined} typeUuid - uuid do Tipo de operação.
 * @return {boolean} `true` quando o Tipo tem a característica Serviço ou Frete.
 */
function isServiceOrFreightType(typeUuid: string | null | undefined): boolean {
  const characteristics = (demoOperationTypeByUuid(typeUuid ?? '')?.characteristics ?? {}) as Partial<
    Record<'is_service' | 'is_freight', boolean>
  >;
  return !!characteristics.is_service || !!characteristics.is_freight;
}

function options(): NfeOptions {
  const operations: NfeOperationOption[] = demoNfeOperations()
    .filter((op) => op.is_enabled && op.direction === 'saida' && op.intent_group !== 'devolucoes')
    .filter((op) => !isServiceOrFreightType(op.operation_type?.uuid))
    .map((op) => ({
      uuid: op.uuid,
      name: op.name,
      intent_group: op.intent_group,
      usage: op.usage,
      example: op.example,
      generates_financial: op.operation_type?.generates_financial ?? false,
      moves_stock: op.operation_type?.moves_stock ?? false,
      unsupported: op.unsupported,
      accepted_product_types: op.operation_type?.accepted_product_types ?? [],
      cfop: { ...op.cfop },
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const products: NfeProductOption[] = demoFiscalProducts().map((p) => ({
    uuid: p.uuid,
    code: p.code,
    name: p.name,
    product_type: p.product_type,
    issues_invoice: p.issues_invoice,
    unit: p.fiscal.tax_unit,
    price: REFERENCE_PRICE[p.uuid] ?? null,
  }));
  return {
    operations,
    recipients: RECIPIENTS.map(publicRecipient).sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR')
    ),
    products,
    issuers: demoNfeIssuers().map(issuerOption),
    harvests: [...HARVESTS],
    default_issuer_uuid: demoDefaultNfeIssuerUuid(),
  };
}

// ---- semente -------------------------------------------------------------------------------------------------------

const opUuid = (n: number) => `demo-op-${String(n).padStart(3, '0')}`;
const item = (
  product: string,
  quantity: number,
  unitPrice: number,
  overrides: FiscalOverrides = {}
): NfeDraftItem => ({
  key: nextKey(),
  product_uuid: product,
  quantity,
  unit_price: unitPrice,
  overrides,
});

/** Categoria de receita que quem digitou as notas da semente escolheu (presunção 12: a pessoa escolhe na venda). */
const SEED_INCOME_CATEGORY = 'demo-fc-011';

function draftOf(
  input: Partial<NfeDraft> & Pick<NfeDraft, 'operation_uuid' | 'recipient_uuid' | 'items'>
): NfeDraft {
  const issuer = demoNfeIssuer(input.issuer_uuid ?? demoDefaultNfeIssuerUuid());
  const total = round2(
    input.items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0)
  );
  return {
    issuer_uuid: null,
    harvest: 'Safra 2025/2026',
    departure_date: null,
    // Boleto na venda; a remessa sem financeiro vai como "Sem pagamento".
    payment_type: demoNfeOperation(input.operation_uuid)?.operation_type?.generates_financial ? '15' : '90',
    freight: 'recipient',
    // 07/12/2026: toda nota da semente leva um complemento, para a aba Mensagens nunca abrir vazia.
    complement: 'Peso conferido na balança da fazenda. Carga acompanhada do romaneio.',
    financial: {
      override: null,
      installments: null,
      apportionment: demoIncomeApportionment(issuer?.farm_uuid ?? null, total, SEED_INCOME_CATEGORY),
    },
    ...input,
  };
}

function stored(
  input: Partial<StoredNfe> & Pick<StoredNfe, 'status' | 'draft'>,
  at: string
): StoredNfe {
  return {
    uuid: nextUuid(),
    transmission: null,
    started_at: null,
    number: null,
    series: null,
    issuer_uuid: input.draft.issuer_uuid ?? DEMO_NFE_ISSUER.TO,
    frozen: null,
    authorization: null,
    rejection: null,
    unavailable: null,
    receivable: null,
    events: [],
    history: [],
    duplicated_from: null,
    created_at: at,
    updated_at: at,
    ...input,
  };
}

/** Autoriza uma nota da semente na data dada (congela a nota resolvida naquele dia). */
function authorizeSeed(note: StoredNfe, number: number, at: string) {
  const issuer = demoNfeIssuer(note.issuer_uuid) as DemoNfeIssuer;
  const resolved = resolveNfeDraft(note.draft, at.slice(0, 10), { number, series: 1 });
  note.number = number;
  note.series = 1;
  note.status = 'authorized';
  note.frozen = resolved;
  note.authorization = {
    number,
    series: 1,
    access_key: accessKeyFor(issuer, 1, number, at),
    protocol: protocolFor(issuer.uf, at),
    authorized_at: at,
    environment: issuer.environment,
  };
  note.receivable = resolved.financial.generates
    ? {
        installments: resolved.financial.installments.map((i) => ({ ...i })),
        total: receivableTotal(resolved.totals),
        cancelled: false,
      }
    : null;
  counter += 1;
  note.events.push({
    uuid: `ev-${counter}`,
    kind: 'authorization',
    at,
    protocol: note.authorization.protocol,
    sefaz: { ...SEFAZ.authorized },
    text: null,
    sequence: null,
    author: 'SEFAZ',
  });
  addHistory(note, 'created', DEMO_CHANGE_AUTHOR.name, {}, null, at);
  addHistory(note, 'transmitted', DEMO_CHANGE_AUTHOR.name, {}, null, at);
  addHistory(note, 'authorized', 'SEFAZ', { number: String(number) }, null, at);
  note.updated_at = at;
}

function seed() {
  if (seeded) return;
  seeded = true;
  const by = (at: string) => ({ name: DEMO_CHANGE_AUTHOR.name, at });

  // Em digitação.
  const d1 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(17),
        recipient_uuid: DEMO_NFE_RECIPIENT.valeVerde,
        items: [item(SOJA, 30000, 2.2)],
      }),
    },
    '2026-12-01T13:20:00.000Z'
  );
  addHistory(d1, 'created', DEMO_CHANGE_AUTHOR.name, {}, null, d1.created_at);
  const d2 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(17),
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [item(SOJA, 20000, 2.15)],
      }),
    },
    '2026-12-02T10:05:00.000Z'
  );
  addHistory(d2, 'created', 'Caio Nunes', {}, null, d2.created_at);
  // Os três erros plantados (H-05): milho sem NCM, inscrição inválida e CFOP de dentro do estado para outro estado.
  const plantedAt = '2026-12-02T16:40:00.000Z';
  const d3 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(15),
        recipient_uuid: DEMO_NFE_RECIPIENT.serraAzul,
        items: [
          item(MILHO, 45000, 1.05, {
            cfop: {
              value: '5101',
              reason: 'Conferido com o comprador por telefone.',
              by: by(plantedAt),
            },
          }),
        ],
      }),
    },
    plantedAt
  );
  addHistory(d3, 'created', 'Caio Nunes', {}, null, plantedAt);
  addHistory(
    d3,
    'value_changed',
    DEMO_CHANGE_AUTHOR.name,
    { position: '1', field: 'cfop', before: '6101', after: '5101' },
    'Conferido com o comprador por telefone.',
    plantedAt
  );
  const d4 = stored(
    {
      status: 'draft',
      issuer_uuid: DEMO_NFE_ISSUER.GO,
      draft: draftOf({
        operation_uuid: opUuid(18),
        recipient_uuid: DEMO_NFE_RECIPIENT.valeVerde,
        issuer_uuid: DEMO_NFE_ISSUER.GO,
        items: [item(SOJA, 15000, 2.25)],
      }),
    },
    '2026-12-02T18:10:00.000Z'
  );
  addHistory(d4, 'created', DEMO_CHANGE_AUTHOR.name, {}, null, d4.created_at);
  // 22/12/2026 (ajustes fiscais de 18 a 21/12, tela 16): nota em digitação com a Operação "Venda de soja", que hoje
  // está inativa. Ela continua no campo Operação (com o selo "Inativa") e a conferência pede para trocar.
  const d5 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(9),
        recipient_uuid: DEMO_NFE_RECIPIENT.planalto,
        items: [item(SOJA, 12000, 2.2)],
      }),
    },
    '2026-11-27T15:30:00.000Z'
  );
  addHistory(d5, 'created', 'Caio Nunes', {}, null, d5.created_at);
  // 29/12/2026 (front oficial): saída em março de 2027 (as regras valem desde 01/03/2027), com IBS e CBS somados no total a receber.
  const d6 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(17),
        recipient_uuid: DEMO_NFE_RECIPIENT.cooperativaEs,
        departure_date: '2027-03-05',
        items: [item(SOJA, 10000, 2.2)],
        financial: { override: null, installments: null, apportionment: null },
      }),
    },
    '2026-11-26T09:10:00.000Z'
  );
  addHistory(d6, 'created', DEMO_CHANGE_AUTHOR.name, {}, null, d6.created_at);

  // Rejeitada (1248): milho sem NCM.
  const rejectedAt = '2026-12-02T11:30:00.000Z';
  const r1 = stored(
    {
      status: 'rejected',
      number: 1248,
      series: 1,
      draft: draftOf({
        operation_uuid: opUuid(15),
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [item(MILHO, 30000, 1.08)],
      }),
    },
    '2026-12-02T11:10:00.000Z'
  );
  r1.rejection = {
    ...SEFAZ.schema,
    reason: 'product_ncm',
    params: { product: 'Milho em grão' },
    target: { kind: 'product', item_key: r1.draft.items[0].key, product_uuid: MILHO },
    at: rejectedAt,
  };
  r1.updated_at = rejectedAt;
  addHistory(r1, 'created', 'Caio Nunes', {}, null, r1.created_at);
  addHistory(r1, 'transmitted', 'Caio Nunes', {}, null, rejectedAt);
  addHistory(r1, 'rejected', 'SEFAZ', { code: SEFAZ.schema.code }, null, rejectedAt);

  // Autorizadas e cancelada.
  const a1 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(17),
        recipient_uuid: DEMO_NFE_RECIPIENT.valeVerde,
        items: [item(SOJA, 30000, 2.18)],
      }),
    },
    '2026-11-28T09:00:00.000Z'
  );
  authorizeSeed(a1, 1247, '2026-11-28T09:12:00.000Z');
  counter += 1;
  a1.events.push({
    uuid: `ev-${counter}`,
    kind: 'correction',
    at: '2026-11-29T08:30:00.000Z',
    protocol: protocolFor('TO', '2026-11-29T08:30:00.000Z'),
    sefaz: { ...SEFAZ.event },
    text: 'A placa do veículo correta é QWE-1A23.',
    sequence: 1,
    author: DEMO_CHANGE_AUTHOR.name,
  });
  addHistory(
    a1,
    'correction',
    DEMO_CHANGE_AUTHOR.name,
    { sequence: '1' },
    null,
    '2026-11-29T08:30:00.000Z'
  );

  const a2 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(19),
        recipient_uuid: DEMO_NFE_RECIPIENT.armazem,
        freight: 'issuer',
        items: [item(SOJA, 60000, 2.1)],
      }),
    },
    '2026-11-25T07:40:00.000Z'
  );
  authorizeSeed(a2, 1246, '2026-11-25T07:52:00.000Z');

  const a3 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(17),
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        items: [item(SOJA, 10000, 2.12)],
      }),
    },
    '2026-11-20T14:00:00.000Z'
  );
  authorizeSeed(a3, 1245, '2026-11-20T14:06:00.000Z');
  a3.status = 'cancelled';
  if (a3.receivable) a3.receivable.cancelled = true;
  counter += 1;
  a3.events.push({
    uuid: `ev-${counter}`,
    kind: 'cancellation',
    at: '2026-11-21T10:15:00.000Z',
    protocol: protocolFor('TO', '2026-11-21T10:15:00.000Z'),
    sefaz: { ...SEFAZ.event },
    text: 'Venda desfeita a pedido do cliente antes do carregamento.',
    sequence: null,
    author: DEMO_CHANGE_AUTHOR.name,
  });
  addHistory(
    a3,
    'cancelled',
    DEMO_CHANGE_AUTHOR.name,
    {},
    'Venda desfeita a pedido do cliente antes do carregamento.',
    '2026-11-21T10:15:00.000Z'
  );
  a3.updated_at = '2026-11-21T10:15:00.000Z';

  // Nota antiga com um CFOP que deixou de valer (ESP-02, aceite 4): continua legível, com a descrição.
  const oldAt = '2025-10-20T15:30:00.000Z';
  const a4 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(17),
        recipient_uuid: DEMO_NFE_RECIPIENT.cerealista,
        harvest: 'Safra 2024/2025',
        items: [
          item(SOJA, 5000, 1.98, {
            cfop: {
              value: '5929',
              reason: 'Venda também registrada no cupom fiscal.',
              by: by(oldAt),
            },
          }),
        ],
      }),
    },
    oldAt
  );
  authorizeSeed(a4, 1236, '2025-10-20T15:41:00.000Z');

  // 29/12/2026: remessa para depósito na cooperativa do ES (a complementar pede "Li e confirmo").
  const a5 = stored(
    {
      status: 'draft',
      draft: draftOf({
        operation_uuid: opUuid(19),
        recipient_uuid: DEMO_NFE_RECIPIENT.cooperativaEs,
        freight: 'issuer',
        items: [item(SOJA, 25000, 2.05)],
      }),
    },
    '2026-11-05T08:20:00.000Z'
  );
  authorizeSeed(a5, 1239, '2026-11-05T08:31:00.000Z');

  notes = [d1, d2, d3, d4, d5, d6, r1, a1, a2, a3, a4, a5];

  // Inutilizada: 1240 a 1241.
  const voidAt = '2026-11-10T09:00:00.000Z';
  voids = [
    {
      uuid: 'void-1',
      issuer_uuid: DEMO_NFE_ISSUER.TO,
      issuer: 'Fazenda Santa Rita',
      series: 1,
      start: 1240,
      end: 1241,
      justification: 'Números pulados por falha no envio do lote.',
      protocol: protocolFor('TO', voidAt),
      at: voidAt,
      author: DEMO_CHANGE_AUTHOR.name,
      sefaz: { ...SEFAZ.voided },
    },
  ];
  syncDraftCounts();
}

/** Volta ao começo (testes). */
export function resetNfeDemo(): void {
  notes = [];
  voids = [];
  counter = 0;
  protocolCounter = 0;
  unavailableOnce = new Set<string>([DEMO_NFE_ISSUER.GO]);
  seeded = false;
}

const find = (uuid: string) => notes.find((n) => n.uuid === uuid);

/** Onda F10 (03/12/2026): uma nota rejeitada agora, para o aviso do sino (ESP-27, aceite 1). */
export interface DemoRejectedNfe {
  uuid: string;
  number: number | null;
  recipient: string | null;
  total: number;
  rejection: NfeRejection;
  /** Quem enviou a nota (o nome do histórico). */
  sent_by: string | null;
}

/** As notas rejeitadas agora (reemitida e autorizada, sai da lista: o aviso some sozinho). */
export function demoRejectedNfes(): DemoRejectedNfe[] {
  seed();
  return notes
    .filter((note) => note.status === 'rejected' && note.rejection)
    .map((note) => {
      const row = rowOf(note);
      const sent = [...note.history].reverse().find((h) => h.kind === 'transmitted');
      return {
        uuid: note.uuid,
        number: note.number,
        recipient: row.recipient,
        total: row.total,
        rejection: { ...(note.rejection as NfeRejection), params: { ...(note.rejection as NfeRejection).params } },
        sent_by: sent?.author ?? null,
      };
    });
}

// ---- onda F8 (03/12/2026; ESP-16): devolução de venda a partir da nota (a devolução mora em `returnsDemo.ts`) ------

type ReturnedByItem = Record<string, { quantity: number; taxes: { icms: number; ipi: number; pis: number; cofins: number } }>;

/** Linhas extras da lista (as devoluções emitidas a partir de nota), vindas de `returnsDemo.ts`. */
let extraRows: () => NfeRow[] = () => [];
/** Quanto já foi devolvido de cada item da nota, vindo de `returnsDemo.ts` (sem importar aquele arquivo daqui). */
let returnedOf: (uuid: string) => ReturnedByItem = () => ({});

export function registerExtraNfeRows(source: () => NfeRow[]): void {
  extraRows = source;
}

export function registerNfeReturned(source: (uuid: string) => ReturnedByItem): void {
  returnedOf = source;
}

/** Tempo e textos da transmissão simulada, para a devolução seguir o mesmo envio da F6. */
export const DEMO_NFE_TRANSMISSION = { sendingMs: SENDING_MS, answerMs: ANSWER_MS, sefaz: SEFAZ } as const;

/** Chave de acesso e protocolo de uma autorização simulada (formato oficial, dados fictícios). */
export function demoNfeAuthorizationOf(
  issuerUuid: string,
  series: number,
  number: number,
  at: string
): { access_key: string; protocol: string } | null {
  const issuer = demoNfeIssuer(issuerUuid);
  if (!issuer) return null;
  return { access_key: accessKeyFor(issuer, series, number, at), protocol: protocolFor(issuer.uf, at) };
}

/** Protocolo de evento (cancelamento) no estado do emissor. */
export const demoNfeEventProtocol = (issuerUuid: string, at: string): string => protocolFor(demoNfeIssuer(issuerUuid)?.uf ?? null, at);

/** A mesma conferência do motivo do cancelamento da NF-e (15 a 255 caracteres). */
export const demoNfeEventTextProblem = (text: string, max: number): string | null => eventTextProblem(text, max);

/** Os clientes (para a troca de parceiro da devolução de venda). */
export function demoNfeRecipients(): NfeRecipientOption[] {
  return RECIPIENTS.map(publicRecipient);
}

function noteReturnItems(note: StoredNfe) {
  const returned = returnedOf(note.uuid);
  const products = demoFiscalProducts();
  return (note.frozen?.items ?? []).map((item) => ({
    key: item.key,
    description: item.product_name,
    supplier_description: item.product_code,
    unit: (products.find((p) => p.uuid === item.product_uuid) as { unit?: string | null } | undefined)?.unit ?? item.fiscal.tax_unit ?? 'UN',
    quantity: item.quantity,
    unit_price: item.unit_price,
    taxes: { icms: item.amounts.icms, ipi: 0, pis: item.amounts.pis, cofins: item.amounts.cofins },
    returned: returned[item.key]?.quantity ?? 0,
    returned_taxes: returned[item.key]?.taxes ?? { icms: 0, ipi: 0, pis: 0, cofins: 0 },
  }));
}

/** O Tipo da Operação da nota (para "desfaz"). */
const noteOperationType = (note: StoredNfe): string | null => demoNfeOperation(note.draft.operation_uuid)?.operation_type?.uuid ?? null;

/** A nota oferece "Devolver": autorizada, com Operação que tem devolução e saldo em algum item (ESP-16, regra 1). */
function noteReturnable(note: StoredNfe): boolean {
  if (note.status !== 'authorized' || note.complement) return false;
  const type = noteOperationType(note);
  if (!type || !demoOperationTypeLinks(type).some((link) => link.kind === 'desfeito_por')) return false;
  return noteReturnItems(note).some((item) => item.quantity - item.returned > 0.0005);
}

/** A NF-e autorizada como origem da devolução de venda (lida por `returnsDemo.ts`). */
export function demoNfeReturnSource(uuid: string) {
  seed();
  const note = find(uuid);
  if (!note) return null;
  settle(note);
  const resolved = resolvedOf(note);
  const recipient = RECIPIENTS.find((r) => r.uuid === note.draft.recipient_uuid) ?? null;
  const issuer = demoNfeIssuer(note.issuer_uuid);
  const farmUuid = issuer?.farm_uuid ?? null;
  const number = note.authorization?.number ?? note.number;
  const series = note.authorization?.series ?? note.series;
  const type = noteOperationType(note);
  return {
    uuid: note.uuid,
    kind: 'nfe' as const,
    label: number !== null ? fillNumber(number, series) : PT.list.noNumber,
    number: number !== null ? String(number) : '',
    series: series !== null ? String(series) : null,
    access_key: note.authorization?.access_key ?? null,
    partner: recipient
      ? { uuid: recipient.uuid, name: recipient.name, document: recipient.document ?? '', uf: recipient.uf }
      : { uuid: null, name: '—', document: '', uf: null },
    issued_at: (note.authorization?.authorized_at ?? note.updated_at).slice(0, 10),
    farm: farmUuid ? { uuid: farmUuid, name: FARM_NAMES[farmUuid] ?? '' } : null,
    value: resolved.totals.total,
    state:
      note.status === 'authorized'
        ? ('active' as const)
        : note.status === 'cancelled'
          ? ('cancelled' as const)
          : ('notLaunched' as const),
    operation_types: type ? [type] : [],
    issuer_uuid: note.issuer_uuid,
    items: noteReturnItems(note),
    // 29/12/2026 (front oficial): o título a receber da nota, que a devolução abate.
    title:
      note.receivable && !note.receivable.cancelled
        ? {
            number: number !== null ? String(number) : '—',
            installments: note.receivable.installments.map((row, index, all) => ({
              label: `${index + 1}/${all.length}`,
              balance: row.value,
            })),
          }
        : null,
  };
}

const fillNumber = (number: number, series: number | null) =>
  `NF-e ${PT.list.numberSeries.replace('{number}', String(number)).replace('{series}', String(series ?? '—'))}`;

// ---- rotas -------------------------------------------------------------------------------------------------------

const BASE = '\\/prototype\\/nfe';
const route = (suffix: string) => new RegExp(`^${BASE}${suffix}$`);
const UUID = '([0-9a-f-]{36})';

/** Grava o rascunho e devolve o anterior (para o histórico). */
function applyDraft(note: StoredNfe, draft: NfeDraft) {
  const before = note.draft;
  note.draft = draft;
  note.issuer_uuid = draft.issuer_uuid ?? demoDefaultNfeIssuerUuid();
  note.updated_at = new Date().toISOString();
  return before;
}

// ---- onda F9 (03/12/2026): a nota de teste do assistente de implantação (`fiscalSetupDemo.ts`) --------------------

/** A nota de teste como o assistente mostra (número, situação e, se rejeitada, a rejeição). */
export interface DemoSetupTestInvoice {
  uuid: string;
  status: NfeStatus;
  number: number | null;
  series: number | null;
  rejection: NfeRejection | null;
  authorized_at: string | null;
}

/** Cliente da nota de teste: contribuinte com inscrição que a SEFAZ (simulada) conhece. */
const TEST_RECIPIENT = recipientUuid(1);
/** 30 toneladas de soja ao preço de referência. */
const TEST_QUANTITY = 30000;
/** A nota de teste não gera título a receber (homologação não tem validade fiscal; premissa PF9-7). */
const TEST_FINANCIAL_REASON = 'Nota de teste da implantação fiscal, em homologação.';

/**
 * Emite a nota de teste do emissor em homologação, sem sair do assistente (ESP-14, aceite 1): venda de soja da
 * Operação aceita no pacote para um cliente fictício, sem financeiro (o "Gerar financeiro" muda com motivo, como na
 * tela da nota). A conferência é a MESMA da tela da nota (`nfeCheck`; recusa com a primeira frase) e a transmissão
 * termina na hora (a resposta da SEFAZ simulada). Rejeitada, a próxima tentativa reaproveita a mesma nota (`nfe_uuid`).
 */
export function demoEmitSetupTestInvoice(input: {
  issuer_uuid: string;
  operation_uuid: string;
  author: string;
  nfe_uuid?: string | null;
}): { note: DemoSetupTestInvoice } | { refused: string; check: string[] } {
  seed();
  const at = new Date().toISOString();
  const draft = draftOf({
    issuer_uuid: input.issuer_uuid,
    operation_uuid: input.operation_uuid,
    recipient_uuid: TEST_RECIPIENT,
    items: [item(SOJA, TEST_QUANTITY, REFERENCE_PRICE[SOJA])],
    financial: { override: { value: false, reason: TEST_FINANCIAL_REASON, by: { name: input.author, at } }, installments: null, apportionment: null },
  });
  const previous = input.nfe_uuid ? find(input.nfe_uuid) : undefined;
  let note: StoredNfe;
  if (previous && isEditable(previous)) {
    note = previous;
    applyDraft(note, draft);
  } else {
    note = stored({ status: 'draft', draft, issuer_uuid: input.issuer_uuid }, at);
    addHistory(note, 'created', input.author, {}, null, at);
    notes.push(note);
    demoAddOperationDrafts(input.operation_uuid, 1);
  }
  const resolved = resolveNfeDraft(note.draft, todayYmd(), note);
  const blocking = blockingIssues(nfeCheck(resolved, CHECK_LABELS));
  if (blocking.length) {
    syncDraftCounts();
    return { refused: nfeIssueText(blocking[0], PT), check: blocking.map((i) => nfeIssueText(i, PT)) };
  }
  const issuer = demoNfeIssuer(note.issuer_uuid);
  if (note.number === null && issuer?.default_series) {
    note.series = issuer.default_series.number;
    note.number = demoTakeNextNfeNumber(issuer.uuid, issuer.default_series.number);
  }
  note.from_status = note.status;
  note.status = 'processing';
  note.rejection = null;
  note.updated_at = at;
  addHistory(note, 'transmitted', input.author);
  finishTransmission(note);
  // Lido por outra referência: a transmissão muda a nota e o TypeScript manteria o `null` atribuído acima.
  const sent: StoredNfe = note;
  return {
    note: {
      uuid: sent.uuid,
      status: sent.status,
      number: sent.number,
      series: sent.series,
      rejection: sent.rejection ? { ...sent.rejection, params: { ...sent.rejection.params } } : null,
      authorized_at: sent.authorization?.authorized_at ?? null,
    },
  };
}

// ---- nota complementar (29/12/2026, front oficial) ------------------------------------------------------------------

const COMPLEMENTS = '^\\/prototype\\/complements';

/** A nota já é complementar? A finalidade dela vai para a regra pura do bloqueio. */
const noteFinality = (note: StoredNfe) =>
  note.complement ? '2' : (resolvedOf(note).operation?.finality ?? '1');

function complementSourceLines(note: StoredNfe): ComplementarySourceLine[] {
  const products = demoFiscalProducts();
  return resolvedOf(note).items.map((line) => ({
    uuid: line.key,
    position: line.position,
    product: { uuid: line.product_uuid, name: line.product_name, code: line.product_code || null },
    unit:
      (products.find((p) => p.uuid === line.product_uuid) as { unit?: string | null } | undefined)
        ?.unit ??
      line.fiscal.tax_unit ??
      'UN',
    quantity: line.quantity,
    unit_price: line.unit_price,
    value: line.total,
    icms: { base: line.amounts.icms_base || null, amount: line.amounts.icms || null },
    ipi: { base: null, amount: null },
  }));
}

/** Aviso da cooperativa: destinatário no ES e Operação de remessa para depósito ou fixação. */
function complementCooperativeWarnings(note: StoredNfe): ComplementaryWarning[] {
  const { recipient, operation } = resolvedOf(note);
  if (recipient?.uf !== 'ES' || !operation?.stock_with_third_party) return [];
  return [
    {
      code: COOPERATIVE_WARNING_CODE,
      message:
        'O destinatário está no ES e pode ser cooperativa credenciada, que emite a nota de entrada do cooperado. Confirme com o seu contador antes de emitir a complementar.',
      requires_acknowledgement: true,
    },
  ];
}

function complementSourceOf(note: StoredNfe): ComplementarySource {
  settle(note);
  const resolved = resolvedOf(note);
  const block = complementaryBlock({ state: note.status, finality: noteFinality(note) });
  return {
    source: {
      uuid: note.uuid,
      number: note.authorization?.number ?? note.number,
      series: note.authorization?.series ?? note.series,
      chave: note.authorization?.access_key ?? null,
      issued_at: note.authorization?.authorized_at ?? null,
      total: resolved.totals.total,
      finnfe: Number(noteFinality(note)),
      state: note.status,
    },
    partner: { name: resolved.recipient?.name ?? null, uf: resolved.recipient?.uf ?? null },
    issuer: resolved.issuer
      ? {
          uuid: resolved.issuer.uuid,
          name: resolved.issuer.name,
          environment: resolved.issuer.environment,
        }
      : null,
    operation: resolved.operation
      ? { uuid: resolved.operation.uuid, name: resolved.operation.name }
      : null,
    lines: complementSourceLines(note),
    block,
    complements: notes
      .filter((candidate) => candidate.complement?.source_uuid === note.uuid)
      .map((candidate) => {
        settle(candidate);
        return {
          uuid: candidate.uuid,
          number: candidate.number,
          series: candidate.series,
          mode: candidate.complement?.mode ?? null,
          total: resolvedOf(candidate).totals.total,
          state: candidate.status,
        };
      }),
    can_complement: block === null,
    warnings: complementCooperativeWarnings(note),
  };
}

function readComplement(raw: Record<string, any>): ComplementaryPayload {
  return {
    source_uuid: String(raw.source_uuid ?? ''),
    mode: raw.mode === 'quantity' || raw.mode === 'tax' ? raw.mode : 'price',
    lines: (Array.isArray(raw.lines) ? raw.lines : []).map((line: any) => {
      const row: ComplementaryPayloadLine = {
        source_line_uuid: String(line?.source_line_uuid ?? ''),
      };
      for (const field of ['difference', 'quantity', 'icms_base', 'icms_amount', 'ipi_base', 'ipi_amount'] as const) {
        const value = readNumber(line?.[field]);
        if (value !== null) row[field] = value;
      }
      return row;
    }),
    cooperative_es_acknowledged: !!raw.cooperative_es_acknowledged,
  };
}

function checkComplement(note: StoredNfe, payload: ComplementaryPayload): ComplementaryCheckResult {
  const source = complementSourceOf(note);
  const problems = source.block
    ? [{ code: source.block.code, message: source.block.message }]
    : complementaryProblems(payload, source.lines);
  const values = problems.length
    ? []
    : payload.lines.map((row) =>
        complementaryLineValues(
          payload.mode,
          row,
          source.lines.find((line) => line.uuid === row.source_line_uuid) as ComplementarySourceLine
        )
      );
  const { products, icms_base, icms, ipi } = complementaryTotals(values);
  return {
    mode: payload.mode,
    totals: { products, icms_base, icms, ipi },
    problems,
    warnings: [
      ...source.warnings,
      ...deadlineWarnings(payload.mode, source.source.issued_at, todayYmd()),
    ],
    blocked: problems.length > 0,
    generates_financial:
      payload.mode !== 'tax' &&
      (demoNfeOperation(note.draft.operation_uuid)?.operation_type?.generates_financial ?? false),
  };
}

function savedComplementOf(note: StoredNfe): ComplementarySaved {
  settle(note);
  const complement = note.complement as NfeComplementInfo;
  const resolved = resolvedOf(note);
  return {
    nfe_uuid: note.uuid,
    source_uuid: complement.source_uuid,
    number: note.number,
    series: note.series,
    state: note.status,
    finnfe: 2,
    ref_nfe: complement.source_key,
    mode: complement.mode,
    lines: complement.lines.map((line) => ({ ...line })),
    totals: {
      products: resolved.totals.products,
      icms_base: resolved.totals.icms_base,
      icms: resolved.totals.icms,
      ipi: resolved.totals.ipi,
      total: resolved.totals.total,
    },
    generates_financial: resolved.financial.generates,
  };
}

const refuseComplement = (problems: ComplementaryCheckResult['problems']) => ({
  ...refuse(problems[0].message),
  meta: { problems },
});

const complementDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: new RegExp(`${COMPLEMENTS}\\/sources\\/nfe\\/${UUID}$`),
    handler: ({ match }) => {
      seed();
      const note = find(match[1]);
      return note ? { body: complementSourceOf(note) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: new RegExp(`${COMPLEMENTS}\\/check$`),
    handler: ({ body }) => {
      seed();
      const payload = readComplement(parseBody(body));
      const note = find(payload.source_uuid);
      return note ? { body: checkComplement(note, payload) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: new RegExp(`${COMPLEMENTS}$`),
    handler: ({ body }) => {
      seed();
      const input = parseBody(body);
      const payload = readComplement(input);
      const source = find(payload.source_uuid);
      if (!source) return MISSING;
      const check = checkComplement(source, payload);
      if (check.problems.length) return refuseComplement(check.problems);
      if (complementCooperativeWarnings(source).length && !payload.cooperative_es_acknowledged)
        return refuseComplement([
          {
            code: COOPERATIVE_ACK_REQUIRED_CODE,
            message:
              'Confirme o aviso da cooperativa credenciada no ES ("Li e confirmo") antes de gravar a nota complementar.',
          },
        ]);

      const sourceLines = complementSourceLines(source);
      const lines: (ComplementarySavedLine & { product_uuid: string })[] = payload.lines.map((row) => {
        const line = sourceLines.find((l) => l.uuid === row.source_line_uuid) as ComplementarySourceLine;
        return {
          item_uuid: nextKey(),
          product: line.product ? { uuid: line.product.uuid, name: line.product.name } : null,
          product_uuid: line.product?.uuid ?? '',
          ...complementaryLineValues(payload.mode, row, line),
        };
      });
      const overridesOf = (uuid: string) =>
        source.draft.items.find((i) => i.key === uuid)?.overrides ?? {};
      const at = new Date().toISOString();
      const note = stored(
        {
          status: 'draft',
          issuer_uuid: source.issuer_uuid,
          draft: {
            ...cloneDraft(source.draft),
            issuer_uuid: source.issuer_uuid,
            source: null,
            ref_nfe: source.authorization?.access_key ?? null,
            departure_date: null,
            freight: 'none',
            complement: '',
            items: lines.map((line, index) => ({
              key: line.item_uuid,
              product_uuid: line.product_uuid,
              quantity: line.quantity,
              unit_price: line.unit_price,
              overrides: overridesOf(payload.lines[index].source_line_uuid),
            })),
            financial: { override: null, installments: null, apportionment: null },
          },
          complement: {
            source_uuid: source.uuid,
            source_number: source.authorization?.number ?? null,
            source_series: source.authorization?.series ?? null,
            source_key: source.authorization?.access_key ?? null,
            mode: payload.mode,
            lines: lines.map(({ product_uuid: _ignored, ...line }) => line),
          },
        },
        at
      );
      addHistory(note, 'created', authorName(input), {}, null, at);
      notes.push(note);
      if (note.draft.operation_uuid) demoAddOperationDrafts(note.draft.operation_uuid, 1);
      syncDraftCounts();
      return { status: 201, body: savedComplementOf(note) };
    },
  },
  {
    method: 'get',
    pattern: new RegExp(`${COMPLEMENTS}\\/${UUID}$`),
    handler: ({ match }) => {
      seed();
      const note = find(match[1]);
      return note?.complement ? { body: savedComplementOf(note) } : MISSING;
    },
  },
];

// ---- rascunho da nota pela origem (Venda, Venda de animais, Baixa de estoque e Pesagem) ---------------------------

const OPERATION_UNAVAILABLE =
  'A Operação herdada do Pedido está inativa ou não pertence a esta empresa. Escolha a Operação da NF-e.';

const BOI = productUuid(33);

/** Rascunho da nota de uma Venda: mesma forma e mesmas regras da API (`BuildSaleNfeDraftAction`). */
function saleNoteDraft({
  view: sale,
  advanced,
  operations: itemOperations,
}: NonNullable<ReturnType<typeof demoSaleForNote>>): SaleNfeDraft {
  const available = new Set(options().operations.map((o) => o.uuid));
  const inherited = [...new Map(itemOperations.flatMap((o) => (o ? [[o.uuid, o]] : []))).values()];
  const refs = inherited
    .filter((o) => available.has(o.uuid))
    .map((o) => ({ uuid: o.uuid, code: o.code ?? '', description: o.description ?? '' }));
  const conflict = inherited.length > 1;
  const installments = (sale.installment_details?.installments ?? []) as {
    date_installment: string | null;
    value_installment: number | null;
  }[];
  return {
    model: 'sales',
    nfe_flow: 'intent',
    sale: { uuid: sale.uuid, code: sale.code },
    client: sale.client?.uuid ? sale.client : null,
    total_products: sale.subtotal,
    amount: round2(sale.subtotal - sale.discount),
    discount: sale.discount,
    freight: sale.freight,
    icms: sale.icms,
    other_values: sale.other_values,
    block_financial: false,
    type_payment: sale.payment_method?.value ?? null,
    suggested_intent_group: 'vender',
    financial_blocked: advanced,
    financial_blocked_reason: advanced
      ? 'Esta venda já gerou adiantamento a receber; a NF-e não gera outro financeiro.'
      : null,
    financial_installments: installments
      .filter((i) => i.date_installment && i.value_installment !== null)
      .map((i) => ({ due_date: String(i.date_installment), value: Number(i.value_installment) })),
    operation: !conflict ? (refs[0] ?? null) : null,
    operation_conflict: conflict,
    operations: refs,
    operation_warning: inherited.length === 1 && !refs.length ? OPERATION_UNAVAILABLE : null,
    has_service_items: false,
    items: sale.items.map((item, index) => ({
      product: item.product ? { ...item.product, measurement: null } : null,
      quantity: item.quantity,
      amount: item.price,
      total: round2(item.quantity * item.price),
      discount: item.discount,
      note: item.note,
      warehouse: item.warehouse,
      package: null,
      area: null,
      operation_uuid: itemOperations[index]?.uuid ?? null,
    })),
  };
}

const sourceDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/sales\/([^/]+)\/nfe-draft$/,
    handler: ({ match }) => {
      const sale = demoSaleForNote(match[1]);
      return sale
        ? { body: saleNoteDraft(sale) }
        : { status: 404, body: null, asError: true, message: 'Venda não encontrada.' };
    },
  },
  {
    method: 'post',
    pattern: /^\/movement-sales\/([^/]+)\/nfe-issue$/,
    handler: ({ match }) => ({
      body: {
        model: 'movement_sales',
        model_uuid: match[1],
        client_uuid: DEMO_NFE_RECIPIENT.cerealista,
        client: {
          uuid: DEMO_NFE_RECIPIENT.cerealista,
          info: 'Cerealista Horizonte Ltda - 38.471.529/0001-66',
        },
        type_guide: '1',
        number_guide: '004512',
        guide_number: '004512',
        uf_guide: 'TO',
        gta: '004512',
        block_financial: false,
        suggested_intent_group: 'vender',
        items: [
          { product_uuid: BOI, product_description: 'Boi gordo', quantity: 9600, amount: 10.4 },
        ],
        amount: 99840,
      },
    }),
  },
  {
    method: 'get',
    pattern: /^\/stock-writeoffs\/([^/]+)\/nfe-draft$/,
    handler: () => ({
      body: {
        warehouse_uuid: 'demo-wh-001',
        warehouse_name: 'Armazém Sede',
        date: todayYmd(),
        items: [
          {
            product_uuid: MILHO,
            product_description: 'Milho em grãos',
            quantity: 3000,
            unit_value: 1.05,
            total: 3150,
          },
        ],
        total: 3150,
      },
    }),
  },
  {
    method: 'get',
    pattern: /^\/module-weighings\/([^/]+)\/nfe$/,
    handler: ({ match }) => ({
      body: {
        module_weighing_uuid: match[1],
        gross_weight: 45200,
        net_weight: 30450,
        items: [{ product_uuid: SOJA, quantity: 30450, amount: 0, warehouse_uuid: 'demo-wh-001' }],
        block_financial: false,
      },
    }),
  },
];

export const nfeDemoRoutes: MockRoute[] = [
  ...complementDemoRoutes,
  ...sourceDemoRoutes,
  {
    method: 'get',
    pattern: route(''),
    handler: ({ params }) => {
      seed();
      const search = norm(params.search);
      const status = params.status as string | undefined;
      // Onda F8: as devoluções emitidas a partir de nota entram na mesma lista. Onda F9: só as notas dos emissores do
      // contratante de quem entra (as devoluções de demonstração são de Santa Rita).
      const own = notes.filter((n) => demoIssuerVisible(n.issuer_uuid));
      const rows = [...own.map(rowOf), ...(currentDemoTenant() === DEMO_DEFAULT_TENANT ? extraRows() : [])]
        .filter(
          (row) =>
            !status ||
            (status === 'draft'
              ? row.status === 'draft' || row.status === 'processing'
              : row.status === status)
        )
        .filter(
          (row) =>
            !search ||
            norm(
              `${row.number ?? ''} ${row.recipient ?? ''} ${row.operation ?? ''} ${row.issuer ?? ''}`
            ).includes(search)
        )
        .sort((a, b) => b.date.localeCompare(a.date) || (b.number ?? 0) - (a.number ?? 0));
      const perPage = Number(params.per_page) || 25;
      const page = Number(params.page) || 1;
      return {
        body: rows.slice((page - 1) * perPage, page * perPage),
        meta: {
          current_page: page,
          last_page: Math.max(1, Math.ceil(rows.length / perPage)),
          per_page: perPage,
          total: rows.length,
        },
      };
    },
  },
  {
    method: 'get',
    pattern: route('\\/options'),
    handler: () => {
      seed();
      return { body: options() };
    },
  },
  {
    method: 'post',
    pattern: route('\\/resolve'),
    handler: ({ body }) => {
      seed();
      const input = parseBody(body);
      const current = input.nfe_uuid ? find(String(input.nfe_uuid)) : undefined;
      return { body: resolveNfeDraft(readDraft(input.draft), todayYmd(), current ?? null) };
    },
  },
  {
    method: 'get',
    pattern: route('\\/voids'),
    handler: () => {
      seed();
      const context: NfeVoidContext = {
        issuers: demoNfeIssuers().map(issuerOption),
        used: usedNumbers(),
        voids: voids
          .map((v) => ({ ...v, sefaz: { ...v.sefaz } }))
          .sort((a, b) => b.at.localeCompare(a.at)),
      };
      return { body: context };
    },
  },
  {
    method: 'post',
    pattern: route('\\/void-range'),
    handler: ({ body }) => {
      seed();
      const input = parseBody(body);
      const issuer = demoNfeIssuer(input.issuer_uuid ? String(input.issuer_uuid) : null);
      const series =
        input.series === null || input.series === undefined || input.series === ''
          ? null
          : Number(input.series);
      const range = {
        issuer_uuid: issuer?.uuid ?? null,
        series,
        start:
          input.start === null || input.start === undefined || input.start === ''
            ? null
            : Number(input.start),
        end:
          input.end === null || input.end === undefined || input.end === ''
            ? null
            : Number(input.end),
        justification: String(input.justification ?? ''),
      };
      const used = issuer && series !== null ? (usedNumbers()[issuer.uuid]?.[series] ?? []) : [];
      const problems = voidRangeProblems(range, { series: issuer?.series ?? [], used });
      if (problems.length) {
        const errors: Record<string, string[]> = {};
        for (const p of problems) (errors[p.field] ??= []).push(voidRangeMessage(p, VOID_TEXTS));
        return refuse(voidRangeMessage(problems[0], VOID_TEXTS), errors);
      }
      const at = new Date().toISOString();
      counter += 1;
      const record: NfeVoidRange = {
        uuid: `void-${counter}`,
        issuer_uuid: issuer?.uuid as string,
        issuer: issuer?.name ?? '',
        series: series as number,
        start: range.start as number,
        end: range.end as number,
        justification: range.justification.trim(),
        protocol: protocolFor(issuer?.uf ?? null, at),
        at,
        author: authorName(input),
        sefaz: { ...SEFAZ.voided },
      };
      voids.push(record);
      demoSkipNfeNumbers(record.issuer_uuid, record.series, record.end);
      return { status: 201, body: { ...record, sefaz: { ...record.sefaz } } };
    },
  },
  {
    method: 'post',
    pattern: route(''),
    handler: ({ body }) => {
      seed();
      const input = parseBody(body);
      const draft = readDraft(input.draft);
      const at = new Date().toISOString();
      const note = stored(
        { status: 'draft', draft, issuer_uuid: draft.issuer_uuid ?? demoDefaultNfeIssuerUuid() },
        at
      );
      addHistory(note, 'created', authorName(input), {}, null, at);
      // Valor fiscal ou financeiro alterado antes da primeira gravação também fica no histórico, com o motivo.
      const plain: NfeDraft = {
        ...draft,
        items: draft.items.map((i) => ({ ...i, overrides: {} })),
        financial: { ...draft.financial, override: null },
      };
      recordDraftChanges(note, plain, draft, authorName(input), true);
      notes.push(note);
      if (draft.operation_uuid) demoAddOperationDrafts(draft.operation_uuid, 1);
      syncDraftCounts();
      return { status: 201, body: detailOf(note) };
    },
  },
  {
    method: 'get',
    pattern: route(`\\/${UUID}`),
    handler: ({ match }) => {
      seed();
      const note = find(match[1]);
      return note ? { body: detailOf(note) } : MISSING;
    },
  },
  {
    method: 'put',
    pattern: route(`\\/${UUID}`),
    handler: ({ match, body }) => {
      seed();
      const note = find(match[1]);
      if (!note) return MISSING;
      if (!isEditable(note) || note.complement) return notEditable();
      const input = parseBody(body);
      const draft = readDraft(input.draft);
      const before = applyDraft(note, draft);
      recordDraftChanges(note, before, draft, authorName(input));
      syncDraftCounts();
      return { body: detailOf(note) };
    },
  },
  {
    method: 'post',
    pattern: route(`\\/${UUID}\\/duplicate`),
    handler: ({ match, body }) => {
      seed();
      const source = find(match[1]);
      if (!source) return MISSING;
      // A complementar nasce sempre da nota de origem.
      if (source.complement) return notEditable();
      const input = parseBody(body);
      const draft = cloneDraft(source.draft);
      // A cópia não é da mesma venda, baixa ou pesagem, nem referencia a mesma nota.
      draft.source = null;
      draft.ref_nfe = null;
      draft.items = draft.items.map((i) => ({ ...i, key: nextKey(), overrides: {} }));
      draft.financial = { override: null, installments: null, apportionment: null };
      draft.departure_date = null;
      const at = new Date().toISOString();
      const note = stored(
        { status: 'draft', draft, issuer_uuid: source.issuer_uuid, duplicated_from: source.number },
        at
      );
      if (source.number !== null)
        addHistory(
          note,
          'duplicated',
          authorName(input),
          { number: String(source.number) },
          null,
          at
        );
      else addHistory(note, 'created', authorName(input), {}, null, at);
      notes.push(note);
      if (draft.operation_uuid) demoAddOperationDrafts(draft.operation_uuid, 1);
      syncDraftCounts();
      return { status: 201, body: detailOf(note) };
    },
  },
  {
    method: 'post',
    pattern: route(`\\/${UUID}\\/transmit`),
    handler: ({ match, body }) => {
      seed();
      const note = find(match[1]);
      if (!note) return MISSING;
      if (!isEditable(note)) return notEditable();
      const input = parseBody(body);
      const author = authorName(input);
      // A complementar não é editada aqui: os valores saem da nota de origem.
      if (input.draft && !note.complement) {
        const draft = readDraft(input.draft);
        const before = applyDraft(note, draft);
        if (JSON.stringify(before) !== JSON.stringify(draft))
          recordDraftChanges(note, before, draft, author);
      }
      // A mesma conferência da tela (C-06): recusa com a primeira frase do que impede.
      const resolved = resolveNfeDraft(note.draft, todayYmd(), note);
      const blocking = blockingIssues(nfeCheck(resolved, CHECK_LABELS));
      if (blocking.length) {
        return refuse(nfeIssueText(blocking[0], PT), {
          check: blocking.map((i) => nfeIssueText(i, PT)),
        });
      }
      const issuer = demoNfeIssuer(note.issuer_uuid);
      if (note.number === null && issuer?.default_series) {
        note.series = issuer.default_series.number;
        note.number = demoTakeNextNfeNumber(issuer.uuid, issuer.default_series.number);
      }
      note.from_status = note.status;
      note.status = 'processing';
      note.transmission = 'sending';
      note.started_at = Date.now();
      note.rejection = null;
      note.updated_at = new Date().toISOString();
      addHistory(note, 'transmitted', author);
      return { body: detailOf(note) };
    },
  },
  {
    method: 'post',
    pattern: route(`\\/${UUID}\\/cancel`),
    handler: ({ match, body }) => {
      seed();
      const note = find(match[1]);
      if (!note) return MISSING;
      settle(note);
      if (note.status !== 'authorized') return refuse(PT.events.errors.notAuthorized);
      const input = parseBody(body);
      const reason = String(input.reason ?? '');
      const problem = eventTextProblem(reason, NFE_CANCEL_MOTIVO_MAX);
      if (problem) return refuse(problem, { reason: [problem] });
      const at = new Date().toISOString();
      note.status = 'cancelled';
      if (note.receivable) note.receivable.cancelled = true;
      counter += 1;
      note.events.push({
        uuid: `ev-${counter}`,
        kind: 'cancellation',
        at,
        protocol: protocolFor(demoNfeIssuer(note.issuer_uuid)?.uf ?? null, at),
        sefaz: { ...SEFAZ.event },
        text: reason.trim(),
        sequence: null,
        author: authorName(input),
      });
      addHistory(note, 'cancelled', authorName(input), {}, reason.trim(), at);
      note.updated_at = at;
      return { body: detailOf(note) };
    },
  },
  {
    method: 'post',
    pattern: route(`\\/${UUID}\\/correction`),
    handler: ({ match, body }) => {
      seed();
      const note = find(match[1]);
      if (!note) return MISSING;
      settle(note);
      if (note.status !== 'authorized') return refuse(PT.events.errors.notAuthorized);
      const input = parseBody(body);
      const text = String(input.text ?? '');
      const problem = eventTextProblem(text, NFE_CORRECTION_MOTIVO_MAX);
      if (problem) return refuse(problem, { text: [problem] });
      const at = new Date().toISOString();
      const sequence = note.events.filter((e) => e.kind === 'correction').length + 1;
      counter += 1;
      note.events.push({
        uuid: `ev-${counter}`,
        kind: 'correction',
        at,
        protocol: protocolFor(demoNfeIssuer(note.issuer_uuid)?.uf ?? null, at),
        sefaz: { ...SEFAZ.event },
        text: text.trim(),
        sequence,
        author: authorName(input),
      });
      addHistory(note, 'correction', authorName(input), { sequence: String(sequence) }, null, at);
      note.updated_at = at;
      return { body: detailOf(note) };
    },
  },
  {
    method: 'post',
    pattern: route(`\\/${UUID}\\/origin-fixed`),
    handler: ({ match, body }) => {
      seed();
      const note = find(match[1]);
      if (!note) return MISSING;
      const input = parseBody(body);
      const product = demoFiscalProducts().find((p) => p.uuid === input.product_uuid);
      if (!product) return MISSING;
      addHistory(
        note,
        'origin_fixed',
        authorName(input),
        { product: product.name },
        String(input.reason ?? '').trim() || null
      );
      return { body: detailOf(note) };
    },
  },
];
