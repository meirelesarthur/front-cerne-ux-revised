// src/config/v2/menuLayout.ts
// Arranjo do menu por processo: QUAL item aparece em QUAL módulo e grupo.
//
// As telas (id, rótulo, endereço, ícone e flags de protótipo) continuam declaradas no catálogo de
// `navigationTree.ts`. Este arquivo só diz onde cada uma aparece. Mover uma tela de lugar é mover o id
// dela aqui; endereço, permissão (por id) e favorito (por endereço) não mudam.
//
// Regras do arranjo:
// - no máximo 3 níveis: módulo → grupo → tela (nenhum item tem filhos); linha-título (`sections`) separa telas
//   dentro do grupo e não conta como nível;
// - todo id do catálogo está num grupo daqui ou em `MENU_DROPPED_IDS` (`menuLayout.test.ts` cobra);
// - id que só existe com uma flag ligada ou desligada pode ficar listado: o que não existir é ignorado.
//
// 29/12/2026: nomes e posições seguem o front oficial (`menuLayout.ts` de lá, decisões do dono de 23/12). Cadastro usado
// por mais de um módulo fica em Cadastros. Só `cfg-idv` (Identidade visual) existe aqui e ainda não lá.

import type { IconName } from '@/components/ui/Icon';

export interface MenuLayoutGroup {
  id: string;
  label: string;
  icon: IconName;
  /** Página própria do grupo. Sem ela, vale a central genérica `/central/<id>`. */
  hubPath?: string;
  items: string[];
  /**
   * Telas do mesmo grupo que vêm depois de uma linha-título (ex.: "Parametrizações" dentro de Compras).
   * Não é nível novo: as telas contam como telas do grupo. No menu, a linha-título recolhe e expande a seção (decisão
   * do dono de 23/12, que revoga a de 09/12): começa fechada, fica aberta com a tela atual dentro dela e o navegador
   * lembra a escolha (`SecondaryNav`).
   */
  sections?: MenuLayoutSection[];
}

export interface MenuLayoutSection {
  id: string;
  label: string;
  items: string[];
}

export interface MenuLayoutModule {
  id: string;
  label: string;
  emoji: string;
  icon: IconName;
  groups: MenuLayoutGroup[];
}

/** Módulos que seguem como estão no catálogo, antes dos módulos por processo. */
export const MENU_LEADING_MODULE_IDS = ['painel', 'favoritos', 'dashboards'];

/** Módulos que seguem como estão no catálogo, depois dos módulos por processo. */
export const MENU_TRAILING_MODULE_IDS = ['relatorios'];

