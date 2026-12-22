// src/pages/CadastrosBase/OperacoesFiscais/operationRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — regras puras de Operações e Tipos de operação.
//
// Decisões do dono de 02/12/2026 (convergência Suprimentos × fiscal, ESP-03, ESP-08, ESP-22, D-15):
//   - Tipos de operação = LISTA FIXA da plataforma, só consulta (o cliente não cria, não edita, não exclui);
//     com `FISCAL_PROTOTYPE`, substituída em 04/12/2026 pelos modelos do Padrão Cerne (`utils/operationTypeModels.ts`);
//   - efeitos: só "Gera financeiro" e "Movimenta estoque" (~~"Gera fiscal" e "Gera contábil"~~ saíram:
//     campos sem efeito, Q-21/D-04);
//   - ~~"Finalidade"~~ vira "Uso da compra" (consumo, insumo, revenda, imobilizado, serviço, frete,
//     bonificação), sem "Outros", só nos tipos de ENTRADA de compra (colidia com a finalidade da NF-e);
//   - cada tipo diz os tipos de produto fiscal que aceita e, quando houver, os vínculos (só informativos);
//   - a Operação é a natureza de operação evoluída (mesma tabela na API, D-15): nasce de um MODELO e avisa
//     quando já existe operação ativa do mesmo tipo com nome parecido (aviso, não bloqueio).
//
// Ajustes fiscais de 18–21/12/2026 (decisões 22 e 2-B do dono, 19/12/2026, como no front oficial):
//   - o TIPO de operação não tem mais direção, "Produto ou serviço", "Tipos de produto aceitos" nem "Gera
//     financeiro"; ganhou as 14 características do ERP (13 do OPER0160 + "Frete") e a natureza (`nature_direction`,
//     só para o aviso da Operação). Modelo do Tipo: `OperationTypeRule`;
//   - a direção (Entrada/Saída) e o "Gera financeiro" são da OPERAÇÃO. O que Compras, notas e alçadas leem de uma
//     Operação (o Tipo resolvido com a direção e o financeiro dela) é `OperationRule`. "Produto ou serviço" e
//     "Tipos de produto aceitos" ficam em `OperationRule` só por compatibilidade com Compras (o protótipo de Compras
//     ainda filtra produto por eles; saem quando Compras seguir o oficial).
// -----------------------------------------------------------------------------

export type OperationDirection = 'entrada' | 'saida';
export type OperationItemKind = 'produto' | 'servico' | 'ambos';

/** "Uso da compra" (02/12/2026; era "Finalidade"). Só nos tipos de entrada de compra; sem "Outros". */
export type PurchaseUse = 'consumo' | 'insumo' | 'revenda' | 'imobilizado' | 'servico' | 'frete' | 'bonificacao';

/**
 * Tipos de produto fiscal (ESP-03, lista fixa, sem "Outros"). ~~"Mercadoria para revenda"~~ saiu (decisão do dono,
 * 04/12/2026, presunção 5): quem diz que é revenda é a Operação ("Compra para revenda", "Venda de mercadoria"), que
 * aceita insumo e uso e consumo; o "Uso da compra" Revenda continua.
 */
export type FiscalProductType = 'insumo' | 'producao_propria' | 'uso_consumo' | 'imobilizado' | 'servico';

export const OPERATION_DIRECTIONS: OperationDirection[] = ['entrada', 'saida'];
export const OPERATION_ITEM_KINDS: OperationItemKind[] = ['produto', 'servico', 'ambos'];
export const PURCHASE_USES: PurchaseUse[] = ['consumo', 'insumo', 'revenda', 'imobilizado', 'servico', 'frete', 'bonificacao'];
export const FISCAL_PRODUCT_TYPES: FiscalProductType[] = [
  'insumo',
  'producao_propria',
  'uso_consumo',
  'imobilizado',
  'servico',
];

export interface OperationTypeEffects {
  generates_financial: boolean;
  moves_stock: boolean;
}

export type OperationEffectKey = keyof OperationTypeEffects;

/** Ordem fixa em que os efeitos aparecem (lista, ficha e resumo da Operação). */
export const OPERATION_EFFECT_KEYS: OperationEffectKey[] = ['generates_financial', 'moves_stock'];

