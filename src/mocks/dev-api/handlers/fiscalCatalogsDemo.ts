// -----------------------------------------------------------------------------
// DEV MOCKS — Catálogos fiscais oficiais de DEMONSTRAÇÃO (onda F1 da fila fiscal, 02/12/2026; não portar).
//
// ESP-02: uma fonte única, mantida pela equipe Cerne, para todo código fiscal usado em Operação, produto, regra
// e nota. O cliente só CONSULTA: aqui só há leitura (aceite 5). Carga real do CFOP pelo script do time do ERP e
// manutenção das listas pela plataforma ficam fora do protótipo.
//
// Conteúdo: CFOP (direção e destino tirados do primeiro dígito, `cfopFacts`; vigência), CST do ICMS (regime
// normal) e CSOSN (Simples Nacional), CST de PIS/COFINS e de IPI (por direção), origem da mercadoria, NCM e
// CEST do agro, finalidades da NF-e e UFs. As DESCRIÇÕES seguem as tabelas oficiais, resumidas onde são
// longas; as VIGÊNCIAS são de demonstração (o CFOP 5929 aparece vencido só para mostrar a regra 2) e os CEST
// precisam ser conferidos na carga real.
//
// Onda F4 (03/12/2026): listas da etapa fiscal do produto (ESP-11) — unidade tributável, código ANP de
// combustível, benefício fiscal (cBenef, por UF), CST do IBS e da CBS e classificação tributária da reforma
// (Q-07) — e NCM de máquinas e de ração. ANP, benefício e as duas da reforma são de DEMONSTRAÇÃO (premissa
// PF4-4 em `docs/ux/funcionalidades/produtos.md`): conferir códigos e descrições na carga real.
//
// Caminhos:
//   GET /prototype/fiscal-catalogs/:kind   (cfop, cst_icms, csosn, cst_pis_cofins, cst_ipi, origem, ncm, cest,
//                                           finalidade_nfe, uf, unidade_tributavel, anp, beneficio,
//                                           cst_ibs_cbs, cclass_trib) — a lista inteira, com vigência; quem filtra
//                                           pelo contexto é o seletor (`selectableFiscalCodes`)
//   GET /prototype/purchase-products       catálogo de produtos da busca de itens (Ordem, Cotação), com o tipo
//                                           de produto fiscal (`demoPurchaseProducts`)
// Só com `FISCAL_PROTOTYPE`.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import {
  cfopFacts,
  FISCAL_CODE_KINDS,
  type FiscalCodeEntry,
  type FiscalCodeKind,
  type FiscalDirection,
} from '@/utils/fiscalCodeRules';

const SINCE = '2003-01-01';

const cfop = (code: string, description: string, validUntil: string | null = null): FiscalCodeEntry => ({
  kind: 'cfop',
  code,
  description,
  ...(cfopFacts(code) ?? {}),
  valid_from: SINCE,
  valid_until: validUntil,
});

/** O mesmo CFOP dentro do estado e para outro estado (1→2, 5→6), com a mesma descrição. */
const inAndOut = (code: string, description: string) => [cfop(code, description), cfop(String(Number(code) + 1000), description)];

