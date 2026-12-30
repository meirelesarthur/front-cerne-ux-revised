// src/mocks/dev-api/handlers/salesFiscalDemo.ts
// -----------------------------------------------------------------------------
// DEMONSTRAÇÃO (não portar) — peças comuns dos documentos de venda (orçamento, Pedido e venda; 29/12/2026), com as
// regras da API oficial em um lugar só:
//   - lookup das Operações (`/fiscal-operations/options`) e as recusas de Operação (`ResolveBudgetOperationsAction`);
//   - IBS/CBS estimado do item (demonstração: o cálculo real é do motor da API). Com a data do documento, usa as
//     alíquotas e a chave "Soma no total da NF?" do ANO na tabela da reforma (`taxReformDemo.ts`), a mesma da tela
//     "Tabelas da reforma"; sem data, o ano-teste de 2026;
//   - foto fiscal do item (DEC-534, `TaxSheetPolicy`): versão, motivo e assinatura fiscal do documento;
//   - cronograma da forma de pagamento e a divisão dele por grupo na conversão.
// Clientes, produtos e valores são inventados.
// -----------------------------------------------------------------------------

import { languageNfeEmission as PT } from '@/constants/languages/languagePtBr/languageNfeEmission';

import { taxEngineWarningText } from '@/pages/Fiscal/NfeEmitidas/taxEngineWarnings';

import type { BudgetClientRef, BudgetItemTaxes, BudgetOperationRef, SalesTaxSheet } from '@/@types/v2/Budgets';
import type { OperationOption } from '@/@types/v2/Operations/operation-options';

import { demoOperations, demoOperationTypeByUuid } from './fiscalOperationsDemo';
import { demoNfeOperation } from './operationFiscalDemo';
import { demoProductUuid } from './productCatalogDemoData';
import { demoCatalogProduct, demoFiscalProducts } from './productFiscalDemo';
import { syntheticHandle } from '../synthetic';
import { taxReformDemoRoutes } from './taxReformDemo';

export const round2 = (value: number) => Math.round(value * 100) / 100;

export const norm = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const parseBody = (body: unknown): Record<string, any> => {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return body as Record<string, any>;
};

export function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page ?? params.pagination_quantity) || 10;
  const page = Number(params.page) || 1;
  const start = (page - 1) * perPage;
  return {
    body: rows.slice(start, start + perPage),
    meta: {
      current_page: page,
      last_page: Math.max(1, Math.ceil(rows.length / perPage)),
      per_page: perPage,
      total: rows.length,
    },
  };
}

/** Mensagem geral da recusa de validação (422 com `errors` por campo). */
export const INVALID_DATA = 'Os dados informados são inválidos.';

export const refuseFields = (errors: Record<string, string[]>) => ({
  status: 422,
  body: null,
  asError: true,
  message: INVALID_DATA,
  errors,
});

export const refuseRule = (message: string) => ({ status: 422, body: null, asError: true, message });

// ---- Clientes ------------------------------------------------------------------------------------------------------

export const DEMO_CLIENTS = {
  boaEsperanca: { uuid: 'demo-cli-001', name: 'Fazenda Boa Esperança', nif: '41.287.330/0001-62' },
  saoJudas: { uuid: 'demo-cli-002', name: 'Fazenda São Judas Tadeu', nif: '318.442.906-15' },
  coopAraguaia: { uuid: 'demo-cli-003', name: 'Cooperativa Agroindustrial do Araguaia', nif: '07.915.604/0001-38' },
  tresIrmaos: { uuid: 'demo-cli-004', name: 'Fazenda Três Irmãos', nif: '52.160.871/0001-09' },
  cerealistaJavaes: { uuid: 'demo-cli-005', name: 'Cerealista Vale do Javaés Ltda.', nif: '23.604.118/0001-77' },
  rioFormoso: { uuid: 'demo-cli-006', name: 'Fazenda Rio Formoso', nif: '609.271.354-80' },
} satisfies Record<string, BudgetClientRef>;

