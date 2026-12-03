// PROTOTYPE (12/01/2026, revised 12/02/2026; do not port) — Operations and Operation types (Base
// registrations › Tax), EN-US.

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

export const languageFiscalOperations: ModuleFiscalOperations = {
  options: {
    direction: { entrada: 'Inbound', saida: 'Outbound' },
    itemKind: { produto: 'Product', servico: 'Service', ambos: 'Product and service' },
    purchaseUse: {
      consumo: 'Consumption',
      insumo: 'Input',
      revenda: 'Resale',
      imobilizado: 'Fixed asset',
      servico: 'Service',
      frete: 'Freight',
      bonificacao: 'Bonus',
    },
    productType: {
      insumo: 'Input',
      producao_propria: 'Own production',
      revenda: 'Goods for resale',
      uso_consumo: 'Use and consumption',
      imobilizado: 'Fixed asset',
      servico: 'Service',
    },
    effects: { generatesFinancial: 'Financial', movesStock: 'Stock' },
    noEffects: 'None',
    linkKind: {
      desfaz: 'Reverses',
      desfeito_por: 'Reversed by',
      entrega: 'Delivers',
      entregue_por: 'Delivered by',
      contrapartida: 'Counterpart of',
    },
    classification: { custeio: 'Operating cost', investimento: 'Investment' },
    yes: 'Yes',
    no: 'No',
  },

  facts: {
    operationType: 'Operation type',
    direction: 'Direction',
    itemKind: 'Product or service',
    purchaseUse: 'Purchase use',
    generatesFinancial: 'Generates financial entry',
    movesStock: 'Moves stock',
    productTypes: 'Accepted product types',
  },

  operationType: {
    singularLabel: 'Operation type',
    pluralLabel: 'Operation types',
    list: {
      pageTitle: 'Operation types',
      pageSubtitle: 'What each operation type does and which product types it accepts.',
      emptyState: {
        titleEmpty: 'No operation types',
        descriptionEmpty: 'The platform list did not load. Try again.',
        titleFiltered: 'No operation types found',
        descriptionFiltered: 'Change the search to see other types.',
      },
      table: {
        name: 'Name',
        direction: 'Direction',
        itemKind: 'Product or service',
        purchaseUse: 'Purchase use',
        effects: 'Generates',
        productTypes: 'Accepted product types',
        operations: 'Operations',
      },
      export: {
        button: 'Export',
        hint: 'Downloads the list for the accountant: what each type does, the accepted products, the links and your Operations.',
        fileName: 'operation-types',
        error: 'The file could not be generated. Try again.',
        header: {
          name: 'Operation type',
          description: 'Description',
          links: 'Links',
          operations: 'Customer operations',
        },
      },
    },
    detail: {
      platformDefault: 'Cerne default',
      platformDefaultHint: 'Type kept by the platform: you view it and use it in your Operations, but you do not create, change or delete it.',
      back: 'Back',
      sections: {
        rule: 'What the type does',
        links: 'Links',
        linksHint:
          'Which type reverses, delivers or is the counterpart of which. Returns and shipments are only offered from a document whose type allows them.',
        operations: 'Operations of this type',
      },
      noLinks: 'This type has no link to another.',
      noOperations: 'No operation uses this type.',
      inactive: '(inactive)',
    },
  },

  operation: {
    singularLabel: 'Operation',
    pluralLabel: 'Operations',
    list: {
      pageTitle: 'Operations',
      pageSubtitle: 'The operations used on purchase orders and invoices.',
      deletedToast: 'Operation deleted.',
      actions: { edit: 'Edit', delete: 'Delete' },
      emptyState: {
        titleEmpty: 'No operations registered',
        descriptionEmpty: 'Create the first operation from a template.',
        titleFiltered: 'No operations found',
        descriptionFiltered: 'Change the search to see other operations.',
        cta: 'New operation',
      },
      table: {
        name: 'Name',
        operationType: 'Operation type',
        direction: 'Direction',
        purchaseUse: 'Purchase use',
        financialCategory: 'Default category',
        status: 'Status',
        active: 'Active',
        inactive: 'Inactive',
      },
    },
    form: {
      title: { create: 'New operation', edit: 'Edit operation' },
      fields: {
        template: 'Template',
        name: 'Name',
        description: 'Description',
        isEnabled: 'Status',
        financialCategory: 'Default financial category',
        requiresPurchaseOrder: 'Requires a purchase order on receipt',
      },
      placeholders: {
        template: 'Choose the template',
        name: 'E.g.: Pesticide purchase',
        description: 'When to use this operation',
        financialCategory: 'No default category',
      },
      validation: {
        templateRequired: 'Choose the template.',
        nameRequired: 'Enter the name.',
        nameMaxLength: 'Use up to 60 characters.',
        descriptionMaxLength: 'Use up to 120 characters.',
      },
      templateHint: 'The operation is born from a platform template: it sets the type and suggests the name.',
      noTemplate: 'No template (earlier record)',
      financialCategoryHint:
        'Optional. It comes pre-filled in the purchase order allocation; operating cost or investment comes from the category.',
      requiresPurchaseOrderHint: 'An inbound invoice with this operation is only accepted with a purchase order.',
      duplicate: {
        message: 'There is already an active operation "{name}" of this type. Check it is not the same before saving.',
        open: 'Open operation',
      },
      sections: {
        defaults: 'Purchase defaults',
        defaultsHint: 'They apply to purchase orders and invoices with this operation.',
        summary: 'What this operation does',
        summaryEmpty: 'Choose the template to see the type rule.',
      },
    },
  },

  productFilter: {
    placeholder: 'Search the product',
    chooseOperation: 'Choose the Operation to search the product',
    empty: 'No product accepted by this Operation',
    hiddenOne: '"{products}" does not show in the search: the Operation "{operation}" is of type "{type}", which only accepts {accepted}.',
    hiddenMany:
      '{count} products with "{search}" do not show in the search: the Operation "{operation}" is of type "{type}", which only accepts {accepted}.',
    hiddenNextStep: 'To buy this product, use on the line an Operation that accepts its type.',
    notAccepted: '"{product}" is not accepted by the Operation "{operation}": the type "{type}" only accepts {accepted}.',
    notAcceptedNextStep: 'Change the product or the line Operation.',
    openType: 'See operation type',
  },
};
