// src/pages/Administrativo/Cotacoes/prototype/quotationEntityRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — a COTAÇÃO como
// entidade própria, entre a Solicitação e a Ordem de compra. Regras puras
// (sem import), testadas; usadas pela tela e pelos dados de demonstração
// (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`).
//
// Situação: Aberta (aguardando as respostas), Em análise (ao menos um
// fornecedor respondeu), Finalizada (gerou as Ordens) e Cancelada. Aberta e Em
// análise não são gravadas separadas: "Em análise" sai das respostas.
// Decisão do dono (02/12/2026): a Cotação é uma ETAPA do objeto único — ao
// finalizar, o objeto anda para a Ordem (mesmo código); "Finalizada" fica só
// no detalhe do passo anterior (a lista é da etapa Cotação).
// -----------------------------------------------------------------------------

// Onda 6 (02/12/2026): "Aguardando aprovação" — finalizada acima da aprovação automática, espera os
// aprovadores da alçada (tipo de operação + faixa de valor) para gerar as Ordens.
// Fusão com Autorizadores (02/12/2026): "Aguardando ciência" — no perfil Completo, antes da aprovação,
// o encarregado do solicitante dá ciência (ou devolve para "Em análise").
export type QuotationEntityStatus =
  | 'aberta'
  | 'em_analise'
  | 'aguardando_ciencia'
  | 'aguardando_aprovacao'
  | 'finalizada'
  | 'cancelada';

/** O que fica gravado: a passagem de Aberta para Em análise vem das respostas. */
export type QuotationStoredStatus = 'aberta' | 'aguardando_ciencia' | 'aguardando_aprovacao' | 'finalizada' | 'cancelada';

export const QUOTATION_STATUSES: QuotationEntityStatus[] = [
  'aberta',
  'em_analise',
  'aguardando_ciencia',
  'aguardando_aprovacao',
  'finalizada',
  'cancelada',
];

/** Situação mostrada: as gravadas ficam; Aberta vira Em análise assim que alguém responde. */
export function quotationStatusOf(stored: QuotationStoredStatus, answered: number): QuotationEntityStatus {
  if (stored !== 'aberta') return stored;
  return answered > 0 ? 'em_analise' : 'aberta';
}

/**
 * Ainda não terminou (Aberta, Em análise, Aguardando ciência ou Aguardando aprovação): conta "em
 * andamento" e pode ser cancelada.
 */
export function isQuotationOpen(status: QuotationEntityStatus): boolean {
  return (
    status === 'aberta' || status === 'em_analise' || status === 'aguardando_ciencia' || status === 'aguardando_aprovacao'
  );
}

/**
 * "Finalizar e gerar ordens": Cotação Aberta ou Em análise com ao menos uma resposta e, desde a Onda 6,
 * com o mínimo de cotações respondidas da faixa de valor (`required_quotes`; 0 = sem mínimo).
 */
export function canFinishQuotation(quotation: {
  status: QuotationEntityStatus;
  answered: number;
  required_quotes?: number;
}): boolean {
  const open = quotation.status === 'aberta' || quotation.status === 'em_analise';
  return open && quotation.answered > 0 && quotation.answered >= (quotation.required_quotes ?? 0);
}

/**
 * "Cancelar cotação" (Onda 5, 02/12/2026, sobra da Onda 4): só enquanto não finalizada (Aberta, Em
 * análise ou, desde a Onda 6, Aguardando ciência ou aprovação). Cancelada não volta no protótipo.
 */
export function canCancelQuotation(quotation: { status: QuotationEntityStatus }): boolean {
  // O pedido que já é Ordem mostra "Finalizada", mesmo com proposta de item pendente em aprovação.
  return isQuotationOpen(quotation.status);
}

/** Cor da situação (tokens do tema, como na lista das Ordens). */
export function quotationStatusColor(status: QuotationEntityStatus): string {
  if (status === 'finalizada') return 'green.700';
  if (status === 'em_analise') return 'blue.600';
  if (status === 'aguardando_aprovacao') return 'purple.600';
  if (status === 'aguardando_ciencia') return 'teal.600';
  if (status === 'cancelada') return 'semanticNeutral.400';
  return 'orange.600';
}