/** Clientes sem a classificação do destinatário (geram a pendência do motor). */
const CLIENTS_WITHOUT_CLASSIFICATION = new Set<string>([DEMO_CLIENTS.coopAraguaia.uuid]);

/** Cliente pelo uuid: os de demonstração ou o do mock sintético (a lista do seletor); fora deles, o já gravado. */
export function demoClient(uuid: string | null, current?: BudgetClientRef | null): BudgetClientRef | null {
  if (!uuid) return null;
  const known = Object.values(DEMO_CLIENTS).find((client) => client.uuid === uuid);
  if (known) return known;
  if (current?.uuid === uuid) return current;
  const found = syntheticHandle({ method: 'get', path: `/clients/${uuid}`, params: {}, body: undefined });
  const data = (found?.data as { data?: { name?: string; nif?: string } } | undefined)?.data;
  return { uuid, name: data?.name ?? 'Cliente', nif: data?.nif ?? null };
}

/** "Nome - CPF/CNPJ", como o `client.info` do Pedido e da venda. */
export const demoClientInfo = (client: BudgetClientRef): string =>
  client.nif ? `${client.name} - ${client.nif}` : String(client.name ?? '');

// ---- Produtos ------------------------------------------------------------------------------------------------------

/** Produtos do catálogo de demonstração (`productCatalogDemoData.ts`), com a unidade de venda. */
export const DEMO_SALE_PRODUCTS = {
  soja: { n: 1, unit: 'KG' },
  milho: { n: 2, unit: 'KG' },
  ureia: { n: 7, unit: 'KG' },
  npk: { n: 8, unit: 'KG' },
  calcario: { n: 14, unit: 'T' },
  sementeSoja: { n: 18, unit: 'KG' },
  plantadeira: { n: 34, unit: 'UN' },
  pulverizacao: { n: 6, unit: 'HA' },
} as const;

export type DemoSaleProduct = keyof typeof DEMO_SALE_PRODUCTS;

const UNITS = new Map<string, string>(
  Object.values(DEMO_SALE_PRODUCTS).map((product) => [demoProductUuid(product.n), product.unit])
);

export const demoProductUnit = (uuid: string): string =>
  UNITS.get(uuid) ?? demoCatalogProduct(uuid)?.stock_unit ?? 'UN';

export const demoProductDescription = (uuid: string): string =>
  demoFiscalProducts().find((p) => p.uuid === uuid)?.name ?? 'Produto';

const productTypeOf = (uuid: string): string | null =>
  demoFiscalProducts().find((p) => p.uuid === uuid)?.product_type ?? null;

/** Grupo do item (`SalesItemGroup`): serviço ou produto. */
export const demoItemGroup = (productUuid: string): 'produto' | 'servico' =>
  productTypeOf(productUuid) === 'servico' ? 'servico' : 'produto';

export const DEMO_GROUP_LABEL = { produto: 'Produtos', servico: 'Serviços' } as const;

// ---- Operações (lookup) --------------------------------------------------------------------------------------------

/** Número da Operação a partir do uuid de demonstração (`demo-op-017` → 17); criada na sessão = sem número. */
export function demoOperationCode(uuid: string): number | null {
  const match = /^demo-op-(\d+)$/.exec(uuid);
  return match ? Number(match[1]) : null;
}

/** Todas as Operações do lookup (as do protótipo de Operações), ativas ou não. */
export function demoOperationOptions(): OperationOption[] {
  return demoOperations().map((operation): OperationOption => {
    const type = demoOperationTypeByUuid(operation.operation_type_uuid);
    const characteristics = (type?.characteristics ?? {}) as Partial<Record<'is_service' | 'is_freight', boolean>>;
    return {
      uuid: operation.uuid,
      code: demoOperationCode(operation.uuid),
      name: operation.name,
      direction: operation.direction ?? null,
      is_active: operation.is_enabled,
      operation_type: type
        ? {
            uuid: type.uuid,
            name: type.name,
            is_service: !!characteristics.is_service,
            is_freight: !!characteristics.is_freight,
          }
        : null,
    };
  });
}