export const menuLayout: MenuLayoutModule[] = [
  {
    id: 'cadastros',
    label: 'Cadastros',
    emoji: '🗂️',
    icon: 'layers',
    groups: [
      {
        id: 'cad-estrutura',
        label: 'Estrutura',
        icon: 'layers',
        items: ['cad-est-faz', 'cad-est-cc', 'cad-est-saf', 'cad-agr-cul', 'cad-agr-cic', 'cad-est-arm', 'cad-est-end', 'cfg-mrc'],
      },
      {
        id: 'cad-produtos',
        label: 'Produtos',
        icon: 'package',
        items: ['cad-est-pro-lista', 'cad-est-pro-gru', 'cad-est-pro-cat', 'cad-est-pro-cla', 'cad-est-med', 'cad-est-emb'],
      },
      {
        id: 'cad-pessoas',
        label: 'Pessoas',
        icon: 'users',
        items: ['cad-pes-uni', 'cad-pes-cli', 'cad-for-lis', 'cad-pes-fun', 'adm-gp-fun', 'adm-gp-equ', 'cad-pes-prp', 'cad-pes-contr'],
      },
      {
        id: 'cad-gerais',
        label: 'Gerais',
        icon: 'filter-advanced',
        // `cad-agr-ope` e `cad-agr-ati` só existem sem o protótipo da ordem de compra.
        items: ['cad-ger-cid', 'cad-ger-est', 'cad-agr-tpserv', 'cad-agr-serv', 'cad-agr-ope', 'cad-agr-ati'],
      },
      {
        id: 'cad-fiscais',
        label: 'Fiscais',
        icon: 'receipt',
        // Sem o protótipo fiscal entram `cad-fis-nat` e `cad-fis-inf` no lugar dos equivalentes.
        items: ['cad-fis-ope', 'cad-fis-nat', 'cad-fis-tpo', 'cad-fis-ori', 'cad-fis-reg', 'cad-fis-msg', 'cad-fis-inf'],
      },
      // Os cadastros do financeiro ficam no módulo Cadastros (decisão do dono, 23/12). O id do grupo não mudou.
      {
        id: 'fin-cadastros',
        label: 'Financeiros',
        icon: 'layers',
        items: [
          'cad-fin-bco',
          'cad-fin-cat',
          'cad-fis-pla',
          'cad-fin-agr',
          'cad-fin-acg',
          'cad-fin-cty',
          'cad-fin-tt',
          'cad-fin-bnk',
          'cad-fin-mba',
          'cad-fin-cnd',
        ],
      },
    ],
  },
  {
    id: 'comercial',
    label: 'Comercial',
    emoji: '🛒',
    icon: 'cart',
    groups: [
      {
        id: 'adm-suprimentos',
        label: 'Compras',
        icon: 'cart',
        items: ['adm-sup-sol', 'adm-sup-cota', 'adm-sup-oc'],
        // Decisão do dono (09/12/2026): as parametrizações ficam DENTRO de Compras, depois de uma linha-título.
        sections: [
          {
            id: 'com-compras-param',
            label: 'Parametrizações',
            // `adm-sup-sla` e `cad-pes-aut` só existem sem o protótipo da ordem de compra.
            items: ['adm-sup-flx', 'adm-sup-fxc', 'adm-sup-apr', 'adm-sup-alc', 'adm-sup-sla', 'cad-pes-aut'],
          },
        ],
      },
      {
        id: 'ope-vendas',
        label: 'Vendas',
        icon: 'shopping-bag',
        items: ['ope-ven-orc', 'ope-ven-ped', 'ope-ven-ven', 'ope-ven-par'],
      },
      {
        id: 'adm-estoque',
        label: 'Estoque',
        icon: 'warehouse',
        items: [
          'adm-est-sal',
          'cad-est-sal-ini',
          'adm-est-entrada',
          'adm-est-ent',
          'adm-est-req',
          'adm-est-bai',
          'adm-est-cor',
          'adm-est-trm',
          'adm-est-trf',
        ],
      },
      {
        id: 'com-fabrica',
        label: 'Fábrica de ração',
        icon: 'factory',
        items: ['adm-est-fab-for', 'adm-est-fab-bat'],
      },
    ],
  },
  {
    id: 'agricultura',
    label: 'Agricultura',
    emoji: '🌾',
    icon: 'grain',
    groups: [
      {
        id: 'agr-campo',
        label: 'Campo',
        icon: 'grain',
        items: ['ope-agr-pla', 'ope-agr-apo', 'ope-agr-mar', 'ope-agr-col', 'ope-plu'],
      },
      {
        id: 'agr-expedicao',
        label: 'Expedição',
        icon: 'truck',
        items: ['ope-agr-pes', 'ope-agr-rom', 'ope-agr-con', 'ope-agr-des'],
      },
      {
        id: 'agr-carregamento',
        label: 'Carregamento',
        icon: 'truck',
        items: ['ope-agr-car-car', 'ope-agr-car-fec', 'ope-agr-car-cbi', 'ope-agr-car-cbe', 'cad-ger-svc', 'cad-ger-rev'],
      },
      {
        id: 'agr-rastreabilidade',
        label: 'Rastreabilidade',
        icon: 'route',
        items: ['ope-agr-ras-pro', 'ope-agr-ras-cfg', 'ope-agr-ras-site'],
      },
    ],
  },
  {
    id: 'pecuaria',
    label: 'Pecuária',
    emoji: '🐂',
    icon: 'cattle',
    groups: [
      {
        id: 'pec-rebanho',
        label: 'Rebanho',
        icon: 'cattle',
        items: ['ope-pec-ges', 'cad-pec-reb', 'cad-pec-lot', 'ope-pec-man-loc', 'ope-pec-inv', 'ope-pec-apa', 'ope-pec-pla'],
      },
      {
        id: 'pec-movimentacoes',
        label: 'Movimentações',
        icon: 'repeat',
        items: ['ope-pec-nas', 'ope-pec-com', 'ope-pec-ven', 'ope-pec-mor', 'ope-pec-per', 'ope-pec-pro'],
      },
      {
        id: 'pec-transferencias',
        label: 'Transferências',
        icon: 'arrow-left-right',
        items: [
          'ope-pec-tra-abc',
          'ope-pec-tra-evo',
          'ope-pec-tra-anl',
          'ope-pec-tra-lf',
          'ope-pec-tra-ag',
          'ope-pec-tra-af',
          'ope-pec-tra-lma',
        ],
      },
      {
        id: 'pec-manejo',
        label: 'Manejo',
        icon: 'settings-sliders',
        items: [
          'ope-pec-man-pes',
          'ope-pec-man-san',
          'ope-pec-man-nut',
          'ope-pec-man-pas',
          'ope-pec-man-des',
          'cad-pec-lmo',
          'cad-pec-lar',
        ],
      },
      {
        id: 'pec-reproducao',
        label: 'Reprodução',
        icon: 'heart',
        items: ['ope-pec-rep-bs', 'ope-pec-rep-bss', 'ope-pec-rep-lb', 'ope-pec-rep-pse', 'ope-pec-rep-bm', 'ope-pec-rep-adv'],
      },
      {
        id: 'pec-confinamento',
        label: 'Confinamento',
        icon: 'warehouse',
        items: [
          'ope-pec-die-die',
          'ope-pec-die-bat',
          'ope-pec-die-pat',
          'ope-pec-die-set',
          'ope-pec-die-cur',
          'ope-pec-mapa',
          'ope-pec-die-fas',
          'cad-pec-coc',
          'cad-pec-beb',
        ],
      },
      {
        id: 'pec-cadastros',
        label: 'Cadastros',
        icon: 'layers',
        items: [
          'cad-pec-esp',
          'cad-pec-rac',
          'cad-pec-cat',
          'cad-pec-vac',
          'cad-pec-cmp',
          'cad-pec-est',
          'cad-pec-dtc',
          'cad-pec-dia',
          'cad-pec-esc',
          'cad-pec-obn',
          'cad-pec-tid',
          'cfg-tst',
          'cad-pec-par',
          'cad-pec-for',
          'cad-pec-mod',
          // Fica no menu por decisão do dono (23/12).
          'cad-pec-pan',
        ],
      },
    ],
  },
  {
    id: 'financeiro',
    label: 'Financeiro',
    emoji: '💰',
    icon: 'wallet',
    groups: [
      {
        id: 'fin-movimento',
        label: 'Movimento',
        icon: 'wallet',
        items: ['fin-pag', 'fin-rec', 'fin-cai', 'fin-flu', 'fin-con', 'fin-imp'],
      },
      { id: 'fin-conciliacao', label: 'Conciliação', icon: 'git-merge', items: ['fin-cnc-ofx', 'fin-cnc-mes'] },
      {
        id: 'fin-planejamento',
        label: 'Planejamento',
        icon: 'calendar-clock',
        items: ['fin-pre', 'fin-cng', 'cad-fin-sal'],
      },
    ],
  },
  {
    id: 'fiscal',
    label: 'Fiscal',
    emoji: '📄',
    icon: 'receipt',
    groups: [
      {
        id: 'fis-documentos',
        label: 'Documentos',
        icon: 'document',
        items: ['fis-nfe-emi', 'fis-cte-lis', 'fis-mdf-lis', 'fis-nfe-dfe', 'fis-cte-man', 'fis-nfe-xml'],
      },
      { id: 'fis-obrigacoes', label: 'Obrigações', icon: 'scale', items: ['fis-lcd', 'fis-par'] },
      {
        id: 'fis-configuracao',
        label: 'Configuração',
        icon: 'settings-sliders',
        items: ['cad-fis-emi', 'cad-fis-sin', 'cad-fis-ibscbs', 'cad-fis-cnt', 'cfg-ibp', 'cfg-imp'],
      },
      // Ajustes fiscais 18-21/12/2026 (só com o protótipo fiscal): as OITO tabelas da reforma (OBFI5050 a OBFI5130) num
      // grupo próprio, na ordem do ERP. O menu não tem
      // 4º nível: o grupo dá a central `/central/fis-reforma` com os cartões das oito (como "Parametrizações" virou
      // grupo). O item `cad-ref` do catálogo virou este grupo (`MENU_DROPPED_IDS`).
      {
        id: 'fis-reforma',
        label: 'Tabelas da reforma',
        icon: 'book',
        items: ['cad-ref-gru', 'cad-ref-ali', 'cad-ref-cst', 'cad-ref-cla', 'cad-ref-par', 'cad-ref-esc', 'cad-ref-des', 'cad-ref-cre'],
      },
    ],
  },
  {
    id: 'administrativo',
    label: 'Administrativo',
    emoji: '🏢',
    icon: 'building',
    groups: [
      {
        id: 'adm-pessoal',
        label: 'Pessoal',
        icon: 'user-check',
        items: ['adm-gp-fal', 'adm-gp-adi', 'adm-gp-reg', 'adm-gp-apu', 'adm-gp-fxe', 'adm-gp-eve'],
      },
      { id: 'adm-frota', label: 'Frota', icon: 'truck', items: ['fro-man', 'fro-pre', 'fro-rev', 'fro-aba', 'fro-tra'] },
      {
        id: 'adm-patrimonio',
        label: 'Patrimônio',
        icon: 'package',
        items: ['cad-ben-inv', 'cad-ben-fam', 'cad-ben-dep', 'cad-ben-dep-ani', 'cad-ben-pre'],
      },
      { id: 'adm-documentos', label: 'Documentos', icon: 'documents', items: ['adm-gd-doc', 'adm-gd-tip'] },
    ],
  },
  {
    id: 'configuracoes',
    label: 'Configurações',
    emoji: '🔧',
    icon: 'settings',
    groups: [
      {
        id: 'cfg-empresa',
        label: 'Empresa e acesso',
        icon: 'building',
        items: ['cad-pes-usr', 'cad-pes-per', 'cfg-per', 'cfg-par', 'cfg-cnf', 'cfg-idv', 'cfg-pln'],
      },
      {
        id: 'cfg-integracoes',
        label: 'Integrações',
        icon: 'network',
        items: ['int-dom-soft', 'int-csv', 'int-compartilhamento', 'fin-mp', 'cfg-app'],
      },
      {
        id: 'cfg-exportacao',
        label: 'Exportação Domínio',
        icon: 'upload',
        items: ['int-exp-bco', 'int-exp-fol', 'int-exp-cp', 'int-exp-nfse'],
      },
      {
        id: 'cfg-auditoria',
        label: 'Auditoria',
        icon: 'clock',
        items: ['adm-sis-log', 'adm-sis-his', 'adm-atv-rec', 'cad-est-sis'],
      },
      {
        id: 'cfg-plataforma',
        label: 'Plataforma',
        icon: 'blocks',
        items: ['cad-pes-afi', 'cfg-hlp', 'cfg-trm', 'cfg-cpc'],
      },
    ],
  },
];

