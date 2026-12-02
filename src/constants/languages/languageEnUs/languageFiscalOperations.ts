// PROTOTYPE (01/12/2026, do not port) — Operations and Operation types (Registrations › Tax), EN-US.

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

export const languageFiscalOperations: ModuleFiscalOperations = {
  options: {
    direction: { entrada: 'Inbound', saida: 'Outbound' },
    itemKind: { produto: 'Product', servico: 'Service', ambos: 'Product and service' },
    purpose: {
      consumo: 'Consumption',
      insumo: 'Farm input',
      imobilizado: 'Fixed asset',
      bonificacao: 'Bonus goods',
      frete: 'Freight',
      venda: 'Sale',
      outros: 'Other',
    },
    effects: {
      generatesFinancial: 'Financial',
      movesStock: 'Stock',
      generatesFiscal: 'Tax',
      generatesAccounting: 'Accounting',
    },
  },

  operationType: {
    singularLabel: 'Operation type',
    pluralLabel: 'Operation types',
    list: {
      pageTitle: 'Operation types',
      pageSubtitle: 'Where the rule lives: direction, product or service, and what each operation generates.',
      deletedToast: 'Operation type deleted.',
      actions: { edit: 'Edit', delete: 'Delete' },
      emptyState: {
        titleEmpty: 'No operation types yet',
        descriptionEmpty: 'Create the first type to set up operations.',
        titleFiltered: 'No operation types found',
        descriptionFiltered: 'Change the search to see other types.',
        cta: 'New operation type',
      },
      table: {
        name: 'Name',
        direction: 'Direction',
        itemKind: 'Product or service',
        purpose: 'Purpose',
        effects: 'Generates',
        status: 'Status',
        active: 'Active',
        inactive: 'Inactive',
        noEffects: 'Nothing',
      },
    },
    form: {
      title: { create: 'New operation type', edit: 'Edit operation type' },
      sections: {
        general: 'Type rule',
        generalHint: 'Every operation of this type follows this direction, item and purpose.',
        effects: 'What it generates',
        effectsHint: 'When an order or invoice is posted with an operation of this type.',
      },
      fields: {
        name: 'Name',
        description: 'Description',
        direction: 'Direction',
        itemKind: 'Product or service',
        purpose: 'Purpose',
        isEnabled: 'Status',
      },
      placeholders: { name: 'E.g.: Farm input purchase', description: 'What this type is for' },
      validation: {
        nameRequired: 'Enter the name.',
        nameMaxLength: 'Use up to 60 characters.',
        descriptionMaxLength: 'Use up to 120 characters.',
      },
      effects: {
        generatesFinancial: 'Generates financial entry',
        generatesFinancialHint: 'Creates the payable or receivable. Bonus goods usually do not.',
        movesStock: 'Moves stock',
        movesStockHint: 'Adds or removes the item from stock. Consumption and fixed assets usually do not.',
        generatesFiscal: 'Generates tax record',
        generatesFiscalHint: 'Goes into the invoice tax bookkeeping.',
        generatesAccounting: 'Generates accounting entry',
        generatesAccountingHint: 'Creates the accounting entry.',
      },
    },
    inUseError: 'This type is used by operations. Change their type before deleting it.',
  },

  operation: {
    singularLabel: 'Operation',
    pluralLabel: 'Operations',
    list: {
      pageTitle: 'Operations',
      pageSubtitle: 'The name shown on purchase orders and invoices. The rule comes from the operation type.',
      deletedToast: 'Operation deleted.',
      actions: { edit: 'Edit', delete: 'Delete' },
      emptyState: {
        titleEmpty: 'No operations yet',
        descriptionEmpty: 'Create the first operation to use it on purchase orders.',
        titleFiltered: 'No operations found',
        descriptionFiltered: 'Change the search to see other operations.',
        cta: 'New operation',
      },
      table: {
        name: 'Name',
        operationType: 'Operation type',
        direction: 'Direction',
        itemKind: 'Product or service',
        status: 'Status',
        active: 'Active',
        inactive: 'Inactive',
      },
    },
    form: {
      title: { create: 'New operation', edit: 'Edit operation' },
      fields: {
        name: 'Name',
        description: 'Description',
        operationType: 'Operation type',
        isEnabled: 'Status',
      },
      placeholders: {
        name: 'E.g.: Pesticide purchase',
        description: 'When to use this operation',
        operationType: 'Select the type',
      },
      validation: {
        nameRequired: 'Enter the name.',
        nameMaxLength: 'Use up to 60 characters.',
        descriptionMaxLength: 'Use up to 120 characters.',
        operationTypeRequired: 'Select the operation type.',
      },
      operationTypeHint: 'The name is free text; what the operation does comes from the type.',
      summaryTitle: 'What this operation does',
      summaryEmpty: 'Select the operation type to see the rule.',
    },
  },
};
