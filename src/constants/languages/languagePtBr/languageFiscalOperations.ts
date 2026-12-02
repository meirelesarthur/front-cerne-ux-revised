// PROTÓTIPO (01/12/2026, não portar) — Operações e Tipos de operação (Cadastros › Fiscais), PT-BR.

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

export const languageFiscalOperations: ModuleFiscalOperations = {
  options: {
    direction: { entrada: 'Entrada', saida: 'Saída' },
    itemKind: { produto: 'Produto', servico: 'Serviço', ambos: 'Produto e serviço' },
    purpose: {
      consumo: 'Consumo',
      insumo: 'Insumo',
      imobilizado: 'Imobilizado',
      bonificacao: 'Bonificação',
      frete: 'Frete',
      venda: 'Venda',
      outros: 'Outros',
    },
    effects: {
      generatesFinancial: 'Financeiro',
      movesStock: 'Estoque',
      generatesFiscal: 'Fiscal',
      generatesAccounting: 'Contábil',
    },
  },

  operationType: {
    singularLabel: 'Tipo de operação',
    pluralLabel: 'Tipos de operação',
    list: {
      pageTitle: 'Tipos de operação',
      pageSubtitle: 'Onde mora a regra: direção, produto ou serviço e o que cada operação gera.',
      deletedToast: 'Tipo de operação excluído.',
      actions: { edit: 'Editar', delete: 'Excluir' },
      emptyState: {
        titleEmpty: 'Nenhum tipo de operação cadastrado',
        descriptionEmpty: 'Cadastre o primeiro tipo para criar as operações.',
        titleFiltered: 'Nenhum tipo de operação encontrado',
        descriptionFiltered: 'Mude a busca para ver outros tipos.',
        cta: 'Novo tipo de operação',
      },
      table: {
        name: 'Nome',
        direction: 'Direção',
        itemKind: 'Produto ou serviço',
        purpose: 'Finalidade',
        effects: 'Gera',
        status: 'Status',
        active: 'Ativo',
        inactive: 'Inativo',
        noEffects: 'Nada',
      },
    },
    form: {
      title: { create: 'Novo tipo de operação', edit: 'Editar tipo de operação' },
      sections: {
        general: 'Regra do tipo',
        generalHint: 'Toda operação deste tipo segue esta direção, este item e esta finalidade.',
        effects: 'O que gera',
        effectsHint: 'Ao lançar uma ordem ou nota com uma operação deste tipo.',
      },
      fields: {
        name: 'Nome',
        description: 'Descrição',
        direction: 'Direção',
        itemKind: 'Produto ou serviço',
        purpose: 'Finalidade',
        isEnabled: 'Status',
      },
      placeholders: { name: 'Ex.: Compra de insumos', description: 'Para que serve este tipo' },
      validation: {
        nameRequired: 'Informe o nome.',
        nameMaxLength: 'Use até 60 caracteres.',
        descriptionMaxLength: 'Use até 120 caracteres.',
      },
      effects: {
        generatesFinancial: 'Gera financeiro',
        generatesFinancialHint: 'Cria a conta a pagar ou a receber. Bonificação normalmente não gera.',
        movesStock: 'Movimenta estoque',
        movesStockHint: 'Dá entrada ou saída do item no estoque. Consumo e imobilizado normalmente não movimentam.',
        generatesFiscal: 'Gera fiscal',
        generatesFiscalHint: 'Entra na escrituração fiscal da nota.',
        generatesAccounting: 'Gera contábil',
        generatesAccountingHint: 'Gera o lançamento contábil.',
      },
    },
    inUseError: 'Este tipo está em uso por operações. Troque o tipo delas antes de excluir.',
  },

  operation: {
    singularLabel: 'Operação',
    pluralLabel: 'Operações',
    list: {
      pageTitle: 'Operações',
      pageSubtitle:
        'O nome que aparece na ordem de compra e nas notas. A regra vem do tipo de operação.',
      deletedToast: 'Operação excluída.',
      actions: { edit: 'Editar', delete: 'Excluir' },
      emptyState: {
        titleEmpty: 'Nenhuma operação cadastrada',
        descriptionEmpty: 'Cadastre a primeira operação para usar na ordem de compra.',
        titleFiltered: 'Nenhuma operação encontrada',
        descriptionFiltered: 'Mude a busca para ver outras operações.',
        cta: 'Nova operação',
      },
      table: {
        name: 'Nome',
        operationType: 'Tipo de operação',
        direction: 'Direção',
        itemKind: 'Produto ou serviço',
        status: 'Status',
        active: 'Ativa',
        inactive: 'Inativa',
      },
    },
    form: {
      title: { create: 'Nova operação', edit: 'Editar operação' },
      fields: {
        name: 'Nome',
        description: 'Descrição',
        operationType: 'Tipo de operação',
        isEnabled: 'Status',
      },
      placeholders: {
        name: 'Ex.: Compra de defensivos',
        description: 'Quando usar esta operação',
        operationType: 'Selecione o tipo',
      },
      validation: {
        nameRequired: 'Informe o nome.',
        nameMaxLength: 'Use até 60 caracteres.',
        descriptionMaxLength: 'Use até 120 caracteres.',
        operationTypeRequired: 'Selecione o tipo de operação.',
      },
      operationTypeHint: 'O nome é livre; o que a operação faz vem do tipo.',
      summaryTitle: 'O que esta operação faz',
      summaryEmpty: 'Selecione o tipo de operação para ver a regra.',
    },
  },
};