/**
 * Ícone da tela dentro do menu por processo, quando o do catálogo repetiria o de outra tela do mesmo grupo.
 * A central do grupo mostra as telas lado a lado: cada cartão precisa de um ícone só dele (`menuLayout.test.ts` cobra).
 */
export const MENU_ICON_OVERRIDES: Record<string, IconName> = {
  // Pecuária › Cadastros
  'cfg-tst': 'crown',
  // Agricultura › Carregamento
  'ope-agr-car-cbi': 'arrow-down-circle',
  'ope-agr-car-cbe': 'arrow-up-circle',
  // Pecuária › Rebanho
  'cad-pec-reb': 'fence',
  // Pecuária › Transferências
  'ope-pec-tra-abc': 'chart-column',
  'ope-pec-tra-lf': 'truck',
  'ope-pec-tra-af': 'arrow-left-right',
  'ope-pec-tra-lma': 'move',
  // Pecuária › Reprodução
  'ope-pec-rep-adv': 'settings-sliders',
  // Pecuária › Confinamento
  'ope-pec-die-set': 'grid',
  'ope-pec-die-cur': 'fence',
  // Pecuária › Cadastros
  'cad-pec-obn': 'message',
  'cad-pec-tid': 'hash',
  'cad-pec-dtc': 'document-search',
  'cad-pec-dia': 'check-circle',
  'cad-pec-pan': 'settings-sliders',
  // Cadastros › Pessoas
  'adm-gp-equ': 'user-check',
  // Cadastros › Financeiros
  'cad-fin-bnk': 'building',
  'cad-fin-cty': 'layers',
  'cad-fin-agr': 'folder',
  'cad-fin-acg': 'calculator',
  // Fiscal › Documentos
  'fis-mdf-lis': 'manifest',
  // Configurações › Empresa e acesso
  'cfg-cnf': 'settings-sliders',
  // Configurações › Auditoria
  'adm-atv-rec': 'activity',
};

