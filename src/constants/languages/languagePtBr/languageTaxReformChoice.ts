// src/constants/languages/languagePtBr/languageTaxReformChoice.ts
// -----------------------------------------------------------------------------
// Fatia 05-H (CONTRATO-05, 3.6 e 5.4 a 5.6) — textos da tela "Regras de escolha" (OBFI5110) em pt-BR, FONTE do tipo
// `ModuleTaxReformChoice` (EN e ES seguem a mesma forma; há teste de paridade). Os textos comuns ficam em
// `languageTaxReform.common`. Blocos como no print do ERP (imagem 12): CFOP / Operação, Grupos de Classificação Fiscal
// Produto, Classificação do Destinatário e NCM; mais o bloco só de leitura das Operações com regra própria.
// -----------------------------------------------------------------------------
export const languageTaxReformChoice = {
  title: 'Regras de escolha',
  subtitle:
    'Como o par CST x classe é escolhido: por CFOP, grupo fiscal, destinatário e NCM (OBFI5110).',
  tableName: 'Regras de escolha',
  openRules: 'Abrir CST x classe',
  picker: {
    title: 'Par CST x classe',
    cst: 'CST',
    classification: 'Classe',
    cstPlaceholder: 'Escolha o CST',
    classificationPlaceholder: 'Escolha a classe',
    noClasses: 'Nenhuma classe está ligada a este CST.',
    loadError: 'Não foi possível carregar os CST e as classes.',
  },
  empty: {
    title: 'Escolha o par para ver as regras',
    reason:
      'A regra de escolha diz quando o par CST x classe vale: por CFOP, grupo fiscal do produto, destinatário e NCM. Escolha o CST e a classe acima, ou abra esta tela pelo botão "Regras de escolha" da tela CST x classe.',
  },
  pair: { heading: '{cst} / {classification}' },
  order:
    'Ordem de escolha: Operação, CFOP, NCM, grupo e destinatário sozinhos; depois as combinações. Se o par tem lista, só vale quando todas combinam. Empate: as duas regras são descartadas, a escolha segue para o próximo nível e termina no par padrão da empresa, com aviso na nota.',
  blocks: {
    cfop: {
      title: 'Parâmetros CST × classe (CFOP / Operação)',
      note: 'Cada linha vale para um CFOP ou para uma Operação, como no ERP.',
      tableName: 'Parâmetros CST × classe (CFOP / Operação)',
      fields: { cfop: 'CFOP', operation: 'Operação' },
      hint: 'Quatro dígitos, como 5101. A linha tem o CFOP ou a Operação: informe um dos dois.',
      operationHint:
        'Operação ativa da empresa (entrada ou saída). A linha tem o CFOP ou a Operação: informe um dos dois.',
      atLeastOne: 'Informe um dos dois: o CFOP ou a Operação.',
      /** "Todas" do filtro de Operação (o "Todos" do NCM não serve: Operação é feminino). */
      operationFilterAll: 'Todas as Operações',
      mode: { label: 'Informar', cfop: 'Por CFOP', operation: 'Por Operação' },
      standardNoOperation: 'O padrão da GB não tem Operação: ela só existe nas linhas da empresa.',
    },
    operations: {
      title: 'Operações com regra própria',
      note: 'Só leitura. A regra da própria Operação vence a regra geral por CFOP. Para alterá-la, abra a Operação.',
      columns: { operation: 'Operação', cfop: 'CFOP', status: 'Situação' },
      anyCfop: 'Qualquer CFOP',
      active: 'Ativa',
      inactive: 'Inativa',
      empty: 'Nenhuma Operação tem regra própria para este par.',
      loadError: 'Não foi possível carregar as Operações com regra própria.',
      retry: 'Tentar de novo',
    },
    groups: {
      title: 'Grupos de classificação fiscal do produto',
      note: 'O grupo é escolhido em cada produto.',
      tableName: 'Regra por grupo fiscal',
      fields: { group: 'Id', description: 'Descrição' },
      select: 'Escolha o grupo',
    },
    recipients: {
      title: 'Classificação do destinatário',
      note: 'A pessoa avaliada depende da Origem da tributação da Operação: L (Loja) avalia a outra parte do documento; E (Emitente) avalia a própria empresa.',
      tableName: 'Regra por destinatário',
      fields: { recipient: 'Id', description: 'Descrição' },
      select: 'Escolha a classificação',
    },
    ncm: {
      title: 'NCM',
      note: 'Linha Ativa com condição só vale com o grupo escolhido no produto. Linha em Editando nunca vale: aguarda a resposta de um especialista.',
      tableName: 'Regra por NCM',
      fields: {
        ncm: 'NCM',
        description: 'Descrição',
        requires_group: 'Exige grupo?',
        condition_text: 'Condição',
        source_reference: 'Fonte',
        review_note: 'Motivo do rascunho',
      },
      hints: {
        ncm: 'Oito dígitos, sem pontos.',
        condition:
          'Quando em branco na sua cópia, vale o texto do padrão da GB. Ao escrever, a empresa passa a ter o seu.',
      },
      filters: {
        ncm: 'NCM (início)',
        requiresGroup: 'Exige grupo?',
        all: 'Todos',
        yes: 'Sim',
        no: 'Não',
      },
      inherited: 'Texto do padrão da GB',
    },
  },
  reach: {
    title: 'Alcance desta regra por CFOP',
    needCfop: 'Digite o CFOP de quatro dígitos para ver quantas Operações a regra alcança.',
    loading: 'Calculando o alcance',
    error: 'Não foi possível calcular o alcance agora. Você ainda pode gravar.',
    reached: 'Operações que a regra alcança: {count}',
    ownRule: 'Operações com regra própria, que ficam de fora: {count}',
    none: 'Nenhuma Operação desta empresa usa este CFOP.',
    moreItems: 'e mais {count}',
    commonSale:
      'O CFOP {cfop} é de venda comum: esta regra vem antes do NCM e do grupo fiscal do produto. Confira se é isso que você quer.',
    pairHasLists:
      'Este par também tem lista de {lists}: o CFOP sozinho não basta, a regra só vale quando tudo combina.',
    lists: { ncm: 'NCM', group: 'grupo', recipient: 'destinatário' },
  },
  tie: {
    title: 'Empate com outra regra ativa',
    reason: 'Ativa, esta linha empata no mesmo nível com:',
    rule: 'par {cst} / {classification}',
    outcome:
      'As duas são descartadas, a escolha segue para o próximo nível e termina no par padrão da empresa. A nota mostra o aviso.',
  },
};