/**
 * Regra RESOLVIDA de uma OPERAÇÃO (o Tipo com a direção e o "Gera financeiro" da própria Operação; 19/12/2026). É o
 * que Compras, notas, alçadas e o quadro "O que esta Operação faz" leem.
 */
export interface OperationRule extends OperationTypeEffects {
  /** Entrada/Saída DA OPERAÇÃO (decisão 22, 19/12/2026: o Tipo não tem direção). */
  direction: OperationDirection;
  /** Compatibilidade com Compras: sai das características Serviço e Frete do Tipo (`itemKindOfCharacteristics`). */
  item_kind: OperationItemKind;
  /** "Uso da compra" do Tipo; `null` = não é compra. */
  purchase_use: PurchaseUse | null;
  /** Compatibilidade com Compras (ESP-03, regra 4): tipos de produto fiscal que a Operação aceita. */
  accepted_product_types: FiscalProductType[];
  /**
   * Estoque com terceiro (decisão do dono, 04/12/2026, presunção 3, seguindo o ERP): a remessa (armazém geral,
   * parceria rural) passa a produção para o estoque com terceiro sem tirá-la do patrimônio da fazenda; o retorno a
   * devolve ao estoque da fazenda. Só vale com "Movimenta estoque". Ausente = estoque da fazenda.
   */
  stock_with_third_party?: boolean;
}

// ---- Tipo de operação (ajustes fiscais 18–21/12/2026, como o front oficial) ---------------------------------------

/** As 14 características do Tipo (13 do ERP, tela OPER0160, + "Frete"), na ordem da tela do ERP. */
export type OperationTypeCharacteristicKey =
  | 'is_kit'
  | 'is_consumption'
  | 'is_goods_transfer'
  | 'is_fixed_asset_transfer'
  | 'is_service'
  | 'is_bonus'
  | 'is_return'
  | 'is_fixed_asset'
  | 'creates_fixed_asset'
  | 'is_simple_shipment'
  | 'is_future_delivery'
  | 'is_third_party_owned'
  | 'is_held_by_third_party'
  | 'is_freight';

export type OperationTypeCharacteristics = Record<OperationTypeCharacteristicKey, boolean>;

/**
 * O Tipo de operação (decisões 22 e 2-B do dono, 19/12/2026): sem direção, sem "Produto ou serviço", sem "Tipos de
 * produto aceitos" e sem "Gera financeiro". "Uso da compra" vale para todo Tipo; `moves_stock` é só o estoque
 * SUGERIDO às Operações novas (quem manda no estoque é a Operação).
 */
export interface OperationTypeRule {
  /** "Uso da compra"; `null` = não é compra. */
  purchase_use: PurchaseUse | null;
  /** Estoque sugerido às Operações novas (só o tipo criado do zero edita). */
  moves_stock: boolean;
  /** Estoque com terceiro (armazém geral, parceria rural; presunção 3, 04/12/2026). Vem do modelo. */
  stock_with_third_party?: boolean;
  /** As 14 características (ausente = tudo Não). */
  characteristics?: OperationTypeCharacteristics;
  /** Decisão "A" (19/12/2026): direção NORMAL do Tipo, só para o aviso da Operação. `null` = sem natureza. */
  nature_direction?: OperationDirection | null;
}

/** "Produto ou serviço" de compatibilidade (Compras): Serviço ou Frete marcados = serviço; senão, produto. */
export function itemKindOfCharacteristics(
  characteristics: Partial<OperationTypeCharacteristics> | null | undefined
): OperationItemKind {
  return characteristics?.is_service || characteristics?.is_freight ? 'servico' : 'produto';
}

/** Tipo de COMPRA (todo Tipo com "Uso da compra"; 19/12/2026, sem depender de direção). As Alçadas listam estes. */
export function isPurchaseOperationType(type: Pick<OperationRule,'purchase_use'>): boolean {
  return type.purchase_use !== null && type.purchase_use !== undefined;
}

