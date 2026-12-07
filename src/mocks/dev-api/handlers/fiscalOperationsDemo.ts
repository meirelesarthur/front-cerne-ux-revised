// -----------------------------------------------------------------------------
// DEV MOCKS — Operações, Tipos de operação e Categorias financeiras de DEMONSTRAÇÃO (protótipo, 01/12/2026,
// revisto em 02/12/2026; não portar).
//
// Decisões do dono de 02/12/2026 (convergência Suprimentos × fiscal):
//   - Tipos de operação = LISTA FIXA da plataforma, só consulta (sem `FISCAL_PROTOTYPE`: só leitura — lista,
//     /options, detalhe). Os uuids `demo-ot-001…007` continuam os mesmos (as Alçadas os usam); a lista foi completada
//     com os tipos fiscais (ESP-03), cada um com direção, produto ou serviço, "Uso da compra" (só compra),
//     efeitos (financeiro e estoque), tipos de produto aceitos e vínculos (só informativos);
//   - a Operação (a natureza de operação evoluída, D-15) nasce de um MODELO (`/templates`) e ganha
//     "Categoria financeira padrão" (opcional) e "Exige ordem de compra na entrada";
//   - Categorias financeiras fictícias com a classificação Custeio/Investimento (D-21), exportadas para os
//     outros mocks (`DEMO_FINANCIAL_CATEGORIES`, `DEMO_FINANCIAL_CATEGORY`, `demoFinancialCategory`).
//
// Onda F5 da fila fiscal (03/12/2026; só com `FISCAL_PROTOTYPE`): a lista de Operações continua morando aqui
// (fonte única), com os tipos, os modelos e as Operações do pacote padrão (`operationPackageData.ts`). A parte
// fiscal (CFOP do cenário, tributação por UF, uso em 90 dias, parecidas, pacote, prévia do item) e a criação com as
// recusas da tela moram em `operationFiscalDemo.ts`, registrado ANTES destas rotas; os acessores abaixo de "Onda F5"
// servem a ele.
//
// Tipos de operação com modelos do Padrão Cerne (decisão do dono de 04/12/2026; só com `FISCAL_PROTOTYPE`): cada tipo
// base nasce de um modelo com versão (`MODELS`, `MODEL_RELEASES`); editar torna o tipo "Personalizado"; copiar um modelo
// ou criar em branco ("Próprio"); o Padrão Cerne segue a versão nova sozinho e o Personalizado recebe o aviso e pode
// "Usar o modelo"; excluir só o que a empresa criou e sem uso; tudo no histórico (área `operation_type`, com motivo).
// História de demonstração em `initialTypes()`.
//
// Caminhos (próprios, não colidem com `/operations` nem com a natureza de operação de hoje):
//   /prototype/operation-types              (lista, /options, detalhe; com a flag fiscal: /models, criar, editar,
//                                            /:uuid/use-model e excluir)
//   /prototype/fiscal-operations            (lista, /options?direction=, /templates, detalhe, criar,
//                                            editar, excluir)
//   /prototype/financial-categories/options (categorias com classificação)
// Tudo em memória (recarregar a página volta ao início). Ligado por `PURCHASE_ORDER_PROTOTYPE`. Nomes
// fictícios.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { languageFiscalOperations } from '@/constants/languages/languagePtBr/languageFiscalOperations';
import type {
  FinancialCategoryOption,
  FinancialClassification,
} from '@/pages/CadastrosBase/OperacoesFiscais/financialCategories';
import {
  acceptsDefaultCategory,
  type FiscalProductType,
  isPurchaseType,
  type OperationTypeLinkRule,
  type OperationTypeRule,
  typeLinksOf,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { ChangeValue } from '@/utils/changeLogRules';
import {
  adoptModel,
  canDeleteOperationType,
  followModel,
  hasOperationTypeProblems,
  linkAfterEdit,
  linkForCopy,
  modelUpdatePending,
  operationTypeOrigin,
  type OperationTypeModel,
  type OperationTypeModelLink,
  type OperationTypeOrigin,
  type OperationTypeProblem,
  operationTypeProblems,
  type OperationTypeValues,
  sanitizeTypeValues,
  TYPE_COMPARE_FIELDS,
} from '@/utils/operationTypeModels';

import { demoChangeAuthor, demoLastChange, markDemoCreated, recordDemoChange, seedDemoChanges } from './changeLogDemo';
import { demoTenantTag, inCurrentDemoTenant } from './demoTenant';
import { PACKAGE_EXTRA_OPERATIONS, PACKAGE_EXTRA_TEMPLATES, PACKAGE_EXTRA_TYPE_LINKS, PACKAGE_EXTRA_TYPES } from './operationPackageData';

// ---- Categorias financeiras (D-21) -----------------------------------------------

/** Categoria financeira de demonstração: a classificação Custeio/Investimento mora nela (D-21). */
export type DemoFinancialCategory = FinancialCategoryOption;

const categoryUuid = (n: number) => `demo-fc-${String(n).padStart(3, '0')}`;

const category = (n: number, name: string, classification: FinancialClassification): DemoFinancialCategory => ({
  uuid: categoryUuid(n),
  name,
  classification,
});

/**
 * Categorias financeiras fictícias (D-21), para a Operação, o Serviço, os produtos de demonstração e o
 * rateio da Ordem de compra (02/12/2026). Só leitura.
 */
export const DEMO_FINANCIAL_CATEGORIES: readonly DemoFinancialCategory[] = [
  category(1, 'Insumos agrícolas', 'custeio'),
  category(2, 'Combustíveis e lubrificantes', 'custeio'),
  category(3, 'Manutenção de máquinas', 'custeio'),
  category(4, 'Serviços de terceiros', 'custeio'),
  category(5, 'Mão de obra', 'custeio'),
  category(6, 'Fretes', 'custeio'),
  category(7, 'Material de consumo', 'custeio'),
  category(8, 'Máquinas e implementos', 'investimento'),
  category(9, 'Benfeitorias', 'investimento'),
  category(10, 'Formação de lavoura', 'investimento'),
];

/** Uuids fixos das categorias de demonstração, para os outros mocks. */
export const DEMO_FINANCIAL_CATEGORY = {
  insumos: categoryUuid(1),
  combustiveis: categoryUuid(2),
  manutencaoMaquinas: categoryUuid(3),
  servicosTerceiros: categoryUuid(4),
  maoDeObra: categoryUuid(5),
  fretes: categoryUuid(6),
  materialConsumo: categoryUuid(7),
  maquinasImplementos: categoryUuid(8),
  benfeitorias: categoryUuid(9),
  formacaoLavoura: categoryUuid(10),
} as const;

/**
 * Onda F2 da fila fiscal (02/12/2026): categorias de despesa criadas ou renomeadas na tela de Categorias
 * Financeiras (`managementStructureDemo.ts`) entram aqui, para a Operação, o Serviço e o rateio da Ordem
 * acharem pelo uuid. A lista acima continua a fonte das categorias de demonstração.
 */
const registeredCategories = new Map<string, DemoFinancialCategory>();

/** Registra (ou atualiza) uma categoria de despesa vinda da estrutura gerencial. */
export function registerDemoFinancialCategory(category: DemoFinancialCategory): void {
  registeredCategories.set(category.uuid, { ...category });
}

/** Categoria (uuid, nome e classificação) pelo uuid; `null` quando não existe. */
export function demoFinancialCategory(uuid: string | null | undefined): DemoFinancialCategory | null {
  if (!uuid) return null;
  return registeredCategories.get(uuid) ?? DEMO_FINANCIAL_CATEGORIES.find((c) => c.uuid === uuid) ?? null;
}

// ---- Tipos de operação (modelos do Padrão Cerne e tipos da empresa) -----------

/** Linha da lista base (a versão 1 dos modelos do Padrão Cerne). */
interface BaseOperationType extends OperationTypeRule {
  uuid: string;
  name: string;
  description: string | null;
}

/**
 * Tipo da empresa (decisão do dono de 04/12/2026): veio de um modelo do Padrão Cerne (e pode ter sido mexido) ou
 * foi criado pela empresa, em branco ou por cópia de um modelo.
 */
export interface DemoOperationType extends BaseOperationType, OperationTypeModelLink {
  /** Criado pela empresa (em branco ou por cópia); os que vieram na carga do Cerne não se excluem. */
  created_by_tenant: boolean;
}

export interface DemoOperation {
  uuid: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  operation_type_uuid: string;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
  template_uuid: string | null;
  /** Onda F9: o contratante (sem marca = Santa Rita; `demoTenant.ts`). */
  tenant?: string;
}

export interface DemoOperationTemplate {
  uuid: string;
  name: string;
  operation_type_uuid: string;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
}

const typeUuid = (n: number) => `demo-ot-${String(n).padStart(3, '0')}`;
const operationUuid = (n: number) => `demo-op-${String(n).padStart(3, '0')}`;
const templateUuid = (n: number) => `demo-om-${String(n).padStart(3, '0')}`;

const FIN = { generates_financial: true, moves_stock: false };
const STOCK = { generates_financial: false, moves_stock: true };
const BOTH = { generates_financial: true, moves_stock: true };
// Decisão do dono (04/12/2026, presunção 5): ~~"Mercadoria para revenda"~~ deixou de ser tipo de produto fiscal; quem
// diz que é revenda é a Operação. As listas que aceitavam revenda passam a aceitar insumo e uso e consumo.
const GOODS: FiscalProductType[] = ['insumo', 'uso_consumo'];

/**
 * Lista base da plataforma (ESP-03; montada pela equipe Cerne e validada com o especialista): é a versão 1 dos
 * modelos do Padrão Cerne e a carga que cada empresa recebe. Os 7 primeiros uuids são os de 01/12 (as Alçadas de
 * demonstração usam 001, 002, 003, 005 e 006). Desde 04/12/2026 os tipos da empresa moram em `TYPES` (abaixo).
 */
const BASE_TYPES: BaseOperationType[] = [
  // Entrada — compra (com "Uso da compra")
  { uuid: typeUuid(1), name: 'Compra para consumo', description: 'Material de uso e consumo da fazenda e da sede.', direction: 'entrada', item_kind: 'produto', purchase_use: 'consumo', ...FIN, accepted_product_types: ['uso_consumo'] },
  { uuid: typeUuid(2), name: 'Compra de insumos', description: 'Defensivos, fertilizantes e sementes que entram no estoque.', direction: 'entrada', item_kind: 'produto', purchase_use: 'insumo', ...BOTH, accepted_product_types: ['insumo'] },
  { uuid: typeUuid(3), name: 'Compra de imobilizado', description: 'Máquinas, implementos e benfeitorias (vão para o patrimônio).', direction: 'entrada', item_kind: 'produto', purchase_use: 'imobilizado', ...FIN, accepted_product_types: ['imobilizado'] },
  { uuid: typeUuid(4), name: 'Bonificação recebida', description: 'Item que vem sem custo junto da compra.', direction: 'entrada', item_kind: 'produto', purchase_use: 'bonificacao', ...STOCK, accepted_product_types: GOODS },
  { uuid: typeUuid(5), name: 'Serviço tomado', description: 'Serviço de terceiros contratado pela fazenda.', direction: 'entrada', item_kind: 'servico', purchase_use: 'servico', ...FIN, accepted_product_types: ['servico'] },
  { uuid: typeUuid(6), name: 'Frete sobre compra', description: 'Transporte da mercadoria comprada.', direction: 'entrada', item_kind: 'servico', purchase_use: 'frete', ...FIN, accepted_product_types: ['servico'] },
  // Saída
  { uuid: typeUuid(7), name: 'Venda de produção', description: 'Saída da produção própria vendida.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...BOTH, accepted_product_types: ['producao_propria'] },
  // 02/12/2026: tipos fiscais que completam a lista
  { uuid: typeUuid(8), name: 'Compra para revenda', description: 'Mercadoria comprada para vender sem transformar.', direction: 'entrada', item_kind: 'produto', purchase_use: 'revenda', ...BOTH, accepted_product_types: ['insumo', 'uso_consumo'] },
  { uuid: typeUuid(9), name: 'Devolução de venda', description: 'O cliente devolve o que foi vendido.', direction: 'entrada', item_kind: 'produto', purchase_use: null, ...BOTH, accepted_product_types: ['producao_propria', 'insumo', 'uso_consumo'] },
  { uuid: typeUuid(10), name: 'Transferência recebida', description: 'Entrada vinda de outra fazenda ou filial do mesmo dono.', direction: 'entrada', item_kind: 'produto', purchase_use: null, ...STOCK, accepted_product_types: ['insumo', 'producao_propria', 'uso_consumo'] },
  { uuid: typeUuid(11), name: 'Compra para entrega futura', description: 'A nota de compra vem antes; a mercadoria chega depois, por simples remessa.', direction: 'entrada', item_kind: 'produto', purchase_use: 'insumo', ...FIN, accepted_product_types: GOODS },
  { uuid: typeUuid(12), name: 'Simples remessa recebida', description: 'Chegada da mercadoria de uma compra para entrega futura.', direction: 'entrada', item_kind: 'produto', purchase_use: null, ...STOCK, accepted_product_types: GOODS },
  { uuid: typeUuid(13), name: 'Devolução de compra', description: 'A fazenda devolve ao fornecedor o que comprou.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...BOTH, accepted_product_types: ['insumo', 'uso_consumo', 'imobilizado'] },
  { uuid: typeUuid(14), name: 'Transferência enviada', description: 'Saída para outra fazenda ou filial do mesmo dono.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...STOCK, accepted_product_types: ['insumo', 'producao_propria', 'uso_consumo'] },
  { uuid: typeUuid(15), name: 'Venda para entrega futura', description: 'A nota de venda sai antes; a produção é entregue depois, por simples remessa.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...FIN, accepted_product_types: ['producao_propria'] },
  { uuid: typeUuid(16), name: 'Simples remessa enviada', description: 'Entrega da produção de uma venda para entrega futura.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...STOCK, accepted_product_types: ['producao_propria'] },
  // Onda F5 da fila fiscal (03/12/2026): armazém, parceria, ativo, conserto, brinde e venda de mercadoria (pacote
  // padrão, `operationPackageData.ts`). Só com `FISCAL_PROTOTYPE`.
  ...(FISCAL_PROTOTYPE ? PACKAGE_EXTRA_TYPES : []),
];

// ---- Modelos do Padrão Cerne com versão (decisão do dono de 04/12/2026; só com `FISCAL_PROTOTYPE`) ------------

/** O modelo de cada tipo base: `demo-ot-NNN` → `demo-otm-NNN`. */
export const operationTypeModelUuid = (typeUuidValue: string) => typeUuidValue.replace(/^demo-ot-/, 'demo-otm-');

/** Data da carga inicial (versão 1 de todos os modelos). */
const MODEL_V1_DATE = '2026-11-03';

const ALL_STOCKED: FiscalProductType[] = ['insumo', 'producao_propria', 'uso_consumo'];

/**
 * Publicações do Cerne depois da carga (versão 2 em diante). Ex.: a transferência entre fazendas do mesmo dono
 * passou a aceitar máquinas e implementos.
 */
const MODEL_RELEASES: {
  type_uuid: string;
  version: number;
  published_at: string;
  change_note: string;
  patch: Partial<BaseOperationType>;
}[] = [
  {
    type_uuid: typeUuid(10),
    version: 2,
    published_at: '2026-12-01',
    change_note: 'Passa a aceitar imobilizado: máquinas e implementos transferidos entre fazendas do mesmo dono.',
    patch: { accepted_product_types: [...ALL_STOCKED, 'imobilizado'] },
  },
  {
    type_uuid: typeUuid(14),
    version: 2,
    published_at: '2026-12-01',
    change_note: 'Passa a aceitar imobilizado: máquinas e implementos transferidos entre fazendas do mesmo dono.',
    patch: { accepted_product_types: [...ALL_STOCKED, 'imobilizado'] },
  },
];

/** Os modelos na versão atual (base + publicações). */
function buildModels(): OperationTypeModel[] {
  return BASE_TYPES.map((base) => {
    const releases = FISCAL_PROTOTYPE ? MODEL_RELEASES.filter((r) => r.type_uuid === base.uuid).sort((a, b) => a.version - b.version) : [];
    const last = releases[releases.length - 1];
    const patched = releases.reduce<BaseOperationType>((acc, release) => ({ ...acc, ...release.patch }), { ...base });
    return {
      ...patched,
      uuid: operationTypeModelUuid(base.uuid),
      accepted_product_types: [...patched.accepted_product_types],
      version: last?.version ?? 1,
      published_at: last?.published_at ?? MODEL_V1_DATE,
      change_note: last?.change_note ?? null,
    };
  });
}

const MODELS: OperationTypeModel[] = buildModels();

const modelByUuid = (uuid: string | null | undefined) => (uuid ? MODELS.find((m) => m.uuid === uuid) ?? null : null);

/** Tipo da carga do Cerne: igual ao modelo na versão 1, "Padrão Cerne". */
const fromBase = (base: BaseOperationType): DemoOperationType => ({
  ...base,
  accepted_product_types: [...base.accepted_product_types],
  template_uuid: operationTypeModelUuid(base.uuid),
  template_version: 1,
  customized: false,
  created_by_tenant: false,
});

/**
 * Os tipos da Santa Rita (em memória). Com `FISCAL_PROTOTYPE`, a história de demonstração:
 *   - "Transferência recebida" foi personalizada em 20/11 (descrição) e o modelo subiu para a versão 2 em 01/12:
 *     fica com o aviso "Modelo atualizado";
 *   - "Transferência enviada" é "Padrão Cerne": seguiu a versão 2 sozinha (está no histórico);
 *   - "Bonificação de sementes": cópia do modelo "Bonificação recebida", só com insumo ("Personalizado");
 *   - "Amostra grátis recebida": criada em branco ("Próprio").
 */
function initialTypes(): DemoOperationType[] {
  const loaded = BASE_TYPES.map(fromBase);
  if (!FISCAL_PROTOTYPE) return loaded;
  const customized = loaded.map((type) =>
    type.uuid === typeUuid(10)
      ? { ...type, description: 'Entrada vinda da Fazenda Boa Vista ou do armazém da sede.', customized: true }
      : type
  );
  const followed = customized.map((type) => {
    const next = followModel(type, type, modelByUuid(type.template_uuid) as OperationTypeModel);
    return next ? { ...type, ...next.values, ...next.link } : type;
  });
  const bonusModel = modelByUuid(operationTypeModelUuid(typeUuid(4))) as OperationTypeModel;
  return [
    ...followed,
    {
      uuid: typeUuid(26),
      name: 'Bonificação de sementes',
      description: 'Sementes que vêm sem custo junto da compra de sementes.',
      direction: bonusModel.direction,
      item_kind: bonusModel.item_kind,
      purchase_use: bonusModel.purchase_use,
      generates_financial: bonusModel.generates_financial,
      moves_stock: bonusModel.moves_stock,
      accepted_product_types: ['insumo'],
      template_uuid: bonusModel.uuid,
      template_version: bonusModel.version,
      customized: true,
      created_by_tenant: true,
    },
    {
      uuid: typeUuid(27),
      name: 'Amostra grátis recebida',
      description: 'Amostra de insumo enviada pelo fornecedor para teste na lavoura.',
      direction: 'entrada',
      item_kind: 'produto',
      purchase_use: null,
      generates_financial: false,
      moves_stock: true,
      accepted_product_types: ['insumo', 'uso_consumo'],
      template_uuid: null,
      template_version: null,
      customized: false,
      created_by_tenant: true,
    },
  ];
}

/** Os tipos da empresa no estado atual (em memória). Recarregar a página volta ao início. */
let TYPES: DemoOperationType[] = initialTypes();

/** Vínculos da base fixa (um sentido; `typeLinksOf` lê os dois). Só informativos no protótipo. */
const TYPE_LINKS: OperationTypeLinkRule[] = [
  { from: typeUuid(9), kind: 'desfaz', to: typeUuid(7) },
  { from: typeUuid(13), kind: 'desfaz', to: typeUuid(1) },
  { from: typeUuid(13), kind: 'desfaz', to: typeUuid(2) },
  { from: typeUuid(13), kind: 'desfaz', to: typeUuid(3) },
  { from: typeUuid(13), kind: 'desfaz', to: typeUuid(8) },
  { from: typeUuid(12), kind: 'entrega', to: typeUuid(11) },
  { from: typeUuid(16), kind: 'entrega', to: typeUuid(15) },
  { from: typeUuid(14), kind: 'contrapartida', to: typeUuid(10) },
  ...(FISCAL_PROTOTYPE ? PACKAGE_EXTRA_TYPE_LINKS : []),
];

const C = DEMO_FINANCIAL_CATEGORY;

/** Modelos da plataforma (a Operação nova nasce de um deles; ESP-08, regra 9, e ESP-22, regra 8). */
const TEMPLATES: DemoOperationTemplate[] = [
  // Compra de insumos
  { uuid: templateUuid(1), name: 'Compra de defensivos', operation_type_uuid: typeUuid(2), financial_category_uuid: C.insumos, requires_purchase_order: true },
  { uuid: templateUuid(2), name: 'Compra de fertilizantes', operation_type_uuid: typeUuid(2), financial_category_uuid: C.insumos, requires_purchase_order: true },
  { uuid: templateUuid(3), name: 'Compra de sementes', operation_type_uuid: typeUuid(2), financial_category_uuid: C.insumos, requires_purchase_order: true },
  { uuid: templateUuid(4), name: 'Compra de corretivos de solo', operation_type_uuid: typeUuid(2), financial_category_uuid: C.insumos, requires_purchase_order: true },
  // Compra para consumo
  { uuid: templateUuid(5), name: 'Compra de material de escritório', operation_type_uuid: typeUuid(1), financial_category_uuid: C.materialConsumo, requires_purchase_order: false },
  { uuid: templateUuid(6), name: 'Compra de combustíveis e lubrificantes', operation_type_uuid: typeUuid(1), financial_category_uuid: C.combustiveis, requires_purchase_order: false },
  { uuid: templateUuid(7), name: 'Compra de peças de reposição', operation_type_uuid: typeUuid(1), financial_category_uuid: C.manutencaoMaquinas, requires_purchase_order: false },
  { uuid: templateUuid(8), name: 'Compra de energia elétrica', operation_type_uuid: typeUuid(1), financial_category_uuid: null, requires_purchase_order: false },
  // Compra de imobilizado
  { uuid: templateUuid(9), name: 'Compra de máquinas e implementos', operation_type_uuid: typeUuid(3), financial_category_uuid: C.maquinasImplementos, requires_purchase_order: true },
  { uuid: templateUuid(10), name: 'Compra de material para benfeitorias', operation_type_uuid: typeUuid(3), financial_category_uuid: C.benfeitorias, requires_purchase_order: true },
  // Compra para revenda
  { uuid: templateUuid(11), name: 'Compra de mercadoria para revenda', operation_type_uuid: typeUuid(8), financial_category_uuid: null, requires_purchase_order: false },
  // Serviço tomado
  { uuid: templateUuid(12), name: 'Manutenção de máquinas por terceiros', operation_type_uuid: typeUuid(5), financial_category_uuid: C.manutencaoMaquinas, requires_purchase_order: false },
  { uuid: templateUuid(13), name: 'Aplicação por terceiros', operation_type_uuid: typeUuid(5), financial_category_uuid: C.servicosTerceiros, requires_purchase_order: false },
  { uuid: templateUuid(14), name: 'Mão de obra de terceiros (diárias)', operation_type_uuid: typeUuid(5), financial_category_uuid: C.maoDeObra, requires_purchase_order: false },
  { uuid: templateUuid(15), name: 'Assistência técnica agronômica', operation_type_uuid: typeUuid(5), financial_category_uuid: C.servicosTerceiros, requires_purchase_order: false },
  // Frete, bonificação, entrega futura
  { uuid: templateUuid(16), name: 'Frete de insumos', operation_type_uuid: typeUuid(6), financial_category_uuid: C.fretes, requires_purchase_order: false },
  { uuid: templateUuid(17), name: 'Bonificação de fornecedor', operation_type_uuid: typeUuid(4), financial_category_uuid: null, requires_purchase_order: false },
  { uuid: templateUuid(18), name: 'Compra de insumos para entrega futura', operation_type_uuid: typeUuid(11), financial_category_uuid: C.insumos, requires_purchase_order: true },
  { uuid: templateUuid(19), name: 'Recebimento de insumos de entrega futura', operation_type_uuid: typeUuid(12), financial_category_uuid: null, requires_purchase_order: false },
  // Demais entradas
  { uuid: templateUuid(20), name: 'Devolução de venda de grãos', operation_type_uuid: typeUuid(9), financial_category_uuid: null, requires_purchase_order: false },
  { uuid: templateUuid(21), name: 'Transferência entre fazendas (entrada)', operation_type_uuid: typeUuid(10), financial_category_uuid: null, requires_purchase_order: false },
  // Saídas
  { uuid: templateUuid(22), name: 'Venda de soja', operation_type_uuid: typeUuid(7), financial_category_uuid: null, requires_purchase_order: false },
  { uuid: templateUuid(23), name: 'Venda de milho', operation_type_uuid: typeUuid(7), financial_category_uuid: null, requires_purchase_order: false },
  { uuid: templateUuid(24), name: 'Devolução de insumos ao fornecedor', operation_type_uuid: typeUuid(13), financial_category_uuid: null, requires_purchase_order: false },
  { uuid: templateUuid(25), name: 'Transferência entre fazendas (saída)', operation_type_uuid: typeUuid(14), financial_category_uuid: null, requires_purchase_order: false },
  { uuid: templateUuid(26), name: 'Venda de grãos para entrega futura', operation_type_uuid: typeUuid(15), financial_category_uuid: null, requires_purchase_order: false },
  { uuid: templateUuid(27), name: 'Remessa de grãos de venda futura', operation_type_uuid: typeUuid(16), financial_category_uuid: null, requires_purchase_order: false },
  // Onda F5 (03/12/2026): modelos 28 a 38 do pacote padrão (venda, remessa, devolução, armazém, parceria, ativo e o
  // cenário de importação, indisponível). Só com `FISCAL_PROTOTYPE`.
  ...(FISCAL_PROTOTYPE ? PACKAGE_EXTRA_TEMPLATES : []),
];

/** Operação de demonstração com os padrões do modelo de mesmo nome (categoria e "exige ordem"). */
function fromTemplate(
  n: number,
  templateNumber: number,
  over: Partial<Pick<DemoOperation, 'name' | 'description' | 'is_enabled' | 'requires_purchase_order'>> = {}
): DemoOperation {
  const template = TEMPLATES[templateNumber - 1];
  return {
    uuid: operationUuid(n),
    name: over.name ?? template.name,
    description: over.description ?? null,
    is_enabled: over.is_enabled ?? true,
    operation_type_uuid: template.operation_type_uuid,
    financial_category_uuid: template.financial_category_uuid,
    requires_purchase_order: over.requires_purchase_order ?? template.requires_purchase_order,
    template_uuid: template.uuid,
  };
}

const initialOperations = (): DemoOperation[] => [
  fromTemplate(1, 5),
  fromTemplate(2, 1),
  fromTemplate(3, 2),
  fromTemplate(4, 3),
  fromTemplate(5, 9),
  fromTemplate(6, 17, { description: 'Ex.: duas unidades a mais na mesma compra.' }),
  fromTemplate(7, 12),
  fromTemplate(8, 16),
  fromTemplate(9, 22, { is_enabled: false }),
  // Onda 2 (01/12): operações que as Ordens de compra de demonstração usam.
  fromTemplate(10, 6),
  fromTemplate(11, 7),
  fromTemplate(12, 13, { description: 'Pulverização terrestre ou aérea contratada.' }),
  fromTemplate(13, 8),
  // 02/12/2026 (objeto único de compra): a 0020 (colheita manual por equipe temporária) virou Ordem de compra.
  fromTemplate(14, 14, { description: 'Equipe temporária contratada por diária.' }),
  // Onda F4 da fila fiscal (03/12/2026): saídas ativas, para "Operações em que o produto pode ser usado". Só com
  // `FISCAL_PROTOTYPE`: com a flag fiscal desligada, a lista de Operações fica como antes.
  ...(FISCAL_PROTOTYPE ? [fromTemplate(15, 23), fromTemplate(16, 24)] : []),
  // Onda F5 (03/12/2026): as Operações parecidas (Venda de soja por estado, com a Venda de milho), o armazém e a
  // venda de imobilizado sem uso. Só com `FISCAL_PROTOTYPE`.
  ...(FISCAL_PROTOTYPE ? PACKAGE_EXTRA_OPERATIONS.map((o) => fromTemplate(o.n, o.template, o.name ? { name: o.name } : {})) : []),
  // Onda F8 (03/12/2026): entrega futura e simples remessa na compra (ESP-20), devolução de venda (ESP-16) e a compra
  // de defensivos no balcão (sem ordem) da nota que a devolução de compra usa. A entrega futura do fornecedor nasce sem
  // ordem de compra (premissa PF8-6, em `entrega-futura.md`). Só com `FISCAL_PROTOTYPE`.
  ...(FISCAL_PROTOTYPE
    ? [
        fromTemplate(21, 18, { requires_purchase_order: false }),
        fromTemplate(22, 19),
        fromTemplate(23, 20),
        fromTemplate(24, 1, { name: 'Compra de defensivos no balcão', requires_purchase_order: false }),
      ]
    : []),
];

/** Onda F8: as Operações da entrega futura, da simples remessa, da devolução de venda e da compra no balcão. */
export const DEMO_F8_OPERATION = {
  entregaFutura: operationUuid(21),
  remessa: operationUuid(22),
  devolucaoVenda: operationUuid(23),
  defensivosBalcao: operationUuid(24),
  devolucaoCompra: operationUuid(16),
} as const;

let operations: DemoOperation[] = initialOperations();

/**
 * Onda F9 (03/12/2026): as Operações do contratante de quem entra (`demoTenant.ts`). As listas e as escolhas mostram
 * só estas; a busca por uuid (`findOperation`) continua valendo para todos, para as notas e ordens antigas.
 */
const visibleOperations = () => operations.filter(inCurrentDemoTenant);

/**
 * Onda F4 da fila fiscal (03/12/2026): Operações ativas cujo Tipo aceita o tipo de produto fiscal (ESP-11,
 * regra 3 e aceite 4: o produto mostra onde pode ser usado, coerente com o tipo dele). Em ordem de nome.
 */
export function demoOperationsAcceptingProductType(
  productType: FiscalProductType | null | undefined
): { uuid: string; name: string; type_name: string; direction: OperationTypeRule['direction'] }[] {
  if (!productType) return [];
  return visibleOperations()
    .filter((o) => o.is_enabled)
    .flatMap((o) => {
      const type = TYPES.find((t) => t.uuid === o.operation_type_uuid);
      return type && (type.accepted_product_types ?? []).includes(productType)
        ? [{ uuid: o.uuid, name: o.name, type_name: type.name, direction: type.direction }]
        : [];
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/**
 * Onda F4 da fila fiscal (03/12/2026): Operações ativas de saída (as que calculam a situação do ICMS pelo regime
 * do emissor). É o impacto da troca de regime do emissor (ESP-12, regra 4 e aceite 3).
 */
export function demoOutboundOperations(): { uuid: string; name: string }[] {
  return visibleOperations()
    .filter((o) => o.is_enabled && TYPES.find((t) => t.uuid === o.operation_type_uuid)?.direction === 'saida')
    .map((o) => ({ uuid: o.uuid, name: o.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** Uuids fixos das operações de demonstração, para as Ordens de compra (`purchaseOrdersDemo.ts`). */
export const DEMO_OPERATION = {
  escritorio: operationUuid(1),
  defensivos: operationUuid(2),
  fertilizantes: operationUuid(3),
  sementes: operationUuid(4),
  manutencaoTerceiros: operationUuid(7),
  freteInsumos: operationUuid(8),
  combustiveis: operationUuid(10),
  pecas: operationUuid(11),
  aplicacaoTerceiros: operationUuid(12),
  energia: operationUuid(13),
  maoDeObraTerceiros: operationUuid(14),
  /** Onda 5 (02/12): linha de bonificação da Ordem (tipo "Bonificação recebida", não gera financeiro). */
  bonificacao: operationUuid(6),
} as const;

/** Onda 6 (02/12): uuids fixos dos Tipos de operação, para as Alçadas de aprovação de demonstração. */
export const DEMO_OPERATION_TYPE = {
  consumo: typeUuid(1),
  insumos: typeUuid(2),
  imobilizado: typeUuid(3),
  servico: typeUuid(5),
  frete: typeUuid(6),
} as const;

const findOperation = (uuid: string | null | undefined) => (uuid ? operations.find((o) => o.uuid === uuid) : undefined);
const typeOfOperation = (o: DemoOperation | undefined) => (o ? TYPES.find((t) => t.uuid === o.operation_type_uuid) : undefined);

/** Onda 6: o Tipo (uuid e nome) da operação — a alçada é por tipo; `null` quando não existe. */
export function demoOperationTypeOf(uuid: string | null | undefined): { uuid: string; name: string } | null {
  const type = typeOfOperation(findOperation(uuid));
  return type ? { uuid: type.uuid, name: type.name } : null;
}

/**
 * Onda F1 da fila fiscal (02/12/2026): a regra do Tipo da operação (nome e tipos de produto aceitos), para a
 * recusa do item cujo produto o tipo não aceita (ESP-03, regra 4). `null` quando a operação não existe.
 */
export function demoOperationTypeRule(uuid: string | null | undefined): (OperationTypeRule & { uuid: string; name: string }) | null {
  const type = typeOfOperation(findOperation(uuid));
  return type ? { ...type } : null;
}

/** Operação (uuid e nome) para a Ordem de compra; `null` quando não existe. Lê o estado atual (em memória). */
export function demoOperationRef(uuid: string | null | undefined): { uuid: string; name: string } | null {
  const found = findOperation(uuid);
  return found ? { uuid: found.uuid, name: found.name } : null;
}

/**
 * O Tipo da operação gera financeiro? (Onda 5, 02/12: a linha de bonificação da Ordem não entra no total
 * financeiro nem nas parcelas). Operação desconhecida conta como financeira.
 */
export function demoOperationGeneratesFinancial(uuid: string | null | undefined): boolean {
  const type = typeOfOperation(findOperation(uuid));
  return type ? type.generates_financial : true;
}

/**
 * "Produto ou serviço" do Tipo da operação (02/12/2026, objeto único de compra): o tipo legado da
 * Solicitação sai daqui (produto → P, serviço → S, ambos → P). Operação desconhecida: `null`.
 */
export function demoOperationItemKind(uuid: string | null | undefined): OperationTypeRule['item_kind'] | null {
  const type = typeOfOperation(findOperation(uuid));
  return type ? type.item_kind : null;
}

/**
 * O Tipo da operação movimenta estoque? (02/12/2026, rateio da Ordem: premissa — a linha SEM produto
 * cadastrado conta como item de armazém quando o tipo movimenta estoque). Operação desconhecida: `false`.
 */
export function demoOperationMovesStock(uuid: string | null | undefined): boolean {
  return typeOfOperation(findOperation(uuid))?.moves_stock ?? false;
}

/**
 * Categoria financeira padrão da operação (02/12/2026): a primeira origem do rateio da Ordem de compra
 * (ESP-30, regra 5). `null` quando a operação não existe ou não tem categoria.
 */
export function demoOperationDefaultCategory(uuid: string | null | undefined): DemoFinancialCategory | null {
  return demoFinancialCategory(findOperation(uuid)?.financial_category_uuid);
}

/** Onda F2 (02/12/2026): Operações que têm a categoria como padrão ("Onde é usada", ESP-31, regra 9). */
export function demoOperationsUsingCategory(categoryUuid: string): { uuid: string; name: string }[] {
  return operations
    .filter((o) => o.financial_category_uuid === categoryUuid)
    .map((o) => ({ uuid: o.uuid, name: o.name }))
    .sort(byName);
}

let operationCounter = 0;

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

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt-BR');
/** Tipos: entradas primeiro, depois saídas; nome dentro de cada direção. */
const byDirectionThenName = (a: DemoOperationType, b: DemoOperationType) =>
  a.direction === b.direction ? byName(a, b) : a.direction === 'entrada' ? -1 : 1;

function paginate<T>(rows: T[], params: Record<string, any>) {
  const perPage = Number(params.per_page) || 10;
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

const MISSING = { status: 404, body: null };

const typeOption = (t: DemoOperationType) => ({
  uuid: t.uuid,
  name: t.name,
  direction: t.direction,
  item_kind: t.item_kind,
  purchase_use: t.purchase_use,
  generates_financial: t.generates_financial,
  moves_stock: t.moves_stock,
  ...(t.stock_with_third_party ? { stock_with_third_party: true } : {}),
  accepted_product_types: t.accepted_product_types,
});

/** O modelo como a tela o lê (valores, versão, data e o que mudou). */
const modelView = (m: OperationTypeModel) => ({ ...m, accepted_product_types: [...m.accepted_product_types] });

const typeView = (t: DemoOperationType) => {
  const linked = visibleOperations()
    .filter((o) => o.operation_type_uuid === t.uuid)
    .sort(byName);
  const model = modelByUuid(t.template_uuid);
  // Sem a flag fiscal, como em 02/12: lista fixa, sem origem nem modelo.
  const fiscal = FISCAL_PROTOTYPE
    ? {
        origin: operationTypeOrigin(t),
        template: model ? modelView(model) : null,
        model_update_pending: modelUpdatePending(t, model),
        can_delete: canDeleteOperationType({ created_by_tenant: t.created_by_tenant, operations_count: linked.length }),
      }
    : {};
  return {
    ...t,
    ...fiscal,
    operations_count: linked.length,
    // 07/12/2026: "Última alteração" na lista (a gravação mais nova do histórico, ou a criação).
    ...demoLastChange('operation_type', t.uuid),
    operations: linked.map((o) => ({ uuid: o.uuid, name: o.name, is_enabled: o.is_enabled })),
    links: typeLinksOf(t.uuid, TYPE_LINKS).flatMap((link) => {
      const other = TYPES.find((x) => x.uuid === link.type_uuid);
      return other ? [{ kind: link.kind, uuid: other.uuid, name: other.name }] : [];
    }),
  };
};

const templateView = (m: DemoOperationTemplate) => {
  const type = TYPES.find((t) => t.uuid === m.operation_type_uuid) as DemoOperationType;
  return {
    uuid: m.uuid,
    name: m.name,
    operation_type: typeOption(type),
    financial_category_uuid: m.financial_category_uuid,
    requires_purchase_order: m.requires_purchase_order,
  };
};

const operationView = (o: DemoOperation) => {
  const type = TYPES.find((t) => t.uuid === o.operation_type_uuid);
  const template = TEMPLATES.find((m) => m.uuid === o.template_uuid);
  return {
    uuid: o.uuid,
    name: o.name,
    description: o.description,
    is_enabled: o.is_enabled,
    operation_type: type ? typeOption(type) : null,
    financial_category: demoFinancialCategory(o.financial_category_uuid),
    requires_purchase_order: o.requires_purchase_order,
    template: template ? { uuid: template.uuid, name: template.name } : null,
  };
};

/** Categoria e "exige ordem" só valem nos tipos que aceitam (o resto grava vazio). */
function operationDefaults(input: Record<string, any>, type: DemoOperationType, base?: DemoOperation) {
  const categoryUuid = input.financial_category_uuid !== undefined ? input.financial_category_uuid : base?.financial_category_uuid;
  const requiresOrder =
    input.requires_purchase_order !== undefined ? !!input.requires_purchase_order : !!base?.requires_purchase_order;
  return {
    financial_category_uuid: acceptsDefaultCategory(type) && demoFinancialCategory(categoryUuid) ? categoryUuid : null,
    requires_purchase_order: isPurchaseType(type) ? requiresOrder : false,
  };
}

// ---- Onda F5 (03/12/2026): acesso do mock da Operação completa (`operationFiscalDemo.ts`) ------------------------
// A lista de Operações continua morando aqui (fonte única); a parte fiscal (CFOP, tributação, uso) mora lá.

/** As Operações no estado atual (em memória), do contratante de quem entra (onda F9). */
export function demoOperations(): readonly DemoOperation[] {
  return visibleOperations();
}

/** O Tipo de operação pelo uuid; `null` quando não existe. */
export function demoOperationTypeByUuid(uuid: string | null | undefined): DemoOperationType | null {
  return TYPES.find((t) => t.uuid === uuid) ?? null;
}

/** Os modelos da plataforma, na ordem dos números. */
export function demoOperationTemplates(): readonly DemoOperationTemplate[] {
  return TEMPLATES;
}

/** A leitura de sempre da Operação (tipo, categoria, modelo), para o detalhe completo. */
export function demoOperationView(uuid: string): ReturnType<typeof operationView> | null {
  const found = findOperation(uuid);
  return found ? operationView(found) : null;
}

/** Os vínculos do tipo (desfaz, entrega, contrapartida), para o detalhe da Operação. */
export function demoOperationTypeLinks(typeUuid: string): { kind: string; uuid: string; name: string }[] {
  const type = demoOperationTypeByUuid(typeUuid);
  return type ? typeView(type).links : [];
}

/** Grava os campos de identificação e compra (nome, descrição, situação, categoria, exige ordem). */
export function patchDemoOperation(
  uuid: string,
  patch: Partial<Pick<DemoOperation, 'name' | 'description' | 'is_enabled' | 'financial_category_uuid' | 'requires_purchase_order'>>
): DemoOperation | null {
  const current = findOperation(uuid);
  if (!current) return null;
  const type = TYPES.find((t) => t.uuid === current.operation_type_uuid) as DemoOperationType;
  const updated: DemoOperation = {
    ...current,
    ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
    ...(patch.description !== undefined ? { description: patch.description } : {}),
    ...(patch.is_enabled !== undefined ? { is_enabled: patch.is_enabled } : {}),
    ...operationDefaults(patch, type, current),
  };
  operations = operations.map((o) => (o.uuid === uuid ? updated : o));
  return updated;
}

/** Cria a Operação a partir de um modelo ("Usar modelos" e "Nova operação"). */
export function addDemoOperationFromTemplate(templateUuid: string, input: { name?: string; description?: string | null; is_enabled?: boolean } = {}): DemoOperation | null {
  const template = TEMPLATES.find((m) => m.uuid === templateUuid);
  const type = template ? TYPES.find((t) => t.uuid === template.operation_type_uuid) : undefined;
  if (!template || !type) return null;
  operationCounter += 1;
  const created: DemoOperation = {
    uuid: `demo-op-new-${operationCounter}`,
    name: (input.name ?? template.name).trim(),
    description: input.description ?? null,
    is_enabled: input.is_enabled !== false,
    operation_type_uuid: type.uuid,
    template_uuid: template.uuid,
    ...operationDefaults(
      { financial_category_uuid: template.financial_category_uuid, requires_purchase_order: template.requires_purchase_order },
      type
    ),
    ...demoTenantTag(),
  };
  operations = [...operations, created];
  markDemoCreated('operation', created.uuid);
  return created;
}

/** Exclui (só Operação sem uso; quem confere é o mock fiscal). */
export function removeDemoOperation(uuid: string): boolean {
  if (!findOperation(uuid)) return false;
  operations = operations.filter((o) => o.uuid !== uuid);
  return true;
}

/** Volta as Operações ao começo (testes). Os uuids das Operações novas continuam sem repetir. */
export function resetFiscalOperationsDemo(): void {
  operations = initialOperations();
  TYPES = initialTypes();
  typeCounter = 0;
}

// ---- Tipos de operação: leitura e, com `FISCAL_PROTOTYPE`, criar, editar, usar o modelo e excluir (04/12/2026) --

const TT = languageFiscalOperations.operationType;
const TYPE_ERRORS = TT.errors;

let typeCounter = 0;

/** Os valores que a pessoa edita, lidos do corpo (o que não vier fica como no `base`). */
function typeValuesFrom(input: Record<string, any>, base: OperationTypeValues): OperationTypeValues {
  return sanitizeTypeValues({
    name: input.name !== undefined ? String(input.name ?? '') : base.name,
    description: input.description !== undefined ? (input.description as string | null) : base.description,
    direction: input.direction === 'saida' || input.direction === 'entrada' ? input.direction : base.direction,
    item_kind: ['produto', 'servico', 'ambos'].includes(input.item_kind) ? input.item_kind : base.item_kind,
    purchase_use: input.purchase_use !== undefined ? (input.purchase_use as OperationTypeValues['purchase_use']) : base.purchase_use,
    generates_financial: input.generates_financial !== undefined ? !!input.generates_financial : base.generates_financial,
    moves_stock: input.moves_stock !== undefined ? !!input.moves_stock : base.moves_stock,
    accepted_product_types: Array.isArray(input.accepted_product_types)
      ? (input.accepted_product_types as FiscalProductType[])
      : base.accepted_product_types,
    // Estoque com terceiro (presunção 3) vem do modelo ou do tipo; a tela não edita.
    ...(base.stock_with_third_party ? { stock_with_third_party: true } : {}),
  });
}

/** A recusa por campo, com as frases da tela (critério geral 11). `null` = pode gravar. */
function typeRefusal(values: OperationTypeValues, selfUuid: string | null) {
  const problems = operationTypeProblems(values, TYPES, selfUuid);
  if (!hasOperationTypeProblems(problems)) return null;
  const errors: Record<string, string[]> = {};
  for (const [field, problem] of Object.entries(problems) as [string, OperationTypeProblem | undefined][]) {
    if (problem) errors[field] = [TYPE_ERRORS[problem]];
  }
  return { status: 422, body: null, asError: true, message: Object.values(errors)[0][0], errors };
}

const BLANK_TYPE: OperationTypeValues = {
  name: '',
  description: null,
  direction: 'entrada',
  item_kind: 'produto',
  purchase_use: null,
  generates_financial: false,
  moves_stock: false,
  accepted_product_types: [],
};

/** Valores legíveis para o histórico (C-04): nomes no idioma, não chaves. */
function typeSnapshot(values: OperationTypeValues, link: OperationTypeModelLink): Record<string, ChangeValue> {
  const options = languageFiscalOperations.options;
  const model = modelByUuid(link.template_uuid);
  return {
    name: values.name,
    description: values.description,
    direction: options.direction[values.direction],
    item_kind: options.itemKind[values.item_kind],
    purchase_use: values.purchase_use ? options.purchaseUse[values.purchase_use] : null,
    generates_financial: values.generates_financial ? options.yes : options.no,
    moves_stock: values.moves_stock ? options.yes : options.no,
    accepted_product_types: values.accepted_product_types.map((t) => options.productType[t]).join(', '),
    origin: TT.origin[operationTypeOrigin(link) as OperationTypeOrigin],
    model_version: model && link.template_version ? TT.detail.modelVersionShort.replace('{version}', String(link.template_version)) : null,
  };
}

const HISTORY_FIELDS = [...TYPE_COMPARE_FIELDS, 'origin', 'model_version'];

/** Grava no histórico (área `operation_type`); devolve a recusa (motivo, vigência, nada mudou) ou `null`. */
function logType(before: DemoOperationType, after: DemoOperationType, input: Record<string, any>): string | null {
  const result = recordDemoChange({
    area: 'operation_type',
    record_uuid: after.uuid,
    record_label: after.name,
    before: typeSnapshot(before, before),
    after: typeSnapshot(after, after),
    fields: HISTORY_FIELDS,
    reason: typeof input.reason === 'string' ? input.reason : null,
    effective_from: typeof input.effective_from === 'string' ? input.effective_from : null,
    author: demoChangeAuthor(),
  });
  return 'error' in result ? result.error : null;
}

const refuseWith = (message: string) => ({ status: 422, body: null, asError: true, message, errors: null });

const byDirectionThenNameModel = (a: OperationTypeModel, b: OperationTypeModel) =>
  a.direction === b.direction ? byName(a, b) : a.direction === 'entrada' ? -1 : 1;

const operationTypeRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/operation-types\/options$/,
    handler: () => ({ body: [...TYPES].sort(byDirectionThenName).map(typeOption) }),
  },
  // Os modelos do Padrão Cerne, na versão atual ("Novo tipo" a partir de um modelo). Antes do detalhe.
  {
    method: 'get',
    pattern: /^\/prototype\/operation-types\/models$/,
    handler: () => ({ body: FISCAL_PROTOTYPE ? [...MODELS].sort(byDirectionThenNameModel).map(modelView) : [] }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/operation-types$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const origin = params.origin ? String(params.origin) : null;
      const onlyUpdates = String(params.updates ?? '') === '1';
      const rows = TYPES.filter((t) => !search || norm(`${t.name} ${t.description ?? ''}`).includes(search))
        .filter((t) => !FISCAL_PROTOTYPE || !origin || operationTypeOrigin(t) === origin)
        .filter((t) => !FISCAL_PROTOTYPE || !onlyUpdates || modelUpdatePending(t, modelByUuid(t.template_uuid)))
        .sort(byDirectionThenName)
        .map(typeView);
      return paginate(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/operation-types\/([^/]+)$/,
    handler: ({ match }) => {
      const found = TYPES.find((t) => t.uuid === match[1]);
      return found ? { body: typeView(found) } : MISSING;
    },
  },
  // Novo tipo: em branco ("Próprio") ou a partir de um modelo (cópia, "Personalizado"). Sem histórico na criação.
  {
    method: 'post',
    pattern: /^\/prototype\/operation-types$/,
    handler: ({ body }) => {
      if (!FISCAL_PROTOTYPE) return MISSING;
      const input = parseBody(body);
      const model = modelByUuid(input.template_uuid);
      if (input.template_uuid && !model) return refuseWith(TYPE_ERRORS.modelMissing);
      const values = typeValuesFrom(input, model ?? BLANK_TYPE);
      const refusal = typeRefusal(values, null);
      if (refusal) return refusal;
      typeCounter += 1;
      const link: OperationTypeModelLink = model
        ? linkForCopy(model, values)
        : { template_uuid: null, template_version: null, customized: false };
      const created: DemoOperationType = {
        uuid: `demo-ot-new-${String(typeCounter).padStart(3, '0')}`,
        ...values,
        ...link,
        created_by_tenant: true,
      };
      TYPES = [...TYPES, created];
      markDemoCreated('operation_type', created.uuid);
      return { status: 201, body: typeView(created) };
    },
  },
  // Editar: a primeira mudança marca o tipo inteiro como "Personalizado" (guarda o modelo de origem).
  {
    method: 'put',
    pattern: /^\/prototype\/operation-types\/([^/]+)$/,
    handler: ({ match, body }) => {
      if (!FISCAL_PROTOTYPE) return MISSING;
      const current = TYPES.find((t) => t.uuid === match[1]);
      if (!current) return MISSING;
      const input = parseBody(body);
      const values = typeValuesFrom(input, current);
      const refusal = typeRefusal(values, current.uuid);
      if (refusal) return refusal;
      const updated: DemoOperationType = { ...current, ...values, ...linkAfterEdit(current, current, values) };
      const logError = logType(current, updated, input);
      if (logError) return refuseWith(logError);
      TYPES = TYPES.map((t) => (t.uuid === current.uuid ? updated : t));
      return { body: typeView(updated) };
    },
  },
  // "Usar o modelo": a regra do modelo (versão atual) entra; nome e descrição ficam.
  {
    method: 'post',
    pattern: /^\/prototype\/operation-types\/([^/]+)\/use-model$/,
    handler: ({ match, body }) => {
      if (!FISCAL_PROTOTYPE) return MISSING;
      const current = TYPES.find((t) => t.uuid === match[1]);
      if (!current) return MISSING;
      const model = modelByUuid(current.template_uuid);
      if (!model) return refuseWith(TYPE_ERRORS.modelMissing);
      const adopted = adoptModel(current, model);
      const updated: DemoOperationType = { ...current, ...adopted.values, ...adopted.link };
      const logError = logType(current, updated, parseBody(body));
      if (logError) return refuseWith(logError);
      TYPES = TYPES.map((t) => (t.uuid === current.uuid ? updated : t));
      return { body: typeView(updated) };
    },
  },
  // Excluir: só o que a empresa criou e nenhuma Operação usa (o resto: recusa com a frase da tela).
  {
    method: 'delete',
    pattern: /^\/prototype\/operation-types\/([^/]+)$/,
    handler: ({ match }) => {
      if (!FISCAL_PROTOTYPE) return MISSING;
      const current = TYPES.find((t) => t.uuid === match[1]);
      if (!current) return MISSING;
      const inUse = operations.some((o) => o.operation_type_uuid === current.uuid);
      if (!canDeleteOperationType({ created_by_tenant: current.created_by_tenant, operations_count: inUse ? 1 : 0 })) {
        return { status: 409, body: null, asError: true, message: inUse ? TYPE_ERRORS.deleteInUse : TYPE_ERRORS.deleteBase };
      }
      TYPES = TYPES.filter((t) => t.uuid !== current.uuid);
      return { status: 204, body: null };
    },
  },
];

/** Histórico inicial dos tipos (gravações passadas, com data e autor próprios). */
if (FISCAL_PROTOTYPE) {
  const received = TYPES.find((t) => t.uuid === typeUuid(10));
  const sent = TYPES.find((t) => t.uuid === typeUuid(14));
  const cerne = { uuid: null, name: TT.origin.standard };
  const seeds: Parameters<typeof seedDemoChanges>[0] = [];
  if (received) {
    seeds.push({
      area: 'operation_type' as const,
      record_uuid: received.uuid,
      record_label: received.name,
      changes: [
        { field: 'description', before: 'Entrada vinda de outra fazenda ou filial do mesmo dono.', after: received.description },
        { field: 'origin', before: TT.origin.standard, after: TT.origin.customized },
      ],
      author: { uuid: 'demo-user-fiscal', name: 'Helena Prado' },
      at: '2026-11-20T14:12:00.000Z',
      effective_from: '2026-11-20',
      reason: 'Deixar claro de onde vêm as transferências da Santa Rita.',
    });
  }
  if (sent) {
    seeds.push({
      area: 'operation_type' as const,
      record_uuid: sent.uuid,
      record_label: sent.name,
      changes: [
        {
          field: 'accepted_product_types',
          before: ALL_STOCKED.map((t) => languageFiscalOperations.options.productType[t]).join(', '),
          after: sent.accepted_product_types.map((t) => languageFiscalOperations.options.productType[t]).join(', '),
        },
        { field: 'model_version', before: TT.detail.modelVersionShort.replace('{version}', '1'), after: TT.detail.modelVersionShort.replace('{version}', '2') },
      ],
      author: cerne,
      at: '2026-12-01T09:00:00.000Z',
      effective_from: '2026-12-01',
      reason: TT.history.modelReason.replace('{version}', '2'),
    });
  }
  seedDemoChanges(seeds);
}

// ---- Categorias financeiras (só leitura) --------------------------------------

const financialCategoryRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/financial-categories\/options$/,
    handler: () => ({ body: [...DEMO_FINANCIAL_CATEGORIES].sort(byName) }),
  },
];

// ---- Operações ----------------------------------------------------------------

const operationRoutes: MockRoute[] = [
  // Opções do seletor de Operação (Onda 2, 01/12): só as ativas; `?direction=entrada` filtra pela direção
  // do tipo e, desde 02/12/2026, só tipos de COMPRA (`isPurchaseType`): é o que a Solicitação, a Cotação e
  // a Ordem de compra pedem. Antes do detalhe.
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-operations\/options$/,
    handler: ({ params }) => {
      const direction = params.direction ? String(params.direction) : null;
      const rows = visibleOperations()
        .filter((o) => o.is_enabled)
        .map((o) => ({ operation: o, type: typeOfOperation(o) }))
        .filter(({ type }) => !!type && (!direction || type.direction === direction))
        .filter(({ type }) => direction !== 'entrada' || isPurchaseType(type as DemoOperationType))
        .sort((a, b) => byName(a.operation, b.operation))
        .map(({ operation, type }) => ({
          uuid: operation.uuid,
          name: operation.name,
          operation_type: type?.name ?? null,
          operation_type_uuid: type?.uuid ?? null,
          // Onda 5 (02/12): `generates_financial` do tipo, para a Ordem saber se a linha entra no total.
          generates_financial: type?.generates_financial ?? true,
          // 02/12/2026 (objeto único): o tipo legado da Solicitação sai do "produto ou serviço" do Tipo.
          item_kind: type?.item_kind ?? 'produto',
          purchase_use: type?.purchase_use ?? null,
          financial_category_uuid: operation.financial_category_uuid,
          // Onda F1 da fila fiscal (02/12/2026): a busca de itens só traz os tipos de produto aceitos.
          accepted_product_types: type?.accepted_product_types ?? [],
        }));
      return { body: rows };
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-operations\/templates$/,
    handler: () => ({ body: [...TEMPLATES].sort(byName).map(templateView) }),
  },
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-operations$/,
    handler: ({ params }) => {
      const search = norm(params.search).trim();
      const rows = visibleOperations()
        .map(operationView)
        .filter((o) => !search || norm(`${o.name} ${o.description ?? ''} ${o.operation_type?.name ?? ''}`).includes(search))
        .sort(byName);
      return paginate(rows, params);
    },
  },
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-operations\/([^/]+)$/,
    handler: ({ match }) => {
      const found = operations.find((o) => o.uuid === match[1]);
      return found ? { body: operationView(found) } : MISSING;
    },
  },
  {
    method: 'post',
    pattern: /^\/prototype\/fiscal-operations$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const name = String(input.name ?? '').trim();
      const template = TEMPLATES.find((m) => m.uuid === input.template_uuid);
      // A Operação nasce de um modelo: o tipo vem dele.
      const type = TYPES.find((t) => t.uuid === (template?.operation_type_uuid ?? input.operation_type_uuid));
      if (!name || !type) return { status: 422, body: null };
      operationCounter += 1;
      const created: DemoOperation = {
        uuid: `demo-op-new-${operationCounter}`,
        name,
        description: input.description ?? null,
        is_enabled: input.is_enabled !== false,
        operation_type_uuid: type.uuid,
        template_uuid: template?.uuid ?? null,
        ...operationDefaults(input, type),
        ...demoTenantTag(),
      };
      operations = [...operations, created];
      markDemoCreated('operation', created.uuid);
      return { status: 201, body: operationView(created) };
    },
  },
  {
    method: 'put',
    pattern: /^\/prototype\/fiscal-operations\/([^/]+)$/,
    handler: ({ match, body }) => {
      const input = parseBody(body);
      const current = operations.find((o) => o.uuid === match[1]);
      if (!current) return MISSING;
      // O tipo é o do modelo de origem: não muda na edição.
      const type = TYPES.find((t) => t.uuid === current.operation_type_uuid) as DemoOperationType;
      const updated: DemoOperation = {
        ...current,
        name: String(input.name ?? current.name).trim(),
        description: input.description ?? null,
        is_enabled: input.is_enabled !== false,
        ...operationDefaults(input, type, current),
      };
      operations = operations.map((o) => (o.uuid === current.uuid ? updated : o));
      return { body: operationView(updated) };
    },
  },
  {
    method: 'delete',
    pattern: /^\/prototype\/fiscal-operations\/([^/]+)$/,
    handler: ({ match }) => {
      if (!operations.some((o) => o.uuid === match[1])) return MISSING;
      operations = operations.filter((o) => o.uuid !== match[1]);
      return { status: 204, body: null };
    },
  },
];

export const fiscalOperationsDemoRoutes: MockRoute[] = [
  ...operationTypeRoutes,
  ...financialCategoryRoutes,
  ...operationRoutes,
];
