// -----------------------------------------------------------------------------
// DEV MOCKS — PACOTE FISCAL PADRÃO de DEMONSTRAÇÃO (ESP-13; onda F5 da fila fiscal, 03/12/2026; não portar).
//
// Só dados (sem rota e sem import de outro mock, para não criar ciclo): os tipos de operação e os modelos que a
// F5 acrescenta (armazém, parceria, ativo, conserto, brinde, venda de mercadoria, devolução de máquina e o cenário
// de importação, que o Cerne não emite), e o conteúdo fiscal de cada modelo: grupo de intenção, descrição de uso,
// exemplo, finalidade da NF-e, CFOP do cenário, tributação por regime e "validado por".
//
// O CONTEÚDO FISCAL É DE DEMONSTRAÇÃO (D-11, Q-02): a tributação real e quem valida esperam o especialista. Pessoas
// fictícias. Os números dos modelos e das Operações seguem `fiscalOperationsDemo.ts` (fonte única), que inclui os
// tipos e os modelos daqui só com `FISCAL_PROTOTYPE`.
// -----------------------------------------------------------------------------

import type { IntentGroup, UnsupportedReason } from '@/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules';
import type { FiscalProductType, OperationRule, OperationTypeLinkRule } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import type { ActivityPackageMap } from '@/utils/activityToOperations';
import type { CfopScenario } from '@/utils/cfopScenario';
import type { TaxRegime } from '@/utils/fiscalCodeRules';
import type { TaxValues } from '@/utils/taxPrecedence';

export const packageTypeUuid = (n: number) => `demo-ot-${String(n).padStart(3, '0')}`;
export const packageTemplateUuid = (n: number) => `demo-om-${String(n).padStart(3, '0')}`;
export const packageOperationUuid = (n: number) => `demo-op-${String(n).padStart(3, '0')}`;

/**
 * Semente do tipo no formato de 02/12/2026; desde 19/12/2026 `fiscalOperationsDemo.ts` a converte no Tipo sem
 * direção (a direção vira a natureza e a das Operações novas; o financeiro, o das Operações novas).
 */
export interface PackageOperationType extends OperationRule {
  uuid: string;
  name: string;
  description: string | null;
}

export interface PackageTemplate {
  uuid: string;
  name: string;
  operation_type_uuid: string;
  financial_category_uuid: string | null;
  requires_purchase_order: boolean;
}

const NONE = { generates_financial: false, moves_stock: false };
const STOCK = { generates_financial: false, moves_stock: true };
const FIN = { generates_financial: true, moves_stock: false };
const BOTH = { generates_financial: true, moves_stock: true };
// Estoque com terceiro (decisão do dono, 04/12/2026, presunção 3, seguindo o ERP: estoque normal, de terceiro, com
// terceiro e simples remessa): a remessa não tira a produção do patrimônio; o retorno a devolve ao estoque da fazenda.
const WITH_THIRD_PARTY = { ...STOCK, stock_with_third_party: true };
const STORED: FiscalProductType[] = ['producao_propria', 'insumo'];