/** Filtro do lookup, como a API: direção, ativas, documento (CT-e = Tipo de frete) e busca por número ou nome. */
export function filterOperationOptions(params: Record<string, unknown>): OperationOption[] {
  const search = norm(params.search).trim();
  const isActive = params.is_active === undefined ? undefined : String(params.is_active) === 'true';
  return demoOperationOptions()
    .filter((o) => !params.direction || o.direction === params.direction)
    .filter((o) => isActive === undefined || o.is_active === isActive)
    .filter((o) => {
      if (params.document === 'cte') return !!o.operation_type?.is_freight;
      if (params.document === 'nfse') return !!o.operation_type?.is_service;
      if (params.document === 'nfe_in' || params.document === 'nfe_out')
        return !o.operation_type?.is_service && !o.operation_type?.is_freight;
      return true;
    })
    .filter((o) => !search || norm(`${o.code ?? ''} ${o.name}`).includes(search))
    .sort((a, b) => (a.code ?? 9999) - (b.code ?? 9999) || a.name.localeCompare(b.name, 'pt-BR'));
}

const findOperation = (uuid: string | null | undefined) =>
  uuid ? demoOperationOptions().find((o) => o.uuid === uuid) : undefined;

export function demoOperationReference(uuid: string | null | undefined): BudgetOperationRef | null {
  const found = findOperation(uuid);
  return found ? { uuid: found.uuid, code: found.code, description: found.name } : null;
}

/** Recusa da Operação informada (cabeçalho ou item): da empresa, ativa e de saída. `null` = pode. */
export function demoOperationProblem(uuid: string): 'not_found' | 'not_sale' | null {
  const found = findOperation(uuid);
  if (!found) return 'not_found';
  return found.is_active && found.direction === 'saida' ? null : 'not_sale';
}

export const OPERATION_MESSAGES = {
  not_found: 'Operação não encontrada nesta empresa.',
  not_sale: 'Informe uma Operação de saída ativa.',
  service_product: 'Produto de serviço só aceita Operação de serviço.',
  goods_product: 'Este produto não é serviço: escolha uma Operação que não seja de serviço.',
} as const;

/** Produto × Operação: serviço só com Operação de serviço, e o contrário. `null` = combinam. */
export function demoOperationMismatch(productUuid: string, operationUuid: string | null): string | null {
  const operation = findOperation(operationUuid);
  if (!operation?.operation_type) return null;
  const productIsService = demoItemGroup(productUuid) === 'servico';
  if (productIsService && !operation.operation_type.is_service) return OPERATION_MESSAGES.service_product;
  if (!productIsService && operation.operation_type.is_service) return OPERATION_MESSAGES.goods_product;
  return null;
}

/**
 * Recusas de Operação do documento inteiro, por campo (`operation_uuid`, `items.N.operation_uuid`).
 * @param {string|null} header - Operação do cabeçalho.
 * @param {object[]} lines - produto e Operação PRÓPRIA de cada item (`null` = a do cabeçalho).
 * @return {Record<string, string[]>} erros por campo (vazio = sem recusa).
 */
export function demoOperationErrors(
  header: string | null,
  lines: { productUuid: string; operation_uuid: string | null }[]
): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  const headerProblem = header ? demoOperationProblem(header) : null;
  if (headerProblem) errors.operation_uuid = [OPERATION_MESSAGES[headerProblem]];
  lines.forEach((line, index) => {
    const field = `items.${index}.operation_uuid`;
    const problem = line.operation_uuid ? demoOperationProblem(line.operation_uuid) : null;
    if (problem) {
      errors[field] = [OPERATION_MESSAGES[problem]];
      return;
    }
    const mismatch = demoOperationMismatch(line.productUuid, line.operation_uuid ?? header);
    if (mismatch) errors[field] = [mismatch];
  });
  return errors;
}

// ---- IBS/CBS -------------------------------------------------------------------------------------------------------