const CFOP: FiscalCodeEntry[] = [
  // Entradas
  ...inAndOut('1101', 'Compra para industrialização ou produção rural'),
  ...inAndOut('1102', 'Compra para comercialização'),
  ...inAndOut('1116', 'Compra para industrialização ou produção rural originada de encomenda para recebimento futuro'),
  ...inAndOut('1117', 'Compra para comercialização originada de encomenda para recebimento futuro'),
  ...inAndOut('1151', 'Transferência para industrialização ou produção rural'),
  ...inAndOut('1152', 'Transferência para comercialização'),
  ...inAndOut('1201', 'Devolução de venda de produção do estabelecimento'),
  ...inAndOut('1202', 'Devolução de venda de mercadoria adquirida ou recebida de terceiros'),
  ...inAndOut('1356', 'Aquisição de serviço de transporte por estabelecimento de produtor rural'),
  ...inAndOut('1551', 'Compra de bem para o ativo imobilizado'),
  ...inAndOut('1556', 'Compra de material para uso ou consumo'),
  ...inAndOut('1653', 'Compra de combustível ou lubrificante por consumidor ou usuário final'),
  ...inAndOut('1910', 'Entrada de bonificação, doação ou brinde'),
  ...inAndOut('1922', 'Lançamento efetuado a título de simples faturamento decorrente de compra para recebimento futuro'),
  ...inAndOut('1933', 'Aquisição de serviço tributado pelo ISSQN'),
  // Onda F5 (03/12/2026): retornos de armazém geral e de conserto (pacote padrão).
  ...inAndOut('1906', 'Retorno de mercadoria remetida para depósito fechado ou armazém geral'),
  ...inAndOut('1916', 'Retorno de mercadoria ou bem remetido para conserto ou reparo'),
  ...inAndOut('1949', 'Outra entrada de mercadoria ou prestação de serviço não especificada'),
  cfop('3101', 'Compra para industrialização ou produção rural'),
  // Saídas
  ...inAndOut('5101', 'Venda de produção do estabelecimento'),
  ...inAndOut('5102', 'Venda de mercadoria adquirida ou recebida de terceiros'),
  ...inAndOut('5116', 'Venda de produção do estabelecimento originada de encomenda para entrega futura'),
  ...inAndOut('5117', 'Venda de mercadoria adquirida ou recebida de terceiros, originada de encomenda para entrega futura'),
  ...inAndOut('5151', 'Transferência de produção do estabelecimento'),
  ...inAndOut('5152', 'Transferência de mercadoria adquirida ou recebida de terceiros'),
  ...inAndOut('5201', 'Devolução de compra para industrialização ou produção rural'),
  ...inAndOut('5202', 'Devolução de compra para comercialização'),
  ...inAndOut('5553', 'Devolução de compra de bem para o ativo imobilizado'),
  ...inAndOut('5556', 'Devolução de compra de material de uso ou consumo'),
  // Onda F5 (03/12/2026): ativo, armazém geral, brinde, amostra e conserto (pacote padrão).
  ...inAndOut('5551', 'Venda de bem do ativo imobilizado'),
  ...inAndOut('5905', 'Remessa para depósito fechado ou armazém geral'),
  ...inAndOut('5910', 'Remessa em bonificação, doação ou brinde'),
  ...inAndOut('5911', 'Remessa de amostra grátis'),
  ...inAndOut('5915', 'Remessa de mercadoria ou bem para conserto ou reparo'),
  ...inAndOut('5922', 'Lançamento efetuado a título de simples faturamento decorrente de venda para entrega futura'),
  ...inAndOut('5949', 'Outra saída de mercadoria ou prestação de serviço não especificado'),
  // 22/12/2026 (refino R1): prestação de serviço (Operação 902, item de serviço do orçamento).
  ...inAndOut('5933', 'Prestação de serviço tributado pelo ISSQN'),
  // 22/12/2026 (refino R3): frete de saída (Operação 903, CT-e emitido pela fazenda).
  ...inAndOut('5356', 'Prestação de serviço de transporte a estabelecimento de produtor rural'),
  // Vigência de DEMONSTRAÇÃO (ESP-02, regra 2): vencido, continua legível em nota antiga.
  cfop(
    '5929',
    'Lançamento efetuado em decorrência de emissão de documento fiscal relativo a operação ou prestação também registrada em equipamento Emissor de Cupom Fiscal',
    '2025-12-31'
  ),
  // 29/12/2026 (ficha da Operação igual à do front oficial): não contribuinte e os CFOPs especiais.
  cfop('6107', 'Venda de produção do estabelecimento, destinada a não contribuinte'),
  cfop('6108', 'Venda de mercadoria adquirida ou recebida de terceiros, destinada a não contribuinte'),
  ...inAndOut('1403', 'Compra para comercialização em operação com mercadoria sujeita ao regime de substituição tributária'),
  ...inAndOut('5401', 'Venda de produção do estabelecimento em operação com produto sujeito ao regime de substituição tributária'),
  ...inAndOut('5403', 'Venda de mercadoria adquirida de terceiros em operação sujeita ao regime de substituição tributária'),
  ...inAndOut('5656', 'Venda de combustível ou lubrificante adquirido ou recebido de terceiros, destinada a consumidor ou usuário final'),
  cfop('7101', 'Venda de produção do estabelecimento'),
  cfop('7102','Venda de mercadoria adquirida ou recebida de terceiros'),
];

const plain = (kind: FiscalCodeKind, rows: [string, string][], extra: Partial<FiscalCodeEntry> = {}): FiscalCodeEntry[] =>
  rows.map(([code, description]) => ({ kind, code, description, valid_from: SINCE, ...extra }));

