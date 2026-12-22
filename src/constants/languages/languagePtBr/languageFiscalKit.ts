// Peças fiscais do kit (C-01 a C-16) e glossário canônico (ESP-07), PT-BR. Onda F1 da fila fiscal (02/12/2026).

import type { ModuleFiscalKit } from '@/@types/language/module-fiscal-kit';

export const languageFiscalKit: ModuleFiscalKit = {
  valueOrigin: {
    package: 'Padrão do pacote',
    operation: 'Da Operação',
    product: 'Do produto',
    exception: 'Da exceção',
    document: 'Do documento',
    changed: 'Alterado por você',
    service: 'Do Serviço',
    provider: 'Do fornecedor',
    category: 'Rateio padrão da categoria',
    adjusted: 'Ajustado',
    group: 'Do grupo',
    // 22/12/2026 (ajustes fiscais de 18 a 21/12): PIS/COFINS do emissor; CST da Operação de devolução.
    issuer: 'Do emissor',
    return_operation: 'Da Operação de devolução',
    withUf: '{origin} · {uf}',
    changedBy: '{name} em {date}',
  },
  codeSelect: {
    placeholder: 'Busque pelo código ou pela descrição',
    empty: 'Nenhum código vale para este caso',
    problems: {
      unknown: 'Escolha um código da lista.',
      not_in_force: 'Código fora de vigência desde {date}. Escolha outro.',
      direction: 'Este código não vale para a direção da Operação.',
      scope: 'Este código não vale para o destino da nota.',
      regime: 'Este código não vale para o regime do emissor.',
    },
  },
  impact: {
    title: 'Esta mudança afeta',
    standard: 'Afeta {drafts} e {records}; notas emitidas não mudam.',
    draftsOne: '1 nota em digitação',
    draftsMany: '{count} notas em digitação',
    recordsOne: '1 cadastro',
    recordsMany: '{count} cadastros',
    none: 'Sem documentos afetados',
    issuedUnchanged: 'Notas já emitidas não mudam.',
    notify: 'Serão avisados: {names}',
    open: 'Ver lista',
  },
  history: {
    ariaLabel: 'Histórico de alterações',
    empty: 'Nenhuma alteração registrada.',
    emptyValue: '(vazio)',
    effectiveFrom: 'Vale a partir de {date}',
    scheduled: 'Passa a valer em {date}',
  },
  confirm: {
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    summaryTitle: 'O que vai acontecer',
    acknowledge: 'Li o resumo e quero continuar.',
  },
  completeness: {
    ready: 'Pronto para nota',
    missingOne: 'Falta 1 informação',
    missingMany: 'Faltam {count} informações',
    missingList: 'Falta: {items}',
    blocking: 'Falta para emitir · {count}',
    recommended: 'Recomendado · {count}',
    recommendedOne: '1 item recomendado',
    recommendedMany: '{count} itens recomendados',
    recommendedList: 'Recomendado preencher: {items}',
  },
  record: {
    code: 'Código',
    status: 'Situação',
    origin: 'Origem',
    completeness: 'Completude',
    lastChange: 'Última alteração',
    tabErrorsOne: '1 erro',
    tabErrorsMany: '{count} erros',
    back: 'Voltar',
  },
  environment: {
    homologation: 'Homologação — notas sem validade fiscal',
    hint: 'As notas deste emissor são de teste e não valem perante a Receita. Para emitir de verdade, ative a produção no emissor.',
  },
  advanced: {
    show: 'Mostrar',
    hide: 'Recolher',
    changed: 'Com valores alterados',
    errors: 'Corrija os campos desta seção',
  },
  effectiveDate: {
    label: 'Vale a partir de',
    now: 'Agora',
    fromDate: 'A partir de uma data',
    date: 'Data',
    hint: 'A mudança vale para as notas emitidas a partir desta data. Notas já emitidas não mudam.',
    errors: {
      past: 'Escolha hoje ou uma data futura.',
      invalid: 'Informe a data.',
    },
  },
  changeLog: {
    reasonLabel: 'Motivo da alteração',
    reasonPlaceholder: 'Ex.: ajuste pedido pelo contador',
    errors: {
      reason: 'Informe o motivo da alteração.',
      none: 'Nenhum campo mudou.',
    },
  },
  apportionment: {
    title: 'Rateio',
    category: 'Categoria financeira',
    costCenter: 'Centro de custo',
    value: 'Valor',
    percent: '%',
    account: 'Conta contábil',
    noAccount: 'Sem conta contábil',
    classification: 'Custeio / Investimento',
    classifications: { custeio: 'Custeio', investimento: 'Investimento' },
    origin: 'Origem',
    centerHint: 'Os centros ligados à categoria aparecem primeiro.',
    linkedCenter: '(ligado à categoria)',
    addRow: 'Adicionar linha',
    removeRow: 'Remover linha',
    empty: 'Nenhuma linha de rateio.',
    total: 'Total: {value}',
    balance: { allocated: 'Rateado', remaining: 'Faltam', over: 'Passou', balanced: 'Fecha o total' },
    adjustedBy: '{name} em {date}',
    errors: {
      empty: 'Inclua ao menos uma linha de rateio.',
      category: 'Linha {row}: escolha a categoria financeira.',
      cost_center: 'Linha {row}: escolha o centro de custo.',
      amount: 'Linha {row}: informe o valor ou o percentual.',
      duplicate: 'Linha {row}: a mesma categoria e o mesmo centro já estão em outra linha.',
      percent_sum: 'O rateio soma {percent}% (diferença de {diff}%).',
      value_sum: 'O rateio soma {value} (diferença de {diff}).',
    },
  },
  intentSelect: {
    placeholder: 'Busque pelo nome ou pelo que você quer fazer',
    empty: 'Nada encontrado para esta busca',
    unavailable: 'Indisponível',
  },
  preValidation: {
    checking: 'Conferindo…',
    ready: 'Nada impede seguir.',
    blockingOne: '1 pendência impede seguir.',
    blockingMany: '{count} pendências impedem seguir.',
    warningsOne: '1 aviso, que não impede.',
    warningsMany: '{count} avisos, que não impedem.',
    blocking: 'Impede',
    warning: 'Aviso',
  },
  sidePanel: {
    close: 'Fechar painel',
  },
  conference: {
    columns: { item: 'Item da nota', invoice: 'Nota', order: 'Ordem', received: 'Recebido', balance: 'Saldo', check: 'Conferência' },
    quantityPrice: '{quantity} × {price}',
    noLine: 'Sem linha',
    states: {
      ok: 'Confere',
      priceBelow: 'Preço abaixo da ordem',
      noOrder: 'Sem ordem',
      noProduct: 'Escolha o produto',
      rejected: 'Recusado',
    },
    divergences: {
      quantity: 'Acima do saldo',
      price: 'Preço {diff}% acima',
      unmatched: 'Sem linha na ordem',
      noBalance: 'Linha sem saldo',
    },
    decisions: { accept: 'Aceitar', reject: 'Recusar o item', adjust: 'Pedir ajuste' },
    decisionLabel: 'Decisão sobre {item}',
    decide: 'Decida a divergência',
    acceptPriceHint: 'Aceitar lança o item com o preço da nota. A diferença para a ordem fica registrada.',
  },
  itemBalance: {
    columns: { item: 'Item', original: 'Pedido', moved: 'Recebido', balance: 'Saldo' },
    zero: 'Sem saldo',
  },
  glossary: {
    link: 'O que significa?',
    title: 'O que significa',
    searchPlaceholder: 'Buscar termo',
    empty: 'Nenhum termo encontrado.',
    close: 'Fechar',
    terms: [
      {
        term: 'Operação',
        definition:
          'O que o documento representa e o que ele faz; é a antiga natureza de operação e serve à nota, à solicitação, à cotação, a cada item da ordem, ao frete e ao RPA.',
      },
      {
        term: 'Tipo de operação',
        definition:
          'A regra por trás da Operação, numa lista fixa da plataforma: venda, devolução, remessa, entrega futura, compra para consumo, compra de insumos e outros.',
      },
      {
        term: 'Natureza da operação',
        definition: 'O termo legal que aparece no DANFE e no XML da nota; no cadastro, é a Operação.',
      },
      {
        term: 'Uso da compra',
        definition: 'Para que a compra serve: consumo, insumo, revenda, imobilizado, serviço, frete ou bonificação.',
      },
      {
        term: 'Tipo de serviço e Serviço',
        definition: 'Os trabalhos de campo da fazenda, que antes se chamavam Operações e Atividades.',
      },
      {
        term: 'Tipo de produto (fiscal)',
        definition:
          'Como o produto entra na nota: insumo, produção própria, uso e consumo, imobilizado ou serviço. Quem diz que é revenda é a Operação.',
      },
      {
        term: 'Classificação gerencial',
        definition: 'Se o gasto é custeio ou investimento; na tela, aparece como "Custeio / Investimento".',
      },
      {
        term: 'Categoria financeira',
        definition: 'De que é o gasto ou a receita; define a linha da DRE, a classificação gerencial e a conta contábil.',
      },
      {
        term: 'Centro de custo',
        definition: 'Onde o gasto ou a receita é alocado.',
      },
      {
        term: 'Conta contábil',
        definition:
          'A conta do plano de contas da empresa, copiado do catálogo padrão; nos rateios, vem da categoria financeira.',
      },
      {
        term: 'DRE',
        definition: 'O resultado oficial, mensal e anual, montado pela linha da DRE de cada categoria financeira.',
      },
      {
        term: 'Custo de Produção',
        definition: 'A análise de custo por atividade e por centro de custo, normal e acumulada.',
      },
    ],
  },
};