interface YearRates {
  cbs: number;
  ibs_state: number;
  ibs_municipal: number;
  sums: boolean;
}

/** Ano-teste de 2026 (sem data do documento). */
const RATES_2026: YearRates = { cbs: 0.9, ibs_state: 0.1, ibs_municipal: 0, sums: false };
/** Insumo agropecuário: redução de 60% das alíquotas (demonstração). */
const INPUT_REDUCTION = 60;

/** Alíquotas e chave "Soma no total da NF?" do ano, lidas da tela "Tabelas da reforma" (ano sem linha = o anterior). */
export function demoYearRates(date: string | null | undefined): YearRates {
  const day = String(date ?? '').slice(0, 10);
  if (!day) return RATES_2026;
  const path = '/tax-reform/rates';
  const route = taxReformDemoRoutes.find((r) => r.method === 'get' && r.pattern.test(path));
  const match = route ? path.match(route.pattern) : null;
  if (!route || !match) return RATES_2026;
  const rows = (route.handler({
    method: 'get',
    path,
    params: { per_page: 200 },
    body: undefined,
    match,
    header: () => undefined,
  }).body ?? []) as Record<string, unknown>[];
  // Vale o "Início da vigência" da linha (2027 começa em 01/03/2027); sem ele, 1º de janeiro do ano.
  const start = (r: Record<string, unknown>) => String(r.starts_on || `${String(r.year)}-01-01`).slice(0, 10);
  const row = rows.filter((r) => start(r) <= day).sort((a, b) => start(b).localeCompare(start(a)))[0];
  if (!row) return RATES_2026;
  return {
    cbs: Number(row.cbs_rate) || 0,
    ibs_state: Number(row.ibs_state_rate) || 0,
    ibs_municipal: Number(row.ibs_municipal_rate) || 0,
    sums: !!row.sums_into_invoice_total,
  };
}

/** A chave "Soma no total da NF?" do ano da data é Sim? */
export const demoTaxesInTotal = (date: string): boolean => demoYearRates(date).sums;

export interface DemoTaxInput {
  productUuid: string;
  total: number;
  operationUuid: string | null;
  clientUuid: string | null;
  /** Data do documento (29/12/2026): escolhe as alíquotas do ano. Ausente = 2026. */
  date?: string | null;
}

/** IBS/CBS estimado do item (demonstração do motor; o servidor real recalcula a cada gravação). */
export function demoBudgetItemTaxes(input: DemoTaxInput): BudgetItemTaxes {
  const empty = {
    total: 0,
    cst: null,
    classification: null,
    cbs: null,
    ibs_state: null,
    ibs_municipal: null,
    deferral_percent: null,
    regular: null,
    selective_tax: { status: 'not_calculated', value: null },
  };
  if (!input.operationUuid) {
    return { ...empty, status: 'no_operation', status_label: 'Sem Operação', pendencies: [] };
  }
  const rates = demoYearRates(input.date);
  const isInput = productTypeOf(input.productUuid) === 'insumo';
  const reduction = isInput ? INPUT_REDUCTION : 0;
  const base = round2(input.total);
  const group = (rate: number) => {
    const effective = round2((rate * (100 - reduction)) / 100);
    return {
      base,
      rate,
      reduction,
      effective_rate: effective,
      value: round2((base * effective) / 100),
      deferred_value: 0,
    };
  };
  const cbs = group(rates.cbs);
  const ibsState = group(rates.ibs_state);
  const ibsMunicipal = group(rates.ibs_municipal);
  const pendencies: { code: string; context: Record<string, unknown> }[] = [];
  if (input.clientUuid && CLIENTS_WITHOUT_CLASSIFICATION.has(input.clientUuid))
    pendencies.push({ code: 'ibs_cbs.recipient_classification_missing', context: {} });
  if (input.productUuid === demoProductUuid(2))
    pendencies.push({ code: 'ibs_cbs.not_calculated', context: { groups: ['presumed_credit'] } });
  return {
    status: 'calculated',
    status_label: 'Calculado',
    total: round2(cbs.value + ibsState.value + ibsMunicipal.value),
    cst: isInput ? '200' : '000',
    classification: isInput ? '200038' : '000001',
    cbs,
    ibs_state: ibsState,
    ibs_municipal: ibsMunicipal,
    deferral_percent: null,
    regular: null,
    selective_tax: { status: 'not_calculated', value: null },
    pendencies: pendencies.map((p) => ({ ...p, field: null, message: taxEngineWarningText(p, PT) ?? p.code })),
  };
}