/** Situação da Cotação no formato da Solicitação (1–11), para reaproveitar a aba de cotações. */
export function legacyRequestStatusOf(status: QuotationEntityStatus): number {
  // 2 = "Cotação em andamento" (deixa adicionar fornecedor); 3 = aguardando aprovação; 4 = aguardando
  // ciência; 9 = encerrada; 10 = cancelada.
  if (status === 'finalizada') return 9;
  if (status === 'cancelada') return 10;
  if (status === 'aguardando_aprovacao') return 3;
  if (status === 'aguardando_ciencia') return 4;
  return 2;
}

/** Campos da lista que as regras de filtro e contagem usam. */
export interface QuotationListRow {
  code: string;
  status: QuotationEntityStatus;
  description: string;
  /** Solicitação de origem; `null` = Cotação direta. */
  origin: { code: string } | null;
  farm: { uuid?: string; description: string };
  operation: { uuid?: string; name: string } | null;
  buyer: { uuid?: string; name: string } | null;
  /** Data da cotação (yyyy-MM-dd), para o filtro de período. */
  date?: string;
  /** 29/12/2026: itens sem fornecedor (inclusive de pedido que já é Ordem) e propostas deles em aprovação. */
  uncovered_items_count?: number;
  open_approval_rounds_count?: number;
  /** 29/12/2026: quem pode decidir agora (encarregados na ciência, aprovadores na vez). */
  deciders?: string[];
}

export type QuotationRowAction = 'view' | 'finish' | 'requote' | 'closePending' | 'cancel';

/**
 * Ações na linha da lista, na ordem do front oficial (29/12/2026): abrir, finalizar (aberta e com resposta), nova
 * rodada e encerrar pendentes (item sem fornecedor que ninguém está decidindo) e cancelar (só a não finalizada).
 */
export function quotationRowActions(quotation: {
  status: QuotationEntityStatus;
  answered: number;
  can?: { requote: boolean; close_pending_items: boolean };
}): QuotationRowAction[] {
  const actions: QuotationRowAction[] = ['view'];
  if (canFinishQuotation(quotation)) actions.push('finish');
  if (quotation.can?.requote) actions.push('requote');
  if (quotation.can?.close_pending_items) actions.push('closePending');
  if (canCancelQuotation(quotation)) actions.push('cancel');
  return actions;
}

/**
 * Visões da lista, na ordem do front oficial (29/12/2026): Todas, Em andamento (Aberta, Em análise, Aguardando
 * ciência ou aprovação, e as que ainda têm item sem fornecedor), Para eu aprovar (a pessoa logada está na vez) e
 * Canceladas. Decisão do dono (02/12/2026, objeto único): a lista é da etapa Cotação — a finalizada já andou para a
 * Ordem (mesmo código) e só aparece aqui enquanto tiver item pendente.
 */
export type QuotationListView = 'todas' | 'andamento' | 'aprovar' | 'canceladas';

export const QUOTATION_LIST_VIEWS: QuotationListView[] = ['todas', 'andamento', 'aprovar', 'canceladas'];

/** Origem: da Solicitação, direta (sem Solicitação) ou qualquer. */
export type QuotationListOrigin = 'todas' | 'solicitacao' | 'direta';

/** Filtros laterais da lista (29/12/2026). Vazio = todos. */
export interface QuotationListFilters {
  farm?: string | null;
  operation?: string | null;
  buyer?: string | null;
  /** Data da cotação, de e até (yyyy-MM-dd). */
  from?: string;
  to?: string;
}

/** Quantos filtros laterais estão aplicados (o número do botão Filtros). */
export const countQuotationFilters = (filters: QuotationListFilters): number =>
  Object.values(filters).filter(Boolean).length;

const hasPending = (row: QuotationListRow) =>
  (row.uncovered_items_count ?? 0) > 0 || (row.open_approval_rounds_count ?? 0) > 0;

function inView(row: QuotationListRow, view: QuotationListView, userUuid?: string | null): boolean {
  if (view === 'andamento') return isQuotationOpen(row.status) || (row.status === 'finalizada' && hasPending(row));
  if (view === 'aprovar') return !!userUuid && (row.deciders ?? []).includes(userUuid);
  if (view === 'canceladas') return row.status === 'cancelada';
  return true;
}