/**
 * Ids do catálogo que não aparecem no menu, com o motivo. A tela continua existindo no endereço dela.
 * Item que virou grupo: o nome dele agora é o rótulo do grupo e os filhos são as telas do grupo.
 */
export const MENU_DROPPED_IDS: Record<string, string> = {
  'cad-est-rat': 'Redireciona para Categorias Financeiras, que já está no menu.',
  'cad-fis-nfse': 'Redireciona para os documentos recebidos, que já estão no menu.',
  'adm-est-dfe2': 'Segunda entrada da mesma tela (/fiscal/dfes).',
  'fis-cte-nov': 'Repete o botão Novo da lista de CT-e.',
  'fis-mdf-nov': 'Repete o botão Novo da lista de MDF-e.',
  'adm-est-dfe': 'Virou o tipo Com nota de Entrada de estoque.',
  'adm-est-eis': 'Virou o tipo Sem nota de Entrada de estoque.',
  'adm-est-dev': 'Virou o tipo Devolução interna de Entrada de estoque.',
  'cad-fin-idx': 'Nenhum outro cadastro usa (decisão do dono 23/12); endereço continua.',
  'cad-ger-par': 'Saiu do menu no front oficial: redireciona para Emissores.',
  'ope-os-min': 'Ordens de Serviço saíram do menu (decisão do dono 23/12).',
  'ope-os-lis': 'Ordens de Serviço saíram do menu (decisão do dono 23/12).',
  'ope-os-mon': 'Ordens de Serviço saíram do menu (decisão do dono 23/12).',
  'ope-os-ava': 'Ordens de Serviço saíram do menu (decisão do dono 23/12).',
  'cfg-contratar': 'Repete o botão da tela Planos.',
  'ope-central': 'Saiu do menu por decisão do dono (14/12/2026): Apontamentos e Ordens de compra já têm entrada própria.',
  'adm-sup-par': 'Virou a linha-título Parametrizações dentro de Compras.',
  'adm-est-fab': 'Virou o grupo Fábrica de ração.',
  'ope-agr-car': 'Virou o grupo Carregamento.',
  'ope-agr-ras': 'Virou o grupo Rastreabilidade.',
  'ope-pec-tra': 'Virou o grupo Transferências.',
  'ope-pec-mov': 'Virou o grupo Movimentações.',
  'ope-pec-man': 'Virou o grupo Manejo.',
  'ope-pec-rep': 'Virou o grupo Reprodução.',
  'ope-pec-conf': 'Virou o grupo Confinamento.',
  'cad-ref': 'Virou o grupo Tabelas da reforma (Fiscal).',
};
