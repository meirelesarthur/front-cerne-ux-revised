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
      pageSubtitle: 'Lista fixa da plataforma: o que cada tipo faz e que produtos aceita. Só consulta.',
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
    },
    detail: {
      readOnlyNote: 'Tipo fixo da plataforma: não se cria, não se edita e não se exclui.',
      back: 'Voltar',
      sections: {
        rule: 'O que o tipo faz',
        ruleHint: 'Toda operação deste tipo segue esta regra.',
        links: 'Vínculos',
        linksHint: 'Só informativo: qual tipo desfaz, entrega ou é contrapartida de qual.',
        operations: 'Operações deste tipo',
        operationsHint: 'As operações cadastradas que usam este tipo.',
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
      pageSubtitle: 'A antiga natureza de operação: o nome na ordem de compra e nas notas. A regra vem do tipo.',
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
        fiscal: 'Dados fiscais',
        fiscalText:
          'Chegam com a reestruturação fiscal: CFOP do cenário, finalidade da NF-e, regras por UF e mensagens.',
      },
    },
  },
};