export function filterQuotations<T extends QuotationListRow>(
  rows: T[],
  {
    view,
    origin,
    search,
    userUuid,
    filters = {},
  }: {
    view: QuotationListView;
    origin: QuotationListOrigin;
    search: string;
    userUuid?: string | null;
    filters?: QuotationListFilters;
  }
): T[] {
  const term = search.trim().toLocaleLowerCase('pt-BR');
  return rows.filter((row) => {
    if (!inView(row, view, userUuid)) return false;
    if (origin === 'solicitacao' && !row.origin) return false;
    if (origin === 'direta' && row.origin) return false;
    if (filters.farm && row.farm.uuid !== filters.farm) return false;
    if (filters.operation && row.operation?.uuid !== filters.operation) return false;
    if (filters.buyer && row.buyer?.uuid !== filters.buyer) return false;
    if (filters.from && (row.date ?? '') < filters.from) return false;
    if (filters.to && (row.date ?? '') > filters.to) return false;
    if (!term) return true;
    return [
      row.code,
      row.description,
      row.origin?.code ?? '',
      row.farm.description,
      row.operation?.name ?? '',
      row.buyer?.name ?? '',
    ].some((value) => value.toLocaleLowerCase('pt-BR').includes(term));
  });
}

/** Formulário da Cotação direta (sem Solicitação, fluxo 2 da reunião). */
export interface DirectQuotationForm {
  description: string;
  operation_uuid: string | null;
  deadline: string;
  provider_uuids: string[];
  /** Perfil Simples (29/12/2026): forma de pagamento, opcional. */
  payment_method: number | null;
  items: {
    key: string;
    description: string;
    quantity: number | null;
    /** Perfil Simples: fornecedor e preço do item (o item sem fornecedor fica pendente). */
    provider_uuid?: string | null;
    unit_price?: number | null;
  }[];
}

export type DirectQuotationError = 'description' | 'operation' | 'deadline' | 'suppliers' | 'items' | 'price';

const completeItems = (form: DirectQuotationForm) =>
  form.items.filter((item) => item.description.trim() && (item.quantity ?? 0) > 0);

/**
 * 29/12/2026 (front oficial): ~~campo Fazenda~~, vale a fazenda ativa. Descrição, Operação, prazo de resposta, ao menos
 * um fornecedor e um item com descrição e quantidade. No perfil Simples não há prazo nem convidados: o item que tem
 * fornecedor precisa de preço maior que zero.
 */
export function validateDirectQuotation(form: DirectQuotationForm, simple = false): DirectQuotationError | null {
  if (!form.description.trim()) return 'description';
  if (!form.operation_uuid) return 'operation';
  if (!simple && !form.deadline) return 'deadline';
  if (!simple && form.provider_uuids.length === 0) return 'suppliers';
  if (completeItems(form).length === 0) return 'items';
  if (simple && completeItems(form).some((item) => item.provider_uuid && !((item.unit_price ?? 0) > 0))) return 'price';
  return null;
}

/** Envio: só os itens completos (linha vazia é ignorada). */
export function buildDirectQuotationPayload(form: DirectQuotationForm, simple = false) {
  return {
    description: form.description.trim(),
    operation_uuid: form.operation_uuid ?? '',
    deadline: simple ? null : form.deadline || null,
    provider_uuids: simple ? [] : form.provider_uuids,
    ...(simple && form.payment_method !== null ? { payment_method: form.payment_method } : {}),
    items: completeItems(form).map((item) => ({
      description: item.description.trim(),
      quantity: item.quantity as number,
      ...(simple ? { provider_uuid: item.provider_uuid ?? null, unit_price: item.unit_price ?? null } : {}),
    })),
  };
}

export function countQuotationViews(
  rows: QuotationListRow[],
  userUuid?: string | null
): Record<QuotationListView, number> {
  const count = (view: QuotationListView) => rows.filter((row) => inView(row, view, userUuid)).length;
  return { todas: rows.length, andamento: count('andamento'), aprovar: count('aprovar'), canceladas: count('canceladas') };
}
