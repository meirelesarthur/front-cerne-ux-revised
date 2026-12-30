// src/@types/language/module-future-delivery/index.ts
// -----------------------------------------------------------------------------
// Textos do SALDO DE ENTREGA FUTURA (T-27, ESP-20) e da remessa na nota de entrada. Onda F8 da fila fiscal
// (03/12/2026; protótipo, não portar enquanto a API não existir). As recusas (`blocks` e `close.errors`) são as
// mesmas do simulador (critério geral 11), montadas pela regra pura `utils/futureDeliveryBalance.ts`.
// -----------------------------------------------------------------------------

export type FutureDeliveryStatusKey = 'open' | 'concluded' | 'closed';
export type FutureDeliveryViewKey = 'open' | 'concluded' | 'closed' | 'all';

export interface ModuleFutureDelivery {
  pageTitle: string;
  pageSubtitle: string;
  statuses: Record<FutureDeliveryStatusKey, string>;
  views: Record<FutureDeliveryViewKey, string>;
  viewsLabel: string;
  filters: {
    supplier: string;
    supplierAll: string;
    product: string;
    productAll: string;
    harvest: string;
    harvestAll: string;
    clear: string;
  };
  /** Paginação da lista, 10 por página (29/12/2026, front oficial). */
  pagination: { previous: string; next: string; page: string };
  summary: {
    /** "{supplier}: falta receber {balance}" por unidade */
    toReceive: string;
    openCount: string;
    openCountMany: string;
    /** Título do resumo por fornecedor e as colunas. */
    title: string;
    columns: { supplier: string; open: string; balance: string };
    /** Uma linha do saldo por produto: "{quantity} {unit} de {product}". */
    balanceLine: string;
  };
  card: {
    document: string;
    issuedAt: string;
    farm: string;
    harvest: string;
    value: string;
    openDocument: string;
    close: string;
    balanceAria: string;
    shipments: string;
    shipmentsEmpty: string;
    shipmentLine: string;
    /** Remessa estornada (29/12/2026, front oficial): a linha riscada e "estornada em {date}". */
    shipmentReversed: string;
    closedInfo: string;
    concludedInfo: string;
  };
  balance: { item: string; purchased: string; received: string; balance: string };
  pending: {
    title: string;
    reasonOne: string;
    reasonMany: string;
    nextStep: string;
    item: string;
    link: string;
  };
  empty: {
    title: string;
    description: string;
    filteredTitle: string;
    filteredDescription: string;
    /** Próxima ação do estado vazio guiado (07/12/2026): abre os documentos recebidos. */
    action: string;
  };
  /** Busca da lista (`ListToolbar`; 07/12/2026). */
  searchPlaceholder: string;
  closeDialog: {
    title: string;
    description: string;
    summary: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    counter: string;
    confirm: string;
    done: string;
  };
  blocks: {
    noDelivery: { reason: string; nextStep: string };
    overBalance: { reason: string; nextStep: string };
    /** Entrega futura de insumo sem safra (07/12/2026): "{product}". */
    harvestRequired: { reason: string; nextStep: string };
  };
  close: {
    errors: { notOpen: string; permission: string; reason: string; reasonLength: string };
  };
  errors: { notFound: string };
}