const directed = (kind: FiscalCodeKind, rows: [string, string, FiscalDirection | null][]): FiscalCodeEntry[] =>
  rows.map(([code, description, direction]) => ({ kind, code, description, direction, valid_from: SINCE }));

const CST_ICMS = plain(
  'cst_icms',
  [
    ['00', 'Tributada integralmente'],
    ['10', 'Tributada e com cobrança do ICMS por substituição tributária'],
    ['20', 'Com redução de base de cálculo'],
    ['30', 'Isenta ou não tributada e com cobrança do ICMS por substituição tributária'],
    ['40', 'Isenta'],
    ['41', 'Não tributada'],
    ['50', 'Suspensão'],
    ['51', 'Diferimento'],
    ['60', 'ICMS cobrado anteriormente por substituição tributária'],
    ['70', 'Com redução de base de cálculo e cobrança do ICMS por substituição tributária'],
    ['90', 'Outras'],
  ],
  { regimes: ['normal'] }
);

const CSOSN = plain(
  'csosn',
  [
    ['101', 'Tributada pelo Simples Nacional com permissão de crédito'],
    ['102', 'Tributada pelo Simples Nacional sem permissão de crédito'],
    ['103', 'Isenção do ICMS no Simples Nacional para faixa de receita bruta'],
    ['201', 'Tributada pelo Simples Nacional com permissão de crédito e com cobrança do ICMS por substituição tributária'],
    ['202', 'Tributada pelo Simples Nacional sem permissão de crédito e com cobrança do ICMS por substituição tributária'],
    ['203', 'Isenção do ICMS no Simples Nacional para faixa de receita bruta e com cobrança do ICMS por substituição tributária'],
    ['300', 'Imune'],
    ['400', 'Não tributada pelo Simples Nacional'],
    ['500', 'ICMS cobrado anteriormente por substituição tributária (substituído) ou por antecipação'],
    ['900', 'Outros'],
  ],
  { regimes: ['simples'] }
);

const CST_PIS_COFINS = directed('cst_pis_cofins', [
  ['01', 'Operação tributável com alíquota básica', 'saida'],
  ['02', 'Operação tributável com alíquota diferenciada', 'saida'],
  ['04', 'Operação tributável monofásica — revenda a alíquota zero', 'saida'],
  ['06', 'Operação tributável a alíquota zero', 'saida'],
  ['07', 'Operação isenta da contribuição', 'saida'],
  ['08', 'Operação sem incidência da contribuição', 'saida'],
  ['09', 'Operação com suspensão da contribuição', 'saida'],
  ['49', 'Outras operações de saída', 'saida'],
  ['50', 'Operação com direito a crédito — vinculada exclusivamente a receita tributada no mercado interno', 'entrada'],
  ['70', 'Operação de aquisição sem direito a crédito', 'entrada'],
  ['71', 'Operação de aquisição com isenção', 'entrada'],
  ['72', 'Operação de aquisição com suspensão', 'entrada'],
  ['73', 'Operação de aquisição a alíquota zero', 'entrada'],
  ['74', 'Operação de aquisição sem incidência da contribuição', 'entrada'],
  ['98', 'Outras operações de entrada', 'entrada'],
  ['99', 'Outras operações', null],
]);

const CST_IPI = directed('cst_ipi', [
  ['00', 'Entrada com recuperação de crédito', 'entrada'],
  ['01', 'Entrada tributada com alíquota zero', 'entrada'],
  ['02', 'Entrada isenta', 'entrada'],
  ['03', 'Entrada não tributada', 'entrada'],
  ['04', 'Entrada imune', 'entrada'],
  ['05', 'Entrada com suspensão', 'entrada'],
  ['49', 'Outras entradas', 'entrada'],
  ['50', 'Saída tributada', 'saida'],
  ['51', 'Saída tributada com alíquota zero', 'saida'],
  ['52', 'Saída isenta', 'saida'],
  ['53', 'Saída não tributada', 'saida'],
  ['54', 'Saída imune', 'saida'],
  ['55', 'Saída com suspensão', 'saida'],
  ['99', 'Outras saídas', 'saida'],
]);

