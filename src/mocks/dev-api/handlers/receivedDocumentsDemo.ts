// -----------------------------------------------------------------------------
// DEV MOCKS — Documentos recebidos (T-12, ESP-18) e nota de entrada por conferência (T-13, ESP-19); onda F7a da
// fila fiscal (03/12/2026; não portar). Só com `FISCAL_PROTOTYPE`. Nenhuma captura nem manifestação real: a lista
// nasce de documentos fictícios (fornecedores, CNPJ e CPF inventados com dígito válido) e do XML enviado na tela.
//
// Fonte única:
//   - a ORDEM DE COMPRA continua a fonte do saldo (`purchaseOrdersDemo.ts`): a nota lê as ordens em aberto do
//     fornecedor, vincula pelo mesmo caminho do "Vincular nota" e lê de volta a situação pelo `document_uuid` gravado
//     na nota da Ordem (D-26: só a nota casada baixa o saldo). A nota de entrada nunca vai à alçada (04/12/2026) e a
//     situação "Aguardando aprovação" saiu em 29/12/2026, como no front oficial;
//   - a conferência é a MESMA regra pura da tela (`entryInvoiceCheck.ts`, sobre o motor C-12): o simulador recusa
//     o mesmo que a tela, com a mesma frase (critério geral 11);
//   - Operações e produtos vêm de `fiscalOperationsDemo.ts`, do catálogo de compras e do cadastro de produtos;
//   - onda F7b (03/12/2026): a nota confirmada (lançada ou vinculada) gera o TÍTULO A PAGAR em `payablesDemo.ts`,
//     com as parcelas e o rateio conferidos (ESP-19, aceite 6). Um título só por documento (`payableFromPurchase`, a
//     mesma frase da tela): a recusa vem antes de vincular a nota. O detalhe traz `payable` (o atalho "Ver título a
//     pagar").
//
// Documentos da semente (`demo-rd-NNN`):
//   001 Posto Estrada Real, NF-e 5612: diesel 3.000 L + óleo 15W-40, casa com a 0031 (memória do fornecedor);
//   002 Posto Estrada Real, NF-e 5640: diesel a R$ 6,49 (3,51% acima da 0031) → aceitar registra a diferença;
//   003 Campo Forte, NF-e 30118: ureia 8 t → 0012-2 (sem memória: a descrição sugere o produto);
//   004 AgroNutri, NF-e 77452: NPK 24 t → 0012 tem saldo de 20 t (acima do saldo);
//   005 Campo Forte, NF-e 30131: ureia 4 t, a segunda nota (a memória aprendida na 003 preenche o produto);
//   006 Cerrado Agro, NF-e 9921: inseticida com Operação que exige ordem, sem ordem que case (C-16 com atalho);
//   007 AgroNutri, NF-e 77310: já lançada e vinculada à 0012 (20 t);
//   008 Transportes Rio Grande, NFS-e 1185: frete de insumos dentro do município, despesa direta (sem ordem);
//   009 TratorMaq, NFS-e 418: os dois serviços da 0024 (a ordem só aparece depois de aprovada a Cotação);
//   010 AgroNutri, NF-e 77501: adjuvante 10 + 2 de bonificação (CFOP 5910) → 0030 (Q-27, PR-7, PR-8);
//   011 Sementes Brasil Central, NF-e 11873: a lançar (até 04/12/2026 era ignorada; presunção 13 tirou "Ignorar").
// 04/12/2026 (decisões do dono): o CT-e recebido não entra nesta lista (fica em Gestão Fiscal › CT-e › Manifestar CTe);
// cada documento traz o emissor da fazenda que o recebeu (destinatário), e a lista filtra por ele. A Santa Rita tem
// dois emissores (Joaquim e Pedro Ferreira Lima): 005, 008 e 011 são do Pedro; as da Boa Vista, da Boa Vista Grãos.
//
// Onda F8 (03/12/2026; ESP-16 e ESP-20): a Operação diz o efeito. Entrega futura gera o título e abre o saldo em
// `futureDeliveryDemo.ts`, sem mexer no estoque; simples remessa entra no estoque, baixa o saldo e não gera título
// (a mesma regra pura da tela, `utils/futureDeliveryBalance.ts`). A nota lançada cuja Operação tem devolução oferece
// "Devolver" (`returnable`; a devolução mora em `returnsDemo.ts`, que lê `demoEntryReturnSource`). As notas lançadas
// da semente passam pela MESMA confirmação da tela na carga (`seedF8Launches`), com a data da semente:
//   012 Campo Forte, NF-e 30144: 50 herbicidas a R$ 1.240 com ICMS, IPI, PIS e COFINS, lançada (devolução de 10);
//   013 AgroVale, NF-e 8801: entrega futura de 100 SC de soja (CFOP 6922), lançada → saldo aberto e título;
//   014 AgroVale, NF-e 8834: remessa de 40 SC (CFOP 6117), lançada → saldo de 60 SC;
//   015 AgroVale, NF-e 8862: remessa de 70 SC, a lançar (passa do saldo: bloqueada);
//   016 AgroVale, NF-e 8875: remessa de 60 SC, a lançar (zera o saldo e conclui a entrega futura);
//   017 AgroVale, NF-e 8851: remessa de 20 SC de milho sem entrega futura (em destaque no painel do saldo);
//   018 AgroVale, NF-e 8890: entrega futura de 50 SC de milho, a lançar (depois dela, a 017 casa);
//   019 Campo Forte, NF-e 30090: entrega futura de 40 t de NPK 08-28-16 (Safra 2025/2026), lançada e em aberto.
//
// 29/12/2026 (front oficial): a 009 soma IBS e CBS no total do documento (dois totais a pagar) e entra a
//   020 TratorMaq, NF-e 2231: 2 pulverizadores de barras, item de patrimônio (pede a família do bem).
// A nota digitada pode ser excluída enquanto não for lançada, tem os itens editáveis até confirmar e, quando é
// serviço, entra como NFS-e.
//
// Onda F10 (03/12/2026; ESP-27): a última busca do emissor Boa Vista Grãos (GO) falhou há 40 minutos; a lista mostra a
// falha e a próxima tentativa, e o sino avisa quem manifesta e quem cuida do emissor (`demoCaptureFailures`).
//
// Caminhos (todos sob /prototype/received-documents):
//   GET  /                lista (view, kind, issuer, search, page) com as contagens, a captura (e os emissores com
//                         falha) e os emissores; com `page`, 20 por página
//   GET  /filters · POST /filters · DELETE /filters/:uuid   filtros salvos da pessoa (cabeçalho X-Prototype-User)
//   POST /manifest        manifestação em lote (até 20; só NF-e; justificativa em desconhecimento e não realizada)
//   POST /upload          XML enviado na tela (NF-e ou NFS-e; CT-e é recusado com o caminho da Manifestar CTe)
//   POST /manual          nota sem XML (07/12/2026; substitui a PF7-7): dados digitados e motivo obrigatório; entra na
//                         fila com a origem "digitada", sem XML para baixar e sem manifestação
//   GET  /options         Operações de entrada, produtos e armazéns da nota de entrada (e fornecedores e unidades)
//   GET  /:uuid · GET /:uuid/xml · GET /:uuid/danfe   (sem "ignorar" desde 04/12/2026, presunção 13)
//   DELETE /:uuid         exclui a nota digitada não lançada
//   POST /:uuid/items · DELETE /:uuid/items/:key   itens da nota digitada, até confirmar
//   POST /:uuid/shares    rateio dos padrões para os itens sem linha de ordem
//   POST /:uuid/draft     rascunho · POST /:uuid/confirm   confirma a entrada (confere de novo; recusa com a frase)
// -----------------------------------------------------------------------------

import type { MockResult, MockRoute } from '../index';

import { languageFiscalKit as KIT } from '@/constants/languages/languagePtBr/languageFiscalKit';
import { languageFiscalOperations } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import { languageReceivedDocuments as PT } from '@/constants/languages/languagePtBr/languageReceivedDocuments';

import { isPurchaseType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import {
  apportionmentLinesToRows,
  entryCheck,
  entryProblemText,
  findProduct,
  initialEntryDraft,
  type EntryProblemTexts,
  memoryHit,
  sameProductName,
  suggestOrder,
  withDocumentItems,
  withManualItems,
  withOrder,
} from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import { entryItemRtc } from '@/pages/Fiscal/prototype/entryInvoiceTaxes';
import type { PendingShipment } from '@/pages/Fiscal/prototype/futureDeliveryService';
import {
  type EntrySource,
  MANUAL_DOCUMENT_TYPES,
  MANUAL_ENTRY_REASONS,
  type ManualDocumentType,
  type ManualEntryInput,
  manualEntryProblems,
  manualEntryProblemText,
  type ManualEntryReason,
  type ManualNoteItemInput,
  type ManualNoteItemProblem,
  manualNoteItemProblems,
} from '@/pages/Fiscal/prototype/manualEntryRules';
import {
  isPendingLaunch,
  type LaunchState,
  MANIFEST_BATCH_MAX,
  MANIFEST_EVENTS,
  MANIFEST_NEEDS_REASON,
  MANIFEST_REASON_MAX,
  MANIFEST_REASON_MIN,
  type ManifestEvent,
  type ManifestState,
  type ReceivedKind,
  RECEIVED_PER_PAGE,
  RECEIVED_VIEWS,
  type ReceivedView,
  viewIncludes,
} from '@/pages/Fiscal/prototype/receivedDocumentsRules';
// Só tipos do serviço: o serviço importa o cliente HTTP, que importa este simulador.
import type {
  EntryApportionmentRow,
  EntryDocItem,
  EntryDocument,
  EntryDocumentDetail,
  EntryDraft,
  EntryDraftItem,
  EntryHistoryEntry,
  EntryLaunchRecord,
  EntryMemoryHit,
  EntryOperationOption,
  EntryOptions,
  EntryOrderView,
  EntryProductOption,
  EntryWarehouseOption,
  ReceivedDocumentRow,
  ReceivedList,
  ReceivedListFilter,
  ReceivedSupplier,
  SavedReceivedFilter,
} from '@/pages/Fiscal/prototype/receivedDocumentsService';
import { type ApportionmentCategory, type ApportionmentOrigin, round2 } from '@/utils/apportionmentRules';
import type { ApportionmentShare, EntryInstallment } from '@/utils/entryInvoiceFinance';
import { todayYmd } from '@/utils/fiscalCodeRules';
import type { PayableDraft } from '@/utils/payableFromPurchase';
import { type ReturnSourceState, returnSourceExhausted, type ReturnTaxes } from '@/utils/returnBalance';
import { rememberProduct, type SupplierProductMemoryEntry } from '@/utils/supplierProductMemory';

import {
  DEMO_F8_OPERATION,
  DEMO_FINANCIAL_CATEGORY,
  DEMO_OPERATION,
  demoOperations,
  demoOperationTypeByUuid,
  demoOperationTypeLinks,
  demoOperationTypeRule,
} from './fiscalOperationsDemo';
import {
  demoFutureDeliveriesOf,
  demoFutureDeliveryHarvestRefusal,
  demoOpenFutureDelivery,
  demoReceiveShipment,
  demoSeedReversedShipment,
  FUTURE_DELIVERY_TEXTS,
  registerPendingShipments,
  resetFutureDeliveryDemo,
} from './futureDeliveryDemo';
import { demoHarvests } from './nfeDemo';
import {
  type DemoReceivingIssuer,
  demoIssuerVisible,
  demoReceivingIssuerByDocument,
  demoReceivingIssuers,
  demoSeedReceivingIssuer,
} from './issuersDemo';
import { demoApportionmentCategory } from './managementStructureDemo';
import { demoCreatePayable, demoPayableOfDocument, demoPayableProblem, resetPayablesDemo } from './payablesDemo';
import {
  demoCreatedProducts,
  demoLearnSupplierCode,
  demoProductsOfSupplier,
  resetProductFiscalDemo,
} from './productFiscalDemo';
import {
  type DemoEntryOrder,
  demoEntryCatalogProduct,
  demoEntryDefaultShares,
  demoEntryLinkState,
  demoEntryOpenOrders,
  demoEntryOrder,
  demoEntryProviders,
  demoLinkEntryInvoice,
  demoPurchaseProducts,
} from './purchaseOrdersDemo';
import { DEMO_FARMS } from './purchaseParametersDemo';

const BASE = '\\/prototype\\/received-documents';
const route = (suffix: string) => new RegExp(`^${BASE}${suffix}$`);

const refuse = (message: string): MockResult => ({ status: 422, body: null, asError: true, message, errors: null });
const notFound = (): MockResult => ({ status: 404, body: null, asError: true, message: PT.entry.errors.notFound, errors: null });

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

const fill = (template: string, params: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, name: string) => (params[name] === undefined ? whole : String(params[name])));

