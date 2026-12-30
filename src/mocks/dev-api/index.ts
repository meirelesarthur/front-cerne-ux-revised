// -----------------------------------------------------------------------------
// DEV MOCKS — dados simulados SOMENTE para trabalho de UX local, sem backend.
//
// Ativação: `VITE_DEV_MOCKS=true` no `.env` E `import.meta.env.DEV`. Em
// `vite build` o `DEV` é `false` e este módulo sai do bundle (tree-shaking).
//
// Como funciona: um adapter do axios intercepta as requisições da instância V2.
// Rota registrada em `routes` → responde localmente (envelope ApiResponse).
// Rota NÃO registrada → segue para a rede real (e falha sem backend, como antes).
//
// Para simular mais telas: crie `handlers/<recurso>.ts` exportando `MockRoute[]`
// e some em `routes` abaixo. Docs: docs/ux/README.md.
// -----------------------------------------------------------------------------

import axios, { AxiosError, type AxiosAdapter, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

import { DEMO_MODE } from '@/config/demoMode';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';

import { appropriationsDemoRoutes } from './handlers/appropriationsDemo';
import { changeLogDemoRoutes } from './handlers/changeLogDemo';
import { chartOfAccountsDemoRoutes } from './handlers/chartOfAccountsDemo';
import { farmRoutes } from './handlers/farms';
import { fiscalCatalogsDemoRoutes } from './handlers/fiscalCatalogsDemo';
import { managementStructureDemoRoutes } from './handlers/managementStructureDemo';
import { purchaseOrderDemoRoutes } from './handlers/purchaseOrdersDemo';
import { referenceRoutes } from './handlers/reference';
import { serviceTypesApiReadRoutes, serviceTypesDemoRoutes } from './handlers/serviceTypesDemo';
import { signupDemoRoutes } from './handlers/signupDemo';
import { fiscalOperationsDemoRoutes } from './handlers/fiscalOperationsDemo';
import { fiscalSetupDemoRoutes } from './handlers/fiscalSetupDemo';
import { futureDeliveryDemoRoutes } from './handlers/futureDeliveryDemo';
import { issuersDemoRoutes } from './handlers/issuersDemo';
import { nfeDemoRoutes } from './handlers/nfeDemo';
import { budgetsDemoRoutes } from './handlers/budgetsDemo';
import { noteMessagesDemoRoutes } from './handlers/noteMessagesDemo';
import { notificationsDemoRoutes } from './handlers/notificationsDemo';
import { operationFiscalDemoRoutes } from './handlers/operationFiscalDemo';
import { ordersDemoRoutes } from './handlers/ordersDemo';
import { payablesDemoRoutes } from './handlers/payablesDemo';
import { productFiscalDemoRoutes } from './handlers/productFiscalDemo';
import { productGroupsDemoRoutes } from './handlers/productGroupsDemo';
import { receivedDocumentsDemoRoutes } from './handlers/receivedDocumentsDemo';
import { requisitionsDemoRoutes } from './handlers/requisitionsDemo';
import { returnsDemoRoutes } from './handlers/returnsDemo';
import { rolesDemoRoutes } from './handlers/rolesDemo';
import { salesDemoRoutes } from './handlers/salesDemo';
import { suppliersDemoRoutes } from './handlers/suppliersDemo';
import { taxRulesDemoRoutes } from './handlers/taxRulesDemo';
import { goodsOriginsDemoRoutes } from './handlers/goodsOriginsDemo';
import { ibsCbsDefaultsDemoRoutes } from './handlers/ibsCbsDefaultsDemo';
import { devolutionsDemoRoutes } from './handlers/devolutionsDemo';
import { stockEntriesDemoRoutes } from './handlers/stockEntriesDemo';
import { taxReformDemoRoutes } from './handlers/taxReformDemo';
import { tenantParametersDemoRoutes } from './handlers/tenantParametersDemo';
import { loadSynthetic, syntheticHandle } from './synthetic';

export const DEV_MOCKS =
  (import.meta.env.DEV && import.meta.env.VITE_DEV_MOCKS === 'true') ||
  // Build de demonstração sem backend (deploy de revisão) — ver `config/demoMode.ts`.
  DEMO_MODE;

export interface MockRequest {
  method: string;
  path: string;
  params: Record<string, any>;
  body: any;
  match: RegExpMatchArray;
  /** Lê um cabeçalho da requisição (ex.: `X-Quotation-Access`, Onda 3). */
  header: (name: string) => string | undefined;
}

export interface MockResult {
  status?: number;
  body?: unknown;
  meta?: unknown;
  /** Com status >= 400, a resposta vira ERRO do axios (como a API real), com o
   *  envelope `{ success: false, message, errors, meta }`. Sem esta marca, os
   *  handlers antigos seguem respondendo como sucesso (comportamento de antes). */
  asError?: boolean;
  message?: string;
  errors?: Record<string, string[]> | null;
  /** Código estável da recusa (`body.code`), como a API manda nas exceções de regra (ex.: `tax_reform.pair_in_use`). */
  code?: string;
  /** Contexto da recusa que não é lista de mensagens (ex.: `errors.usages` do Desligar CST); vai junto de `errors`. */
  errorContext?: Record<string, unknown>;
  /** `data` da recusa, quando a API manda (ex.: `expected_total` das formas de pagamento do orçamento; 29/12/2026). */
  errorData?: unknown;
}

export interface MockRoute {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  pattern: RegExp;
  handler: (req: MockRequest) => MockResult;
  /** O handler lê o mock sintético: os formatos dele são carregados antes (29/12/2026). */
  usesSynthetic?: boolean;
}

function headerReader(config: InternalAxiosRequestConfig) {
  return (name: string): string | undefined => {
    const headers = config.headers as unknown as
      | { get?: (key: string) => unknown; [key: string]: unknown }
      | undefined;
    const value =
      typeof headers?.get === 'function' ? headers.get(name) : (headers?.[name] ?? headers?.[name.toLowerCase()]);
    return value === undefined || value === null || value === false ? undefined : String(value);
  };
}

// Protótipo da Ordem de compra: dados de demonstração de fazenda nas rotas da OC
// (antes do sintético). Ver `config/v2/purchaseOrderPrototype.ts`.
const routes: MockRoute[] = [
  // Protótipo fiscal (onda F2, 02/12/2026): estrutura gerencial (categorias, centros e as opções do rateio C-18).
  // Antes das rotas de Suprimentos: com a flag, as opções de centros e de categorias vêm daqui (fonte única).
  ...(FISCAL_PROTOTYPE ? managementStructureDemoRoutes : []),
  // Protótipo fiscal (onda F3, 02/12/2026): plano de contas do contratante e catálogo da plataforma (as contas
  // das categorias acima vêm daqui).
  ...(FISCAL_PROTOTYPE ? chartOfAccountsDemoRoutes : []),
  ...(PURCHASE_ORDER_PROTOTYPE ? purchaseOrderDemoRoutes : []),
  // Tipos de serviço e Serviços de demonstração (27/11): cadastro novo, só com o protótipo ligado.
  ...(PURCHASE_ORDER_PROTOTYPE ? serviceTypesDemoRoutes : []),
  // `GET /service-types` e `GET /services` (caminhos oficiais desde 25-26/11) para o Apontamento, com os
  // mesmos dados de demonstração; o mock sintético ainda não conhece esses caminhos (02/12).
  ...serviceTypesApiReadRoutes,
  // Apontamentos de demonstração, um por Tipo de serviço (07/12/2026; não portar): o Apontamento muda conforme os
  // parâmetros do tipo. Antes do mock sintético, que segue atendendo criar e editar.
  ...(PURCHASE_ORDER_PROTOTYPE ? appropriationsDemoRoutes : []),
  // Protótipo fiscal (onda F5, 03/12/2026): Operação completa (grupos de intenção, tributação por UF, CFOP por
  // destino, parecidas, pacote padrão). Antes das rotas de Operações: a primeira rota que casa vence, e a criação
  // passa a recusar o modelo indisponível e o nome repetido.
  ...(FISCAL_PROTOTYPE ? operationFiscalDemoRoutes : []),
  // Operações e Tipos de operação de demonstração (01/12): cadastro novo, só com o protótipo ligado.
  ...(PURCHASE_ORDER_PROTOTYPE ? fiscalOperationsDemoRoutes : []),
  // Protótipo fiscal (onda F1, 02/12/2026): catálogos fiscais oficiais e produtos com tipo fiscal (só leitura)
  // e registro de alterações. Só com `FISCAL_PROTOTYPE` (ver `config/v2/fiscalPrototype.ts`).
  ...(FISCAL_PROTOTYPE ? fiscalCatalogsDemoRoutes : []),
  ...(FISCAL_PROTOTYPE ? changeLogDemoRoutes : []),
  // Protótipo fiscal (onda F4, 03/12/2026): produtos com a etapa Fiscal (T-09) e emissores de NF-e (T-04).
  ...(FISCAL_PROTOTYPE ? productFiscalDemoRoutes : []),
  // Protótipo (08/12/2026; não portar): ficha do fornecedor com abas, sobre o cadastro único de fornecedores.
  ...(FISCAL_PROTOTYPE ? suppliersDemoRoutes : []),
  // Protótipo fiscal (04/12/2026): Grupos de produto com o tipo de produto fiscal (o produto herda do grupo).
  ...(FISCAL_PROTOTYPE ? productGroupsDemoRoutes : []),
  ...(FISCAL_PROTOTYPE ? issuersDemoRoutes : []),
  // Protótipo fiscal (onda F5, 03/12/2026): Mensagens da nota (T-08). As Regras fiscais voltaram a ser o cadastro
  // de Nome e Status em 29/12/2026, com o contrato do oficial.
  ...(FISCAL_PROTOTYPE ? noteMessagesDemoRoutes : []),
  ...(FISCAL_PROTOTYPE ? taxRulesDemoRoutes : []),
  // Ajustes fiscais 18-21/12/2026 (não portar): Origem da mercadoria e Tabelas da reforma, com o contrato do oficial.
  ...(FISCAL_PROTOTYPE ? goodsOriginsDemoRoutes : []),
  // Parâmetros de cálculo IBS/CBS (29/12/2026) e a lista única de Entrada de estoque.
  ...(FISCAL_PROTOTYPE ? ibsCbsDefaultsDemoRoutes : []),
  ...stockEntriesDemoRoutes,
  // Devolução interna ao estoque com a requisição de origem por item (29/12/2026).
  ...devolutionsDemoRoutes,
  ...(FISCAL_PROTOTYPE ? taxReformDemoRoutes : []),
  // Protótipo fiscal (onda F6, 03/12/2026): NFe Emitidas — emissão (T-10) e eventos fiscais (T-11), sem SEFAZ.
  ...(FISCAL_PROTOTYPE ? nfeDemoRoutes : []),
  // Ajustes fiscais de 18–21/12/2026 (telas 17 a 20; não portar): Orçamentos de venda com Operação e IBS/CBS, o link
  // público do orçamento e o lookup `/fiscal-operations/options` (Orçamento e CT-e), lendo as Operações do protótipo.
  ...(FISCAL_PROTOTYPE ? budgetsDemoRoutes : []),
  // Pedidos, Vendas e Parâmetros comerciais (29/12/2026; não portar): mesmas regras do oficial, ligados ao orçamento.
  ...(FISCAL_PROTOTYPE ? ordersDemoRoutes : []),
  ...(FISCAL_PROTOTYPE ? salesDemoRoutes : []),
  ...(FISCAL_PROTOTYPE ? tenantParametersDemoRoutes : []),
  // Protótipo fiscal (onda F7a, 03/12/2026): documentos recebidos (T-12) e nota de entrada por conferência (T-13),
  // com a Ordem de compra como fonte única do saldo.
  ...(FISCAL_PROTOTYPE ? receivedDocumentsDemoRoutes : []),
  // Protótipo fiscal (onda F7b, 03/12/2026): contas a pagar (título da nota e do "Gerar financeiro") e a Requisição /
  // Saída com o centro de custo obrigatório (ESP-34); com a flag, `/requisitions` sai do mock sintético.
  ...(FISCAL_PROTOTYPE ? payablesDemoRoutes : []),
  ...(FISCAL_PROTOTYPE ? requisitionsDemoRoutes : []),
  // Protótipo fiscal (onda F8, 03/12/2026; não portar): devolução a partir do documento (T-14, ESP-16) e saldo de
  // entrega futura (T-27, ESP-20).
  ...(FISCAL_PROTOTYPE ? returnsDemoRoutes : []),
  ...(FISCAL_PROTOTYPE ? futureDeliveryDemoRoutes : []),
  // Protótipo fiscal (onda F9, 03/12/2026; não portar): assistente de implantação fiscal e checklist de configuração
  // (ESP-14; T-02, T-03), por contratante (`handlers/demoTenant.ts`).
  ...(FISCAL_PROTOTYPE ? fiscalSetupDemoRoutes : []),
  // Protótipo fiscal (onda F10, 03/12/2026; não portar): perfis de acesso por função (ESP-05, T-19) e os avisos do
  // sino (ESP-27), calculados dos dados das ondas F4 a F8. Com a flag, `/notifications` sai do mock sintético.
  ...(FISCAL_PROTOTYPE ? rolesDemoRoutes : []),
  ...(FISCAL_PROTOTYPE ? notificationsDemoRoutes : []),
  // Criar conta (cadastro público + checkout vindos do oficial, 08/12/2026; não portar): rotas `/public/*`.
  ...signupDemoRoutes,
  ...farmRoutes,
  ...referenceRoutes,
];

const LATENCY_MS = 250;

// Mock sintético (qualquer endpoint dos serviços, com dados fictícios) — ligado por padrão junto
// com os mocks; desligue com VITE_DEV_MOCKS_SYNTHETIC=false.
const SYNTHETIC = import.meta.env.VITE_DEV_MOCKS_SYNTHETIC !== 'false';
// Com a API local de dev (scripts/dev-db) no ar: tenta ela primeiro e só usa os mocks quando ela
// não atende a rota (resposta marcada `x-dev-fallback`) ou está fora do ar.
const API_FIRST = import.meta.env.VITE_DEV_MOCKS_API_FIRST === 'true';

/** Envelope ApiResponse: { success, message, data, errors, meta }. */
const envelope = (data: unknown, meta: unknown = null) => ({
  success: true,
  message: 'dev-mock',
  data,
  errors: null,
  meta,
});

function toPath(config: InternalAxiosRequestConfig) {
  const url = config.url ?? '';
  return url.replace(config.baseURL ?? '', '').split('?')[0];
}

export function installDevMocks(instance: AxiosInstance) {
  if (!DEV_MOCKS) return;

  const realAdapter = axios.getAdapter(instance.defaults.adapter ?? axios.defaults.adapter);

  const adapter: AxiosAdapter = async (config) => {
    const method = (config.method ?? 'get').toLowerCase();
    const path = toPath(config);

    if (API_FIRST) {
      try {
        const res = await realAdapter(config);
        if (!res.headers?.['x-dev-fallback']) return res;
      } catch (err: any) {
        // erro HTTP de verdade (ex.: 422 da API local) segue para a tela; só rede indisponível cai no mock
        if (err?.response) throw err;
      }
    }

    for (const route of routes) {
      const match = path.match(route.pattern);
      if (route.method !== method || !match) continue;

      if (route.usesSynthetic) await loadSynthetic();
      const out = route.handler({
        method,
        path,
        params: config.params ?? {},
        body: config.data,
        match,
        header: headerReader(config),
      });
      await new Promise((r) => setTimeout(r, LATENCY_MS));
      const status = out.status ?? 200;
      if (out.asError && status >= 400) {
        const response = {
          data: {
            success: false,
            message: out.message ?? 'dev-mock error',
            data: out.errorData ?? null,
            errors: out.errors || out.errorContext ? { ...(out.errors ?? {}), ...(out.errorContext ?? {}) } : null,
            meta: out.meta ?? null,
            ...(out.code ? { code: out.code } : {}),
          },
          status,
          statusText: 'Error (dev-mock)',
          headers: {},
          config,
        };
        throw new AxiosError(
          `Request failed with status code ${status}`,
          status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
          config,
          null,
          response as never
        );
      }
      return {
        data: status === 204 ? '' : envelope(out.body, out.meta),
        status,
        statusText: 'OK (dev-mock)',
        headers: {},
        config,
      };
    }

    if (SYNTHETIC && (await loadSynthetic())) {
      const out = syntheticHandle({ method, path, params: config.params ?? {}, body: config.data });
      if (out) {
        await new Promise((r) => setTimeout(r, LATENCY_MS / 2));
        return {
          data: out.status === 204 ? '' : out.data,
          status: out.status,
          statusText: 'OK (dev-mock synthetic)',
          headers: {},
          config,
        };
      }
    }

    // Fallback "navegável": sem backend, rota não registrada não deve derrubar a tela.
    // GET → lista vazia paginada (a tela mostra o estado vazio, não erro de rede);
    // escrita → sucesso genérico. Desligue com VITE_DEV_MOCKS_FALLBACK=false para
    // deixar rotas não registradas irem à rede real.
    if (import.meta.env.VITE_DEV_MOCKS_FALLBACK !== 'false') {
      // Diagnóstico: rotas sem tipo nos serviços (nem handler) — consulte window.__mockMisses no console.
      const w = window as unknown as { __mockMisses?: Set<string> };
      (w.__mockMisses ??= new Set()).add(`${method.toUpperCase()} ${path}`);
      await new Promise((r) => setTimeout(r, LATENCY_MS));
      const empty = {
        total: 0,
        count: 0,
        per_page: Number(config.params?.per_page) || 10,
        current_page: 1,
        last_page: 1,
      };
      const isRead = method === 'get';
      const status = method === 'delete' ? 204 : 200;
      return {
        data: status === 204 ? '' : envelope(isRead ? [] : {}, isRead ? empty : null),
        status,
        statusText: 'OK (dev-mock fallback)',
        headers: {},
        config,
      };
    }

    return realAdapter(config);
  };

  // eslint-disable-next-line no-param-reassign
  instance.defaults.adapter = adapter;
}