/** Situações em que o item fica sem cálculo (contam em `taxes_pending_items`). */
const NOT_CALCULATED = ['pending', 'no_operation', 'no_issuer'];

export interface DemoTaxTotals {
  taxes_total: number;
  taxes_pending_items: number;
  taxes_in_total: boolean;
  taxes_partial: boolean;
  total_payable: number;
}

/** Totais dos tributos do documento e o total a pagar/receber, pela chave do ano da data. */
export function demoTaxTotals(
  taxes: (BudgetItemTaxes | null | undefined)[],
  total: number,
  date: string
): DemoTaxTotals {
  const sum = round2(taxes.reduce((acc, item) => acc + (item?.total ?? 0), 0));
  const pending = taxes.filter((item) => !item || NOT_CALCULATED.includes(String(item.status))).length;
  const sums = demoTaxesInTotal(date);
  return {
    taxes_total: sum,
    taxes_pending_items: pending,
    taxes_in_total: sums,
    taxes_partial: sums && pending > 0,
    total_payable: sums ? round2(total + sum) : total,
  };
}

// ---- Foto fiscal (DEC-534) -----------------------------------------------------------------------------------------

/** O que o documento guarda da foto de cada item. */
export interface StoredTaxSheet {
  version: number;
  reason: string | null;
  calculated_at: string;
  origin: { type: string; item_uuid: string | null } | null;
}

export const newTaxSheet = (version: number, reason: string | null = null, at?: string): StoredTaxSheet => ({
  version,
  reason,
  calculated_at: at ?? new Date().toISOString(),
  origin: null,
});

export function demoTaxSheetView(
  sheet: StoredTaxSheet | null | undefined,
  input: { productUuid: string; operationUuid: string | null; date: string }
): SalesTaxSheet | null {
  if (!sheet) return null;
  const product = demoFiscalProducts().find((p) => p.uuid === input.productUuid);
  const operation = demoOperationReference(input.operationUuid);
  const cfop = demoNfeOperation(input.operationUuid)?.cfop as { inside?: string | null } | undefined;
  return {
    version: sheet.version,
    reason: sheet.reason,
    calculated_at: sheet.calculated_at,
    origin: sheet.origin,
    product: {
      ncm: product?.fiscal.ncm ?? null,
      group: product?.product_type === 'insumo' ? 'INSUMOS AGROPECUÁRIOS' : null,
      origin: '0',
      fiscal_type: product?.product_type ?? null,
    },
    participant: { role: 'client', uf: 'TO', city_code: null },
    farm: { uf: 'TO', city_code: null },
    operation: {
      code: operation?.code ?? null,
      description: operation?.description ?? null,
      cfop: cfop?.inside ?? null,
    },
    rule: { id: null, engine_version: null, table_version: null, rates_year: input.date.slice(0, 4) },
  };
}

/** Motivo gravado quando a tela não manda (a tela exige; o texto é o da API). */
export const DEFAULT_TAX_REASON = 'Edição pela tela (sem motivo informado)';

export interface FiscalSignatureInput {
  clientUuid: string | null;
  date: string;
  freight: number;
  operationUuid: string | null;
  lines: { productUuid: string; quantity: number; price: number; discount: number; operationUuid: string | null }[];
}