/** Decisão "A" (19/12/2026): a direção da Operação contraria a natureza do Tipo? Só aviso (nunca bloqueia). */
export function directionAgainstNature(
  nature: OperationDirection | null | undefined,
  direction: OperationDirection | null | undefined
): boolean {
  return !!nature && !!direction && nature !== direction;
}

/** Efeitos ligados, na ordem fixa. */
export function activeEffects(effects: OperationTypeEffects): OperationEffectKey[] {
  return OPERATION_EFFECT_KEYS.filter((key) => effects[key]);
}

/** O tipo movimenta o estoque com terceiro (remessa ou retorno; não baixa o patrimônio)? */
export function movesStockWithThirdParty(
  rule: Pick<OperationRule,'moves_stock' | 'stock_with_third_party'>
): boolean {
  return rule.moves_stock && !!rule.stock_with_third_party;
}

/** Chave do texto i18n (`options.effects.*`) de cada efeito. */
export const EFFECT_LABEL_KEY: Record<OperationEffectKey, 'generatesFinancial' | 'movesStock'> = {
  generates_financial: 'generatesFinancial',
  moves_stock: 'movesStock',
};

/**
 * Operação de ENTRADA de compra: entrada com "Uso da compra" no Tipo. É o que a Solicitação, a Cotação e a Ordem de
 * compra aceitam e o único que mostra "Exige ordem de compra na entrada" (19/12/2026: a direção é da Operação; as
 * Alçadas listam o Tipo por `isPurchaseOperationType`).
 */
export function isPurchaseType(rule: Pick<OperationRule,'direction' | 'purchase_use'>): boolean {
  return rule.direction === 'entrada' && rule.purchase_use !== null && rule.purchase_use !== undefined;
}

/**
 * A Operação deste tipo aceita "Categoria financeira padrão"? Só compra que gera financeiro (ESP-22: a
 * categoria pré-preenche o rateio da ordem; a classificação Custeio/Investimento vem dela, D-21).
 */
export function acceptsDefaultCategory(
  rule: Pick<OperationRule,'direction' | 'purchase_use' | 'generates_financial'>
): boolean {
  return isPurchaseType(rule) && rule.generates_financial;
}

// ---- Tipos de produto aceitos (ESP-03, regra 4; onda F1 da fila fiscal) ----------

/**
 * O produto pode ser usado numa Operação deste tipo? Só se o tipo aceita o tipo de produto fiscal dele (ESP-03,
 * regra 4; vale na nota e na compra). Produto sem tipo fiscal não entra: todo produto que sai em nota ou entra
 * por compra tem exatamente um tipo (ESP-03, regra 3).
 */
export function acceptsProductType(
  rule: Pick<OperationRule,'accepted_product_types'>,
  productType: FiscalProductType | null | undefined
): boolean {
  return !!productType && (rule.accepted_product_types ?? []).includes(productType);
}

/** Produto do catálogo para a busca de itens (Ordem de compra, Cotação). */
export interface ProductForOperation {
  name: string;
  product_type: FiscalProductType | null;
}

/**
 * Divide o catálogo pela regra do tipo da Operação: os aceitos aparecem na busca; os demais ficam fora e
 * alimentam a mensagem de bloqueio (C-16). Sem regra (Operação ainda não escolhida), nada é aceito.
 */
export function productsForOperationType<T extends ProductForOperation>(
  products: T[],
  rule: Pick<OperationRule,'accepted_product_types'> | null | undefined
): { accepted: T[]; hidden: T[] } {
  const accepted: T[] = [];
  const hidden: T[] = [];
  products.forEach((product) => (rule && acceptsProductType(rule, product.product_type) ? accepted : hidden).push(product));
  return { accepted, hidden };
}

/** Produtos fora da busca cujo nome contém o que foi digitado (sem acento e sem caixa). Vazio = nenhum. */
export function hiddenProductsMatching<T extends ProductForOperation>(hidden: T[], search: string): T[] {
  const term = normalizeOperationName(search);
  if (!term) return [];
  return hidden.filter((product) => normalizeOperationName(product.name).includes(term));
}

// ---- Vínculos entre tipos (só informativos) -------------------------------------

