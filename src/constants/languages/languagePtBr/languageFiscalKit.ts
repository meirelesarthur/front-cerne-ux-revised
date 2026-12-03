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
          'Como o produto entra na nota: insumo, produção própria, mercadoria para revenda, uso e consumo, imobilizado ou serviço.',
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