/** Assinatura fiscal do documento (ordem dos itens indiferente): mudou = novo cálculo. */
export function fiscalSignature(input: FiscalSignatureInput): string {
  const lines = input.lines
    .map((l) =>
      [l.productUuid, l.quantity.toFixed(4), l.price.toFixed(4), l.discount.toFixed(2), l.operationUuid ?? '-'].join('|')
    )
    .sort();
  return [
    input.clientUuid ?? '-',
    input.date.slice(0, 10),
    input.freight.toFixed(2),
    input.operationUuid ?? '-',
    lines.join(';'),
  ].join('#');
}

/** Decisão da foto: antes do marco é sempre a versão 0; depois, mudança fiscal sobe a versão com o motivo. */
export function decideTaxSheet(input: {
  milestone: boolean;
  storedVersion: number;
  changed: boolean;
  recreated: boolean;
  reason?: string | null;
}): { recalculate: boolean; version: number; reason: string | null } {
  if (!input.milestone) return { recalculate: true, version: 0, reason: null };
  const current = Math.max(1, input.storedVersion);
  if (input.changed) {
    return { recalculate: true, version: current + 1, reason: (input.reason ?? '').trim() || DEFAULT_TAX_REASON };
  }
  return { recalculate: input.recreated, version: current, reason: null };
}

// ---- Cronograma da forma de pagamento ------------------------------------------------------------------------------

export interface DemoScheduleRow {
  kind: 'entry' | 'installment';
  number: number;
  date: string | null;
  value: number;
}

/** Cronograma da forma (entrada primeiro). Sem parcelas detalhadas, `rows` vazio (só o resumo). */
export function demoPaymentSchedule(
  details: Record<string, any> | null | undefined,
  paymentTotal: number,
  budgetTotal: number
): { rows: DemoScheduleRow[]; total: number } {
  const installments = (Array.isArray(details?.installments) ? details.installments : []).map(
    (row: Record<string, any>) => ({
      date: (row.date_installment ?? row.date ?? null) as string | null,
      value: Number(row.value_installment ?? row.value) || 0,
    })
  );
  if (installments.length === 0) return { rows: [], total: round2(paymentTotal) };
  const sum = round2(installments.reduce((acc: number, row: { value: number }) => acc + row.value, 0));
  const entryValue = Number(details?.input_value) || 0;
  const hasEntry = !!details?.has_input && entryValue > 0 && !!details?.input_date;
  const rows: DemoScheduleRow[] = [];
  if (hasEntry && Math.abs(sum - budgetTotal) > 0.011) {
    rows.push({ kind: 'entry', number: 0, date: String(details?.input_date), value: entryValue });
  } else if (hasEntry) {
    // As parcelas já trazem a entrada como primeira linha: não duplica.
    const first = installments.shift();
    if (first) rows.push({ kind: 'entry', number: 0, date: first.date, value: first.value });
  }
  installments.forEach((row: { date: string | null; value: number }, index: number) =>
    rows.push({ kind: 'installment', number: index + 1, date: row.date, value: row.value })
  );
  return { rows, total: round2(rows.reduce((acc, row) => acc + row.value, 0)) };
}

/** Divide o cronograma entre os pedidos, na proporção do total a receber de cada um; a soma fecha com o original. */
export function splitDemoSchedule(rows: DemoScheduleRow[], payables: number[]): DemoScheduleRow[][] {
  const cents = (value: number) => Math.round(value * 100);
  const totalCents = cents(payables.reduce((acc, value) => acc + value, 0));
  const given = rows.map(() => 0);
  return payables.map((payable, group) => {
    const isLast = group === payables.length - 1;
    const share = rows.map((row, index) => {
      if (isLast) return cents(row.value) - given[index];
      return totalCents === 0 ? 0 : Math.round((cents(row.value) * cents(payable)) / totalCents);
    });
    // Diferença de arredondamento no último vencimento do grupo.
    if (!isLast && totalCents !== 0 && share.length)
      share[share.length - 1] += cents(payable) - share.reduce((acc, value) => acc + value, 0);
    share.forEach((value, index) => {
      given[index] += value;
    });
    return rows.map((row, index) => ({ ...row, value: round2(share[index] / 100) }));
  });
}