const ORIGEM = plain('origem', [
  ['0', 'Nacional, exceto as indicadas nos códigos 3, 4, 5 e 8'],
  ['1', 'Estrangeira — importação direta, exceto a indicada no código 6'],
  ['2', 'Estrangeira — adquirida no mercado interno, exceto a indicada no código 7'],
  ['3', 'Nacional, com conteúdo de importação superior a 40% e inferior ou igual a 70%'],
  ['4', 'Nacional, produzida conforme os processos produtivos básicos'],
  ['5', 'Nacional, com conteúdo de importação inferior ou igual a 40%'],
  ['6', 'Estrangeira — importação direta, sem similar nacional, constante em lista da Camex'],
  ['7', 'Estrangeira — adquirida no mercado interno, sem similar nacional, constante em lista da Camex'],
  ['8', 'Nacional, com conteúdo de importação superior a 70%'],
]);

const NCM = plain('ncm', [
  ['0901.11.10', 'Café não torrado, não descafeinado, em grão'],
  ['1005.10.00', 'Milho para semeadura'],
  ['1005.90.10', 'Milho em grão, exceto para semeadura'],
  ['1201.10.00', 'Soja para semeadura'],
  ['1201.90.00', 'Soja, mesmo triturada, exceto para semeadura'],
  ['2710.19.21', 'Gasóleo (óleo diesel)'],
  ['2710.19.32', 'Óleos lubrificantes com aditivos'],
  ['3102.10.10', 'Ureia com teor de nitrogênio superior a 45% em peso'],
  ['3105.20.00', 'Adubos ou fertilizantes com os três elementos: nitrogênio, fósforo e potássio'],
  // Onda F4: ração (revenda), pulverizador e plantadeira (imobilizado), filtro (peça de reposição).
  ['2309.10.00', 'Alimentos para cães ou gatos, acondicionados para venda a retalho'],
  ['8421.23.00', 'Aparelhos para filtrar óleos minerais nos motores de ignição por centelha ou por compressão'],
  ['8424.49.00', 'Outros pulverizadores para agricultura ou horticultura'],
  ['8432.31.10', 'Semeadores-adubadores para plantio direto'],
  // Cadastro de produtos com abas (07/12/2026): os produtos de exemplo da fazenda. DEMONSTRAÇÃO: conferir na carga real.
  ['0102.29.90', 'Outros bovinos vivos'],
  ['2309.90.90', 'Outras preparações dos tipos utilizados na alimentação de animais'],
  ['2710.12.59', 'Outras gasolinas, exceto de aviação'],
  ['3002.42.29', 'Outras vacinas para medicina veterinária'],
  ['3104.20.10', 'Cloreto de potássio com teor de óxido de potássio (K2O) não superior a 60%, em peso'],
  ['3105.40.00', 'Di-hidrogeno-ortofosfato de amônio (fosfato monoamônico — MAP)'],
  ['3808.92.99', 'Outros fungicidas'],
  ['3808.93.24', 'Herbicidas à base de glifosato ou de seus sais'],
  ['4010.32.00', 'Correias de transmissão sem fim, de seção trapezoidal (correias em V)'],
  ['5201.00.20', 'Algodão não cardado nem penteado, simplesmente debulhado'],
  ['8433.51.00', 'Ceifeiras-debulhadoras (colheitadeiras)'],
  ['8482.10.10', 'Rolamentos de esferas, de carga radial'],
  ['8701.94.10', 'Tratores agrícolas de potência superior a 75 kW e não superior a 130 kW'],
]);

// Onda F4 (03/12/2026): unidade tributável da nota (lista fechada, nunca texto livre).
const UNIDADE_TRIBUTAVEL = plain('unidade_tributavel', [
  ['KG', 'Quilograma'],
  ['TON', 'Tonelada'],
  ['SC', 'Saca'],
  ['L', 'Litro'],
  ['M3', 'Metro cúbico'],
  ['UN', 'Unidade'],
  ['PC', 'Peça'],
  ['CX', 'Caixa'],
]);

// Código de produto da ANP (combustíveis e lubrificantes). DEMONSTRAÇÃO: conferir na carga real.
const ANP = plain('anp', [
  ['820101034', 'Óleo diesel B S10 — comum'],
  ['820101012', 'Óleo diesel B S500 — comum'],
  ['320102001', 'Gasolina C comum'],
  ['810102001', 'Etanol hidratado combustível comum'],
  ['620101001', 'Óleo lubrificante mineral para motores a diesel'],
]);

