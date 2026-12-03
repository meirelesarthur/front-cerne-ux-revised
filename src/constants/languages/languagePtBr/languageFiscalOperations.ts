// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — Operações e Tipos de operação (Cadastros ›
// Fiscais), PT-BR.

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

export const languageFiscalOperations: ModuleFiscalOperations = {
  options: {
    direction: { entrada: 'Entrada', saida: 'Saída' },
    itemKind: { produto: 'Produto', servico: 'Serviço', ambos: 'Produto e serviço' },
    purchaseUse: {
      consumo: 'Consumo',
      insumo: 'Insumo',
      revenda: 'Revenda',
      imobilizado: 'Imobilizado',
      servico: 'Serviço',
      frete: 'Frete',
      bonificacao: 'Bonificação',
    },
    productType: {
      insumo: 'Insumo',
      producao_propria: 'Produção própria',
      revenda: 'Mercadoria para revenda',
      uso_consumo: 'Uso e consumo',
      imobilizado: 'Imobilizado',
      servico: 'Serviço',
    },
    effects: { generatesFinancial: 'Financeiro', movesStock: 'Estoque' },
    noEffects: 'Nenhum',
    linkKind: {
      desfaz: 'Desfaz',
      desfeito_por: 'Desfeito por',
      entrega: 'Entrega de',
      entregue_por: 'Entregue por',
      contrapartida: 'Contrapartida de',
    },
    classification: { custeio: 'Custeio', investimento: 'Investimento' },
    yes: 'Sim',
    no: 'Não',
  },

  facts: {
    operationType: 'Tipo de operação',
    direction: 'Direção',
    itemKind: 'Produto ou serviço',
    purchaseUse: 'Uso da compra',
    generatesFinancial: 'Gera financeiro',
    movesStock: 'Movimenta estoque',
    productTypes: 'Tipos de produto aceitos',
  },

  operationType: {
    singularLabel: 'Tipo de operação',
    pluralLabel: 'Tipos de operação',
    list: {
      pageTitle: 'Tipos de operação',
      pageSubtitle: 'O que cada tipo de operação faz e que tipos de produto aceita.',
      emptyState: {
        titleEmpty: 'Nenhum tipo de operação',
        descriptionEmpty: 'A lista da plataforma não carregou. Tente de novo.',
        titleFiltered: 'Nenhum tipo de operação encontrado',
        descriptionFiltered: 'Mude a busca para ver outros tipos.',
      },
      table: {
        name: 'Nome',
        direction: 'Direção',
        itemKind: 'Produto ou serviço',
        purchaseUse: 'Uso da compra',
        effects: 'Gera',
        productTypes: 'Tipos de produto aceitos',
        operations: 'Operações',
      },
      export: {
        button: 'Exportar',
        hint: 'Baixa a lista para o contador: o que cada tipo faz, os produtos aceitos, os vínculos e as suas Operações.',
        fileName: 'tipos-de-operacao',
        error: 'Não foi possível gerar o arquivo. Tente de novo.',
        header: {
          name: 'Tipo de operação',
          description: 'Descrição',
          links: 'Vínculos',
          operations: 'Operações do cliente',
        },
      },
    },
    detail: {
      platformDefault: 'Padrão Cerne',
      platformDefaultHint: 'Tipo mantido pela plataforma: você consulta e usa nas suas Operações, mas não cria, não altera nem exclui.',
      back: 'Voltar',
      sections: {
        rule: 'O que o tipo faz',
        links: 'Vínculos',
        linksHint:
          'Qual tipo desfaz, entrega ou é contrapartida de qual. A devolução e a remessa só são oferecidas a partir de um documento cujo tipo permite.',
        operations: 'Operações deste tipo',
      },
      noLinks: 'Este tipo não tem vínculo com outro.',
      noOperations: 'Nenhuma operação usa este tipo.',
      inactive: '(inativa)',
    },
  },

  operation: {
    singularLabel: 'Operação',
    pluralLabel: 'Operações',
    list: {
      pageTitle: 'Operações',
      pageSubtitle: 'As operações usadas na ordem de compra e nas notas.',
      deletedToast: 'Operação excluída.',
      actions: { edit: 'Editar', delete: 'Excluir' },
      emptyState: {
        titleEmpty: 'Nenhuma operação cadastrada',
        descriptionEmpty: 'Crie a primeira operação a partir de um modelo.',
        titleFiltered: 'Nenhuma operação encontrada',
        descriptionFiltered: 'Mude a busca para ver outras operações.',
        cta: 'Nova operação',
      },
      table: {
        name: 'Nome',
        operationType: 'Tipo de operação',
        direction: 'Direção',
        purchaseUse: 'Uso da compra',
        financialCategory: 'Categoria padrão',
        status: 'Status',
        active: 'Ativa',
        inactive: 'Inativa',
      },
    },
    form: {
      title: { create: 'Nova operação', edit: 'Editar operação' },
      fields: {
        template: 'Modelo',
        name: 'Nome',
        description: 'Descrição',
        isEnabled: 'Status',
        financialCategory: 'Categoria financeira padrão',
        requiresPurchaseOrder: 'Exige ordem de compra na entrada',
      },
      placeholders: {
        template: 'Escolha o modelo',
        name: 'Ex.: Compra de defensivos',
        description: 'Quando usar esta operação',
        financialCategory: 'Sem categoria padrão',
      },
      validation: {
        templateRequired: 'Escolha o modelo.',
        nameRequired: 'Informe o nome.',
        nameMaxLength: 'Use até 60 caracteres.',
        descriptionMaxLength: 'Use até 120 caracteres.',
      },
      templateHint: 'A operação nasce de um modelo da plataforma: ele define o tipo e sugere o nome.',
      noTemplate: 'Sem modelo (cadastro anterior)',
      financialCategoryHint:
        'Opcional. Já vem no rateio da ordem de compra; Custeio ou Investimento vem da categoria.',
      requiresPurchaseOrderHint: 'A nota de entrada com esta operação só é aceita com uma ordem de compra.',
      duplicate: {
        message: 'Já existe a operação ativa "{name}" deste tipo. Confira se não é a mesma antes de salvar.',
        open: 'Abrir operação',
      },
      sections: {
        defaults: 'Padrões da compra',
        defaultsHint: 'Valem para as ordens de compra e as notas com esta operação.',
        summary: 'O que esta operação faz',
        summaryEmpty: 'Escolha o modelo para ver a regra do tipo.',
      },
    },
  },

  productFilter: {
    placeholder: 'Busque o produto',
    chooseOperation: 'Escolha a Operação para buscar o produto',
    empty: 'Nenhum produto aceito por esta Operação',
    hiddenOne: '"{products}" não aparece na busca: a Operação "{operation}" é do tipo "{type}", que aceita só {accepted}.',
    hiddenMany:
      '{count} produtos com "{search}" não aparecem na busca: a Operação "{operation}" é do tipo "{type}", que aceita só {accepted}.',
    hiddenNextStep: 'Para comprar esse produto, use na linha uma Operação que aceite o tipo dele.',
    notAccepted: '"{product}" não é aceito pela Operação "{operation}": o tipo "{type}" aceita só {accepted}.',
    notAcceptedNextStep: 'Troque o produto ou a Operação da linha.',
    openType: 'Ver tipo de operação',
  },
};
