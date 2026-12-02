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
// -----------------------------------------------------------------------------

export type QuotationEntityStatus = 'aberta' | 'em_analise' | 'finalizada' | 'cancelada';

/** O que fica gravado: a passagem de Aberta para Em análise vem das respostas. */
export type QuotationStoredStatus = 'aberta' | 'finalizada' | 'cancelada';

export const QUOTATION_STATUSES: QuotationEntityStatus[] = ['aberta', 'em_analise', 'finalizada', 'cancelada'];

/** Situação mostrada: Finalizada e Cancelada ficam; senão, Em análise assim que alguém responde. */
export function quotationStatusOf(stored: QuotationStoredStatus, answered: number): QuotationEntityStatus {
  if (stored === 'finalizada' || stored === 'cancelada') return stored;
  return answered > 0 ? 'em_analise' : 'aberta';
}

/** Ainda recebe respostas e pode ser finalizada (Aberta ou Em análise). */
export function isQuotationOpen(status: QuotationEntityStatus): boolean {
  return status === 'aberta' || status === 'em_analise';
}

/** "Finalizar e gerar ordens": Cotação aberta com ao menos uma resposta. */
export function canFinishQuotation(quotation: { status: QuotationEntityStatus; answered: number }): boolean {
  return isQuotationOpen(quotation.status) && quotation.answered > 0;
}

/**
 * "Cancelar cotação" (Onda 5, 02/12/2026, sobra da Onda 4): só enquanto não finalizada (Aberta ou Em
 * análise). Cancelada não volta no protótipo.
 */
export function canCancelQuotation(quotation: { status: QuotationEntityStatus }): boolean {
  return isQuotationOpen(quotation.status);
}

/** Cor da situação (tokens do tema, como na lista das Ordens). */
export function quotationStatusColor(status: QuotationEntityStatus): string {
  if (status === 'finalizada') return 'green.700';
  if (status === 'em_analise') return 'blue.600';
  if (status === 'cancelada') return 'semanticNeutral.400';
  return 'orange.600';
}

/** Situação da Cotação no formato da Solicitação (1–11), para reaproveitar a aba de cotações. */
export function legacyRequestStatusOf(status: QuotationEntityStatus): number {
  // 2 = "Cotação em andamento" (deixa adicionar fornecedor); 9 = encerrada; 10 = cancelada.
  if (status === 'finalizada') return 9;
  if (status === 'cancelada') return 10;
  return 2;
}

/** Campos da lista que as regras de filtro e contagem usam. */
export interface QuotationListRow {
  code: string;
  status: QuotationEntityStatus;
  description: string;
  /** Solicitação de origem; `null` = Cotação direta. */
  origin: { code: string } | null;
  farm: { description: string };
  operation: { name: string } | null;
  buyer: { name: string } | null;
}

/** Visões da lista: em andamento (Aberta e Em análise), finalizadas e todas. */
export type QuotationListView = 'andamento' | 'finalizadas' | 'todas';

/** Origem: da Solicitação, direta (sem Solicitação) ou qualquer. */
export type QuotationListOrigin = 'todas' | 'solicitacao' | 'direta';

const inView = (status: QuotationEntityStatus, view: QuotationListView) =>
  view === 'todas' || (view === 'andamento' ? isQuotationOpen(status) : status === 'finalizada');

export function filterQuotations<T extends QuotationListRow>(
  rows: T[],
  { view, origin, search }: { view: QuotationListView; origin: QuotationListOrigin; search: string }
): T[] {
  const term = search.trim().toLocaleLowerCase('pt-BR');
  return rows.filter((row) => {
    if (!inView(row.status, view)) return false;
    if (origin === 'solicitacao' && !row.origin) return false;
    if (origin === 'direta' && row.origin) return false;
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
  farm_uuid: string | null;
  operation_uuid: string | null;
  deadline: string;
  provider_uuids: string[];
  items: { key: string; description: string; quantity: number | null }[];
}

export type DirectQuotationError = 'farm' | 'operation' | 'suppliers' | 'items';

const completeItems = (form: DirectQuotationForm) =>
  form.items.filter((item) => item.description.trim() && (item.quantity ?? 0) > 0);

/** Fazenda, Operação (obrigatória na Cotação), ao menos um fornecedor e um item com descrição e quantidade. */
export function validateDirectQuotation(form: DirectQuotationForm): DirectQuotationError | null {
  if (!form.farm_uuid) return 'farm';
  if (!form.operation_uuid) return 'operation';
  if (form.provider_uuids.length === 0) return 'suppliers';
  if (completeItems(form).length === 0) return 'items';
  return null;
}

/** Envio: só os itens completos (linha vazia é ignorada); prazo vazio vai como `null`. */
export function buildDirectQuotationPayload(form: DirectQuotationForm) {
  return {
    description: form.description.trim(),
    farm_uuid: form.farm_uuid ?? '',
    operation_uuid: form.operation_uuid ?? '',
    deadline: form.deadline || null,
    provider_uuids: form.provider_uuids,
    items: completeItems(form).map((item) => ({ description: item.description.trim(), quantity: item.quantity as number })),
  };
}

export function countQuotationViews(rows: QuotationListRow[]): Record<QuotationListView, number> {
  return {
    andamento: rows.filter((row) => inView(row.status, 'andamento')).length,
    finalizadas: rows.filter((row) => inView(row.status, 'finalizadas')).length,
    todas: rows.length,
  };
}