const pad = (n: number) => String(n).padStart(2, '0');
const nowIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const authorOf = (body: Record<string, any>) => String(body.author?.name ?? '').trim() || 'Usuário';

const money = (value: number) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const quantityText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

const PROBLEM_TEXTS: EntryProblemTexts = {
  blocks: PT.entry.blocks,
  fiscalOperations: languageFiscalOperations,
  apportionment: KIT.apportionment.errors,
  money,
  // Onda F8: a remessa sem entrega futura ou acima do saldo (a mesma frase da tela).
  futureDelivery: FUTURE_DELIVERY_TEXTS,
  quantity: quantityText,
};

// ---- fornecedores, fazendas, produtos e armazéns ---------------------------------------------------------------

const SANTA_RITA = { uuid: DEMO_FARMS.SANTA_RITA.uuid, name: DEMO_FARMS.SANTA_RITA.description };
const BOA_VISTA = { uuid: DEMO_FARMS.BOA_VISTA.uuid, name: DEMO_FARMS.BOA_VISTA.description };

function supplierOf(uuid: string): ReceivedSupplier {
  const found = demoEntryProviders().find((provider) => provider.uuid === uuid);
  return found ? { uuid: found.uuid, name: found.name, document: found.document } : { uuid: null, name: '—', document: '' };
}

const WAREHOUSES: EntryWarehouseOption[] = [
  { uuid: 'demo-wh-001', name: 'Depósito de insumos — Santa Rita', farm_uuid: SANTA_RITA.uuid, kind: 'insumos' },
  { uuid: 'demo-wh-002', name: 'Almoxarifado da oficina — Santa Rita', farm_uuid: SANTA_RITA.uuid, kind: 'oficina' },
  { uuid: 'demo-wh-003', name: 'Depósito de insumos — Boa Vista', farm_uuid: BOA_VISTA.uuid, kind: 'insumos' },
  { uuid: 'demo-wh-004', name: 'Almoxarifado da oficina — Boa Vista', farm_uuid: BOA_VISTA.uuid, kind: 'oficina' },
];

/** 29/12/2026: famílias de bens (fictícias), para o item de patrimônio. */
const ASSET_FAMILIES = [
  { uuid: 'demo-af-001', name: 'Tratores' },
  { uuid: 'demo-af-002', name: 'Implementos agrícolas' },
  { uuid: 'demo-af-003', name: 'Pulverizadores' },
  { uuid: 'demo-af-004', name: 'Equipamentos de irrigação' },
  { uuid: 'demo-af-005', name: 'Móveis e equipamentos de escritório' },
];

/** A última família usada para cada produto (nome do produto → família): a sugestão do próximo item. */
const initialAssetFamilies = (): Record<string, string> => ({ 'Plantadeira 9 linhas': 'demo-af-002' });
let lastAssetFamilies = initialAssetFamilies();

