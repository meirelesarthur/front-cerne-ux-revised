// -----------------------------------------------------------------------------
// MOCK SINTÉTICO — só para trabalho de UX local. Responde QUALQUER endpoint dos serviços
// (`src/services/v2/**`) com dados fictícios no formato certo, sem backend nem banco.
//
// Como funciona:
//  - `generated/schemas.json` (gerado por `scripts/dev-mocks/extract-schemas.mjs`) descreve o
//    FORMATO da resposta de cada rota, extraído dos tipos TypeScript dos serviços.
//  - Aqui os campos são preenchidos por NOME e TIPO (e-mail, telefone, datas, valores, enums…),
//    de forma determinística: a mesma rota devolve sempre as mesmas linhas.
//  - Listas têm 15 linhas (paginação e busca funcionam); o detalhe devolve o mesmo registro da
//    lista; criar/editar/excluir mexem numa cópia em memória (some ao recarregar a página).
//
// Dados 100% inventados (nomes, e-mails `.test`, documentos fictícios). Nada de dado real.
// -----------------------------------------------------------------------------

type Def = [string, ...any[]];
interface SchemaFile {
  defs: Def[];
  routes: Record<string, number>;
}

interface RouteEntry {
  verb: string;
  pattern: string;
  regex: RegExp;
  statics: number;
  params: number;
  root: number;
}

export interface SyntheticRequest {
  method: string;
  path: string;
  params: Record<string, any>;
  body: unknown;
}

export interface SyntheticResponse {
  status: number;
  data: unknown;
}

const LIST_SIZE = 15;

// ---------------------------------------------------------------------------
// utilidades
// ---------------------------------------------------------------------------
function hash(str: string): number {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0) * 4294967296 + (h1 >>> 0);
}