// Código de benefício fiscal (cBenef), por UF. DEMONSTRAÇÃO: códigos e descrições a conferir na carga real.
const BENEFICIO = plain('beneficio', [
  ['TO800001', 'TO — Isenção nas saídas internas de insumos agropecuários'],
  ['TO800002', 'TO — Redução de base de cálculo nas saídas interestaduais de insumos agropecuários'],
  ['GO821001', 'GO — Isenção nas saídas internas de insumos agropecuários'],
  ['GO821002', 'GO — Redução de base de cálculo nas saídas de máquinas e implementos agrícolas'],
]);

// Reforma tributária (Q-07): CST do IBS e da CBS e classificação tributária. DEMONSTRAÇÃO.
const CST_IBS_CBS = plain('cst_ibs_cbs', [
  ['000', 'Tributação integral'],
  ['200', 'Alíquota reduzida'],
  ['400', 'Isenção'],
  ['410', 'Imunidade e não incidência'],
  ['510', 'Diferimento'],
  ['550', 'Suspensão'],
]);

const CCLASS_TRIB = plain('cclass_trib', [
  ['000001', 'Situações tributadas integralmente pelo IBS e pela CBS'],
  ['200010', 'Insumos agropecuários e aquícolas, com redução de 60%'],
  ['200020', 'Produtos agropecuários in natura, com redução de 60%'],
  ['200030', 'Máquinas e implementos agrícolas, com redução de 60%'],
  ['410001', 'Operações imunes ou sem incidência'],
]);

// CEST de demonstração: conferir na carga real (Convênio ICMS 142/2018).
const CEST = plain('cest', [
  ['06.006.00', 'Óleo diesel'],
  ['06.007.00', 'Óleos lubrificantes'],
]);

const FINALIDADE_NFE = plain('finalidade_nfe', [
  ['1', 'NF-e normal'],
  ['2', 'NF-e complementar'],
  ['3', 'NF-e de ajuste'],
  ['4', 'Devolução de mercadoria'],
  ['5', 'Nota de crédito'],
  ['6', 'Nota de débito'],
]);

const UF = plain('uf', [
  ['AC', 'Acre'],
  ['AL', 'Alagoas'],
  ['AM', 'Amazonas'],
  ['AP', 'Amapá'],
  ['BA', 'Bahia'],
  ['CE', 'Ceará'],
  ['DF', 'Distrito Federal'],
  ['ES', 'Espírito Santo'],
  ['GO', 'Goiás'],
  ['MA', 'Maranhão'],
  ['MG', 'Minas Gerais'],
  ['MS', 'Mato Grosso do Sul'],
  ['MT', 'Mato Grosso'],
  ['PA', 'Pará'],
  ['PB', 'Paraíba'],
  ['PE', 'Pernambuco'],
  ['PI', 'Piauí'],
  ['PR', 'Paraná'],
  ['RJ', 'Rio de Janeiro'],
  ['RN', 'Rio Grande do Norte'],
  ['RO', 'Rondônia'],
  ['RR', 'Roraima'],
  ['RS', 'Rio Grande do Sul'],
  ['SC', 'Santa Catarina'],
  ['SE', 'Sergipe'],
  ['SP', 'São Paulo'],
  ['TO', 'Tocantins'],
]);

/** A fonte única de demonstração, por lista. Exportada para os outros mocks (F4 em diante). */
export const DEMO_FISCAL_CATALOGS: Record<FiscalCodeKind, FiscalCodeEntry[]> = {
  cfop: CFOP,
  cst_icms: CST_ICMS,
  csosn: CSOSN,
  cst_pis_cofins: CST_PIS_COFINS,
  cst_ipi: CST_IPI,
  origem: ORIGEM,
  ncm: NCM,
  cest: CEST,
  finalidade_nfe: FINALIDADE_NFE,
  uf: UF,
  unidade_tributavel: UNIDADE_TRIBUTAVEL,
  anp: ANP,
  beneficio: BENEFICIO,
  cst_ibs_cbs: CST_IBS_CBS,
  cclass_trib: CCLASS_TRIB,
};

export const fiscalCatalogsDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/prototype\/fiscal-catalogs\/([a-z_]+)$/,
    handler: ({ match }) => {
      const kind = match[1] as FiscalCodeKind;
      return FISCAL_CODE_KINDS.includes(kind) ? { body: DEMO_FISCAL_CATALOGS[kind] } : { status: 404, body: null };
    },
  },
  // 08/12/2026: `GET /prototype/purchase-products` passou para `purchaseOrdersDemo.ts` (o catálogo da compra lê a
  // ficha do produto; este arquivo deixou de depender do simulador de compras).
];