function entryOptions(): EntryOptions {
  const operations: EntryOperationOption[] = demoOperations()
    .filter((operation) => operation.is_enabled)
    .flatMap((operation) => {
      const rule = demoOperationTypeRule(operation.uuid);
      if (!rule || rule.direction !== 'entrada') return [];
      // Ajustes fiscais de 18–21/12/2026 (como o oficial, `document: 'nfe_in'`): a nota de entrada de mercadoria não
      // oferece Operação de Serviço nem de Frete (características do Tipo; o CT-e e a nota de serviço são outro documento).
      const characteristics = demoOperationTypeByUuid(rule.uuid)?.characteristics;
      if (characteristics?.is_service || characteristics?.is_freight) return [];
      // Onda F8 (ESP-20): o Tipo entregue por outro é a entrega futura; o que entrega outro é a simples remessa (que
      // não é compra, mas entra pela nota de entrada).
      const links = demoOperationTypeLinks(rule.uuid);
      const delivery = links.some((link) => link.kind === 'entregue_por')
        ? ('future' as const)
        : links.some((link) => link.kind === 'entrega')
          ? ('shipment' as const)
          : null;
      if (!isPurchaseType(rule) && !delivery) return [];
      return [
        {
          uuid: operation.uuid,
          name: operation.name,
          type_name: rule.name,
          requires_order: operation.requires_purchase_order,
          generates_financial: rule.generates_financial,
          moves_stock: rule.moves_stock,
          item_kind: rule.item_kind,
          accepted_product_types: [...rule.accepted_product_types],
          delivery,
        },
      ];
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const catalog: EntryProductOption[] = demoPurchaseProducts().map((product) => {
    const known = demoEntryCatalogProduct(product.name);
    const warehouse = known?.warehouse ?? false;
    return {
      uuid: product.uuid,
      name: product.name,
      product_type: product.product_type,
      warehouse,
      // Premissa (03/12/2026): lubrificantes e graxas ficam no almoxarifado da oficina; o resto, no depósito.
      warehouse_kind: warehouse ? (known?.category_uuid === DEMO_FINANCIAL_CATEGORY.combustiveis ? 'oficina' : 'insumos') : null,
    };
  });
  const created: EntryProductOption[] = demoCreatedProducts().map((product) => ({
    uuid: product.uuid,
    name: product.name,
    product_type: product.product_type,
    warehouse: product.control_stock,
    warehouse_kind: product.control_stock ? 'insumos' : null,
  }));
  return {
    operations,
    products: [...catalog, ...created]
      .map((product) => ({ ...product, last_asset_family_uuid: lastAssetFamilies[product.name] ?? null }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    warehouses: WAREHOUSES,
    // Presunção 16 (04/12/2026): a safra da entrega futura é escolhida, entre as mesmas da NF-e.
    harvests: demoHarvests(),
    // 07/12/2026: fornecedores e unidades da nota sem XML.
    suppliers: demoEntryProviders()
      .map((provider) => ({ uuid: provider.uuid, name: provider.name, document: provider.document }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    units: MANUAL_UNITS,
    asset_families: ASSET_FAMILIES.map((family) => ({ ...family })),
  };
}

/** Unidades da nota sem XML (as dos documentos da semente, mais cabeça e arroba para a nota de animais). */
const MANUAL_UNITS = ['UN', 'KG', 't', 'L', 'SC', 'CB', '@', 'SV'];

const productUuidByName = (name: string) => demoPurchaseProducts().find((product) => product.name === name)?.uuid ?? `line:${name}`;

// ---- memória do produto por fornecedor ---------------------------------------------------------------------------

const PROV = {
  posto: 'demo-prov-posto',
  campoforte: 'demo-prov-campoforte',
  agronutri: 'demo-prov-agronutri',
  cerrado: 'demo-prov-cerrado',
  sementes: 'demo-prov-sementes',
  riogrande: 'demo-prov-riogrande',
  tratormaq: 'demo-prov-tratormaq',
  /** Onda F8: o fornecedor da entrega futura (de `purchaseOrdersDemo.ts`, sem ordem em aberto). */
  agrovale: 'demo-prov-agrovale',
} as const;

const learned = (supplier: string, code: string, product: string, operation: string, at: string): SupplierProductMemoryEntry => ({
  supplier_uuid: supplier,
  supplier_code: code,
  product: { uuid: productUuidByName(product), name: product },
  operation_uuid: operation,
  learned_at: at,
  learned_by: 'Helena Prado',
  corrections: [],
});

function initialMemory(): SupplierProductMemoryEntry[] {
  return [
    learned(PROV.posto, 'DS10-A', 'Diesel S10', DEMO_OPERATION.combustiveis, '2026-10-14T09:20:00'),
    learned(PROV.posto, 'LUB-15W40-20', 'Óleo 15W-40', DEMO_OPERATION.combustiveis, '2026-10-14T09:20:00'),
    learned(PROV.agronutri, 'AN-NPK200520', 'NPK 20-05-20', DEMO_OPERATION.fertilizantes, '2026-11-25T10:12:00'),
    learned(PROV.agronutri, 'AN-ADJ-FIXA5', 'Adjuvante Fixa+ 5 L', DEMO_OPERATION.defensivos, '2026-09-02T15:40:00'),
    learned(PROV.cerrado, 'CA-INS-LAG-1L', 'Inseticida lagarta', DEMO_OPERATION.defensivos, '2026-08-21T11:05:00'),
    learned(PROV.riogrande, 'FRT-TON', 'Frete de insumos (t)', DEMO_OPERATION.freteInsumos, '2026-10-20T08:30:00'),
    // Onda F8: o fornecedor da entrega futura e a Campo Forte já conhecidas (a Operação da entrega futura e da remessa vem do CFOP).
    learned(PROV.agrovale, 'AV-SOJA-TMG7063', 'Soja TMG 7063', DEMO_F8_OPERATION.entregaFutura, '2025-09-12T10:00:00'),
    learned(PROV.agrovale, 'AV-MILHO-AG8480', 'Milho híbrido', DEMO_F8_OPERATION.entregaFutura, '2025-09-12T10:00:00'),
    learned(PROV.campoforte, 'CF-HERB-PRE20', 'Herbicida pré-emergente', DEMO_F8_OPERATION.defensivosBalcao, '2026-05-14T09:30:00'),
    learned(PROV.campoforte, 'CF-NPK082816', 'NPK 08-28-16', DEMO_F8_OPERATION.entregaFutura, '2026-05-14T09:30:00'),
  ];
}

let memory: SupplierProductMemoryEntry[] = initialMemory();

function memoryHitsOf(supplierUuid: string | null): EntryMemoryHit[] {
  if (!supplierUuid) return [];
  const remembered = memory
    .filter((entry) => entry.supplier_uuid === supplierUuid)
    .map((entry) => ({
      supplier_code: entry.supplier_code,
      product: { uuid: entry.product.uuid.startsWith('line:') ? null : entry.product.uuid, name: entry.product.name },
      operation_uuid: entry.operation_uuid,
    }));
  // 29/12/2026 (front oficial): o código cadastrado na aba "Códigos nos fornecedores" do produto também vale na nota.
  const known = new Set(remembered.map((hit) => hit.supplier_code.trim().toUpperCase()));
  const catalog = new Map(demoPurchaseProducts().map((product) => [product.uuid, product.name]));
  const registered = demoProductsOfSupplier(supplierUuid)
    .filter((link) => link.supplier_code && !known.has(link.supplier_code.trim().toUpperCase()) && catalog.has(link.product_uuid))
    .map((link) => ({
      supplier_code: link.supplier_code as string,
      product: { uuid: link.product_uuid, name: catalog.get(link.product_uuid) as string },
      operation_uuid: null,
    }));
  return [...remembered, ...registered];
}

// ---- documentos --------------------------------------------------------------------------------------------------

interface DemoReceivedDocument {
  uuid: string;
  kind: ReceivedKind;
  number: string;
  series: string | null;
  access_key: string | null;
  supplier: ReceivedSupplier;
  farm: { uuid: string; name: string } | null;
  /** O emissor da fazenda que recebeu o documento (destinatário). */
  issuer: DemoReceivingIssuer | null;
  issued_at: string;
  value: number;
  manifest: ManifestState | null;
  items: EntryDocItem[];
  duplicates: EntryInstallment[];
  draft: EntryDraft | null;
  launch_record: EntryLaunchRecord | null;
  history: EntryHistoryEntry[];
  /**
   * A base do título a pagar (valor, parcelas, parte de estoque e rateio confirmados). Onda F7b: o título nasce
   * daqui em `payablesDemo.ts` quando a nota fica lançada ou vinculada.
   */
  payable: { value: number; stock: number; installments: EntryInstallment[]; apportionment: EntryApportionmentRow[] } | null;
  /** 07/12/2026: nota sem XML (digitada), com o motivo. Ausente = veio do XML. */
  source?: EntrySource;
  manual_reason?: ManualEntryReason | null;
  manual_reason_text?: string | null;
  /** 29/12/2026: XML enviado pela tela (ausente = capturado), valores fora dos itens e IBS/CBS no total. */
  uploaded?: boolean;
  charges?: EntryDocument['charges'];
  rtc_in_total?: boolean;
}

/** Chave de acesso de 44 dígitos com o dígito verificador (módulo 11), como a da SEFAZ. */
function accessKey(uf: string, issuedAt: string, document: string, model: string, series: string, number: string, code: string): string {
  const ym = issuedAt.slice(2, 4) + issuedAt.slice(5, 7);
  const base = `${uf}${ym}${document.replace(/\D/g, '').padStart(14, '0')}${model}${series.padStart(3, '0')}${number.padStart(9, '0')}1${code.padStart(8, '0')}`;
  let weight = 2;
  let sum = 0;
  for (let i = base.length - 1; i >= 0; i -= 1) {
    sum += Number(base[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const rest = sum % 11;
  return `${base}${rest < 2 ? 0 : 11 - rest}`;
}

const NO_TAX = { icms: 0, ipi: 0, pis: 0, cofins: 0 };

function docItem(
  key: string,
  supplierCode: string,
  description: string,
  fiscal: { ncm: string | null; cfop: string | null; unit: string },
  quantity: number,
  unitPrice: number,
  taxes: EntryDocItem['taxes'] = NO_TAX
): EntryDocItem {
  return {
    key,
    supplier_code: supplierCode,
    description,
    ncm: fiscal.ncm,
    cfop: fiscal.cfop,
    unit: fiscal.unit,
    quantity,
    unit_price: unitPrice,
    total: round2(quantity * unitPrice),
    taxes,
  };
}

interface SeedInput {
  n: number;
  kind: ReceivedKind;
  number: string;
  series: string | null;
  uf: string;
  provider: string;
  farm: { uuid: string; name: string };
  /** Emissor da semente (1 Joaquim, 2 Boa Vista Grãos, 3 Pedro); sem ele, o da fazenda (1 ou 2). */
  issuer?: number;
  issued_at: string;
  manifest: ManifestState | null;
  items: EntryDocItem[];
  duplicates?: { due_date: string; value: number }[];
  charges?: EntryDocument['charges'];
  rtc_in_total?: boolean;
}

const uuidOfDoc = (n: number) => `demo-rd-${String(n).padStart(3, '0')}`;

function seedDocument(input: SeedInput): DemoReceivedDocument {
  const supplier = supplierOf(input.provider);
  const value = round2(input.items.reduce((sum, item) => sum + item.total + (input.rtc_in_total ? entryItemRtc(item) : 0), 0));
  const model = input.kind === 'nfe' ? '55' : '';
  const uuid = uuidOfDoc(input.n);
  const capturedAt = `${input.issued_at}T18:${pad(10 + input.n)}:00`;
  return {
    uuid,
    kind: input.kind,
    number: input.number,
    series: input.series,
    access_key: model
      ? accessKey(input.uf, input.issued_at, supplier.document, model, input.series ?? '1', input.number, String(41700000 + input.n * 137))
      : null,
    supplier,
    farm: input.farm,
    issuer: demoSeedReceivingIssuer(input.issuer ?? (input.farm.uuid === BOA_VISTA.uuid ? 2 : 1)),
    issued_at: input.issued_at,
    value,
    manifest: input.manifest,
    items: input.items,
    duplicates: (input.duplicates ?? []).map((row, index) => ({ seq: index + 1, due_date: row.due_date, value: row.value })),
    charges: input.charges,
    rtc_in_total: input.rtc_in_total,
    draft: null,
    launch_record: null,
    history: [
      { kind: 'captured', at: capturedAt, by: '', params: {} },
      ...(input.manifest && input.manifest !== 'pending'
        ? [{ kind: 'manifested' as const, at: `${input.issued_at}T19:05:00`, by: 'Helena Prado', params: { event: input.manifest } }]
        : []),
    ],
    payable: null,
  };
}

const FUEL = { ncm: '27101921', cfop: '5656', unit: 'L' };
const LUBE = { ncm: '27101932', cfop: '5102', unit: 'UN' };
const UREA = { ncm: '31021010', cfop: '6101', unit: 't' };
const NPK = { ncm: '31052000', cfop: '5101', unit: 't' };
const PESTICIDE = { ncm: '38089119', cfop: '5102', unit: 'L' };
const ADJUVANT = { ncm: '38089329', cfop: '5102', unit: 'UN' };
const ADJUVANT_BONUS = { ncm: '38089329', cfop: '5910', unit: 'UN' };
/** Frete dentro do município: NFS-e, sem NCM nem CFOP (04/12/2026; o CT-e recebido fica na Manifestar CTe). */
const FREIGHT = { ncm: null, cfop: null, unit: 't' };
const SERVICE = { ncm: null, cfop: null, unit: 'SV' };
const SEED = { ncm: '12019000', cfop: '5101', unit: 'SC' };
// Onda F8: compra no balcão, entrega futura (x922) e simples remessa (x117) — CFOP de quem vende.
const HERBICIDE = { ncm: '38089329', cfop: '5102', unit: 'UN' };
const SOY_FUTURE = { ncm: '12019000', cfop: '6922', unit: 'SC' };
const SOY_SHIPMENT = { ncm: '12019000', cfop: '6117', unit: 'SC' };
const CORN_FUTURE = { ncm: '10051000', cfop: '6922', unit: 'SC' };
const CORN_SHIPMENT = { ncm: '10051000', cfop: '6117', unit: 'SC' };
const NPK_FUTURE = { ncm: '31052000', cfop: '6922', unit: 't' };
const SPRAYER = { ncm: '84244900', cfop: '5102', unit: 'UN' };

function initialDocuments(): DemoReceivedDocument[] {
  const docs = [
    seedDocument({
      n: 1,
      kind: 'nfe',
      number: '5612',
      series: '1',
      uf: '17',
      provider: PROV.posto,
      farm: SANTA_RITA,
      issued_at: '2026-12-01',
      manifest: 'awareness',
      items: [
        docItem('i1', 'DS10-A', 'OLEO DIESEL S10 COMUM', FUEL, 3000, 6.27),
        docItem('i2', 'LUB-15W40-20', 'OLEO LUBRIFICANTE 15W40 BALDE 20L', LUBE, 4, 489, { icms: 352.08, ipi: 0, pis: 32.27, cofins: 148.66 }),
      ],
      duplicates: [{ due_date: '2026-12-29', value: 20766 }],
    }),
    seedDocument({
      n: 2,
      kind: 'nfe',
      number: '5640',
      series: '1',
      uf: '17',
      provider: PROV.posto,
      farm: SANTA_RITA,
      issued_at: '2026-12-02',
      manifest: 'pending',
      items: [docItem('i1', 'DS10-A', 'OLEO DIESEL S10 COMUM', FUEL, 2000, 6.49)],
      duplicates: [{ due_date: '2026-12-30', value: 12980 }],
    }),
    seedDocument({
      n: 3,
      kind: 'nfe',
      number: '30118',
      series: '1',
      uf: '52',
      provider: PROV.campoforte,
      farm: SANTA_RITA,
      issued_at: '2026-11-30',
      manifest: 'confirmed',
      items: [docItem('i1', 'CF-UR45-BB', 'UREIA AGRICOLA 45% N BIG BAG', UREA, 8, 3900)],
      duplicates: [{ due_date: '2026-12-30', value: 31200 }],
    }),
    seedDocument({
      n: 4,
      kind: 'nfe',
      number: '77452',
      series: '1',
      uf: '17',
      provider: PROV.agronutri,
      farm: SANTA_RITA,
      issued_at: '2026-12-01',
      manifest: 'awareness',
      items: [docItem('i1', 'AN-NPK200520', 'FERTILIZANTE NPK 20-05-20 GRANULADO', NPK, 24, 3480)],
      duplicates: [
        { due_date: '2026-12-31', value: 27840 },
        { due_date: '2027-01-30', value: 27840 },
        { due_date: '2027-03-01', value: 27840 },
      ],
    }),
    seedDocument({
      n: 5,
      kind: 'nfe',
      number: '30131',
      series: '1',
      uf: '52',
      provider: PROV.campoforte,
      farm: SANTA_RITA,
      issuer: 3,
      issued_at: '2026-12-02',
      manifest: 'pending',
      items: [docItem('i1', 'CF-UR45-BB', 'UREIA AGRICOLA 45% N BIG BAG', UREA, 4, 3900)],
      duplicates: [{ due_date: '2027-01-01', value: 15600 }],
    }),
    seedDocument({
      n: 6,
      kind: 'nfe',
      number: '9921',
      series: '2',
      uf: '17',
      provider: PROV.cerrado,
      farm: SANTA_RITA,
      issued_at: '2026-11-29',
      manifest: 'pending',
      items: [docItem('i1', 'CA-INS-LAG-1L', 'INSETICIDA P/ LAGARTA 1L', PESTICIDE, 20, 210, { icms: 0, ipi: 0, pis: 27.3, cofins: 126 })],
      duplicates: [{ due_date: '2026-12-29', value: 4200 }],
    }),
    seedDocument({
      n: 7,
      kind: 'nfe',
      number: '77310',
      series: '1',
      uf: '17',
      provider: PROV.agronutri,
      farm: SANTA_RITA,
      issued_at: '2026-11-24',
      manifest: 'confirmed',
      items: [docItem('i1', 'AN-NPK200520', 'FERTILIZANTE NPK 20-05-20 GRANULADO', NPK, 20, 3480)],
    }),
    seedDocument({
      n: 8,
      kind: 'nfse',
      number: '1185',
      series: null,
      uf: '17',
      provider: PROV.riogrande,
      farm: SANTA_RITA,
      issuer: 3,
      issued_at: '2026-12-01',
      manifest: null,
      items: [docItem('i1', 'FRT-TON', 'FRETE MUNICIPAL DE INSUMOS - TONELADA', FREIGHT, 20, 120)],
      duplicates: [{ due_date: '2026-12-16', value: 2400 }],
    }),
    seedDocument({
      n: 9,
      kind: 'nfse',
      number: '418',
      series: null,
      uf: '17',
      provider: PROV.tratormaq,
      farm: BOA_VISTA,
      issued_at: '2026-12-02',
      manifest: null,
      items: [
        {
          ...docItem('i1', 'SRV-REV-MOT', 'REVISAO GERAL DO MOTOR TRATOR JD 6125J', SERVICE, 1, 12800, { icms: 0, ipi: 0, pis: 83.2, cofins: 384 }),
          extra_taxes: { ibs_uf: 12.8, cbs: 115.2 },
        },
        {
          ...docItem('i2', 'SRV-REG-DISC', 'REGULAGEM E TROCA DE DISCOS PLANTADEIRA 12 LINHAS', SERVICE, 1, 4600, { icms: 0, ipi: 0, pis: 29.9, cofins: 138 }),
          extra_taxes: { ibs_uf: 4.6, cbs: 41.4 },
        },
      ],
      // 29/12/2026: o documento soma IBS e CBS no total (R$ 17.400,00 + R$ 174,00).
      rtc_in_total: true,
      duplicates: [{ due_date: '2027-01-01', value: 17574 }],
    }),
    seedDocument({
      n: 10,
      kind: 'nfe',
      number: '77501',
      series: '1',
      uf: '17',
      provider: PROV.agronutri,
      farm: SANTA_RITA,
      issued_at: '2026-12-02',
      manifest: 'pending',
      items: [
        docItem('i1', 'AN-ADJ-FIXA5', 'ADJUVANTE FIXA+ 5L', ADJUVANT, 10, 89),
        docItem('i2', 'AN-ADJ-FIXA5', 'ADJUVANTE FIXA+ 5L - BONIFICACAO', ADJUVANT_BONUS, 2, 89),
      ],
      duplicates: [
        { due_date: '2026-12-31', value: 445 },
        { due_date: '2027-01-30', value: 445 },
      ],
    }),
    seedDocument({
      n: 11,
      kind: 'nfe',
      number: '11873',
      series: '1',
      uf: '52',
      provider: PROV.sementes,
      farm: SANTA_RITA,
      issuer: 3,
      issued_at: '2026-11-27',
      manifest: 'awareness',
      items: [docItem('i1', 'SBC-SOJA-TMG', 'SEMENTE DE SOJA TMG 7063 IPRO', SEED, 40, 315)],
      duplicates: [{ due_date: '2026-12-27', value: 12600 }],
    }),
    // ---- Onda F8 (03/12/2026): devolução de compra e entrega futura ----
    seedDocument({
      n: 12,
      kind: 'nfe',
      number: '30144',
      series: '1',
      uf: '52',
      provider: PROV.campoforte,
      farm: BOA_VISTA,
      issued_at: '2026-11-18',
      manifest: 'confirmed',
      items: [
        docItem('i1', 'CF-HERB-PRE20', 'HERBICIDA PRE-EMERGENTE GL 20L', HERBICIDE, 50, 1240, {
          icms: 4340,
          ipi: 3100,
          pis: 1023,
          cofins: 4712,
        }),
      ],
      // O desconto do documento compensa o IPI: o total segue o dos itens.
      charges: { discount: 3100 },
      duplicates: [
        { due_date: '2026-12-18', value: 31000 },
        { due_date: '2027-01-17', value: 31000 },
      ],
    }),
    seedDocument({
      n: 13,
      kind: 'nfe',
      number: '8801',
      series: '1',
      uf: '31',
      provider: PROV.agrovale,
      farm: SANTA_RITA,
      issued_at: '2026-10-05',
      manifest: 'confirmed',
      items: [docItem('i1', 'AV-SOJA-TMG7063', 'SEMENTE SOJA TMG 7063 IPRO SC 40KG', SOY_FUTURE, 100, 315)],
      duplicates: [
        { due_date: '2026-12-04', value: 15750 },
        { due_date: '2027-01-03', value: 15750 },
      ],
    }),
    seedDocument({
      n: 14,
      kind: 'nfe',
      number: '8834',
      series: '1',
      uf: '31',
      provider: PROV.agrovale,
      farm: SANTA_RITA,
      issued_at: '2026-11-10',
      manifest: 'confirmed',
      items: [docItem('i1', 'AV-SOJA-TMG7063', 'SEMENTE SOJA TMG 7063 IPRO SC 40KG', SOY_SHIPMENT, 40, 315)],
    }),
    seedDocument({
      n: 15,
      kind: 'nfe',
      number: '8862',
      series: '1',
      uf: '31',
      provider: PROV.agrovale,
      farm: SANTA_RITA,
      issued_at: '2026-12-01',
      manifest: 'awareness',
      items: [docItem('i1', 'AV-SOJA-TMG7063', 'SEMENTE SOJA TMG 7063 IPRO SC 40KG', SOY_SHIPMENT, 70, 315)],
    }),
    seedDocument({
      n: 16,
      kind: 'nfe',
      number: '8875',
      series: '1',
      uf: '31',
      provider: PROV.agrovale,
      farm: SANTA_RITA,
      issued_at: '2026-12-02',
      manifest: 'pending',
      items: [docItem('i1', 'AV-SOJA-TMG7063', 'SEMENTE SOJA TMG 7063 IPRO SC 40KG', SOY_SHIPMENT, 60, 315)],
    }),
    seedDocument({
      n: 17,
      kind: 'nfe',
      number: '8851',
      series: '1',
      uf: '31',
      provider: PROV.agrovale,
      farm: SANTA_RITA,
      issued_at: '2026-11-26',
      manifest: 'awareness',
      items: [docItem('i1', 'AV-MILHO-AG8480', 'SEMENTE MILHO HIBRIDO AG 8480 SC 60 MIL', CORN_SHIPMENT, 20, 890)],
    }),
    seedDocument({
      n: 18,
      kind: 'nfe',
      number: '8890',
      series: '1',
      uf: '31',
      provider: PROV.agrovale,
      farm: SANTA_RITA,
      issued_at: '2026-12-02',
      manifest: 'pending',
      items: [docItem('i1', 'AV-MILHO-AG8480', 'SEMENTE MILHO HIBRIDO AG 8480 SC 60 MIL', CORN_FUTURE, 50, 890)],
      duplicates: [{ due_date: '2027-01-01', value: 44500 }],
    }),
    seedDocument({
      n: 19,
      kind: 'nfe',
      number: '30090',
      series: '1',
      uf: '52',
      provider: PROV.campoforte,
      farm: SANTA_RITA,
      issued_at: '2026-06-20',
      manifest: 'confirmed',
      items: [docItem('i1', 'CF-NPK082816', 'FERTILIZANTE NPK 08-28-16 GRANULADO', NPK_FUTURE, 40, 3350)],
      duplicates: [{ due_date: '2027-03-15', value: 134000 }],
    }),
    // ---- 29/12/2026 (front oficial): item de patrimônio ----
    seedDocument({
      n: 20,
      kind: 'nfe',
      number: '2231',
      series: '1',
      uf: '17',
      provider: PROV.tratormaq,
      farm: SANTA_RITA,
      issued_at: '2026-11-28',
      manifest: 'awareness',
      items: [
        docItem('i1', 'TM-PULV-2000', 'PULVERIZADOR DE BARRAS 2.000 L', SPRAYER, 2, 86000, {
          icms: 20640,
          ipi: 0,
          pis: 2838,
          cofins: 13072,
        }),
      ],
      duplicates: [
        { due_date: '2027-01-28', value: 86000 },
        { due_date: '2027-02-28', value: 86000 },
      ],
    }),
  ];
  // 007: lançada e vinculada à 0012 (a nota 77310 da Ordem tem `document_uuid: 'demo-rd-007'`).
  const launched = docs[6];
  launched.launch_record = {
    at: '2026-11-25T10:12:00',
    by: 'Helena Prado',
    state: 'linked',
    order: demoEntryLinkState(launched.uuid)?.order ?? null,
    draft: { order_uuid: null, order_origin: null, items: [], installments: null, apportionment: null, apportionment_adjusted_by: null },
  };
  launched.history.push(
    { kind: 'launched', at: '2026-11-25T10:12:00', by: 'Helena Prado', params: {} },
    { kind: 'linked', at: '2026-11-25T10:12:00', by: 'Helena Prado', params: { code: '0012' } },
    { kind: 'memory_learned', at: '2026-11-25T10:12:00', by: 'Helena Prado', params: { code: 'AN-NPK200520', product: 'NPK 20-05-20' } }
  );
  // 011: até 04/12/2026 vinha ignorada; desde a decisão do dono (presunção 13) não há "Ignorar" e ela fica na fila a
  // lançar, como todo documento.
  return docs;
}

let documents: DemoReceivedDocument[] = initialDocuments();
let uploadCounter = 100;

const findDocument = (uuid: string) => documents.find((doc) => doc.uuid === uuid);

// ---- ordens (fonte única: purchaseOrdersDemo) ------------------------------------------------------------------

/** Categoria do rateio com a classificação e a conta (da estrutura gerencial). */
const fullCategory = (category: { uuid: string; name: string } | null): ApportionmentCategory | null =>
  category ? (demoApportionmentCategory(category.uuid) ?? { uuid: category.uuid, name: category.name, classification: null }) : null;

function orderViewOf(order: DemoEntryOrder): EntryOrderView {
  return {
    uuid: order.uuid,
    code: order.code,
    status: order.status,
    provider_uuid: order.provider_uuid,
    provider_name: order.provider_name,
    farm: { uuid: order.farm.uuid, description: order.farm.description },
    operation: order.operation,
    cancelled: order.cancelled,
    open: order.open,
    lines: order.lines.map((line) => ({
      uuid: line.uuid,
      index: line.index,
      product: line.product,
      description: line.description,
      operation_uuid: line.operation_uuid,
      operation: line.operation,
      quantity: line.quantity,
      received_quantity: line.received_quantity,
      cancelled: line.cancelled,
      unit_price: line.unit_price,
      generates_financial: line.generates_financial,
      registered: !!demoEntryCatalogProduct(line.product),
      apportionment: line.apportionment.map((share) => ({ ...share, category: fullCategory(share.category), origin: 'document' as const })),
      taxes: line.taxes ? { ibs: line.taxes.ibs, cbs: line.taxes.cbs } : null,
    })),
    installments: order.installments.map((row) => ({ ...row })),
    existing: order.existing.map((row) => ({ ...row })),
    total: order.total,
  };
}

function ordersFor(doc: DemoReceivedDocument): EntryOrderView[] {
  const open = doc.supplier.uuid ? demoEntryOpenOrders(doc.supplier.uuid).map(orderViewOf) : [];
  const link = demoEntryLinkState(doc.uuid);
  const linkedUuid = link?.order.uuid ?? doc.launch_record?.order?.uuid ?? null;
  if (linkedUuid && !open.some((order) => order.uuid === linkedUuid)) {
    const linked = demoEntryOrder(linkedUuid);
    if (linked) open.push(orderViewOf(linked));
  }
  return open;
}

// ---- título a pagar (onda F7b; `payablesDemo.ts`, regra `payableFromPurchase`) ------------------------------

/** O título que nasce da nota: valor, parte de estoque, parcelas e rateio confirmados, com a ordem vinculada. */
function payableDraftOf(doc: DemoReceivedDocument, order: { uuid: string; code: string } | null): PayableDraft | null {
  const payable = doc.payable;
  if (!payable) return null;
  return {
    origin: 'document',
    document: { uuid: doc.uuid, label: documentLabel(doc) },
    order,
    // Fornecedor fora do cadastro: o título leva o CNPJ/CPF do documento (o cadastro do fornecedor é da nota).
    provider_uuid: doc.supplier.uuid ?? doc.supplier.document,
    value: payable.value,
    stock: payable.stock,
    installments: payable.installments,
    apportionment: payable.apportionment.map((row) => ({
      category: fullCategory(row.category),
      cost_center: row.cost_center,
      value: row.value,
      percent: row.percent,
    })),
  };
}

/** Cria o título da nota; devolve a recusa da regra (a mesma frase da tela) ou `null`. */
function createDocumentPayable(doc: DemoReceivedDocument, order: { uuid: string; code: string } | null, by: string, at: string): string | null {
  const draft = payableDraftOf(doc, order);
  if (!draft || !doc.payable) return null;
  const result = demoCreatePayable({
    draft,
    provider_name: doc.supplier.name,
    farm: doc.farm ? { ...doc.farm } : null,
    description: documentLabel(doc),
    apportionment: doc.payable.apportionment.map((row) => ({ ...row, category: fullCategory(row.category) })),
    installments: doc.payable.installments,
    adjusted: false,
    by,
    at,
  });
  return 'error' in result ? result.error : null;
}

// ---- situação do lançamento (lida da Ordem, sem guardar cópia do saldo) -------------------------------------

function baseDetail(doc: DemoReceivedDocument): Omit<EntryDocumentDetail, 'launch'> {
  const orders = ordersFor(doc);
  const memoryHits = memoryHitsOf(doc.supplier.uuid);
  const open = orders.filter((order) => order.open && !order.cancelled);
  return {
    document: {
      uuid: doc.uuid,
      kind: doc.kind,
      number: doc.number,
      series: doc.series,
      access_key: doc.access_key,
      supplier: { ...doc.supplier },
      farm: doc.farm ? { ...doc.farm } : null,
      issued_at: doc.issued_at,
      value: doc.value,
      manifest: doc.manifest,
      items: doc.items.map((item) => ({
        ...item,
        taxes: { ...item.taxes },
        ...(item.extra_taxes ? { extra_taxes: { ...item.extra_taxes } } : {}),
      })),
      duplicates: doc.duplicates.map((row) => ({ ...row })),
      // 07/12/2026: o emissor que recebeu e a origem do documento (XML ou digitado, com o motivo) vão no cabeçalho.
      issuer: doc.issuer ? { ...doc.issuer } : null,
      source: doc.source ?? 'xml',
      manual_reason: doc.manual_reason ?? null,
      manual_reason_text: doc.manual_reason_text ?? null,
      uploaded: doc.uploaded ?? false,
      charges: { ...doc.charges },
      rtc_in_total: doc.rtc_in_total ?? false,
    },
    updated_at: doc.history[doc.history.length - 1]?.at ?? null,
    updated_by: doc.history[doc.history.length - 1]?.by || null,
    launch_record: doc.launch_record,
    memory: memoryHits,
    orders,
    suggested_order_uuid: suggestOrder(open, doc.items, memoryHits),
    draft: doc.draft,
    history: [...doc.history],
    // Onda F7b: o título a pagar que nasceu desta nota (atalho na tela).
    payable: demoPayableOfDocument(doc.uuid),
    // Onda F8: as entregas futuras do fornecedor (e as que esta nota abriu ou baixou) e a ação "Devolver".
    future_deliveries: demoFutureDeliveriesOf(doc.supplier.uuid, doc.uuid),
    returnable: entryReturnable(doc),
  };
}

const HARD_DIVERGENCE = new Set(['supplier', 'orderCancelled', 'duplicate', 'orderRequired']);

function launchStateOf(doc: DemoReceivedDocument, base: Omit<EntryDocumentDetail, 'launch'>, options: EntryOptions): LaunchState {
  if (demoEntryLinkState(doc.uuid)) return 'linked';
  if (doc.launch_record) return doc.launch_record.state;
  const draft = doc.draft ?? initialEntryDraft({ ...base, launch: 'toLaunch' }, options);
  const check = entryCheck({ document: base.document, launched: false, draft, orders: base.orders, options, shares: {} });
  const hard = check.conference.block_reason;
  if ((hard && HARD_DIVERGENCE.has(hard)) || check.conference.divergent > 0) return 'divergent';
  return doc.draft ? 'draft' : 'toLaunch';
}

/**
 * A nota da semente que já nasce lançada (007) não passou pela conferência: na primeira leitura, monta a ordem como
 * estava antes dela (a quantidade da nota volta ao saldo da linha casada) e o rascunho da conferência, para a
 * consulta mostrar o mesmo que a nota lançada pela tela.
 */
function seedLaunchSnapshot(doc: DemoReceivedDocument, options: EntryOptions): void {
  const record = doc.launch_record;
  if (!record || record.orders || !record.order) return;
  const linked = demoEntryOrder(record.order.uuid);
  if (!linked) return;
  const view = orderViewOf(linked);
  const hits = memoryHitsOf(doc.supplier.uuid);
  const lines = view.lines.map((line) => {
    const back = doc.items
      .filter((item) => {
        const hit = memoryHit(hits, item.supplier_code);
        return !!hit && sameProductName(hit.product.name, line.product);
      })
      .reduce((sum, item) => sum + item.quantity, 0);
    return back > 0 ? { ...line, received_quantity: Math.max(0, round2(line.received_quantity - back)) } : line;
  });
  const before: EntryOrderView = {
    ...view,
    open: true,
    lines,
    existing: view.existing.filter((row) => !(row.number === doc.number && row.series === (doc.series ?? '1'))),
  };
  record.orders = [before];
  if (record.draft.items.length === 0) {
    const base = baseDetail(doc);
    const draft = initialEntryDraft({ ...base, orders: [before], launch: 'linked' }, options, before.uuid);
    // O armazém começa vazio na conferência (04/12/2026, presunção 20); na nota que já nasce lançada, fica o que
    // quem lançou escolheu: o armazém do tipo do produto na fazenda da nota.
    record.draft = { ...draft, items: draft.items.map((item) => ({ ...item, ...seedWarehouse(doc, item, options) })) };
  }
}

/** Armazém escolhido nas notas da semente que já nascem lançadas (o do tipo do produto na fazenda da nota). */
function seedWarehouse(
  doc: DemoReceivedDocument,
  item: EntryDraftItem,
  options: EntryOptions
): Pick<EntryDraftItem, 'warehouse_uuid' | 'warehouse_origin'> {
  const product = findProduct(options.products, item.product);
  const warehouse =
    product?.warehouse && product.warehouse_kind && doc.farm
      ? options.warehouses.find((candidate) => candidate.farm_uuid === doc.farm?.uuid && candidate.kind === product.warehouse_kind)
      : undefined;
  return warehouse ? { warehouse_uuid: warehouse.uuid, warehouse_origin: 'changed' } : { warehouse_uuid: null, warehouse_origin: null };
}

function detailOf(doc: DemoReceivedDocument, options: EntryOptions = entryOptions()): EntryDocumentDetail {
  seedLaunchSnapshot(doc, options);
  const base = baseDetail(doc);
  return { ...base, launch: launchStateOf(doc, base, options) };
}

function rowOf(doc: DemoReceivedDocument, options: EntryOptions): ReceivedDocumentRow {
  const detail = detailOf(doc, options);
  const link = demoEntryLinkState(doc.uuid);
  let order: ReceivedDocumentRow['order'] = null;
  if (link) order = { uuid: link.order.uuid, code: link.order.code, relation: 'linked' };
  else if (doc.launch_record?.order) order = { ...doc.launch_record.order, relation: 'linked' };
  else {
    const uuid = doc.draft ? doc.draft.order_uuid : detail.suggested_order_uuid;
    const found = uuid ? detail.orders.find((candidate) => candidate.uuid === uuid) : undefined;
    // 29/12/2026: a ordem que quem confere escolheu no rascunho é "Escolhida", não "Sugerida".
    if (found) order = { uuid: found.uuid, code: found.code, relation: doc.draft?.order_origin === 'chosen' ? 'chosen' : 'suggested' };
  }
  return {
    uuid: doc.uuid,
    kind: doc.kind,
    number: doc.number,
    series: doc.series,
    access_key: doc.access_key,
    supplier: { ...doc.supplier },
    farm: doc.farm ? { ...doc.farm } : null,
    issuer: doc.issuer ? { ...doc.issuer } : null,
    issued_at: doc.issued_at,
    value: doc.value,
    manifest: doc.manifest,
    launch: detail.launch,
    order,
    returnable: detail.returnable ?? false,
    source: doc.source ?? 'xml',
    manual_reason: doc.manual_reason ?? null,
    manual_reason_text: doc.manual_reason_text ?? null,
  };
}

// ---- onda F8: devolução a partir da nota de entrada (a devolução mora em `returnsDemo.ts`) -----------------------

/** Quanto já foi devolvido de cada item (vem de `returnsDemo.ts`, sem importar aquele arquivo daqui). */
let returnedOf: (sourceUuid: string) => Record<string, { quantity: number; taxes: ReturnTaxes }> = () => ({});

export function registerEntryReturned(source: (sourceUuid: string) => Record<string, { quantity: number; taxes: ReturnTaxes }>): void {
  returnedOf = source;
}

const UF_BY_IBGE: Record<string, string> = { '17': 'TO', '31': 'MG', '51': 'MT', '52': 'GO' };

/** Situação da nota para a devolução: lançada (ou vinculada) e não cancelada. */
function entryReturnState(doc: DemoReceivedDocument): ReturnSourceState {
  return demoEntryLinkState(doc.uuid) || doc.launch_record ? 'active' : 'notLaunched';
}

/** Os Tipos das Operações dos itens lançados. */
function entryOperationTypes(doc: DemoReceivedDocument): string[] {
  const items = doc.launch_record?.draft.items ?? [];
  const types = items
    .map((item) => demoOperationTypeRule(item.operation_uuid)?.uuid ?? null)
    .filter((uuid): uuid is string => !!uuid);
  return [...new Set(types)];
}

/** O Tipo da Operação da nota tem devolução (algum Tipo desfaz o dele; ESP-03, aceite 4). */
const typeHasReturn = (typeUuid: string) => demoOperationTypeLinks(typeUuid).some((link) => link.kind === 'desfeito_por');

function returnItemsOf(doc: DemoReceivedDocument) {
  const returned = returnedOf(doc.uuid);
  const drafts = new Map((doc.launch_record?.draft.items ?? []).map((item) => [item.key, item]));
  return doc.items.map((item) => ({
    key: item.key,
    description: drafts.get(item.key)?.product?.name ?? item.description,
    supplier_description: item.description,
    unit: item.unit,
    quantity: item.quantity,
    unit_price: item.unit_price,
    taxes: { icms: item.taxes.icms, ipi: item.taxes.ipi, pis: item.taxes.pis, cofins: item.taxes.cofins },
    returned: returned[item.key]?.quantity ?? 0,
    returned_taxes: returned[item.key]?.taxes ?? { icms: 0, ipi: 0, pis: 0, cofins: 0 },
  }));
}

/** A nota oferece "Devolver": NF-e lançada, com Operação que tem devolução e saldo em algum item (ESP-16, regra 1). */
function entryReturnable(doc: DemoReceivedDocument): boolean {
  if (doc.kind !== 'nfe' || entryReturnState(doc) !== 'active') return false;
  if (!entryOperationTypes(doc).some(typeHasReturn)) return false;
  return !returnSourceExhausted(returnItemsOf(doc));
}

/** A nota de entrada como origem da devolução de compra (lida por `returnsDemo.ts`). */
export function demoEntryReturnSource(uuid: string) {
  const doc = findDocument(uuid);
  if (!doc) return null;
  detailOf(doc);
  const uf = doc.access_key ? (UF_BY_IBGE[doc.access_key.slice(0, 2)] ?? null) : null;
  return {
    uuid: doc.uuid,
    kind: doc.kind,
    label: documentLabel(doc),
    number: doc.number,
    series: doc.series,
    access_key: doc.access_key,
    partner: { uuid: doc.supplier.uuid, name: doc.supplier.name, document: doc.supplier.document, uf },
    issued_at: doc.issued_at,
    farm: doc.farm ? { ...doc.farm } : null,
    value: doc.value,
    state: doc.kind === 'nfe' ? entryReturnState(doc) : ('notLaunched' as ReturnSourceState),
    operation_types: entryOperationTypes(doc),
    items: returnItemsOf(doc),
  };
}

/** Os fornecedores para a troca de parceiro da devolução de compra. */
export function demoEntryReturnPartners(): { uuid: string; name: string; document: string }[] {
  return demoEntryProviders()
    .map((provider) => ({ uuid: provider.uuid, name: provider.name, document: provider.document }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

// ---- onda F8: remessas a lançar sem entrega futura (painel do saldo) ---------------------------------------------

function pendingShipments(): PendingShipment[] {
  const options = entryOptions();
  return documents.flatMap((doc) => {
    if (doc.launch_record) return [];
    const base = baseDetail(doc);
    const draft = doc.draft ?? initialEntryDraft({ ...base, launch: 'toLaunch' }, options);
    const check = entryCheck({
      document: base.document,
      launched: false,
      draft,
      orders: base.orders,
      options,
      shares: {},
      deliveries: base.future_deliveries,
    });
    return check.problems.flatMap((problem) => {
      if (problem.code !== 'shipment' || problem.problem.code !== 'noDelivery') return [];
      const item = check.items.find((candidate) => candidate.key === problem.key);
      if (!item) return [];
      return [
        {
          document_uuid: doc.uuid,
          label: documentLabel(doc),
          supplier: { uuid: doc.supplier.uuid, name: doc.supplier.name },
          issued_at: doc.issued_at,
          product: problem.problem.product,
          quantity: item.doc.quantity,
          unit: item.doc.unit,
        },
      ];
    });
  });
}

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

function matchesSearch(doc: DemoReceivedDocument, search: string): boolean {
  const term = plain(search.trim());
  if (!term) return true;
  const digits = term.replace(/\D/g, '');
  return (
    plain(doc.number).includes(term) ||
    plain(doc.supplier.name).includes(term) ||
    (!!digits && (doc.supplier.document.replace(/\D/g, '').includes(digits) || (doc.access_key ?? '').includes(digits)))
  );
}

// ---- Onda F10 (03/12/2026): falha da captura por emissor (aviso do sino, ESP-27) ------------------------------------

/**
 * Emissor da semente cuja última busca falhou (Boa Vista Grãos, GO). O simulador não faz busca nova: a falha fica
 * até recarregar a página (na API, a busca que der certo apaga a falha e o aviso some).
 */
const CAPTURE_FAILED_ISSUER = '0f4e0000-0000-4000-8000-000000000002';

const localDateTime = (date: Date) => {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:00`;
};

export interface DemoCaptureFailure {
  issuer_uuid: string;
  failed_at: string;
  next_at: string;
}

function initialCaptureFailures(): DemoCaptureFailure[] {
  const failed = new Date(Date.now() - 40 * 60_000);
  const next = new Date(failed.getTime() + 60 * 60_000);
  return [{ issuer_uuid: CAPTURE_FAILED_ISSUER, failed_at: localDateTime(failed), next_at: localDateTime(next) }];
}

let captureFailures: DemoCaptureFailure[] = initialCaptureFailures();

/** As falhas de captura de agora, dos emissores do contratante de quem entra. */
export function demoCaptureFailures(): DemoCaptureFailure[] {
  return captureFailures.filter((failure) => demoIssuerVisible(failure.issuer_uuid)).map((failure) => ({ ...failure }));
}

function listDocuments(filter: ReceivedListFilter & { page?: number }): ReceivedList {
  const options = entryOptions();
  const scoped = documents
    .filter((doc) => !filter.kind || doc.kind === filter.kind)
    .filter((doc) => !filter.issuer || doc.issuer?.uuid === filter.issuer)
    .filter((doc) => matchesSearch(doc, filter.search ?? ''))
    .map((doc) => rowOf(doc, options))
    .sort((a, b) => b.issued_at.localeCompare(a.issued_at) || b.number.localeCompare(a.number));
  const counts = Object.fromEntries(
    RECEIVED_VIEWS.map((view) => [view, scoped.filter((row) => viewIncludes(view, row.launch, row.source)).length])
  ) as Record<ReceivedView, number>;
  const view = filter.view ?? 'pending';
  const inView = scoped.filter((row) => viewIncludes(view, row.launch, row.source));
  // 29/12/2026 (front oficial): 20 por página; a página além da última mostra a última.
  const pages = Math.max(1, Math.ceil(inView.length / RECEIVED_PER_PAGE));
  const page = filter.page ? Math.min(Math.max(1, filter.page), pages) : null;
  const today = todayYmd();
  // F10: a falha da captura aparece aqui e no sino (a mesma fonte).
  const failures = demoCaptureFailures();
  const receiving = demoReceivingIssuers();
  return {
    rows: page ? inView.slice((page - 1) * RECEIVED_PER_PAGE, page * RECEIVED_PER_PAGE) : inView,
    total: inView.length,
    pages,
    counts,
    capture: {
      last_at: `${today}T07:40:00`,
      failed_at: failures[0]?.failed_at ?? null,
      next_at: failures[0]?.next_at ?? `${today}T08:40:00`,
      failing_issuers: failures.map((failure) => ({
        uuid: failure.issuer_uuid,
        name: receiving.find((issuer) => issuer.uuid === failure.issuer_uuid)?.name ?? '—',
        last_failure_at: failure.failed_at,
        message: 'A SEFAZ não respondeu à consulta.',
      })),
    },
    issuers: receiving,
  };
}

// ---- filtros salvos (por pessoa; sobrevivem ao recarregar) -----------------------------------------------------

const FILTERS_KEY = 'cerne-prototype-received-filters';
let filtersInMemory: Record<string, SavedReceivedFilter[]> = {};

function readFilters(): Record<string, SavedReceivedFilter[]> {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(FILTERS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, SavedReceivedFilter[]>) : filtersInMemory;
  } catch {
    return filtersInMemory;
  }
}

function writeFilters(all: Record<string, SavedReceivedFilter[]>): void {
  filtersInMemory = all;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(FILTERS_KEY, JSON.stringify(all));
  } catch {
    /* sem armazenamento: fica só na memória */
  }
}

const userKey = (header: (name: string) => string | undefined) => (header('X-Prototype-User') ?? 'anon').trim() || 'anon';

// ---- XML (envio e download) --------------------------------------------------------------------------------------

const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function documentXml(doc: DemoReceivedDocument): string {
  const supplierDoc = doc.supplier.document.replace(/\D/g, '');
  const idTag = supplierDoc.length === 11 ? 'CPF' : 'CNPJ';
  // O destinatário (NF-e) ou tomador (NFS-e) é o emissor da fazenda que recebeu o documento.
  const destDoc = (doc.issuer?.document ?? '').replace(/\D/g, '');
  if (doc.kind === 'nfse') {
    const takerTag = destDoc.length === 11 ? 'Cpf' : 'Cnpj';
    const taker = doc.issuer
      ? `<TomadorServico><IdentificacaoTomador><CpfCnpj><${takerTag}>${destDoc}</${takerTag}></CpfCnpj></IdentificacaoTomador>` +
        `<RazaoSocial>${escapeXml(doc.issuer.name)}</RazaoSocial></TomadorServico>`
      : '';
    const discriminacao = doc.items.map((item) => `${item.supplier_code} | ${item.description} | ${item.quantity} | ${item.unit_price}`).join(' ;; ');
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<CompNfse><Nfse><InfNfse>',
      `<Numero>${doc.number}</Numero><DataEmissao>${doc.issued_at}T09:00:00</DataEmissao>`,
      `<PrestadorServico><IdentificacaoPrestador><Cnpj>${supplierDoc}</Cnpj></IdentificacaoPrestador><RazaoSocial>${escapeXml(doc.supplier.name)}</RazaoSocial></PrestadorServico>`,
      taker,
      `<Servico><Valores><ValorServicos>${doc.value.toFixed(2)}</ValorServicos></Valores><Discriminacao>${escapeXml(discriminacao)}</Discriminacao></Servico>`,
      '</InfNfse></Nfse></CompNfse>',
    ].join('');
  }
  const det = doc.items
    .map(
      (item, index) =>
        `<det nItem="${index + 1}"><prod><cProd>${escapeXml(item.supplier_code)}</cProd><xProd>${escapeXml(item.description)}</xProd>` +
        `<NCM>${item.ncm ?? ''}</NCM><CFOP>${item.cfop ?? ''}</CFOP><uCom>${item.unit}</uCom><qCom>${item.quantity}</qCom>` +
        `<vUnCom>${item.unit_price}</vUnCom><vProd>${item.total.toFixed(2)}</vProd></prod></det>`
    )
    .join('');
  const destTag = destDoc.length === 11 ? 'CPF' : 'CNPJ';
  const dest = doc.issuer
    ? `<dest><${destTag}>${destDoc}</${destTag}><xNome>${escapeXml(doc.issuer.name)}</xNome><IE>${doc.issuer.ie ?? ''}</IE></dest>`
    : '';
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<nfeProc versao="4.00"><NFe><infNFe Id="NFe${doc.access_key ?? ''}" versao="4.00">`,
    `<ide><nNF>${doc.number}</nNF><serie>${doc.series ?? '1'}</serie><dhEmi>${doc.issued_at}T09:00:00-03:00</dhEmi></ide>`,
    `<emit><${idTag}>${supplierDoc}</${idTag}><xNome>${escapeXml(doc.supplier.name)}</xNome></emit>`,
    dest,
    det,
    `<total><ICMSTot><vNF>${doc.value.toFixed(2)}</vNF></ICMSTot></total>`,
    `</infNFe></NFe></nfeProc>`,
  ].join('');
}

const tag = (xml: string, name: string) => {
  const found = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(xml);
  return found ? found[1].trim() : null;
};
/** O emissor da fazenda pelo CPF/CNPJ do destinatário; sem ele (XML sem destinatário), o primeiro emissor. */
const receivingIssuerOf = (document: string | null) =>
  (document ? demoReceivingIssuerByDocument(document.replace(/\D/g, '')) : null) ?? demoSeedReceivingIssuer(1);
const unescapeXml = (value: string) => value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const numberOf = (value: string | null) => {
  const parsed = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Leitura mínima do XML enviado (NF-e ou NFS-e); `null` quando não é nenhum deles. O CT-e é recusado antes, na rota de envio. */
function parseXml(xml: string): Omit<DemoReceivedDocument, 'uuid' | 'history' | 'draft' | 'launch_record' | 'payable'> | null {
  const providerByDocument = (digits: string): ReceivedSupplier | null => {
    const found = demoEntryProviders().find((provider) => provider.document.replace(/\D/g, '') === digits);
    return found ? { uuid: found.uuid, name: found.name, document: found.document } : null;
  };
  if (/<(CompNfse|Nfse)\b/.test(xml)) {
    const number = tag(xml, 'Numero');
    const cnpj = (tag(xml, 'Cnpj') ?? '').replace(/\D/g, '');
    if (!number || !cnpj) return null;
    const value = numberOf(tag(xml, 'ValorServicos'));
    const parts = unescapeXml(tag(xml, 'Discriminacao') ?? '')
      .split(';;')
      .map((part) => part.split('|').map((piece) => piece.trim()))
      .filter((piece) => piece.length >= 4);
    const items = parts.length
      ? parts.map((piece, index) => docItem(`i${index + 1}`, piece[0], piece[1], SERVICE, numberOf(piece[2]) || 1, numberOf(piece[3])))
      : [docItem('i1', 'SERVICO', 'SERVICO PRESTADO', SERVICE, 1, value)];
    const supplier = providerByDocument(cnpj) ?? { uuid: null, name: unescapeXml(tag(xml, 'RazaoSocial') ?? '—'), document: cnpj };
    return {
      kind: 'nfse',
      number,
      series: null,
      access_key: null,
      supplier,
      farm: SANTA_RITA,
      issuer: receivingIssuerOf(tag(tag(xml, 'TomadorServico') ?? '', 'Cpf') ?? tag(tag(xml, 'TomadorServico') ?? '', 'Cnpj')),
      issued_at: (tag(xml, 'DataEmissao') ?? todayYmd()).slice(0, 10),
      value: value || round2(items.reduce((sum, item) => sum + item.total, 0)),
      manifest: null,
      items,
      duplicates: [],
    };
  }
  const isNfe = /<(nfeProc|NFe)\b/.test(xml);
  if (!isNfe) return null;
  const number = tag(xml, 'nNF');
  const emit = tag(xml, 'emit') ?? '';
  const supplierDoc = (tag(emit, 'CNPJ') ?? tag(emit, 'CPF') ?? '').replace(/\D/g, '');
  if (!number || !supplierDoc) return null;
  const keyMatch = /Id="NFe(\d{44})"/.exec(xml);
  const dets = xml.match(/<det\b[\s\S]*?<\/det>/g) ?? [];
  const fiscal = (cfop: string | null, ncm: string | null, unit: string) => ({ ncm: ncm || null, cfop: cfop || null, unit: unit || 'UN' });
  const items = dets.map((det, index) =>
    docItem(
      `i${index + 1}`,
      unescapeXml(tag(det, 'cProd') ?? `ITEM${index + 1}`),
      unescapeXml(tag(det, 'xProd') ?? '—'),
      fiscal(tag(det, 'CFOP'), tag(det, 'NCM'), tag(det, 'uCom') ?? 'UN'),
      numberOf(tag(det, 'qCom')),
      numberOf(tag(det, 'vUnCom'))
    )
  );
  const total = numberOf(tag(xml, 'vNF'));
  if (items.length === 0) return null;
  const destXml = tag(xml, 'dest') ?? '';
  const destDoc = tag(destXml, 'CPF') ?? tag(destXml, 'CNPJ');
  const supplier = providerByDocument(supplierDoc) ?? { uuid: null, name: unescapeXml(tag(emit, 'xNome') ?? '—'), document: supplierDoc };
  return {
    kind: 'nfe',
    number,
    series: tag(xml, 'serie') ?? '1',
    access_key: keyMatch ? keyMatch[1] : null,
    supplier,
    farm: SANTA_RITA,
    issuer: receivingIssuerOf(destDoc),
    issued_at: (tag(xml, 'dhEmi') ?? todayYmd()).slice(0, 10),
    value: total || round2(items.reduce((sum, item) => sum + item.total, 0)),
    manifest: 'pending',
    items,
    duplicates: [],
  };
}

const documentLabel = (doc: Pick<DemoReceivedDocument, 'kind' | 'number' | 'series'>) =>
  doc.series
    ? fill(PT.numberSeries, { kind: PT.kinds[doc.kind], number: doc.number, series: doc.series })
    : fill(PT.numberOnly, { kind: PT.kinds[doc.kind], number: doc.number });

// ---- DANFE (29/12/2026, front oficial) ---------------------------------------------------------------------------

/** PDF simples do documento (só texto, sem acento), montado na hora. */
function documentPdf(doc: DemoReceivedDocument): string {
  const ascii = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[^\x20-\x7e]/g, '')
      .replace(/[\\()]/g, ' ');
  const lines = [
    doc.kind === 'nfse' ? 'DANFSE' : 'DANFE',
    documentLabel(doc),
    `Emitente: ${doc.supplier.name} ${doc.supplier.document}`,
    `Destinatario: ${doc.issuer?.name ?? ''}`,
    `Emissao: ${doc.issued_at.split('-').reverse().join('/')}`,
    ...(doc.access_key ? [`Chave: ${doc.access_key}`] : []),
    ...doc.items.map((item) => `${quantityText(item.quantity)} ${item.unit} ${item.description}: ${money(item.total)}`),
    `Total: ${money(doc.value)}`,
  ];
  const stream = `BT /F1 11 Tf 40 790 Td 18 TL ${lines.map((line) => `(${ascii(line)}) Tj T*`).join(' ')} ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const at = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`;
  return `${pdf}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
}

// ---- itens da nota digitada (29/12/2026, front oficial) ----------------------------------------------------------

const MANUAL_ITEM_ERRORS: Record<ManualNoteItemProblem, string> = {
  description: PT.entry.manualItems.invalidDescription,
  unit: PT.entry.manualItems.invalidUnit,
  quantity: PT.entry.manualItems.invalidQuantity,
  unit_price: PT.entry.manualItems.invalidPrice,
  discount: PT.entry.manualItems.invalidDiscount,
};

const manualItemInput = (raw: Record<string, any>): ManualNoteItemInput => ({
  description: String(raw.description ?? ''),
  unit: String(raw.unit ?? ''),
  quantity: typeof raw.quantity === 'number' ? raw.quantity : null,
  unit_price: typeof raw.unit_price === 'number' ? raw.unit_price : null,
  discount: typeof raw.discount === 'number' ? raw.discount : null,
});

/** A correção dos itens que veio com o rascunho: a frase da recusa (a da tela) ou `null`. */
function manualItemsRefusal(doc: DemoReceivedDocument, edits: EntryDraft['manual_items']): string | null {
  const entries = Object.entries(edits ?? {});
  if (entries.length === 0) return null;
  if (doc.source !== 'manual') return PT.entry.manualItems.errors.notEditable;
  for (const [key, item] of entries) {
    if (!doc.items.some((candidate) => candidate.key === key)) return PT.entry.manualItems.errors.notFound;
    const problem = manualNoteItemProblems(item)[0];
    if (problem) return MANUAL_ITEM_ERRORS[problem];
  }
  return null;
}

/** Leva a correção dos itens para o documento e devolve o rascunho sem ela. */
function applyManualItems(doc: DemoReceivedDocument, draft: EntryDraft): EntryDraft {
  if (!draft.manual_items) return draft;
  const { document } = baseDetail(doc);
  const next = withManualItems(document, draft.manual_items);
  doc.items = next.items.map((item) => ({ ...item, unit: item.unit.toUpperCase() }));
  doc.value = next.value;
  const { manual_items: _applied, ...rest } = draft;
  return rest;
}

/** Só a nota digitada ainda não lançada muda ou sai; devolve a recusa ou `null`. */
function manualLocked(doc: DemoReceivedDocument): string | null {
  if (doc.source !== 'manual') return PT.entry.manualItems.errors.notEditable;
  return isPendingLaunch(detailOf(doc).launch) ? null : PT.entry.errors.notEditable;
}

/** Depois de incluir ou remover item: o total e o rascunho seguem os itens. */
function manualItemsChanged(doc: DemoReceivedDocument): EntryDocumentDetail {
  doc.value = round2(doc.items.reduce((sum, item) => sum + item.total, 0));
  if (doc.draft) doc.draft = withDocumentItems(doc.draft, detailOf(doc), entryOptions());
  return detailOf(doc);
}

// ---- rateio dos padrões ------------------------------------------------------------------------------------------

function defaultShares(
  doc: DemoReceivedDocument,
  items: { key: string; operation_uuid: string | null; product: string | null }[]
): Record<string, ApportionmentShare[]> {
  const farmUuid = doc.farm?.uuid ?? SANTA_RITA.uuid;
  return Object.fromEntries(
    items.map((item) => [
      item.key,
      demoEntryDefaultShares(item.operation_uuid, item.product, farmUuid).map((share) => ({
        category: fullCategory(share.category),
        cost_center: share.cost_center,
        percent: share.percent,
        origin: (share.origin ?? null) as ApportionmentOrigin | null,
      })),
    ])
  );
}

// ---- confirmar a entrada -----------------------------------------------------------------------------------------

function confirmEntry(doc: DemoReceivedDocument, input: EntryDraft, by: string, at: string = nowIso()): MockResult {
  const options = entryOptions();
  const detail = detailOf(doc, options);
  const launched = !isPendingLaunch(detail.launch);
  const itemsRefused = launched ? null : manualItemsRefusal(doc, input.manual_items);
  if (itemsRefused) return refuse(itemsRefused);
  const shares = defaultShares(
    doc,
    input.items.map((item) => ({ key: item.key, operation_uuid: item.operation_uuid, product: item.product?.name ?? null }))
  );
  const check = entryCheck({
    document: detail.document,
    launched,
    draft: input,
    orders: detail.orders,
    options,
    shares,
    deliveries: detail.future_deliveries,
  });
  if (check.problems.length > 0) return refuse(entryProblemText(check.problems[0], PROBLEM_TEXTS).reason);

  // 07/12/2026 (decisão do dono): entrega futura de INSUMO sem safra não confirma (vai a custo de safra); a mesma
  // frase da tela. Sem ordem continua permitido.
  const harvestRefused =
    check.future_items.length > 0
      ? demoFutureDeliveryHarvestRefusal({
          harvest: input.harvest ?? null,
          items: check.future_items.map((item) => ({
            key: item.key,
            product: item.draft.product?.name ?? item.doc.description,
            unit: item.doc.unit,
            purchased: item.doc.quantity,
            product_type: item.product?.product_type ?? null,
          })),
        })
      : null;
  if (harvestRefused) return refuse(harvestRefused);

  // Onda F8: a remessa grava a entrega futura em que baixou (a proposta vira a escolhida no registro).
  const draft: EntryDraft = {
    ...input,
    items: input.items.map((item) => {
      const checked = check.items.find((candidate) => candidate.key === item.key);
      return checked?.delivery === 'shipment' ? { ...item, future_delivery_uuid: checked.future_delivery_uuid } : item;
    }),
  };

  // Onda F7b (ESP-25, aceite 4): um título só por documento — confere antes de mexer no saldo da Ordem. Onda F8: a
  // nota sem valor financeiro (a simples remessa) não gera título (ESP-20, regra 4).
  const payableBase =
    check.value > 0
      ? {
          value: check.value,
          stock: check.totals.stock,
          installments: check.installments.map((row) => ({ ...row })),
          apportionment: apportionmentLinesToRows(check.apportionment),
        }
      : null;
  const payableDraft = payableBase
    ? payableDraftOf({ ...doc, payable: payableBase }, check.order ? { uuid: check.order.uuid, code: check.order.code } : null)
    : null;
  const payableRefused = payableDraft ? demoPayableProblem(payableDraft) : null;
  if (payableRefused) return refuse(payableRefused);

  // Onda F8 (ESP-20, regras 2 e 7): a remessa baixa o saldo da entrega futura; acima do saldo, nada muda.
  const label = documentLabel(doc);
  const shipped =
    check.shipments.length > 0
      ? demoReceiveShipment({
          document_uuid: doc.uuid,
          label,
          issued_at: doc.issued_at,
          at,
          by,
          receive: check.shipments.map((line) => {
            const item = check.items.find((candidate) => candidate.key === line.key);
            return { ...line, product: item?.draft.product?.name ?? '', unit: item?.doc.unit ?? '' };
          }),
        })
      : null;
  if (shipped && 'error' in shipped) return refuse(shipped.error);

  let state: EntryLaunchRecord['state'] = 'launched';
  let orderRef: EntryLaunchRecord['order'] = null;
  if (check.order && check.receive.length > 0) {
    const result = demoLinkEntryInvoice(check.order.uuid, {
      document_uuid: doc.uuid,
      provider_uuid: doc.supplier.uuid ?? '',
      number: doc.number,
      series: doc.series ?? '1',
      issued_at: doc.issued_at,
      items: check.receive,
      value: check.value,
      price_divergences: check.price_divergences,
    });
    if ('error' in result) return refuse(result.error);
    state = result.status;
    orderRef = { uuid: check.order.uuid, code: check.order.code };
  }

  const recorded = applyManualItems(doc, draft);
  doc.launch_record = { at, by, state, order: orderRef, draft: recorded, orders: detail.orders };
  doc.draft = recorded;
  // 29/12/2026: a família do bem fica como sugestão para o próximo item do mesmo produto.
  check.items.forEach((item) => {
    if (item.asset?.family_uuid && item.product) lastAssetFamilies[item.product.name] = item.asset.family_uuid;
  });
  doc.payable = payableBase;
  doc.history.push({ kind: 'launched', at, by, params: {} });
  if (orderRef) doc.history.push({ kind: 'linked', at, by, params: { code: orderRef.code } });
  // Onda F7b (ESP-19, aceite 6): lançada ou vinculada, o título nasce agora. Desde 04/12/2026 (presunção 9), a nota
  // de entrada nunca vai à alçada: o preço acima da ordem aceito fica registrado no vínculo com a Ordem.
  createDocumentPayable(doc, orderRef, by, at);

  // Onda F8 (ESP-20, regra 1): a entrega futura abre o saldo a receber (o estoque entra com as remessas).
  if (check.future_items.length > 0) {
    demoOpenFutureDelivery({
      document_uuid: doc.uuid,
      label,
      supplier: { ...doc.supplier },
      farm: doc.farm ? { ...doc.farm } : null,
      issued_at: doc.issued_at,
      // Presunção 16 (04/12/2026): a safra escolhida na nota; não é mais calculada pela data de emissão.
      harvest: draft.harvest ?? null,
      value: round2(check.future_items.reduce((sum, item) => sum + item.value, 0)),
      items: check.future_items.map((item) => ({
        key: item.key,
        product: item.draft.product?.name ?? item.doc.description,
        unit: item.doc.unit,
        purchased: item.doc.quantity,
      })),
    });
    doc.history.push({ kind: 'delivery_opened', at, by, params: { document: label } });
  }
  if (shipped && !('error' in shipped))
    shipped.deliveries.forEach((delivery) => doc.history.push({ kind: 'delivery_received', at, by, params: { document: delivery.label } }));

  // Memória do produto por fornecedor (ESP-19, regra 2): aprende o par novo e registra a correção.
  if (doc.supplier.uuid) {
    check.items.forEach((item) => {
      const product = item.draft.product;
      if (!product) return;
      const remembered = rememberProduct(memory, {
        supplier_uuid: doc.supplier.uuid as string,
        supplier_code: item.doc.supplier_code,
        product: { uuid: product.uuid ?? `line:${product.name}`, name: product.name },
        operation_uuid: item.draft.operation_uuid,
        by,
        at,
      });
      const before = memoryHit(memoryHitsOf(doc.supplier.uuid), item.doc.supplier_code);
      memory = remembered.entries;
      // O vínculo aparece na ficha do produto (aba "Códigos nos fornecedores"), com a Operação e a data da nota.
      demoLearnSupplierCode({
        product_uuid: product.uuid,
        supplier_uuid: doc.supplier.uuid as string,
        supplier_code: item.doc.supplier_code,
        unit: item.doc.unit,
        operation_uuid: item.draft.operation_uuid,
        at,
      });
      if (remembered.change === 'learned')
        doc.history.push({ kind: 'memory_learned', at, by, params: { code: item.doc.supplier_code, product: product.name } });
      if (remembered.change === 'corrected')
        doc.history.push({
          kind: 'memory_corrected',
          at,
          by,
          params: { code: item.doc.supplier_code, product: product.name, before: before?.product.name ?? '—' },
        });
    });
  }

  return {
    body: {
      detail: detailOf(doc, entryOptions()),
      result: state,
      order_code: orderRef?.code ?? null,
    },
  };
}

// ---- rotas -------------------------------------------------------------------------------------------------------

export const receivedDocumentsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: route(''),
    handler: ({ params }) => {
      const view = RECEIVED_VIEWS.includes(params.view as ReceivedView) ? (params.view as ReceivedView) : 'pending';
      const kind = ['nfe', 'nfse'].includes(params.kind as string) ? (params.kind as ReceivedKind) : undefined;
      const issuer = typeof params.issuer === 'string' && params.issuer ? params.issuer : undefined;
      const page = Number(params.page) > 0 ? Math.floor(Number(params.page)) : undefined;
      return { body: listDocuments({ view, kind, issuer, search: typeof params.search === 'string' ? params.search : '', page }) };
    },
  },
  {
    method: 'get',
    pattern: route('\\/filters'),
    handler: ({ header }) => ({ body: readFilters()[userKey(header)] ?? [] }),
  },
  {
    method: 'post',
    pattern: route('\\/filters'),
    handler: ({ body, header }) => {
      const input = parseBody(body);
      const name = String(input.name ?? '').trim();
      if (!name) return refuse(PT.saveFilter.errors.name);
      const all = readFilters();
      const user = userKey(header);
      const mine = all[user] ?? [];
      if (mine.some((item) => plain(item.name) === plain(name))) return refuse(PT.saveFilter.errors.duplicate);
      const raw = (input.filter ?? {}) as ReceivedListFilter;
      const saved: SavedReceivedFilter = {
        uuid: `rf-${Date.now().toString(36)}-${mine.length + 1}`,
        name,
        filter: { view: raw.view, kind: raw.kind, issuer: raw.issuer || undefined, search: raw.search || undefined },
      };
      writeFilters({ ...all, [user]: [...mine, saved] });
      return { status: 201, body: saved };
    },
  },
  {
    method: 'delete',
    pattern: route('\\/filters\\/([^/]+)'),
    handler: ({ match, header }) => {
      const all = readFilters();
      const user = userKey(header);
      writeFilters({ ...all, [user]: (all[user] ?? []).filter((item) => item.uuid !== match[1]) });
      return { body: null };
    },
  },
  {
    method: 'post',
    pattern: route('\\/manifest'),
    handler: ({ body }) => {
      const input = parseBody(body);
      const uuids: string[] = Array.isArray(input.uuids) ? input.uuids.map(String) : [];
      const event = input.event as ManifestEvent;
      const reason = String(input.reason ?? '').trim();
      if (uuids.length === 0) return refuse(PT.manifest.errors.empty);
      if (uuids.length > MANIFEST_BATCH_MAX) return refuse(fill(PT.manifest.errors.limit, { max: MANIFEST_BATCH_MAX }));
      if (!MANIFEST_EVENTS.includes(event)) return refuse(PT.manifest.errors.event);
      if (MANIFEST_NEEDS_REASON.includes(event)) {
        if (reason.length < MANIFEST_REASON_MIN) return refuse(fill(PT.manifest.errors.reasonMin, { min: MANIFEST_REASON_MIN }));
        if (reason.length > MANIFEST_REASON_MAX) return refuse(fill(PT.manifest.errors.reasonMax, { max: MANIFEST_REASON_MAX }));
      }
      const docs = uuids.map(findDocument);
      if (docs.some((doc) => !doc)) return notFound();
      if (docs.some((doc) => doc?.kind !== 'nfe')) return refuse(PT.manifest.errors.onlyNfe);
      // 07/12/2026: a nota digitada (sem XML) não existe na SEFAZ para manifestar.
      if (docs.some((doc) => doc?.source === 'manual')) return refuse(PT.manual.notXml);
      const by = authorOf(input);
      const at = nowIso();
      docs.forEach((doc) => {
        if (!doc) return;
        doc.manifest = event;
        doc.history.push({ kind: 'manifested', at, by, params: MANIFEST_NEEDS_REASON.includes(event) ? { event, reason } : { event } });
      });
      return { body: { count: docs.length } };
    },
  },
  {
    method: 'post',
    pattern: route('\\/upload'),
    handler: ({ body }) => {
      const input = parseBody(body);
      const xml = String(input.xml ?? '');
      // 04/12/2026: CT-e recebido não entra nesta lista; a recusa diz onde ele fica.
      if (/<(cteProc|CTe)\b/.test(xml)) return refuse(PT.upload.errors.cte);
      const parsed = parseXml(xml);
      if (!parsed) return refuse(PT.upload.errors.invalid);
      const duplicate = documents.find(
        (doc) =>
          (parsed.access_key && doc.access_key === parsed.access_key) ||
          (doc.kind === parsed.kind &&
            doc.number === parsed.number &&
            (doc.series ?? '') === (parsed.series ?? '') &&
            doc.supplier.document.replace(/\D/g, '') === parsed.supplier.document.replace(/\D/g, ''))
      );
      if (duplicate) return refuse(fill(PT.upload.errors.duplicate, { document: documentLabel(duplicate), supplier: duplicate.supplier.name }));
      uploadCounter += 1;
      const at = nowIso();
      const doc: DemoReceivedDocument = {
        ...parsed,
        uuid: uuidOfDoc(uploadCounter),
        uploaded: true,
        draft: null,
        launch_record: null,
        history: [{ kind: 'uploaded', at, by: authorOf(input), params: {} }],
        payable: null,
      };
      documents = [doc, ...documents];
      return { status: 201, body: rowOf(doc, entryOptions()) };
    },
  },
  {
    // 07/12/2026 (decisão do dono; substitui a PF7-7): nota de entrada SEM XML, caminho secundário com motivo
    // obrigatório. A mesma conferência da tela (`manualEntryProblems`), com a mesma frase; o documento entra na fila
    // a lançar com a origem "digitada" e segue pela conferência de sempre.
    method: 'post',
    pattern: route('\\/manual'),
    handler: ({ body }) => {
      const raw = parseBody(body);
      const input: ManualEntryInput = {
        reason: MANUAL_ENTRY_REASONS.includes(raw.reason) ? (raw.reason as ManualEntryReason) : null,
        reason_text: raw.reason_text ? String(raw.reason_text).trim() : null,
        supplier_uuid: raw.supplier_uuid ? String(raw.supplier_uuid) : null,
        issuer_uuid: raw.issuer_uuid ? String(raw.issuer_uuid) : null,
        document_type: MANUAL_DOCUMENT_TYPES.includes(raw.document_type) ? (raw.document_type as ManualDocumentType) : null,
        number: String(raw.number ?? '').trim(),
        series: raw.series ? String(raw.series).trim() : null,
        issued_at: String(raw.issued_at ?? ''),
        items: (Array.isArray(raw.items) ? raw.items : []).map((item: Record<string, any>) => ({
          description: String(item.description ?? ''),
          unit: String(item.unit ?? ''),
          quantity: typeof item.quantity === 'number' ? item.quantity : null,
          unit_price: typeof item.unit_price === 'number' ? item.unit_price : null,
        })),
      };
      const problem = manualEntryProblems(input, todayYmd())[0];
      if (problem) return refuse(manualEntryProblemText(problem, PT.manual.errors));
      const supplier = supplierOf(input.supplier_uuid as string);
      if (!supplier.uuid) return refuse(PT.manual.errors.supplier);
      const issuer = demoReceivingIssuers().find((candidate) => candidate.uuid === input.issuer_uuid) ?? null;
      if (!issuer) return refuse(PT.manual.errors.issuer);
      const series = input.series || null;
      // 29/12/2026 (front oficial): produto vira NF-e; serviço, NFS-e.
      const kind: ReceivedKind = input.document_type === 'service' ? 'nfse' : 'nfe';
      const duplicate = documents.find(
        (doc) =>
          doc.kind === kind &&
          doc.number === input.number &&
          (doc.series ?? '') === (series ?? '') &&
          doc.supplier.uuid === supplier.uuid
      );
      // A recusa leva a nota que já existe, para a tela oferecer "Abrir a nota digitada".
      if (duplicate) return { ...refuse(PT.manual.errors.duplicate), code: 'received.duplicate', errorData: { document_uuid: duplicate.uuid } };
      uploadCounter += 1;
      const items = input.items.map((item, index) =>
        docItem(
          `i${index + 1}`,
          `ITEM${index + 1}`,
          item.description.trim().toUpperCase(),
          { ncm: null, cfop: null, unit: item.unit.trim().toUpperCase() },
          item.quantity as number,
          item.unit_price as number
        )
      );
      const doc: DemoReceivedDocument = {
        uuid: uuidOfDoc(uploadCounter),
        kind,
        number: input.number,
        series,
        access_key: null,
        supplier,
        // A fazenda é a do emissor que recebeu (na semente: Boa Vista Grãos na Boa Vista; os demais, na Santa Rita).
        farm: issuer.uuid === demoSeedReceivingIssuer(2)?.uuid ? BOA_VISTA : SANTA_RITA,
        issuer,
        issued_at: input.issued_at,
        value: round2(items.reduce((sum, item) => sum + item.total, 0)),
        manifest: null,
        items,
        duplicates: [],
        draft: null,
        launch_record: null,
        history: [
          {
            kind: 'typed',
            at: nowIso(),
            by: authorOf(raw),
            params: { reason: input.reason as string, ...(input.reason === 'other' ? { text: input.reason_text ?? '' } : {}) },
          },
        ],
        payable: null,
        source: 'manual',
        manual_reason: input.reason,
        manual_reason_text: input.reason === 'other' ? input.reason_text : null,
      };
      documents = [doc, ...documents];
      return { status: 201, body: rowOf(doc, entryOptions()) };
    },
  },
  {
    method: 'get',
    pattern: route('\\/options'),
    handler: () => ({ body: entryOptions() }),
  },
  {
    method: 'get',
    pattern: route('\\/([^/]+)\\/xml'),
    handler: ({ match }) => {
      const doc = findDocument(match[1]);
      if (!doc) return notFound();
      if (doc.source === 'manual') return refuse(PT.manual.notXml);
      const name = `${doc.kind.toUpperCase()}-${doc.access_key ?? `${doc.supplier.document.replace(/\D/g, '')}-${doc.number}`}.xml`;
      return { body: { file_name: name, xml: documentXml(doc) } };
    },
  },
  {
    // 29/12/2026 (front oficial): o DANFE do documento; a nota digitada não tem.
    method: 'get',
    pattern: route('\\/([^/]+)\\/danfe'),
    handler: ({ match }) => {
      const doc = findDocument(match[1]);
      if (!doc) return notFound();
      if (doc.source === 'manual') return refuse(PT.manual.notXml);
      const name = `danfe-${doc.access_key ?? `${doc.supplier.document.replace(/\D/g, '')}-${doc.number}`}.pdf`;
      return { body: { file_name: name, pdf: documentPdf(doc) } };
    },
  },
  {
    // 29/12/2026 (front oficial): os itens da nota digitada, até confirmar.
    method: 'post',
    pattern: route('\\/([^/]+)\\/items'),
    handler: ({ match, body }) => {
      const doc = findDocument(match[1]);
      if (!doc) return notFound();
      const locked = manualLocked(doc);
      if (locked) return refuse(locked);
      const item = manualItemInput((parseBody(body).item ?? {}) as Record<string, any>);
      const problem = manualNoteItemProblems(item)[0];
      if (problem) return refuse(MANUAL_ITEM_ERRORS[problem]);
      const next = Math.max(0, ...doc.items.map((candidate) => Number(candidate.key.replace(/\D/g, '')) || 0)) + 1;
      const created = docItem(
        `i${next}`,
        `ITEM${next}`,
        item.description.trim().toUpperCase(),
        { ncm: null, cfop: null, unit: item.unit.trim().toUpperCase() },
        item.quantity as number,
        item.unit_price as number
      );
      const discount = item.discount ?? 0;
      doc.items = [...doc.items, { ...created, discount, total: Math.max(0, round2(created.total - discount)) }];
      return { status: 201, body: manualItemsChanged(doc) };
    },
  },
  {
    method: 'delete',
    pattern: route('\\/([^/]+)\\/items\\/([^/]+)'),
    handler: ({ match }) => {
      const doc = findDocument(match[1]);
      if (!doc) return notFound();
      const locked = manualLocked(doc);
      if (locked) return refuse(locked);
      const key = decodeURIComponent(match[2]);
      if (!doc.items.some((item) => item.key === key)) return refuse(PT.entry.manualItems.errors.notFound);
      if (doc.items.length === 1) return refuse(PT.entry.manualItems.errors.empty);
      doc.items = doc.items.filter((item) => item.key !== key);
      return { body: manualItemsChanged(doc) };
    },
  },
  {
    // 29/12/2026 (front oficial): exclui a nota digitada que ainda não foi lançada.
    method: 'delete',
    pattern: route('\\/([^/]+)'),
    handler: ({ match }) => {
      const doc = findDocument(match[1]);
      if (!doc) return notFound();
      const locked = manualLocked(doc);
      if (locked) return refuse(locked);
      documents = documents.filter((candidate) => candidate.uuid !== doc.uuid);
      return { body: null };
    },
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/shares'),
    handler: ({ match, body }) => {
      const doc = findDocument(match[1]);
      if (!doc) return notFound();
      const input = parseBody(body);
      const items = Array.isArray(input.items) ? input.items : [];
      return {
        body: defaultShares(
          doc,
          items.map((item: Record<string, any>) => ({
            key: String(item.key),
            operation_uuid: item.operation_uuid ? String(item.operation_uuid) : null,
            product: item.product ? String(item.product) : null,
          }))
        ),
      };
    },
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/draft'),
    handler: ({ match, body }) => {
      const doc = findDocument(match[1]);
      if (!doc) return notFound();
      const detail = detailOf(doc);
      if (!isPendingLaunch(detail.launch)) return refuse(PT.entry.errors.notEditable);
      const input = parseBody(body);
      const by = authorOf(input);
      const draft = input.draft as EntryDraft;
      const itemsRefused = manualItemsRefusal(doc, draft.manual_items);
      if (itemsRefused) return refuse(itemsRefused);
      doc.draft = applyManualItems(doc, draft);
      const last = doc.history[doc.history.length - 1];
      if (!(last?.kind === 'draft' && last.by === by)) doc.history.push({ kind: 'draft', at: nowIso(), by, params: {} });
      else last.at = nowIso();
      return { body: detailOf(doc) };
    },
  },
  {
    method: 'post',
    pattern: route('\\/([^/]+)\\/confirm'),
    handler: ({ match, body }) => {
      const doc = findDocument(match[1]);
      if (!doc) return notFound();
      const input = parseBody(body);
      if (!input.draft) return refuse(PT.entry.errors.notEditable);
      return confirmEntry(doc, input.draft as EntryDraft, authorOf(input));
    },
  },
  {
    method: 'get',
    pattern: route('\\/([^/]+)'),
    handler: ({ match }) => {
      const doc = findDocument(match[1]);
      return doc ? { body: detailOf(doc) } : notFound();
    },
  },
];

// ---- onda F8: as notas lançadas da semente passam pela confirmação da tela -------------------------------------

/** Lança a nota da semente pela mesma confirmação da tela, sem ordem, na data e com a pessoa da semente. */
function seedLaunch(uuid: string, at: string, harvest: string | null = null): void {
  const doc = findDocument(uuid);
  if (!doc) return;
  const options = entryOptions();
  const base = baseDetail(doc);
  const detail = { ...base, launch: 'toLaunch' as const };
  const initial = withOrder(initialEntryDraft(detail, options), detail, options, null);
  // O armazém começa vazio (04/12/2026, presunção 20): a semente escolhe o do tipo do produto, como a pessoa faria.
  // A safra da entrega futura também é escolhida (presunção 16).
  const draft = {
    ...initial,
    harvest,
    items: initial.items.map((item) => ({ ...item, ...seedWarehouse(doc, item, options) })),
  };
  confirmEntry(doc, draft, 'Helena Prado', at);
}

function seedF8Launches(): void {
  // Ordem de lançamento: a entrega futura antes da remessa dela.
  seedLaunch(uuidOfDoc(19), '2026-06-22T09:40:00', 'Safra 2025/2026');
  seedLaunch(uuidOfDoc(13), '2026-10-06T10:15:00', 'Safra 2026/2027');
  seedLaunch(uuidOfDoc(14), '2026-11-11T08:50:00');
  seedLaunch(uuidOfDoc(12), '2026-11-19T14:20:00');
  // 29/12/2026 (front oficial): remessa da 30090 lançada e estornada; fica riscada no saldo, sem contar no recebido.
  demoSeedReversedShipment(uuidOfDoc(19), {
    document_uuid: 'demo-rd-estornada-30117',
    label: 'NF-e 30117 · Série 1',
    issued_at: '2026-08-04',
    at: '2026-08-05T10:20:00',
    by: 'Helena Prado',
    quantity: 15,
    reversed_at: '2026-08-06T16:05:00',
  });
}

seedF8Launches();
registerPendingShipments(pendingShipments);

/** Volta ao começo (testes). */
export function resetReceivedDocumentsDemo(): void {
  // Onda F7b: os títulos nascidos das notas voltam junto. Onda F8: as entregas futuras também.
  resetPayablesDemo();
  resetFutureDeliveryDemo();
  // 29/12/2026: a nota confirmada grava o código na ficha do produto; a ficha volta junto.
  resetProductFiscalDemo();
  documents = initialDocuments();
  memory = initialMemory();
  lastAssetFamilies = initialAssetFamilies();
  uploadCounter = 100;
  filtersInMemory = {};
  seedF8Launches();
  captureFailures = initialCaptureFailures();
}