/** Como o vínculo é cadastrado na base fixa (um sentido só). */
export type OperationLinkRuleKind = 'desfaz' | 'entrega' | 'contrapartida';
/** Como o vínculo é lido a partir de um tipo (os dois sentidos). */
export type OperationLinkKind = OperationLinkRuleKind | 'desfeito_por' | 'entregue_por';

/** Ordem fixa das linhas de vínculo na ficha. */
export const OPERATION_LINK_KINDS: OperationLinkKind[] = ['desfaz', 'desfeito_por', 'entrega', 'entregue_por', 'contrapartida'];

export interface OperationTypeLinkRule {
  from: string;
  kind: OperationLinkRuleKind;
  to: string;
}

export interface OperationTypeLink {
  kind: OperationLinkKind;
  type_uuid: string;
}

const INVERSE_LINK: Record<OperationLinkRuleKind, OperationLinkKind> = {
  desfaz: 'desfeito_por',
  entrega: 'entregue_por',
  contrapartida: 'contrapartida',
};

/**
 * Vínculos de um tipo, nos dois sentidos: "Devolução de venda desfaz Venda de produção" aparece como
 * `desfaz` na devolução e `desfeito_por` na venda.
 */
export function typeLinksOf(typeUuid: string, rules: OperationTypeLinkRule[]): OperationTypeLink[] {
  const links: OperationTypeLink[] = [];
  rules.forEach((rule) => {
    if (rule.from === typeUuid) links.push({ kind: rule.kind, type_uuid: rule.to });
    if (rule.to === typeUuid) links.push({ kind: INVERSE_LINK[rule.kind], type_uuid: rule.from });
  });
  return links;
}

/** Linhas da ficha: um tipo de vínculo por linha, na ordem fixa, com os nomes ligados. */
export function linkLines<T extends { kind: OperationLinkKind; name: string }>(
  links: T[]
): { kind: OperationLinkKind; names: string[] }[] {
  return OPERATION_LINK_KINDS.map((kind) => ({
    kind,
    names: links.filter((l) => l.kind === kind).map((l) => l.name),
  })).filter((line) => line.names.length > 0);
}

// ---- Aviso de duplicidade da Operação -------------------------------------------

/** Palavras que não distinguem uma operação de outra. */
const STOP_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'para', 'com', 'por', 'a', 'o', 'em', 'na', 'no']);

/** Nome sem acento, sem caixa e sem pontuação, com espaços únicos. */
export function normalizeOperationName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Palavras que contam (sem as de ligação; plural simples vira singular: "defensivos" = "defensivo"). */
function significantWords(name: string): Set<string> {
  return new Set(
    normalizeOperationName(name)
      .split(' ')
      .filter((w) => w && !STOP_WORDS.has(w))
      .map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w))
  );
}

/**
 * Nomes parecidos: as palavras que contam de um estão todas no outro (sem acento, sem caixa, plural
 * simples). "Compra de defensivos" ≈ "compra defensivo agrícola"; ≠ "Compra de fertilizantes".
 */
export function areSimilarOperationNames(a: string, b: string): boolean {
  const wa = significantWords(a);
  const wb = significantWords(b);
  if (wa.size === 0 || wb.size === 0) return false;
  const [small, large] = wa.size <= wb.size ? [wa, wb] : [wb, wa];
  return [...small].every((w) => large.has(w));
}

export interface OperationForDuplicateCheck {
  uuid: string;
  name: string;
  operation_type_uuid: string | null;
  is_enabled?: boolean;
}

/**
 * Operação ATIVA do mesmo tipo com nome parecido (ESP-08, regra 10), ou `null`. Não conta a própria
 * operação (edição). Só avisa: quem decide salvar é a pessoa.
 */
export function findSimilarOperation<T extends OperationForDuplicateCheck>(
  candidate: { uuid?: string | null; name: string; operation_type_uuid: string | null },
  operations: T[]
): T | null {
  if (!candidate.operation_type_uuid || !candidate.name.trim()) return null;
  return (
    operations.find(
      (o) =>
        o.uuid !== candidate.uuid &&
        o.is_enabled !== false &&
        o.operation_type_uuid === candidate.operation_type_uuid &&
        areSimilarOperationNames(o.name, candidate.name)
    ) ?? null
  );
}
