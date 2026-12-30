// src/constants/languages/languagePtBr/languageIbsCbsDefaults.ts
// Alinhamento ERP, fatia 01-C (CONTRATO-01) — tela "Parâmetros IBS/CBS" da empresa (equivalente à OBFI5140 do ERP):
// perguntas de onde calcular, Operações de referência, par das notas antigas e par padrão, mais o histórico. Este
// arquivo é a FONTE do tipo `ModuleIbsCbsDefaults` (EN e ES seguem a mesma forma).

export const languageIbsCbsDefaults = {
  title: 'Parâmetros de cálculo IBS/CBS',
  subtitle:
    'Onde o IBS/CBS é calculado na sua empresa, as Operações de referência e o CST e a classe usados quando nenhuma regra se aplica.',
  singularLabel: 'Parâmetros IBS/CBS',
  readOnly: 'Você pode consultar os parâmetros, mas não alterá-los.',
  noAccess: {
    title: 'Sem acesso aos parâmetros de IBS/CBS',
    reason:
      'Você não tem permissão para consultar estes parâmetros. Peça acesso a quem administra a sua conta.',
  },
  tabs: {
    data: 'Parâmetros',
    history: 'Histórico',
  },
  loadError: 'Não foi possível carregar os parâmetros de IBS/CBS.',
  retry: 'Tentar de novo',
  notConfigured: {
    title: 'Parâmetros ainda não gravados',
    reason:
      'Esta empresa ainda não tem os parâmetros de IBS/CBS gravados. Confira as respostas, escolha o CST e a classe padrão e salve.',
  },
  choice: {
    yes: 'Sim',
    no: 'Não',
  },
  sections: {
    where: 'Onde calcular',
    operations: 'Operações de referência',
    legacy: 'Notas antigas (emitidas antes do IBS/CBS)',
    standard: 'Padrão (quando nenhuma regra se aplica)',
  },
  questions: {
    nfeOut: {
      label: 'Calcula IBS/CBS no pedido e na nota de saída?',
      hint: 'Em "Não", a nota de saída sai sem IBS/CBS.',
    },
    nfeIn: {
      label: 'Calcula IBS/CBS na nota fiscal de entrada?',
      hint: 'Nota de entrada com XML continua com os impostos do XML.',
    },
    nfeInOwn: {
      label: 'Considerar somente nota de entrada com emissão própria?',
      hint: 'Em "Sim", a nota digitada de fornecedor não calcula. Só vale quando a nota de entrada calcula.',
      disabledHint: 'Depende de "Calcula IBS/CBS na nota fiscal de entrada?" estar em "Sim".',
    },
    cte: {
      label: 'Calcula IBS/CBS no conhecimento de frete (CT-e)?',
      hint: 'Em "Não", o CT-e sai sem IBS/CBS, a menos que alguém digite.',
    },
    nfse: {
      label: 'Calcula IBS/CBS na nota de serviço (NFS-e)?',
      hint: 'Vale para a NFS-e recebida, na conferência de entrada.',
    },
    rpa: {
      label: 'Calcula IBS/CBS no RPA?',
      value: 'Não',
      locked: 'Ainda não disponível',
      hint: 'O Cerne ainda não tem RPA; por isso esta resposta fica em "Não" e não pode ser alterada.',
    },
    purchaseOrder: {
      label: 'Calcula IBS/CBS na ordem de compra?',
      hint: 'Decide se a ordem de compra mostra a previsão de IBS/CBS. Vale para todas as Operações da empresa.',
    },
  },
  fields: {
    outboundOperation: 'Operação de saída',
    outboundOperationHint:
      'Não é a operação padrão de venda. Em vendas com o imposto suspenso, a nota informa quanto seria o imposto sem a suspensão, calculado como se fosse esta Operação.',
    inboundOperation: 'Operação de entrada',
    inboundOperationHint: 'Ainda não usado pelo Cerne. Fica apenas registrado, como no ERP.',
    operationPlaceholder: 'Busque pelo código ou pelo nome',
    operationEmpty: 'Nenhuma Operação encontrada',
    operationLoadError: 'Não foi possível buscar as Operações. Abra a lista de novo para tentar.',
    legacyCst: 'CST CBS/IBS',
    legacyClassification: 'Classe tributária',
    legacyHint:
      'Usados em nota ligada a pedido ou a nota anterior à reforma, que não tem IBS/CBS. Sem este par, essa nota fica bloqueada.',
    cst: 'CST CBS/IBS',
    classification: 'Classe tributária',
    classificationHint: 'Só aparecem as classes que formam par vigente com o CST escolhido.',
    standardHint:
      'Último recurso: usado quando nenhuma regra da Operação, do CFOP, do produto ou da pessoa define o par.',
  },
  noPairs:
    'Ainda não há pares de CST e classe tributária vigentes na cópia da sua empresa. Eles vêm das Tabelas da reforma (CST x classe).',
  copyNotReady: 'As tabelas fiscais da empresa ainda estão sendo preparadas.',
  pairsLoadError: 'Não foi possível carregar os pares de CST e classe tributária da sua empresa.',
  issuers: {
    text: 'A condição de cada emissor (ex.: produtor rural não contribuinte) fica em Emissores.',
    open: 'Abrir Emissores',
  },
  lastUpdate: 'Atualizado em {date} por {name}',
  notSaved: 'Ainda não salvo',
  actions: {
    discard: 'Descartar',
    save: 'Salvar',
  },
  save: {
    title: 'Salvar os parâmetros de IBS/CBS',
    allOffWarning:
      'Todos os documentos estão em "Não": nenhum documento calculará IBS/CBS pelos parâmetros da empresa.',
    impactAnswer: '{question} {value}',
    impactOutboundOperation: 'Operação de saída: {value}',
    impactInboundOperation: 'Operação de entrada: {value}',
    impactLegacyPair: 'Notas antigas: CST {cst}; classe {classification}',
    impactStandardPair: 'Padrão: CST {cst}; classe {classification}',
    impactNone: 'nenhuma',
    impactScope: 'Vale para as notas novas da empresa. Nota já gravada não é recalculada.',
    successToast: 'Parâmetros de IBS/CBS salvos.',
  },
  errors: {
    cstRequired: 'Escolha o CST do IBS/CBS.',
    classificationRequired: 'Escolha a classe tributária.',
    legacyClassificationRequired: 'Escolha a classe tributária das notas antigas.',
    pairNotFound:
      'Este CST e esta classe tributária não formam um par vigente. Escolha outra classe.',
    rpaUnavailable: 'O RPA ainda não está disponível no Cerne e não pode ser ligado.',
    generic: 'Não foi possível salvar. Tente de novo.',
  },
  history: {
    fields: {
      calc_nfe_out: 'Calcula no pedido e na nota de saída',
      calc_nfe_in: 'Calcula na nota de entrada',
      calc_nfe_in_own: 'Nota de entrada de emissão própria (antigo)',
      calc_nfe_in_own_only: 'Somente nota de entrada com emissão própria',
      calc_cte: 'Calcula no CT-e',
      calc_nfse: 'Calcula na NFS-e',
      calc_purchase_order: 'Calcula na ordem de compra',
      cst: 'CST CBS/IBS padrão',
      classification: 'Classe tributária padrão',
      legacy_cst: 'CST CBS/IBS das notas antigas',
      legacy_classification: 'Classe tributária das notas antigas',
      outbound_operation: 'Operação de saída',
      inbound_operation: 'Operação de entrada',
    },
  },
};