/** Tipos que a F5 acrescenta à lista fixa (17 a 25). */
export const PACKAGE_EXTRA_TYPES: PackageOperationType[] = [
  { uuid: packageTypeUuid(17), name: 'Remessa para armazém geral', description: 'A produção vai para um armazém de terceiros e continua sua.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...WITH_THIRD_PARTY, accepted_product_types: STORED },
  { uuid: packageTypeUuid(18), name: 'Retorno de armazém geral', description: 'A produção guardada no armazém volta para a fazenda.', direction: 'entrada', item_kind: 'produto', purchase_use: null, ...WITH_THIRD_PARTY, accepted_product_types: STORED },
  { uuid: packageTypeUuid(19), name: 'Remessa para parceria rural', description: 'Insumos ou animais enviados ao parceiro rural.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...WITH_THIRD_PARTY, accepted_product_types: STORED },
  { uuid: packageTypeUuid(20), name: 'Retorno de parceria rural', description: 'A parte da produção que volta do parceiro rural.', direction: 'entrada', item_kind: 'produto', purchase_use: null, ...WITH_THIRD_PARTY, accepted_product_types: STORED },
  { uuid: packageTypeUuid(21), name: 'Venda de imobilizado', description: 'Venda de máquina, implemento ou outro bem do patrimônio.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...FIN, accepted_product_types: ['imobilizado'] },
  { uuid: packageTypeUuid(22), name: 'Remessa para conserto', description: 'Máquina ou peça enviada para conserto fora da fazenda.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...NONE, accepted_product_types: ['imobilizado', 'uso_consumo'] },
  { uuid: packageTypeUuid(23), name: 'Retorno de conserto', description: 'A máquina ou a peça volta do conserto.', direction: 'entrada', item_kind: 'produto', purchase_use: null, ...NONE, accepted_product_types: ['imobilizado', 'uso_consumo'] },
  { uuid: packageTypeUuid(24), name: 'Bonificação, amostra ou brinde enviado', description: 'Saída sem cobrança: bonificação, amostra ou brinde.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...STOCK, accepted_product_types: ['producao_propria', 'insumo', 'uso_consumo'] },
  // Presunção 5 (04/12/2026): quem diz que é revenda é a Operação; a mercadoria é insumo ou uso e consumo.
  { uuid: packageTypeUuid(25), name: 'Venda de mercadoria', description: 'Venda do que foi comprado para revender.', direction: 'saida', item_kind: 'produto', purchase_use: null, ...BOTH, accepted_product_types: ['insumo', 'uso_consumo'] },
  // 22/12/2026 (refino R1): a prestação de serviço que o orçamento usa (item de serviço) passa a existir no cadastro
  // de Operações. Número 28 (26 e 27 são tipos criados pela empresa); característica "Serviço" em
  // `fiscalOperationsDemo.ts` (SEED_CHARACTERISTICS).
  { uuid: packageTypeUuid(28), name: 'Prestação de serviço', description: 'Serviço que a fazenda presta a terceiros.', direction: 'saida', item_kind: 'servico', purchase_use: null, ...FIN, accepted_product_types: ['servico'] },
  // 22/12/2026 (refino R3): o frete de SAÍDA do CT-e que a fazenda emite (ela transporta para terceiros). Nome do CFOP
  // 5356/6356 da tabela oficial; característica "Frete" em `fiscalOperationsDemo.ts` (SEED_CHARACTERISTICS), como o
  // Tipo 6 "Frete sobre compra" (sem "Serviço", decisão de 16/12).
  { uuid: packageTypeUuid(29), name: 'Prestação de serviço de transporte', description: 'Frete que a fazenda faz para terceiros, com CT-e.', direction: 'saida', item_kind: 'servico', purchase_use: null, ...FIN, accepted_product_types: ['servico'] },
];

/** Vínculos dos tipos novos (só informativos). */
export const PACKAGE_EXTRA_TYPE_LINKS: OperationTypeLinkRule[] = [
  { from: packageTypeUuid(18), kind: 'desfaz', to: packageTypeUuid(17) },
  { from: packageTypeUuid(20), kind: 'desfaz', to: packageTypeUuid(19) },
  { from: packageTypeUuid(23), kind: 'desfaz', to: packageTypeUuid(22) },
];

const template = (n: number, name: string, typeNumber: number): PackageTemplate => ({
  uuid: packageTemplateUuid(n),
  name,
  operation_type_uuid: packageTypeUuid(typeNumber),
  financial_category_uuid: null,
  requires_purchase_order: false,
});

/** Modelos que a F5 acrescenta (28 a 38), na ordem dos números. */
export const PACKAGE_EXTRA_TEMPLATES: PackageTemplate[] = [
  template(28, 'Remessa de grãos para armazém geral', 17),
  template(29, 'Retorno de grãos do armazém geral', 18),
  template(30, 'Remessa de insumos para parceria rural', 19),
  template(31, 'Retorno de produção da parceria rural', 20),
  template(32, 'Venda de máquina ou implemento usado', 21),
  template(33, 'Remessa de máquina para conserto', 22),
  template(34, 'Retorno de máquina do conserto', 23),
  template(35, 'Brinde ou amostra enviada', 24),
  { ...template(36, 'Compra de insumos importados', 2), financial_category_uuid: 'demo-fc-001', requires_purchase_order: true },
  template(37, 'Venda de mercadoria para revenda', 25),
  template(38, 'Devolução de máquina comprada', 13),
  // 22/12/2026 (refino R1): modelo da prestação de serviço do orçamento.
  template(39, 'Prestação de serviço de pulverização', 28),
  // 22/12/2026 (refino R3): modelo do frete de saída (CT-e emitido pela fazenda).
  template(40, 'Frete de grãos para terceiros', 29),
];

// ---- Conteúdo fiscal dos modelos (ESP-13, regra 3) ------------------------------------------------------------

export interface PackageValidation {
  name: string;
  /** AAAA-MM-DD */
  at: string;
}

export interface TemplateFiscalContent {
  intent_group: IntentGroup;
  /** Descrição de uso em uma frase. */
  usage: string;
  example: string;
  /** Finalidade da NF-e (código da lista oficial). */
  finality: string;
  cfop: CfopScenario;
  regime_defaults: Partial<Record<TaxRegime, TaxValues | null>>;
  validated_by: PackageValidation | null;
  /** Cenário que o Cerne não emite (ESP-08, regra 12). */
  unsupported?: UnsupportedReason | null;
}

/** Quem validou o pacote de demonstração (pessoa fictícia; D-11 pede o validador real). */
export const PACKAGE_VALIDATOR: PackageValidation = { name: 'Renata Siqueira', at: '2026-11-28' };

const cfop = (inside: string | null, outside: string | null, exportCode: string | null = null): CfopScenario => ({
  inside,
  outside,
  export: exportCode,
  export_enabled: false,
});

// Tributação de demonstração por regime (conferir com o especialista; D-11, Q-02).
const BUY = {
  normal: { icms_cst: '90', icms_rate: null, pis_cst: '70', cofins_cst: '70', ipi_cst: '49' },
  simples: { icms_csosn: '900', pis_cst: '70', cofins_cst: '70', ipi_cst: '49' },
};
const RECEIVE = {
  normal: { icms_cst: '41', icms_rate: null, pis_cst: '98', cofins_cst: '98', ipi_cst: '49' },
  simples: { icms_csosn: '400', pis_cst: '98', cofins_cst: '98', ipi_cst: '49' },
};
const SELL = {
  normal: { icms_cst: '00', icms_rate: 12, pis_cst: '06', cofins_cst: '06', ipi_cst: '53' },
  simples: { icms_csosn: '102', pis_cst: '49', cofins_cst: '49', ipi_cst: '53' },
};
const SEND = {
  normal: { icms_cst: '41', icms_rate: null, pis_cst: '49', cofins_cst: '49', ipi_cst: '53' },
  simples: { icms_csosn: '400', pis_cst: '49', cofins_cst: '49', ipi_cst: '53' },
};
const GIVE_BACK = {
  normal: { icms_cst: '90', icms_rate: null, pis_cst: '49', cofins_cst: '49', ipi_cst: '99' },
  simples: { icms_csosn: '900', pis_cst: '49', cofins_cst: '49', ipi_cst: '99' },
};

const content = (
  intent_group: IntentGroup,
  usage: string,
  example: string,
  scenario: CfopScenario,
  regime_defaults: TemplateFiscalContent['regime_defaults'],
  extra: Partial<TemplateFiscalContent> = {}
): TemplateFiscalContent => ({
  intent_group,
  usage,
  example,
  finality: '1',
  cfop: scenario,
  regime_defaults,
  validated_by: PACKAGE_VALIDATOR,
  ...extra,
});

/** Conteúdo fiscal por número de modelo (1 a 38). */
export const TEMPLATE_FISCAL: Record<number, TemplateFiscalContent> = {
  1: content('comprar', 'Compra de herbicidas, inseticidas e fungicidas para a lavoura.', 'Ex.: glifosato para a dessecação.', cfop('1101', '2101'), BUY),
  2: content('comprar', 'Compra de adubos e fertilizantes que entram no estoque.', 'Ex.: ureia e adubo NPK.', cfop('1101', '2101'), BUY),
  3: content('comprar', 'Compra de sementes para o plantio.', 'Ex.: semente de soja certificada.', cfop('1101', '2101'), BUY),
  4: content('comprar', 'Compra de calcário e gesso para correção do solo.', 'Ex.: calcário dolomítico a granel.', cfop('1101', '2101'), BUY),
  5: content('comprar', 'Compra de material de escritório da sede.', 'Ex.: papel e cartucho de impressora.', cfop('1556', '2556'), BUY),
  6: content('comprar', 'Compra de diesel, gasolina e lubrificantes para uso na fazenda.', 'Ex.: óleo diesel S10 para as máquinas.', cfop('1653', '2653'), BUY),
  7: content('comprar', 'Compra de peças para manutenção das máquinas.', 'Ex.: filtro de óleo do trator.', cfop('1556', '2556'), BUY),
  8: content('comprar', 'Conta de energia elétrica da fazenda.', 'Ex.: energia do pivô de irrigação.', cfop('1949', '2949'), BUY),
  9: content('ativo', 'Compra de máquina ou implemento que vai para o patrimônio.', 'Ex.: pulverizador de barras.', cfop('1551', '2551'), BUY),
  10: content('ativo', 'Compra de material para construir ou reformar benfeitorias.', 'Ex.: telhas para o barracão.', cfop('1551', '2551'), BUY),
  11: content('comprar', 'Compra de mercadoria para revender sem transformar.', 'Ex.: ração para revenda na loja da fazenda.', cfop('1102', '2102'), BUY),
  12: content('comprar', 'Serviço de manutenção de máquinas feito por terceiros.', 'Ex.: revisão do trator na concessionária.', cfop('1933', '2933'), BUY),
  13: content('comprar', 'Aplicação de defensivos ou fertilizantes por terceiros.', 'Ex.: pulverização aérea contratada.', cfop('1933', '2933'), BUY),
  14: content('comprar', 'Mão de obra contratada por diária.', 'Ex.: equipe temporária na colheita.', cfop('1933', '2933'), BUY),
  15: content('comprar', 'Assistência técnica agronômica contratada.', 'Ex.: visita do agrônomo para recomendação.', cfop('1933', '2933'), BUY),
  16: content('comprar', 'Frete do transporte dos insumos comprados.', 'Ex.: frete do adubo até a fazenda.', cfop('1356', '2356'), BUY),
  17: content('bonificacoes', 'Item que o fornecedor manda sem cobrar junto da compra.', 'Ex.: duas unidades a mais na mesma compra.', cfop('1910', '2910'), RECEIVE),
  18: content('comprar', 'Nota de compra emitida antes de os insumos chegarem.', 'Ex.: adubo comprado em julho para entrega em setembro.', cfop('1922', '2922'), BUY),
  19: content('comprar', 'Chegada dos insumos de uma compra para entrega futura.', 'Ex.: a primeira carga do adubo comprado em julho.', cfop('1116', '2116'), RECEIVE),
  20: content('devolucoes', 'O cliente devolve grãos que a fazenda vendeu.', 'Ex.: carga recusada por umidade.', cfop('1201', '2201'), RECEIVE, { finality: '4' }),
  21: content('outras', 'Entrada de produtos vindos de outra fazenda do mesmo dono.', 'Ex.: sementes que vêm da outra fazenda.', cfop('1151', '2151'), RECEIVE),
  22: content('vender', 'Venda da soja colhida na fazenda.', 'Ex.: soja em grão para a trading.', { ...cfop('5101', '6101', '7101') }, SELL),
  23: content('vender', 'Venda do milho colhido na fazenda.', 'Ex.: milho em grão para a cooperativa.', cfop('5101', '6101'), SELL),
  24: content('devolucoes', 'A fazenda devolve ao fornecedor insumos que comprou.', 'Ex.: defensivo entregue errado.', cfop('5201', '6201'), GIVE_BACK, { finality: '4' }),
  25: content('outras', 'Saída de produtos para outra fazenda do mesmo dono.', 'Ex.: sementes enviadas para a outra fazenda.', cfop('5151', '6151'), SEND),
  // Sem tributação validada para o Simples Nacional: aparece como incompleta para emissor do Simples (ESP-13, regra 4).
  26: content('vender', 'Nota de venda emitida antes da entrega dos grãos.', 'Ex.: soja vendida na safra para entregar na colheita.', cfop('5922', '6922'), { normal: SEND.normal, simples: null }),
  27: content('remessas', 'Entrega dos grãos de uma venda para entrega futura.', 'Ex.: a primeira carga da soja vendida antes.', cfop('5116', '6116'), SELL),
  28: content('armazem', 'Grãos enviados para guardar num armazém geral.', 'Ex.: soja depositada no armazém da cooperativa.', cfop('5905', '6905'), SEND),
  29: content('armazem', 'Grãos que voltam do armazém geral para a fazenda.', 'Ex.: retirada da soja depositada.', cfop('1906', '2906'), RECEIVE),
  30: content('parceria', 'Insumos enviados ao parceiro na parceria rural.', 'Ex.: sementes entregues ao parceiro.', cfop('5949', '6949'), SEND),
  // Sem validação registrada: incompleta para os dois regimes (ESP-13, regras 1 e 4).
  31: content('parceria', 'Parte da produção que volta do parceiro rural.', 'Ex.: a parte da soja que cabe à fazenda.', cfop('1949', '2949'), RECEIVE, { validated_by: null }),
  32: content('ativo', 'Venda de máquina ou implemento usado do patrimônio.', 'Ex.: venda do trator antigo.', cfop('5551', '6551'), SEND),
  33: content('remessas', 'Máquina ou peça enviada para conserto fora da fazenda.', 'Ex.: bomba injetora enviada à oficina.', cfop('5915', '6915'), SEND),
  34: content('remessas', 'Máquina ou peça que volta do conserto.', 'Ex.: retorno da bomba injetora consertada.', cfop('1916', '2916'), RECEIVE),
  35: content('bonificacoes', 'Saída sem cobrança de brinde ou amostra.', 'Ex.: amostra de semente para um cliente.', cfop('5910', '6910'), SEND),
  36: content('comprar', 'Compra de insumos vindos do exterior.', 'Ex.: defensivo importado direto do fabricante.', cfop('3101', null), BUY, { unsupported: 'import' }),
  37: content('vender', 'Venda de mercadoria comprada para revenda.', 'Ex.: ração vendida na loja da fazenda.', cfop('5102', '6102'), SELL),
  38: content('devolucoes', 'A fazenda devolve uma máquina que comprou.', 'Ex.: implemento entregue com defeito.', cfop('5553', '6553'), GIVE_BACK, { finality: '4' }),
  39: content('vender', 'Serviço de pulverização prestado a terceiros.', 'Ex.: pulverização na lavoura de um vizinho.', cfop('5933', '6933'), SEND),
  // Transporte é tributado pelo ICMS (prestação), por isso a tributação de venda.
  40: content('vender', 'Frete que a fazenda faz para terceiros com o próprio caminhão.', 'Ex.: transporte da soja de um vizinho até o armazém.', cfop('5356', '6356'), SELL),
};

// ---- Operações de demonstração com dados fiscais ----------------------------------------------------------------

export interface OperationFiscalSeed {
  /** Notas nos últimos 90 dias. */
  usage_90d: number;
  /** Notas em digitação que usam a Operação (impacto, C-03). */
  draft_invoices: number;
  /** UFs sem regra (Operação incompleta). */
  without_rule_for?: string[];
  /** Exportação habilitada (só saída). */
  export_enabled?: boolean;
  /** Campos alterados na regra de uma UF (origem "Alterado por você"). */
  changed_rule?: { uf: string; values: TaxValues };
}

/** Por número da Operação (`demo-op-NNN`). Ausente = sem uso e sem nota em digitação. */
export const OPERATION_FISCAL_SEED: Record<number, OperationFiscalSeed> = {
  1: { usage_90d: 6, draft_invoices: 0 },
  2: { usage_90d: 14, draft_invoices: 1 },
  3: { usage_90d: 9, draft_invoices: 0 },
  4: { usage_90d: 4, draft_invoices: 0 },
  5: { usage_90d: 0, draft_invoices: 0 },
  6: { usage_90d: 2, draft_invoices: 0 },
  7: { usage_90d: 3, draft_invoices: 0 },
  8: { usage_90d: 5, draft_invoices: 0 },
  9: { usage_90d: 0, draft_invoices: 0 },
  10: { usage_90d: 11, draft_invoices: 0 },
  11: { usage_90d: 7, draft_invoices: 0 },
  12: { usage_90d: 2, draft_invoices: 0 },
  // A Operação incompleta da demonstração: sem tributação para GO.
  13: { usage_90d: 3, draft_invoices: 0, without_rule_for: ['GO'] },
  14: { usage_90d: 4, draft_invoices: 0 },
  15: { usage_90d: 18, draft_invoices: 1 },
  16: { usage_90d: 1, draft_invoices: 0 },
  17: { usage_90d: 23, draft_invoices: 2, export_enabled: true, changed_rule: { uf: 'TO', values: { icms_rate: 7 } } },
  18: { usage_90d: 6, draft_invoices: 0 },
  19: { usage_90d: 2, draft_invoices: 0 },
  20: { usage_90d: 0, draft_invoices: 0 },
  // Onda F8 (só com `FISCAL_PROTOTYPE`): as notas lançadas da semente (entrega futura NF-e 8801, remessa NF-e 8834,
  // defensivos NF-e 30144); a devolução de venda (op 23) ainda sem nota.
  21: { usage_90d: 1, draft_invoices: 0 },
  22: { usage_90d: 1, draft_invoices: 0 },
  24: { usage_90d: 1, draft_invoices: 0 },
};

/** Operações que a F5 acrescenta (só com `FISCAL_PROTOTYPE`): número, modelo e nome de exibição. */
export const PACKAGE_EXTRA_OPERATIONS: { n: number; template: number; name?: string }[] = [
  // As 3 Operações parecidas (tipo Venda de produção, saída, CFOP 5101) com a "Venda de milho" (op 15).
  { n: 17, template: 22, name: 'Venda de soja — Tocantins' },
  { n: 18, template: 22, name: 'Venda de soja — Goiás' },
  { n: 19, template: 28 },
  { n: 20, template: 32 },
  // 22/12/2026 (refino R1): as Operações de saída que o orçamento usa (venda de mercadoria e prestação de serviço),
  // agora no cadastro de Operações; os uuids `demo-op-901` e `demo-op-902` são os que o orçamento já gravava.
  { n: 901, template: 37 },
  { n: 902, template: 39 },
  // 22/12/2026 (refino R3): frete de saída para o CT-e emitido pela fazenda (antes só havia o "8 - Frete de insumos",
  // de entrada).
  { n: 903, template: 40 },
];

// ---- Onda F9 (03/12/2026): atividades da fazenda → pacote (assistente de implantação, ESP-14 regra 5) --------------
// CONTEÚDO DE DEMONSTRAÇÃO, como o resto do pacote (D-11, Q-02; premissa PF9-2): a relação real entre atividades,
// Operações-modelo e mensagens-modelo espera o especialista fiscal.

const messageTemplateUuid = (n: number) => `demo-nmt-${String(n).padStart(3, '0')}`;
const templates = (...numbers: number[]) => numbers.map(packageTemplateUuid);
const messageTemplates = (...numbers: number[]) => numbers.map(messageTemplateUuid);

/** O que cada atividade traz do pacote. Venda com substituição tributária e importação o Cerne não emite. */
export const ACTIVITY_PACKAGE: ActivityPackageMap = {
  sells_production: { operation_templates: templates(22, 23, 26, 27, 20), message_templates: messageTemplates(1, 4, 5, 6) },
  buys_inputs: { operation_templates: templates(1, 2, 3, 4, 6, 7, 16, 18, 19, 24), message_templates: [] },
  uses_warehouse: { operation_templates: templates(28, 29), message_templates: messageTemplates(2) },
  rural_partnership: { operation_templates: templates(30, 31), message_templates: [] },
  exports: { operation_templates: templates(22), message_templates: [] },
  transfers_between_farms: { operation_templates: templates(21, 25), message_templates: [] },
  sells_assets: { operation_templates: templates(32, 33, 34), message_templates: messageTemplates(3) },
  sells_with_tax_substitution: { operation_templates: [], message_templates: [], unsupported: 'substitution' },
  imports_inputs: { operation_templates: [], message_templates: [], unsupported: 'import' },
};

/** Em que Operações-modelo cada mensagem-modelo entra (a mensagem só vale na Operação ligada a ela). */
export const MESSAGE_TEMPLATE_LINKS: Record<string, string[]> = {
  [messageTemplateUuid(1)]: templates(22, 23),
  [messageTemplateUuid(2)]: templates(28),
  [messageTemplateUuid(3)]: templates(33),
  [messageTemplateUuid(4)]: templates(22, 23),
  [messageTemplateUuid(5)]: templates(22, 23),
  [messageTemplateUuid(6)]: templates(27),
};

/** As Operações-modelo da nota de teste, na ordem de preferência (venda da produção; ESP-13, aceite 2). */
export const TEST_INVOICE_TEMPLATES = templates(22, 23);