const uuidFor = (seed: string) => {
  const h = (n: number) => (hash(`${seed}:${n}`) >>> 0).toString(16).padStart(8, '0');
  const a = h(1) + h(2) + h(3) + h(4);
  return `${a.slice(0, 8)}-${a.slice(8, 12)}-4${a.slice(13, 16)}-8${a.slice(17, 20)}-${a.slice(20, 32)}`;
};

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const humanize = (key: string) => {
  const t = key.replace(/_/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const pick = <T,>(arr: T[], i: number) => arr[Math.abs(i) % arr.length];
const pad = (n: number, len: number) => String(n).padStart(len, '0');

const FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabriela', 'Heitor', 'Isabela', 'João', 'Karina', 'Lucas', 'Marina', 'Nelson', 'Olívia'];
const LAST = ['Almeida', 'Barbosa', 'Cardoso', 'Duarte', 'Esteves', 'Ferraz', 'Gouveia', 'Honório', 'Ibrahim', 'Junqueira', 'Klein', 'Lacerda', 'Moura', 'Nogueira', 'Orlando'];
const COMPANY = ['Agropecuária Santa Aurora', 'Fazenda Boa Esperança', 'Grupo Terra Viva', 'Cooperativa Vale Verde', 'Comercial Campo Forte', 'Insumos Rio Claro', 'Transportes Estrela do Sul', 'Laticínios Serra Azul', 'Frigorífico Horizonte', 'Sementes Aroeira', 'Máquinas Planalto', 'Pecuária Três Marias', 'Agrícola Cerrado Norte', 'Armazéns Sol Nascente', 'Fertilizantes Vale Dourado'];
const CITIES = ['Uberaba', 'Rio Verde', 'Sorriso', 'Ribeirão Preto', 'Campo Grande', 'Goiânia', 'Barretos', 'Dourados', 'Araguaína', 'Londrina'];
const STATUS_LABEL = ['Ativo', 'Pendente', 'Concluído', 'Em andamento', 'Inativo'];

// ---------------------------------------------------------------------------
// Catálogos do agro (04/12/2026, pedido do dono: dados fictícios próximos da realidade, sem nomes em inglês nem
// "Item 1"). O valor de um campo de nome vem do que o campo guarda (`kindOf`): a fazenda de uma entrada, o
// fornecedor de uma despesa, o armazém de um estoque. Nomes de fazendas, centros e categorias seguem os dos
// mocks curados (Fazenda Santa Rita, Água Limpa, Boa Vista, Nova Esperança). Nenhum dado real.
// ---------------------------------------------------------------------------
const FARMS = ['Fazenda Santa Rita', 'Fazenda Água Limpa', 'Fazenda Boa Vista', 'Fazenda Nova Esperança', 'Fazenda Três Irmãos', 'Fazenda Serra Azul', 'Fazenda Rio Claro', 'Fazenda São Benedito', 'Fazenda Ouro Verde', 'Fazenda Vale do Sol', 'Fazenda Recanto', 'Fazenda Bela Vista', 'Fazenda Cerrado Verde', 'Fazenda Boa Safra', 'Fazenda Santa Luzia'];
const BANKS = ['Banco do Brasil', 'Sicredi', 'Bradesco', 'Itaú Unibanco', 'Caixa Econômica Federal', 'Santander', 'Sicoob', 'Banco Inter', 'BTG Pactual', 'Banrisul', 'Banco do Nordeste', 'Banco da Amazônia', 'Cresol', 'Safra', 'Nubank'];
const NOTES = [
  'Entrega combinada para a próxima semana.',
  'Conferido pelo almoxarife na chegada.',
  'Pagamento após a colheita da soja.',
  'Lançado conforme a nota do fornecedor.',
  'Aplicação no talhão 3, conforme o receituário.',
  'Material retirado para a revisão do trator.',
  'Valor negociado com desconto à vista.',
  'Aguardando a assinatura do gerente.',
  'Frete por conta do fornecedor.',
  'Saldo transferido para a safra seguinte.',
];
const REASONS = ['Produto vencido', 'Avaria no armazenamento', 'Quebra técnica', 'Ajuste de inventário', 'Consumo interno', 'Perda no transporte', 'Erro de lançamento', 'Devolução ao fornecedor'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const CATALOG_EXPENSES = ['Compra de diesel para a colheita', 'Manutenção da colheitadeira', 'Frete de adubo', 'Energia elétrica do pivô', 'Honorários do contador'];
const harvestName = (i: number) => (i % 2 === 0 ? `Safra ${2026 - i / 2}/${2027 - i / 2}` : `Safrinha ${2026 - (i - 1) / 2}`);

const CATALOG: Record<string, string[] | ((i: number) => string)> = {
  farm: FARMS,
  company: COMPANY,
  bank: BANKS,
  bankAccount: (i) => `${pick(BANKS, i)} — conta movimento ${pick(['Santa Rita', 'Água Limpa', 'Boa Vista', 'Sede'], i)}`,
  product: ['Glifosato 480 SL', 'Atrazina 500 SC', 'Fungicida azoxistrobina + ciproconazol', 'Inseticida lambda-cialotrina', 'Ureia 46%', 'Cloreto de potássio 60%', 'Superfosfato simples', 'NPK 08-28-16', 'Calcário dolomítico', 'Semente de soja TMG 7063', 'Semente de milho híbrido', 'Óleo diesel S10', 'Óleo lubrificante 15W-40', 'Sal mineral 80P', 'Ração de engorda 22%'],
  warehouse: ['Depósito de insumos — Sede', 'Almoxarifado da oficina', 'Galpão de defensivos', 'Depósito de sementes', 'Depósito de fertilizantes', 'Tanque de diesel', 'Silo 1 — Santa Rita', 'Silo 2 — Santa Rita', 'Armazém graneleiro — Água Limpa', 'Fábrica de ração', 'Depósito do curral', 'Barracão de máquinas', 'Almoxarifado — Boa Vista', 'Depósito de peças', 'Galpão de adubos — Nova Esperança'],
  warehouseInitials: ['DIS', 'ALM', 'GDF', 'DSM', 'DFT', 'TQD', 'SL1', 'SL2', 'AGR', 'FRC', 'DCR', 'BMQ', 'ABV', 'DPC', 'GAD'],
  costCenter: ['Soja — Santa Rita', 'Milho — Santa Rita', 'Máquinas e oficina — Santa Rita', 'Geral — Santa Rita', 'Soja — Água Limpa', 'Milho safrinha — Água Limpa', 'Algodão — Água Limpa', 'Armazém — Água Limpa', 'Cria — Boa Vista', 'Recria — Boa Vista', 'Engorda — Boa Vista', 'Pastagens — Boa Vista', 'Administrativo — Sede', 'Feijão irrigado — Nova Esperança', 'Geral — Nova Esperança'],
  financialCategory: ['Defensivos', 'Fertilizantes e corretivos', 'Sementes', 'Combustíveis e lubrificantes', 'Manutenção de máquinas', 'Mão de obra', 'Fretes e armazenagem', 'Energia elétrica', 'Arrendamento de terras', 'Honorários contábeis', 'Juros e tarifas bancárias', 'Venda de soja', 'Venda de milho', 'Venda de bovinos', 'Análises de solo'],
  planAccount: ['Caixa geral', 'Banco conta movimento', 'Aplicações financeiras', 'Clientes a receber', 'Estoque de insumos', 'Estoque de produtos agrícolas', 'Adiantamento a fornecedores', 'Máquinas e equipamentos', 'Fornecedores a pagar', 'Salários a pagar', 'Financiamentos rurais', 'Receita com venda de soja', 'Receita com venda de milho', 'Custo dos insumos aplicados', 'Tarifas bancárias'],
  grouper: ['Receita bruta', 'Deduções da receita', 'Custos de produção', 'Insumos', 'Mão de obra', 'Operações mecanizadas', 'Despesas administrativas', 'Despesas com pessoal', 'Despesas financeiras', 'Receitas financeiras', 'Investimentos', 'Impostos e taxas', 'Fretes e armazenagem', 'Arrendamentos', 'Outras receitas'],
  accountingGrouper: ['Ativo circulante', 'Disponibilidades', 'Estoques', 'Ativo não circulante', 'Imobilizado', 'Passivo circulante', 'Fornecedores', 'Obrigações trabalhistas', 'Obrigações fiscais', 'Empréstimos e financiamentos', 'Patrimônio líquido', 'Receita operacional', 'Custo dos produtos vendidos', 'Despesas operacionais', 'Resultado financeiro'],
  categoryType: ['Receita', 'Despesa', 'Investimento', 'Custo de produção', 'Transferência'],
  paymentTerm: ['À vista', '7 dias', '15 dias', '28 dias', '30 dias', '30/60 dias', '30/60/90 dias', '45 dias', '60 dias', '90 dias', 'Para a safra (30/04)', 'Entrada + 2 parcelas', '10 parcelas mensais', 'Safrinha (30/08)', '120 dias'],
  titleType: ['Boleto', 'Duplicata', 'PIX', 'TED', 'Cheque', 'Cartão corporativo', 'Nota promissória rural', 'Cédula de produto rural (CPR)', 'Débito automático', 'Adiantamento a fornecedor', 'Fatura de cartão', 'DARF', 'Guia de ICMS', 'Recibo', 'Crédito em conta'],
  indexer: ['IPCA', 'IGP-M', 'CDI', 'Selic', 'TR', 'INPC', 'Dólar comercial', 'Euro', 'Saca de soja (CEPEA)', 'Saca de milho (CEPEA)', 'Arroba do boi (CEPEA)', 'Arroba do bezerro (CEPEA)', 'Algodão em pluma (CEPEA)', 'TJLP', 'Pré-fixado'],
  lowReason: ['Pagamento integral', 'Pagamento parcial', 'Desconto concedido', 'Renegociação', 'Compensação de crédito', 'Perdão de juros', 'Cancelamento do título', 'Devolução de mercadoria', 'Acordo judicial', 'Pagamento em produto (barter)', 'Estorno de lançamento', 'Encontro de contas', 'Abatimento', 'Duplicidade', 'Prescrição'],
  measurement: ['Quilograma', 'Grama', 'Tonelada', 'Litro', 'Mililitro', 'Metro cúbico', 'Saca 60 kg', 'Saca 50 kg', 'Arroba', 'Unidade', 'Caixa', 'Hectare', 'Metro', 'Dose', 'Fardo'],
  productGroup: ['Defensivos', 'Fertilizantes e corretivos', 'Sementes', 'Combustíveis e lubrificantes', 'Peças e manutenção', 'Nutrição animal', 'Medicamentos veterinários', 'Produção agrícola', 'Produção pecuária', 'Material de escritório', 'EPI', 'Ferramentas', 'Material de construção', 'Embalagens', 'Serviços'],
  productCategory: ['Herbicida', 'Fungicida', 'Inseticida', 'Adubo de base', 'Adubo de cobertura', 'Corretivo de solo', 'Semente de soja', 'Semente de milho', 'Diesel', 'Lubrificante', 'Ração', 'Sal mineral', 'Vacina', 'Filtro', 'Pneu'],
  kind: ['Insumo agrícola', 'Insumo pecuário', 'Uso e consumo', 'Peça de reposição', 'Produção própria', 'Mercadoria para revenda', 'Imobilizado', 'Combustível', 'Material de escritório', 'EPI', 'Medicamento', 'Embalagem', 'Ferramenta', 'Semente', 'Serviço'],
  packaging: ['Galão 20 L', 'Galão 5 L', 'Bombona 50 L', 'Saco 50 kg', 'Saco 25 kg', 'Big bag 1.000 kg', 'Big bag 500 kg', 'Saca 60 kg', 'Caixa 12 un', 'Caixa 24 un', 'Frasco 1 L', 'Frasco 500 mL', 'Balde 20 kg', 'Granel', 'Tambor 200 L'],
  addressing: (i) => `Corredor ${'ABCDE'[i % 5]} — Prateleira ${(i % 4) + 1}`,
  harvest: harvestName,
  culture: ['Soja', 'Milho', 'Algodão', 'Feijão', 'Sorgo', 'Trigo', 'Milheto', 'Café', 'Cana-de-açúcar', 'Arroz', 'Girassol', 'Amendoim', 'Braquiária', 'Eucalipto', 'Crotalária'],
  activity: ['Preparo de solo', 'Calagem', 'Plantio de soja', 'Plantio de milho safrinha', 'Adubação de cobertura', 'Pulverização de herbicida', 'Pulverização de fungicida', 'Colheita de soja', 'Colheita de milho', 'Transporte de grãos', 'Manutenção de máquinas', 'Manutenção de cercas', 'Vacinação do rebanho', 'Suplementação a pasto', 'Administração da fazenda'],
  fieldOperation: ['Preparo de solo', 'Plantio', 'Pulverização', 'Adubação de cobertura', 'Colheita', 'Transporte interno', 'Calagem', 'Dessecação', 'Tratamento de sementes', 'Irrigação', 'Roçada', 'Gessagem', 'Subsolagem', 'Semeadura de cobertura', 'Armazenagem'],
  area: (i) => `Talhão ${pad(i + 1, 2)} — ${pick(['Sede', 'Baixada', 'Chapada', 'Pivô', 'Cabeceira'], i)}`,
  productionCycle: (i) => `${pick(['Soja', 'Milho safrinha', 'Algodão', 'Feijão irrigado'], i)} ${harvestName(i % 4).replace(/^Safr(a|inha) /, '')} — ${pick(['Santa Rita', 'Água Limpa', 'Boa Vista'], i)}`,
  natureOperation: ['Venda de produção do estabelecimento', 'Venda de mercadoria adquirida', 'Remessa para depósito', 'Retorno de depósito', 'Devolução de compra', 'Devolução de venda', 'Transferência entre fazendas', 'Remessa para industrialização', 'Compra para comercialização', 'Compra de insumos', 'Remessa em bonificação', 'Venda para entrega futura', 'Remessa de entrega futura', 'Outras saídas', 'Outras entradas'],
  taxRule: ['Diferimento do ICMS — soja em grão (TO)', 'Isenção de ICMS — insumos agropecuários', 'Redução de base — máquinas agrícolas', 'Diferimento do ICMS — milho em grão (MT)', 'Crédito presumido — algodão (GO)', 'Isenção — sementes certificadas', 'Redução de base — fertilizantes', 'Substituição tributária — diesel', 'Suspensão de PIS/COFINS — soja', 'Alíquota zero de PIS/COFINS — fertilizantes', 'Diferimento — gado em pé (MS)', 'Isenção — vacinas veterinárias', 'ICMS interestadual 12% — grãos', 'Redução de base — rações', 'Funrural — venda da produção'],
  additionalInfo: ['Produto destinado à alimentação animal.', 'ICMS diferido conforme o regulamento estadual.', 'Mercadoria isenta de ICMS conforme convênio.', 'Não incide IPI.', 'Retenção de Funrural conforme a legislação.', 'Produto agropecuário in natura.', 'Remessa para armazenagem em depósito fechado.', 'Venda com entrega futura; a mercadoria segue por remessas.'],
  issuer: FARMS,
  job: ['Gerente de fazenda', 'Operador de máquinas', 'Tratorista', 'Almoxarife', 'Técnico agrícola', 'Vaqueiro', 'Mecânico', 'Auxiliar administrativo', 'Motorista', 'Encarregado de campo', 'Agrônomo', 'Zootecnista', 'Cozinheira', 'Eletricista', 'Operador de secador'],
  team: ['Equipe de plantio', 'Equipe da oficina', 'Equipe de pulverização', 'Equipe do curral', 'Equipe de colheita', 'Equipe do armazém', 'Equipe administrativa', 'Equipe de cercas', 'Equipe de irrigação', 'Equipe de transporte'],
  payrollEvent: ['Hora extra 50%', 'Hora extra 100%', 'Adicional noturno', 'Vale-alimentação', 'Desconto de faltas', 'Prêmio por produtividade', 'Insalubridade', 'Salário-família', 'Adiantamento salarial', 'Desconto de moradia'],
  documentType: ['CNH', 'ASO', 'Certificado NR-31', 'Contrato de trabalho', 'Comprovante de residência', 'Carteira de vacinação', 'Certidão de nascimento', 'Título de eleitor', 'Certificado NR-12', 'Ficha de EPI'],
  equipmentFamily: ['Tratores', 'Colheitadeiras', 'Pulverizadores', 'Plantadeiras', 'Implementos', 'Caminhões', 'Veículos leves', 'Motos', 'Geradores', 'Bombas de irrigação'],
  equipment: ['Trator 125 cv', 'Trator 200 cv', 'Colheitadeira de grãos', 'Pulverizador autopropelido', 'Plantadeira 12 linhas', 'Grade aradora', 'Caminhão graneleiro', 'Caminhonete 4x4', 'Pá carregadeira', 'Distribuidor de calcário', 'Moto de campo', 'Gerador 80 kVA', 'Carreta graneleira', 'Roçadeira', 'Bomba de irrigação'],
  city: CITIES,
  batch: (i) => `Lote ${pad(i + 1, 2)} — ${pick(['Recria', 'Engorda', 'Cria', 'Bezerros 2026', 'Vacas'], i)}`,
  species: ['Bovina', 'Equina', 'Ovina', 'Caprina', 'Suína'],
  animalCategory: ['Bezerro', 'Bezerra', 'Garrote', 'Novilha', 'Boi gordo', 'Vaca', 'Touro', 'Vaca de descarte'],
  plan: ['Essencial', 'Profissional', 'Completo'],
  harvestPeriod: ['Plantio', 'Desenvolvimento', 'Colheita', 'Entressafra'],
  service: ['Pulverização aérea', 'Frete de grãos', 'Assistência técnica agronômica', 'Análise de solo', 'Manutenção de colheitadeira', 'Consultoria contábil', 'Hora máquina — colheita', 'Secagem e armazenagem de grãos', 'Transporte de bovinos', 'Calibração de pulverizador'],
  expenseDescription: ['Compra de diesel para a colheita', 'Manutenção da colheitadeira', 'Frete de adubo', 'Energia elétrica do pivô', 'Honorários do contador', 'Análise de solo — talhões 1 a 5', 'Arrendamento — parcela de outubro', 'Peças para o pulverizador', 'Seguro da safra', 'Tarifa de cobrança bancária', 'Pulverização aérea — soja', 'Assistência técnica — outubro', 'Combustível da caminhonete', 'Reforma da cerca do pasto 4', 'Compra de sal mineral'],
  reversal: (i) => `Estorno — ${pick(CATALOG_EXPENSES, i)}`,
  ofxImport: (i) => `Extrato ${pick(BANKS, i)} — ${MONTHS[(9 - (i % 12) + 12) % 12].toLowerCase()}/2026`,
  incomeDescription: ['Venda de soja — contrato 118', 'Venda de milho safrinha', 'Venda de bovinos para abate', 'Arrendamento de pasto', 'Prestação de serviço de colheita', 'Venda de algodão em pluma', 'Bonificação da cooperativa', 'Venda de sementes de soja'],
  branch: (i) => `Filial ${pick(CITIES, i)}`,
  ncm: ['1201.90.00 — Soja, mesmo triturada', '1005.90.10 — Milho em grão', '3808.93.24 — Herbicidas', '3105.20.00 — Adubos NPK', '2710.19.21 — Óleo diesel', '2309.90.90 — Preparações para alimentação animal', '3102.10.10 — Ureia', '1209.99.00 — Sementes para semeadura', '3808.92.99 — Fungicidas', '3808.91.99 — Inseticidas', '0102.29.90 — Bovinos vivos', '5201.00.20 — Algodão em pluma', '2523.29.10 — Calcário', '2710.19.32 — Óleos lubrificantes', '8432.31.10 — Plantadeiras'],
  cbo: ['6220-10 — Trabalhador agropecuário em geral', '6410-15 — Tratorista agrícola', '4141-05 — Almoxarife', '6230-10 — Vaqueiro', '3211-10 — Técnico agrícola', '7825-10 — Motorista de caminhão', '2221-10 — Engenheiro agrônomo', '4110-10 — Assistente administrativo', '1413-05 — Gerente de produção agropecuária', '9143-05 — Mecânico de máquinas agrícolas'],
  country: ['Brasil', 'Argentina', 'Paraguai', 'Uruguai', 'Estados Unidos', 'China', 'Chile', 'Bolívia'],
  discountTable: (i) => `Tabela de desconto — ${pick(['soja', 'milho', 'insumos', 'defensivos', 'fertilizantes'], i)}`,
  marker: ['Urgente', 'Aguardando fornecedor', 'Revisar nota', 'Conferido', 'Pagamento programado', 'Negociar prazo'],
  stateName: ['Mato Grosso', 'Goiás', 'Minas Gerais', 'São Paulo', 'Mato Grosso do Sul', 'Paraná', 'Bahia', 'Tocantins'],
  role: ['Administrador', 'Gerente de fazenda', 'Compras', 'Financeiro', 'Almoxarife', 'Fiscal', 'Contabilidade', 'Operador de campo'],
  documentManagement: ['Contrato de arrendamento — Fazenda Santa Rita', 'Licença ambiental — CAR', 'Escritura da Fazenda Água Limpa', 'Certificado de registro de agrotóxicos', 'Alvará de funcionamento do armazém', 'Apólice de seguro agrícola — safra 2026/2027'],
};

/** Tipo do que um nome de campo guarda, pelo trecho do nome ou pelo objeto pai (ex.: `farm.description`). */
const KIND_RULES: [RegExp, string][] = [
  [/accounting[_-]?grouper/, 'accountingGrouper'],
  [/grouper|agrupador/, 'grouper'],
  [/financial[_-]?categor/, 'financialCategory'],
  [/plan[_-]?account/, 'planAccount'],
  [/cost[_-]?cent|^centers?$|^centro/, 'costCenter'],
  [/category[_-]?type/, 'categoryType'],
  [/product[_-]?group|^groups?$/, 'productGroup'],
  [/category[_-]?product|product[_-]?categor/, 'productCategory'],
  [/^kinds?$/, 'kind'],
  [/packag|embalag/, 'packaging'],
  [/measurement|^unidade/, 'measurement'],
  [/warehouse|armaz/, 'warehouse'],
  [/addressing/, 'addressing'],
  [/product|produto/, 'product'],
  [/farm|fazenda/, 'farm'],
  [/harvest|safra/, 'harvest'],
  [/cultur|cultivation/, 'culture'],
  [/production[_-]?cycle/, 'productionCycle'],
  [/activit|atividade/, 'activity'],
  [/^areas?$|^area_|grazing|plot|talhao/, 'area'],
  [/payment[_-]?term/, 'paymentTerm'],
  [/type[_-]?title/, 'titleType'],
  [/indexer|indexador/, 'indexer'],
  [/low[_-]?reason/, 'lowReason'],
  [/tax[_-]?rule/, 'taxRule'],
  [/^nature/, 'natureOperation'],
  [/issuer|emissor/, 'issuer'],
  [/^accounts?$|bank[_-]?account|_account$/, 'bankAccount'],
  [/^periods?$/, 'harvestPeriod'],
  [/branch|filial/, 'branch'],
  [/^operations?$/, 'fieldOperation'],
  [/^issues?$/, 'issuer'],
  [/^cbos?$/, 'cbo'],
  [/^ncms?$/, 'ncm'],
  [/^countr|^pais/, 'country'],
  [/^banks?$|^banco/, 'bank'],
  [/^teams?$|equipe/, 'team'],
  [/^functions?$|^office$|cargo/, 'job'],
  [/document[_-]?type/, 'documentType'],
  [/^events?$/, 'payrollEvent'],
  [/famil/, 'equipmentFamily'],
  [/equipment/, 'equipment'],
  [/^states?$|^estados?$/, 'stateName'],
  [/^roles?$|^perfis?$/, 'role'],
  [/^cit(y|ies)$|cidade|^town$/, 'city'],
  [/batch|^lotes?$/, 'batch'],
  [/^species$|^specie$/, 'species'],
  [/proprietar|owner|^users?$|user_|employee|responsib|responsavel|driver|seller|requester|authorizer|^auth$|^person$|funcionario|motorista|solicitante|executor|^profile$|^contacts?$|supervisor|gestor|manager|uploaded_by|created_by/, 'person'],
  [/provider|supplier|fornecedor|client|customer|remetente|destinatario|tenant|contratante|compan|transport|carrier|partner/, 'company'],
];

/** Coleções (último trecho da rota) cujo nome da linha é um cadastro com catálogo próprio. */
const SEGMENT_KIND: Record<string, string> = {
  products: 'product', 'product-options': 'product', 'product-detail': 'product', 'products-by-warehouse': 'product', 'product-result': 'product', 'stock-coverage': 'product',
  farms: 'farm', 'farm-context': 'farm', warehouses: 'warehouse', 'warehouse-options': 'warehouse', 'cost-centers': 'costCenter', 'eligible-cost-centers': 'costCenter',
  'financial-categories': 'financialCategory', 'eligible-financial-categories': 'financialCategory', 'plan-accounts': 'planAccount', harvests: 'harvest',
  measurements: 'measurement', 'product-groups': 'productGroup', 'category-products': 'productCategory', kinds: 'kind', 'product-packages': 'packaging',
  addressings: 'addressing', indexers: 'indexer', 'payment-terms': 'paymentTerm', 'type-titles': 'titleType', 'low-reasons': 'lowReason', groupers: 'grouper',
  'accounting-groupers': 'accountingGrouper', 'category-types': 'categoryType', 'tax-rules': 'taxRule', 'nature-operations': 'natureOperation',
  operations: 'fieldOperation', 'additional-info': 'additionalInfo', issuers: 'issuer', functions: 'job', teams: 'team', events: 'payrollEvent',
  'document-types': 'documentType', 'family-equipments': 'equipmentFamily', equipments: 'equipment', activities: 'activity', 'eligible-activities': 'activity',
  'production-cycles': 'productionCycle', tenants: 'company', 'cnpj-lookup': 'company', suppliers: 'company', providers: 'company', 'cte-manifestacoes': 'company',
  'financial-mercado-pago': 'company', banks: 'bank', accounts: 'bankAccount', cultivations: 'culture', areas: 'area', species: 'species',
  'category-animals': 'animalCategory', 'grouper-batches': 'batch', 'authorizer-options': 'person', 'ofx-imports': 'ofxImport',
  expenses: 'expenseDescription', 'charge-bill-expenses': 'expenseDescription', 'double-entry-accountings': 'expenseDescription',
  'service-expenses': 'service', 'reversal-expenses': 'reversal', incomes: 'incomeDescription', 'charge-bill-incomes': 'incomeDescription',
  branches: 'branch', ncms: 'ncm', cbos: 'cbo', countries: 'country', 'discount-tables': 'discountTable', appropriations: 'activity',
  'equipment-options': 'equipment', profile: 'person', roles: 'role', proprietaries: 'person', 'supervisor-options': 'person',
  'document-managements': 'documentManagement', markers: 'marker',
};
const ROUTE_SUFFIXES = new Set(['options', 'tree', 'active', 'global', 'current', 'detail', 'lookups', 'last']);

function rootSegment(coll: string): string {
  const segs = coll.split('/').filter((s) => s && !s.startsWith(':') && !/^[0-9a-f-]{20,}$/i.test(s) && !/^\d+$/.test(s));
  while (segs.length > 1 && ROUTE_SUFFIXES.has(segs[segs.length - 1])) segs.pop();
  return segs[segs.length - 1] ?? '';
}

function kindFromToken(token: string, coll: string): string | null {
  if (/^(categor(y|ies)|categoria)$/.test(token)) {
    if (/animal|batch|sale|slaughter|birth|death|breed|matri/.test(coll)) return 'animalCategory';
    if (/financ|income|expense|revenue|apportion|dashboards\/financial/.test(coll)) return 'financialCategory';
    return 'productCategory';
  }
  if (/^(types?|tipo)$/.test(token)) {
    if (/financial-categor|category-types/.test(coll)) return 'categoryType';
    return /expense|revenue|income|earning|advance|charge|movement|payable|receivable|title/.test(coll) ? 'titleType' : null;
  }
  for (const [re, kind] of KIND_RULES) if (re.test(token)) return kind;
  return null;
}

function kindOf(key: string, c: Ctx): string | null {
  const prefix = key.match(/^(.+?)_(name|nome|description|descricao|descriptive|title|titulo)$/)?.[1];
  if (prefix && prefix !== 'full' && prefix !== 'short') {
    const kind = kindFromToken(prefix, c.coll);
    if (kind) return kind;
  }
  const seg = rootSegment(c.coll);
  // conta-pai, centro-pai, categoria-pai: o mesmo cadastro da linha
  if (c.parent && !/^(parent|pai|children|filhos)$/i.test(c.parent)) return kindFromToken(c.parent.toLowerCase(), c.coll);
  if (seg === 'nfses') return /(^|_)(name|nome)$/.test(key) ? 'company' : 'service';
  if (SEGMENT_KIND[seg]) return SEGMENT_KIND[seg];
  if (/^(clients|customers|people|persons)$/.test(seg)) return null; // pessoa (abaixo) ou empresa
  return null;
}

/** `salt` desloca a escolha para dois campos da mesma linha não repetirem o valor (ex.: proprietário × responsável). */
function catalogValue(kind: string, i: number, salt = 0): string {
  if (kind === 'person') return personName(i + salt);
  if (kind === 'company') return pick(COMPANY, i + salt);
  const cat = CATALOG[kind];
  if (!cat) return '';
  return typeof cat === 'function' ? cat(i) : pick(cat, i);
}
const saltOf = (s: string | undefined) => (s ? Math.abs(hash(s)) % 7 : 0);

/** Valores de enum (vindos dos tipos) que aparecem como rótulo: em português. */
const ENUM_PT: Record<string, string> = {
  input: 'Insumo', output: 'Saída', expense: 'Despesa', expenses: 'Despesa', revenue: 'Receita', income: 'Receita', stock: 'Estoque',
  active: 'Ativo', inactive: 'Inativo', pending: 'Pendente', done: 'Concluído', paid: 'Pago', open: 'Em aberto', canceled: 'Cancelado',
  cancelled: 'Cancelado', approved: 'Aprovado', rejected: 'Rejeitado', draft: 'Rascunho', closed: 'Encerrado', overdue: 'Vencido',
  credit: 'Crédito', debit: 'Débito', entry: 'Entrada', exit: 'Saída', in: 'Entrada', out: 'Saída', purchase: 'Compra', sale: 'Venda',
  service: 'Serviço', product: 'Produto', transfer: 'Transferência', adjustment: 'Ajuste', both: 'Ambos', yes: 'Sim', no: 'Não',
};

/** Nome (singular, PT-BR) do que a coleção guarda, a partir do último trecho da rota. */
const NOUNS: Record<string, string> = {
  farms: 'Fazenda', harvests: 'Safra', banks: 'Banco', products: 'Produto', packages: 'Embalagem', 'product-packages': 'Embalagem',
  'cost-centers': 'Centro de custo', 'plan-accounts': 'Conta', users: 'Usuário', roles: 'Perfil', people: 'Pessoa', warehouses: 'Armazém',
  addressings: 'Endereçamento', measurements: 'Unidade', 'product-groups': 'Grupo', 'category-products': 'Categoria', kinds: 'Classe',
  animals: 'Animal', batches: 'Lote', breeds: 'Raça', species: 'Espécie', vaccines: 'Vacina', equipments: 'Equipamento', 'family-equipments': 'Família',
  contracts: 'Contrato', invoices: 'Nota', suppliers: 'Fornecedor', clients: 'Cliente', customers: 'Cliente', owners: 'Proprietário',
  employees: 'Funcionário', drivers: 'Motorista', vehicles: 'Veículo', activities: 'Atividade', areas: 'Área', pastures: 'Pasto', plots: 'Talhão',
  accounts: 'Conta', teams: 'Equipe', permissions: 'Permissão', notifications: 'Notificação', orders: 'Pedido', sales: 'Venda', purchases: 'Compra',
  budgets: 'Orçamento', markers: 'Marcador', headbands: 'Cabeçalho', functions: 'Função', 'category-animals': 'Categoria', 'reasons': 'Motivo',
  // 04/12/2026: coleções de administrativo, fiscal e financeiro (antes saíam em inglês, ex.: "Input entry 1").
  'input-entries': 'Entrada de insumo', devolutions: 'Devolução', 'stock-writeoffs': 'Baixa de estoque', 'stock-corrections': 'Correção de estoque',
  'warehouse-transfers': 'Transferência', 'farm-transfers': 'Transferência', stocks: 'Estoque', 'stock-consolidations': 'Estoque',
  expenses: 'Despesa', revenues: 'Receita', 'reversal-expenses': 'Estorno', 'service-expenses': 'Serviço', 'charge-bill-expenses': 'Despesa',
  'financial-categories': 'Categoria financeira', indexers: 'Indexador', 'payment-terms': 'Condição de pagamento', 'type-titles': 'Tipo de título',
  'low-reasons': 'Motivo de baixa', groupers: 'Agrupador', 'accounting-groupers': 'Agrupador contábil', 'category-types': 'Tipo de categoria',
  'tax-rules': 'Regra fiscal', 'additional-info': 'Informação complementar', 'nature-operations': 'Natureza de operação', operations: 'Operação',
  nfes: 'NF-e', nfses: 'NFS-e', ctes: 'CT-e', mdfes: 'MDF-e', dfes: 'Documento', 'cte-manifestacoes': 'Manifestação', issuers: 'Emissor',
  movements: 'Movimento', 'open-movements': 'Movimento', 'ofx-imports': 'Importação', 'financial-freezes': 'Congelamento',
  'sale-contracts': 'Contrato de venda', 'budget-plannings': 'Previsão', 'double-entry-accountings': 'Lançamento contábil',
  'movement-purchases': 'Compra', 'movement-sales': 'Venda', 'movement-sheets': 'Ficha', apportionments: 'Rateio', 'request-authorizers': 'Autorizador',
  'production-cycles': 'Ciclo de produção', 'document-types': 'Tipo de documento', documents: 'Documento', absences: 'Falta', tenants: 'Contratante',
  'system-logs': 'Registro', 'system-updates': 'Atualização', 'recent-activities': 'Atividade', incomes: 'Receita',
  'charge-bill-incomes': 'Receita', earnings: 'Provento', advances: 'Adiantamento', appropriations: 'Apontamento', branches: 'Filial',
};
const PERSON_COLLECTIONS = /(users?|people|persons?|employees?|clients?|customers?|suppliers?|owners?|drivers?|contacts?|members?|responsible|sellers?|vendors?|affiliates|afiliados)/;

function nounFor(coll: string): string {
  const last = rootSegment(coll) || 'item';
  if (NOUNS[last]) return NOUNS[last];
  const words = last.replace(/-/g, ' ');
  const singular = words.replace(/ies$/, 'y').replace(/ses$/, 's').replace(/s$/, '');
  return singular.charAt(0).toUpperCase() + singular.slice(1);
}

const personName = (i: number) => `${pick(FIRST, i)} ${pick(LAST, i * 7 + 3)}`;
const fakeDoc = (i: number, cnpj: boolean) => {
  const base = pad(Math.abs(hash(`doc${i}`)) % 1e9, 9) + pad(i % 100, 2);
  return cnpj
    ? `${base.slice(0, 2)}.${base.slice(2, 5)}.${base.slice(5, 8)}/0001-${base.slice(8, 10)}`
    : `${base.slice(0, 3)}.${base.slice(3, 6)}.${base.slice(6, 9)}-${base.slice(9, 11)}`;
};
const isoDay = (i: number, back = 0) => {
  const d = new Date(Date.UTC(2026, 9, 28));
  d.setUTCDate(d.getUTCDate() - back - i * 3);
  return d.toISOString().slice(0, 10);
};

// ---------------------------------------------------------------------------
// geração de valores por schema
// ---------------------------------------------------------------------------
interface Ctx {
  coll: string;
  noun: string;
  i: number;
  depth: number;
  /** Campo do objeto que contém este (ex.: `farm` em `farm.description`); vazio na linha. */
  parent?: string;
}

let schema: SchemaFile | null = null;
let entries: RouteEntry[] = [];

function node(id: number): Def {
  return schema!.defs[id];
}

function genString(key: string, c: Ctx): unknown {
  const k = key.toLowerCase();
  const i = c.i;
  if (k === 'uuid' || k.endsWith('_uuid') || k.endsWith('_uuids') || k === 'id' || k.endsWith('_id')) {
    return uuidFor(k === 'uuid' || k === 'id' ? c.coll + ':' + i : `${k}:${i % 3}`);
  }
  if (/email/.test(k)) return `contato${i + 1}@exemplo.test`;
  if (/(phone|celular|telefone|mobile|fone|whatsapp)/.test(k)) return `(34) 9${pad(Math.abs(hash(`p${i}`)) % 1e8, 8).replace(/^(\d{4})(\d{4})$/, '$1-$2')}`;
  if (/(cnpj)/.test(k)) return fakeDoc(i, true);
  if (/(cpf|nif|document|documento)/.test(k)) return fakeDoc(i, i % 3 === 0);
  if (/(cep|zip|postal)/.test(k)) return `38${pad(i % 1000, 3)}-${pad((i * 37) % 1000, 3)}`;
  if (/(photo|image|logo|avatar|picture|thumbnail)/.test(k)) return null;
  if (/(url|link|href|path|file|arquivo)/.test(k)) return null;
  if (/(_at$|datetime|timestamp)/.test(k)) return `${isoDay(i)}T${pad(8 + (i % 9), 2)}:${pad((i * 7) % 60, 2)}:00.000000Z`;
  if (/(competenc|month_year|period|reference)$/.test(k) && !/label/.test(k)) return `2026-${pad((i % 12) + 1, 2)}`;
  if (/(weekday|day_name)/.test(k)) return pick(['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'], i);
  if (/(^dt_|_dt$|^dt$|date|data_|_data|vencimento|emissao|emission|due|deadline|validity|valid_(from|to)|birthday|birth_forecast|start|end|begin|inicio|fim)/.test(k) && !/(update|candidate|label|type_)/.test(k)) return isoDay(i, /(end|fim|due|venc|deadline|valid_to|validity)/.test(k) ? -20 : 10);
  if (/(^time$|hora|_time$)/.test(k)) return `${pad(7 + (i % 10), 2)}:${pad((i * 11) % 60, 2)}`;
  if (/(color|cor$)/.test(k)) return pick(['#059669', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444'], i);
  if (/(plate|placa)/.test(k)) return `ABC${i % 10}${pick(['D', 'E', 'F'], i)}${pad((i * 13) % 100, 2)}`;
  // Fiscal: inscrição estadual (só dígitos), CNAE do agro, CST e classificação tributária.
  if (/(^|_)(ie|issue_ie|state_registrations?|inscricao_estadual)($|_)/.test(k)) return pad(Math.abs(hash(`ie${i}`)) % 1e9, 9);
  if (/cnae/.test(k)) return pick(['0115-6/00', '0111-3/02', '0151-2/01', '0112-1/01', '0161-0/03'], i);
  if (/(^cst|_cst|csosn|class_trib)/.test(k)) return pick(['00', '10', '20', '40', '41', '51', '90'], i);
  if (/aut_xml/.test(k)) return fakeDoc(i + 7, true);
  if (/(state|uf|state_letter)$/.test(k)) return pick(['MG', 'GO', 'MT', 'SP', 'MS'], i);
  if (/^apply_on$/.test(k)) return pick(['Valor da compra', 'Categoria financeira', 'Fazenda'], i);
  if (k === 'iso' || /ibge/.test(k)) return pick(['5107925', '5218805', '3170107', '5107602', '5003702'], i);
  if (/(city|cidade|municipio)/.test(k)) return pick(CITIES, i);
  if (/(address|street|logradouro|endereco|^rua$)/.test(k)) return `${pick(['Rodovia BR-163, km', 'Rua das Palmeiras,', 'Avenida Brasil,', 'Estrada Municipal MT-140, km', 'Rua Goiás,'], i)} ${100 + i * 12}`;
  if (/(neighborhood|bairro|district)/.test(k)) return pick(['Zona Rural', 'Centro', 'Distrito Industrial', 'Jardim Primavera', 'Setor Aeroporto'], i);
  if (/(unit|sigla|abbreviation|symbol)/.test(k)) return pick(['kg', 'un', 'L', 'ha', 'sc'], i);
  if (/initials/.test(k)) return catalogValue('warehouseInitials', i);
  if (/(currency|moeda|^coin$)/.test(k)) return 'BRL';
  // Banco: nome, agência e conta com dígito (fictícios).
  if (/^(bank|banco)$/.test(k)) return pick(BANKS, i);
  if (/^(agency|agencia)$/.test(k)) return `${pad(1000 + ((i * 137) % 8999), 4)}-${i % 10}`;
  if (/^(account|conta)$/.test(k)) return `${pad(10000 + ((i * 7919) % 89999), 5)}-${(i * 3) % 10}`;
  if (/(^|_)(lot|lote|provider_lot)$/.test(k)) return `L${2026 - (i % 2)}-${pad(100 + i * 13, 4)}`;
  if (/^(nickname|apelido)$/.test(k)) {
    return PERSON_COLLECTIONS.test(c.coll) && !/tenant|client|supplier|provider/.test(c.coll) ? pick(FIRST, i) : pick(COMPANY, i).replace(/^(Agropecuária|Fazenda|Grupo|Cooperativa|Comercial|Insumos|Transportes|Laticínios|Frigorífico|Sementes|Máquinas|Pecuária|Agrícola|Armazéns|Fertilizantes) /, '');
  }
  if (/^(office|cargo|job)$/.test(k)) return catalogValue('job', i);
  if (/^(responsavel|person|pessoa)$/.test(k)) return personName(i);
  // papéis de pessoa guardados como texto (ex.: solicitante, motorista, contato)
  if (/^(requester|solicitante|driver|motorista|contact|contato|executor|supervisor|seller|vendedor|(uploaded|created)_by(_name)?)$/.test(k)) return personName(i + saltOf(k));
  if (/^roles?$/.test(k)) return catalogValue('role', i);
  if (/^(nfe|nf|nota|invoice_number)$/.test(k)) return String(1200 + i * 37);
  if (/^(remetente|destinatario|contratante)$/.test(k)) return pick(COMPANY, i);
  if (/^center$/.test(k)) return catalogValue('costCenter', i);
  if (/^plano$/.test(k)) return catalogValue('plan', i);
  if (/^ambiente$/.test(k)) return pick(['Homologação', 'Produção'], i);
  if (/^(year|ano)$/.test(k)) return String(2026 - (i % 3));
  if (/^(competence|competencia)$/.test(k)) return `2026-${pad((i % 12) + 1, 2)}`;
  if (/^(versao|version)$/.test(k)) return `26.${(i % 4) + 1}.${pick(['A', 'B', 'C'], i)}`;
  if (/^level$/.test(k)) return String((i % 3) + 1);
  if (/^gtas?$/.test(k)) return `GTA ${pad(Math.abs(hash(`gta${i}`)) % 1e6, 6)}`;
  if (/last_activity/.test(k)) return `${isoDay(i)}T${pad(8 + (i % 9), 2)}:${pad((i * 7) % 60, 2)}:00.000000Z`;
  if (/integration_key/.test(k)) return `DOM-${pad(Math.abs(hash(`dom${i}`)) % 1e6, 6)}`;
  if (/^hash$/.test(k)) return (Math.abs(hash(`h${i}`)) >>> 0).toString(16).padStart(12, '0');
  if (/^(type_payment|payment_type|forma_pagamento)$/.test(k)) return pick(['À vista', 'A prazo', 'Boleto', 'PIX'], i);
  if (/integration_status/.test(k)) return pick(['Autorizada', 'Pendente', 'Rejeitada'], i);
  // Valores que o tipo declara como texto (ex.: "1250.00").
  if (/(^|_)(value|valor|limit|limite|balance|saldo|interest|juros|commission|comissao|amount|total)(_|$)|allocated/.test(k)) return (120 + i * 37.5).toFixed(2);
  if (/(^vl_|salary|salario)/.test(k)) return (1450 + i * 212.5).toFixed(2);
  if (/(hour_meter|horimetro|mileage|quilometragem|^quantity$|^quantidade$)/.test(k)) return String(10 * (i + 1));
  if (/^(month|mes)$/.test(k)) return pick(MONTHS, i);
  if (/^username$/.test(k)) return `${slug(pick(FIRST, i))}.${slug(pick(LAST, i * 7 + 3))}`;
  if (/^products$/.test(k)) return catalogValue('product', i);
  if (/^(measurement|unidade_medida)$/.test(k)) return pick(['kg', 'L', 'sc', 't', 'un'], i);
  if (/^product$/.test(k)) return catalogValue('product', i);
  if (/^warehouse$/.test(k)) return catalogValue('warehouse', i);
  if (/^info$/.test(k)) return /additional-info/.test(c.coll) ? catalogValue('additionalInfo', i) : pick(NOTES, i);
  if (/^condition$/.test(k) && /payment-term/.test(c.coll)) return pick(['0', '30', '30/60', '30/60/90', '45/90'], i);
  if (/^order$/.test(k)) return String(i + 1);
  if (/^formula$/.test(k)) return pick(['[Receita bruta] - [Deduções da receita]', '[Insumos] + [Mão de obra]', '[Custos de produção] + [Despesas administrativas]'], i);
  if (/^identification$/.test(k)) return pad(1000 + i * 17, 6);
  if (/(reason|motivo|justification|justificativa)/.test(k)) return pick(REASONS, i);
  if (/(note|obs|comment|comentario|text|message|body|detail)/.test(k)) return pick(NOTES, i);
  if (/(xml_key|access_key|chave_acesso|chave_nfe)/.test(k)) return `51${pad(Math.abs(hash(`k${i}`)) % 1e12, 12)}${pad(Math.abs(hash(`c${i}`)) % 1e15, 15)}55001${pad(Math.abs(hash(`n${i}`)) % 1e10, 10)}`;
  if (/(code|codigo|sku|number|numero|serie|serial|chave|protocol)/.test(k)) return pad(i + 1, 4);
  if (/(status|situacao).*label|label$/.test(k)) return pick(STATUS_LABEL, i);
  if (/(trade|company|razao|fantasia|social)/.test(k)) return pick(COMPANY, i);
  if (/(^|_)(name|nome|title|titulo|description|descricao|descriptive|label|text)($|_)/.test(k) || k === 'title') {
    const kind = kindOf(k, c);
    if (kind) {
      if (kind === 'issuer' && /full/.test(k)) return `${pick(FARMS, i)} — IE ${pad(Math.abs(hash(`ie${i}`)) % 1e9, 9)}`;
      return catalogValue(kind, i, saltOf(c.parent || k.replace(/_(name|nome|description|descricao)$/, '')));
    }
    if (PERSON_COLLECTIONS.test(c.coll) && /(name|nome)/.test(k)) {
      // pessoas e empresas se alternam em clientes e pessoas; fornecedores são empresas (kindOf)
      return /(clients?|customers?|people|persons?)$/.test(rootSegment(c.coll)) && i % 2 === 1 ? pick(COMPANY, i) : personName(i);
    }
    return `${c.noun} ${i + 1}`;
  }
  if (/(status|situacao)/.test(k)) return pick(['Ativo', 'Pendente', 'Concluído'], i);
  if (/(category|categoria)/.test(k)) return catalogValue(kindFromToken('category', c.coll) ?? 'productCategory', i);
  if (/(origin|origem)/.test(k)) return pick(['Manual', 'Importação de XML', 'Integração'], i);
  if (/(mode|modo)/.test(k)) return pick(['Automático', 'Manual'], i);
  if (/(type|tipo|kind|class)/.test(k)) return pick(['Normal', 'Complementar', 'Ajuste'], i);
  return `${humanize(key)} ${i + 1}`;
}

function genNumber(key: string, c: Ctx): number {
  const k = key.toLowerCase();
  const i = c.i;
  if (k === 'id') return i + 1;
  // situação numérica: varia de 1 a 6 para a tela mostrar cores/rótulos diferentes
  if (/(^|_)(status|situacao|situation|stage|phase|step)$/.test(k)) return (i % 6) + 1;
  if (k.endsWith('_id')) return (i % 3) + 1;
  // parcelas: "1/3", "2/3", "3/3" (antes saía "10/10")
  if (/(qtd|quantity|count|total|number_of)_?(installments?|parcelas?)|(installments?|parcelas?)_(qtd|count|total)/.test(k)) return 3;
  if (/^(installment|parcela)(_number|_numero)?$/.test(k)) return (i % 3) + 1;
  if (/(percent|perc|rate|aliq|taxa|margin|margem)/.test(k)) return Math.round((5 + ((i * 7) % 90)) * 100) / 100;
  if (/(price|preco|value|valor|amount|total|cost|custo|saldo|balance|salary|salario|revenue|receita|despesa|expense)/.test(k)) return Math.round((120 + i * 37.5) * 100) / 100;
  if (/(quantity|qty|quantidade|stock|estoque|count|qtd|heads|cabecas|animals)/.test(k)) return 10 * (i + 1);
  if (/(weight|peso)/.test(k)) return 420 + i * 15;
  if (/(area|hectare|size|tamanho)/.test(k)) return 50 + i * 20;
  if (/(^year$|ano$)/.test(k)) return 2026 - (i % 3);
  if (/(month|mes)/.test(k)) return (i % 12) + 1;
  if (/(^day$|dia$)/.test(k)) return (i % 28) + 1;
  if (/(order|position|sequence|ordem|sequencia|number|numero)/.test(k)) return i + 1;
  if (/(latitude|lat$)/.test(k)) return -19.75 - i * 0.01;
  if (/(longitude|lng$|lon$)/.test(k)) return -47.93 - i * 0.01;
  if (/(page|current_page|last_page)/.test(k)) return 1;
  return (i + 1) * 10;
}

function genBoolean(key: string, c: Ctx): boolean {
  const k = key.toLowerCase();
  if (/(enabled|active|ativo|can_|has_|allow|visible|is_user)/.test(k)) return true;
  if (/(deleted|blocked|bloqueado|expired|error|failed|overdue)/.test(k)) return false;
  return c.i % 2 === 0;
}

/** Rótulos de enum numérico por campo (e, quando muda de sentido, pela coleção). */
function numericLabel(v: number, baseKey: string, coll: string): string | null {
  const at = (list: string[]) => list[(Math.abs(v) + list.length * 4 - 1) % list.length];
  if (/(status|situa|stage|phase)/.test(baseKey)) return at(STATUS_LABEL);
  if (/^(month|mes)$/.test(baseKey)) return at(MONTHS);
  if (/hour|hora/.test(baseKey)) return `${pad(Math.abs(v) % 24, 2)}:00`;
  if (/^(class|classe)$/.test(baseKey)) return at(['Sintética', 'Analítica']);
  if (/^(condition|condicao)$/.test(baseKey)) return /cost-center/.test(coll) ? at(['Ativo', 'Inativo']) : at(['Devedora', 'Credora']);
  if (/^factor$/.test(baseKey)) return at(['Soma', 'Subtrai']);
  if (/^method$/.test(baseKey)) return at(['Valor fixo', 'Percentual', 'Por hora']);
  if (/payment/.test(baseKey)) return at(['À vista', 'A prazo', 'Boleto', 'PIX']);
  if (/^period$/.test(baseKey)) return at(['Manhã', 'Tarde', 'Dia inteiro']);
  if (/depreciation/.test(baseKey)) return at(['Linear', 'Por horas de uso', 'Por quilometragem']);
  if (/^(type|tipo)$/.test(baseKey) && /events/.test(coll)) return at(['Provento', 'Desconto']);
  if (/^(type|tipo)$/.test(baseKey) && /providers|suppliers/.test(coll)) return at(['Revenda de insumos', 'Indústria', 'Prestador de serviço', 'Transportadora']);
  if (/^(type|tipo)$/.test(baseKey) && /teams/.test(coll)) return at(['Funcionário', 'Terceiro']);
  if (/^(type|tipo)$/.test(baseKey) && /markers/.test(coll)) return at(['Prioridade', 'Situação', 'Etiqueta']);
  if (/^(type_sale|type)$/.test(baseKey) && /movement-sales/.test(coll)) return at(['Abate', 'Venda para recria', 'Venda para engorda']);
  if (/^tipo$/.test(baseKey) && /cte-manifest/.test(coll)) return at(['Ciência da operação', 'Confirmação da operação', 'Desconhecimento da operação', 'Operação não realizada']);
  if (/^(type|tipo)$/.test(baseKey)) {
    if (/type-titles|groupers|financial|plan-accounts|categor/.test(coll)) return at(['Receita', 'Despesa']);
    if (/stock-writeoff/.test(coll)) return at(['Avaria', 'Vencimento', 'Consumo interno', 'Ajuste de inventário']);
    if (/addressing/.test(coll)) return at(['Prateleira', 'Baia', 'Silo', 'Tanque']);
  }
  return null;
}

function enumLabel(v: unknown, baseKey = '', coll = ''): string {
  if (typeof v === 'number') return numericLabel(v, baseKey, coll) ?? `Opção ${v}`;
  const s = String(v);
  return ENUM_PT[s.toLowerCase()] ?? humanize(s);
}

function gen(id: number, key: string, c: Ctx): unknown {
  const n = node(id);
  switch (n[0]) {
    case 's':
      return genString(key, c);
    case 'n':
      return genNumber(key, c);
    case 'b':
      return genBoolean(key, c);
    case 'e': {
      const values = n[1] as unknown[];
      return values[Math.abs(c.i) % values.length];
    }
    case 'z':
    case 'x':
      return null;
    case 'm':
      return {};
    case 'a': {
      // elemento desconhecido/recursivo (ex.: árvore `children`): lista vazia, nunca [null]
      if (c.depth > 3 || node(n[1])[0] === 'x' || node(n[1])[0] === 'z') return [];
      const count = c.depth === 0 ? LIST_SIZE : c.depth === 1 ? 2 : 1;
      const out: unknown[] = [];
      for (let j = 0; j < count; j += 1) out.push(gen(n[1], key, { ...c, i: c.i * 3 + j, depth: c.depth + 1 }));
      return out;
    }
    case 'o': {
      if (c.depth > 4) return {};
      const props = n[1] as Record<string, number>;
      const obj: Record<string, unknown> = {};
      for (const [pk, pid] of Object.entries(props)) obj[pk] = gen(pid, pk, { ...c, depth: c.depth + 1, parent: key });
      // rótulos coerentes com o campo-base (ex.: class → class_label)
      for (const pk of Object.keys(obj)) {
        if (pk.endsWith('_label') && pk.slice(0, -6) in obj) {
          const base = obj[pk.slice(0, -6)];
          if (base !== null && typeof base !== 'object') obj[pk] = enumLabel(base, pk.slice(0, -6).toLowerCase(), c.coll);
        }
      }
      return obj;
    }
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// rotas e coleções
// ---------------------------------------------------------------------------
function buildIndex(file: SchemaFile) {
  schema = file;
  entries = Object.entries(file.routes).map(([k, root]) => {
    const space = k.indexOf(' ');
    const verb = k.slice(0, space);
    const pattern = k.slice(space + 1);
    const re = pattern
      .split(/(:p)/)
      .map((part) => (part === ':p' ? '[^/]+' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      .join('');
    return {
      verb,
      pattern,
      regex: new RegExp(`^${re}$`),
      statics: pattern.split('/').filter((s) => s && !s.includes(':p')).length,
      params: (pattern.match(/:p/g) ?? []).length,
      root,
    };
  });
  // mais estáticas e menos parâmetros primeiro (a rota específica vence a genérica)
  entries.sort((a, b) => a.params - b.params || b.statics - a.statics);
}

function findRoute(verb: string, path: string): RouteEntry | undefined {
  return entries.find((e) => e.verb === verb && e.regex.test(path));
}

const rootProps = (root: number) => (node(root)[0] === 'o' ? (node(root)[1] as Record<string, number>) : {});
const dataOf = (root: number): number | undefined => rootProps(root).data;
const isListRoot = (root: number) => {
  const d = dataOf(root);
  return d !== undefined && node(d)[0] === 'a';
};
const hasMeta = (root: number) => 'meta' in rootProps(root);

interface Entity {
  i: number;
  id: string;
  patch: Record<string, unknown>;
}
const store = new Map<string, Entity[]>();
let created = 0;

function entitiesOf(coll: string): Entity[] {
  let list = store.get(coll);
  if (!list) {
    list = Array.from({ length: LIST_SIZE }, (_, i) => ({ i, id: uuidFor(`${coll}:${i}`), patch: {} }));
    store.set(coll, list);
  }
  return list;
}

/** Coleção "dona" de um caminho concreto: tira o /:id final e sufixos auxiliares (options). */
function collectionOf(path: string): { coll: string; id: string | null } {
  const segs = path.split('/').filter(Boolean);
  const last = segs[segs.length - 1];
  if (last === 'options' || (segs[segs.length - 2] === 'options' && last === 'global')) {
    return { coll: '/' + segs.slice(0, last === 'global' ? -2 : -1).join('/'), id: null };
  }
  const looksLikeId = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s) || /^\d+$/.test(s);
  if (segs.length >= 2 && looksLikeId(last)) return { coll: '/' + segs.slice(0, -1).join('/'), id: last };
  return { coll: '/' + segs.join('/'), id: null };
}

const merge = (base: unknown, patch: Record<string, unknown>) =>
  base && typeof base === 'object' && !Array.isArray(base) ? { ...(base as object), ...patch } : base;

function genRow(root: number, coll: string, e: Entity): unknown {
  const d = dataOf(root);
  if (d === undefined) return null;
  const n = node(d);
  const itemId = n[0] === 'a' ? n[1] : d;
  const row = gen(itemId, '', { coll, noun: nounFor(coll), i: e.i, depth: 1 }) as Record<string, unknown> | null;
  if (row && typeof row === 'object') {
    if ('uuid' in row) row.uuid = e.id;
    else if ('id' in row && typeof row.id === 'string') row.id = e.id;
    return merge(row, e.patch);
  }
  return row;
}

function envelope(root: number, data: unknown, meta: unknown | undefined): unknown {
  const base = gen(root, '', { coll: '/', noun: '', i: 0, depth: 4 }) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...(base && typeof base === 'object' ? base : {}) };
  out.success = true;
  out.message = 'dev-mock';
  if ('errors' in out || true) out.errors = null;
  if ('statusCode' in out) out.statusCode = 200;
  if ('notifications' in out) out.notifications = [];
  out.data = data;
  if (meta !== undefined) out.meta = meta;
  else if ('meta' in out) out.meta = null;
  return out;
}

function paginate(rows: unknown[], params: Record<string, any>) {
  const perPage = Math.max(1, Number(params.per_page ?? params.limit ?? params.perPage) || 10);
  const page = Math.max(1, Number(params.page) || 1);
  const total = rows.length;
  const last = Math.max(1, Math.ceil(total / perPage));
  const slice = rows.slice((page - 1) * perPage, page * perPage);
  return {
    slice,
    meta: {
      current_page: page,
      last_page: last,
      per_page: perPage,
      total,
      count: slice.length,
      from: slice.length ? (page - 1) * perPage + 1 : null,
      to: slice.length ? (page - 1) * perPage + slice.length : null,
      links: { first: null, prev: null, next: null, last: null },
    },
  };
}

const SKIP_FILTER = new Set(['page', 'per_page', 'perPage', 'limit', 'search', 'sort', 'sort_by', 'order', 'order_by', 'direction', 'with', 'include', 'only_analytic']);

function filterRows(rows: any[], params: Record<string, any>): any[] {
  let out = rows;
  const term = typeof params.search === 'string' ? slug(params.search.trim()) : '';
  if (term) {
    out = out.filter((r) =>
      r && typeof r === 'object' && Object.values(r).some((v) => typeof v === 'string' && slug(v).includes(term))
    );
  }
  for (const [k, v] of Object.entries(params)) {
    if (SKIP_FILTER.has(k) || v === undefined || v === null || v === '' || typeof v === 'object') continue;
    out = out.filter((r) => !(r && typeof r === 'object' && k in r && typeof r[k] !== 'object' && r[k] !== null) || String(r[k]) === String(v));
  }
  return out;
}

function bodyToObject(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    const o: Record<string, unknown> = {};
    body.forEach((v, k) => {
      if (typeof v === 'string') o[k] = v;
    });
    return o;
  }
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return typeof body === 'object' ? { ...(body as Record<string, unknown>) } : {};
}

// ---------------------------------------------------------------------------
// entrada
// ---------------------------------------------------------------------------
export async function loadSynthetic(): Promise<boolean> {
  if (schema) return true;
  try {
    const mod = await import('./generated/schemas.json');
    buildIndex((mod as any).default ?? mod);
    return true;
  } catch {
    return false;
  }
}

/**
 * Escritas sem tipo de resposta no serviço (ex.: `api.V2.delete('/x/:id')` sem genérico): se a
 * coleção existe (há um GET de lista), aplica o efeito em memória e responde sucesso.
 */
function untypedWrite(verb: string, path: string, req: SyntheticRequest): SyntheticResponse | null {
  if (verb === 'get') return null;
  const { coll, id } = collectionOf(path);
  const listRoute = findRoute('get', coll);
  if (!listRoute || !isListRoot(listRoute.root)) return null;
  const list = entitiesOf(coll);
  const at = id ? list.findIndex((x) => x.id === id || String(x.i + 1) === id) : -1;
  if (verb === 'delete' && id) {
    if (at >= 0) list.splice(at, 1);
    return { status: 204, data: '' };
  }
  const payload = bodyToObject(req.body);
  if ((verb === 'put' || verb === 'patch') && id) {
    const e = at >= 0 ? list[at] : { i: 0, id, patch: {} };
    if (at < 0) list.push(e);
    e.patch = { ...e.patch, ...payload };
    return { status: 200, data: envelope(listRoute.root, genRow(listRoute.root, coll, e), undefined) };
  }
  if (verb === 'post' && !id) {
    created += 1;
    const e: Entity = { i: 1000 + created, id: uuidFor(`${coll}:new:${created}`), patch: payload };
    list.unshift(e);
    return { status: 201, data: envelope(listRoute.root, genRow(listRoute.root, coll, e), undefined) };
  }
  return null;
}

export function syntheticHandle(req: SyntheticRequest): SyntheticResponse | null {
  if (!schema) return null;
  const verb = req.method.toLowerCase();
  const path = '/' + req.path.replace(/^\/+/, '').replace(/\/+$/, '').replace(/^api\/v1\//, '');
  const route = findRoute(verb, path);
  if (!route) return untypedWrite(verb, path, req);
  const { coll, id } = collectionOf(path);
  const root = route.root;
  const listRoute = isListRoot(root);

  // ---- leitura ----
  if (verb === 'get') {
    if (listRoute) {
      const rows = entitiesOf(coll).map((e) => genRow(root, coll, e));
      const filtered = filterRows(rows as any[], req.params);
      if (hasMeta(root)) {
        const { slice, meta } = paginate(filtered, req.params);
        return { status: 200, data: envelope(root, slice, meta) };
      }
      return { status: 200, data: envelope(root, filtered, undefined) };
    }
    if (id) {
      const list = entitiesOf(coll);
      const e = list.find((x) => x.id === id || String(x.i + 1) === id) ?? { i: 0, id, patch: {} };
      return { status: 200, data: envelope(root, genRow(root, coll, e), undefined) };
    }
    const d = dataOf(root);
    const one = d === undefined ? null : gen(d, '', { coll: path, noun: nounFor(path), i: 0, depth: 1 });
    return { status: 200, data: envelope(root, one, undefined) };
  }

  // ---- escrita ----
  const payload = bodyToObject(req.body);
  if (verb === 'post' && !id && !listRoute) {
    // criar registro na coleção (ou ação genérica quando a coleção não existe)
    created += 1;
    const e: Entity = { i: 1000 + created, id: uuidFor(`${coll}:new:${created}`), patch: payload };
    entitiesOf(coll).unshift(e);
    return { status: 201, data: envelope(root, genRow(root, coll, e), undefined) };
  }
  if ((verb === 'put' || verb === 'patch') && id) {
    const list = entitiesOf(coll);
    let e = list.find((x) => x.id === id || String(x.i + 1) === id);
    if (!e) {
      e = { i: 0, id, patch: {} };
      list.push(e);
    }
    e.patch = { ...e.patch, ...payload };
    return { status: 200, data: envelope(root, genRow(root, coll, e), undefined) };
  }
  if (verb === 'delete' && id) {
    const list = entitiesOf(coll);
    const at = list.findIndex((x) => x.id === id || String(x.i + 1) === id);
    if (at >= 0) list.splice(at, 1);
    return { status: 204, data: '' };
  }

  // ação genérica (ex.: ativar/inativar, exportar): sucesso com o formato esperado
  const d = dataOf(root);
  const out = d === undefined ? null : gen(d, '', { coll: path, noun: nounFor(path), i: 0, depth: 1 });
  return { status: verb === 'delete' ? 204 : 200, data: verb === 'delete' ? '' : envelope(root, out, undefined) };
}
