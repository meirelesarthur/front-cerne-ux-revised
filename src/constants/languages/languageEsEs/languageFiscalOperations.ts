// PROTOTIPO (01/12/2026, revisado el 02/12/2026; no portar) — Operaciones y Tipos de operación (Registros
// base › Fiscales), ES-ES.

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

export const languageFiscalOperations: ModuleFiscalOperations = {
  options: {
    direction: { entrada: 'Entrada', saida: 'Salida' },
    itemKind: { produto: 'Producto', servico: 'Servicio', ambos: 'Producto y servicio' },
    purchaseUse: {
      consumo: 'Consumo',
      insumo: 'Insumo',
      revenda: 'Reventa',
      imobilizado: 'Inmovilizado',
      servico: 'Servicio',
      frete: 'Flete',
      bonificacao: 'Bonificación',
    },
    productType: {
      insumo: 'Insumo',
      producao_propria: 'Producción propia',
      revenda: 'Mercadería para reventa',
      uso_consumo: 'Uso y consumo',
      imobilizado: 'Inmovilizado',
      servico: 'Servicio',
    },
    effects: { generatesFinancial: 'Financiero', movesStock: 'Inventario' },
    noEffects: 'Ninguno',
    linkKind: {
      desfaz: 'Deshace',
      desfeito_por: 'Deshecho por',
      entrega: 'Entrega de',
      entregue_por: 'Entregado por',
      contrapartida: 'Contrapartida de',
    },
    classification: { custeio: 'Costeo', investimento: 'Inversión' },
    yes: 'Sí',
    no: 'No',
  },

  facts: {
    operationType: 'Tipo de operación',
    direction: 'Dirección',
    itemKind: 'Producto o servicio',
    purchaseUse: 'Uso de la compra',
    generatesFinancial: 'Genera financiero',
    movesStock: 'Mueve inventario',
    productTypes: 'Tipos de producto aceptados',
  },

  operationType: {
    singularLabel: 'Tipo de operación',
    pluralLabel: 'Tipos de operación',
    list: {
      pageTitle: 'Tipos de operación',
      pageSubtitle: 'Lista fija de la plataforma: qué hace cada tipo y qué productos acepta. Solo consulta.',
      emptyState: {
        titleEmpty: 'Ningún tipo de operación',
        descriptionEmpty: 'La lista de la plataforma no cargó. Intente de nuevo.',
        titleFiltered: 'Ningún tipo de operación encontrado',
        descriptionFiltered: 'Cambie la búsqueda para ver otros tipos.',
      },
      table: {
        name: 'Nombre',
        direction: 'Dirección',
        itemKind: 'Producto o servicio',
        purchaseUse: 'Uso de la compra',
        effects: 'Genera',
        productTypes: 'Tipos de producto aceptados',
        operations: 'Operaciones',
      },
    },
    detail: {
      readOnlyNote: 'Tipo fijo de la plataforma: no se crea, no se edita y no se elimina.',
      back: 'Volver',
      sections: {
        rule: 'Qué hace el tipo',
        ruleHint: 'Toda operación de este tipo sigue esta regla.',
        links: 'Vínculos',
        linksHint: 'Solo informativo: qué tipo deshace, entrega o es contrapartida de cuál.',
        operations: 'Operaciones de este tipo',
        operationsHint: 'Las operaciones registradas que usan este tipo.',
      },
      noLinks: 'Este tipo no tiene vínculo con otro.',
      noOperations: 'Ninguna operación usa este tipo.',
      inactive: '(inactiva)',
    },
  },

  operation: {
    singularLabel: 'Operación',
    pluralLabel: 'Operaciones',
    list: {
      pageTitle: 'Operaciones',
      pageSubtitle: 'La antigua naturaleza de operación: el nombre en la orden de compra y en las facturas. La regla viene del tipo.',
      deletedToast: 'Operación eliminada.',
      actions: { edit: 'Editar', delete: 'Eliminar' },
      emptyState: {
        titleEmpty: 'Ninguna operación registrada',
        descriptionEmpty: 'Cree la primera operación a partir de un modelo.',
        titleFiltered: 'Ninguna operación encontrada',
        descriptionFiltered: 'Cambie la búsqueda para ver otras operaciones.',
        cta: 'Nueva operación',
      },
      table: {
        name: 'Nombre',
        operationType: 'Tipo de operación',
        direction: 'Dirección',
        purchaseUse: 'Uso de la compra',
        financialCategory: 'Categoría predeterminada',
        status: 'Estado',
        active: 'Activa',
        inactive: 'Inactiva',
      },
    },
    form: {
      title: { create: 'Nueva operación', edit: 'Editar operación' },
      fields: {
        template: 'Modelo',
        name: 'Nombre',
        description: 'Descripción',
        isEnabled: 'Estado',
        financialCategory: 'Categoría financiera predeterminada',
        requiresPurchaseOrder: 'Exige orden de compra en la entrada',
      },
      placeholders: {
        template: 'Elija el modelo',
        name: 'Ej.: Compra de defensivos',
        description: 'Cuándo usar esta operación',
        financialCategory: 'Sin categoría predeterminada',
      },
      validation: {
        templateRequired: 'Elija el modelo.',
        nameRequired: 'Informe el nombre.',
        nameMaxLength: 'Use hasta 60 caracteres.',
        descriptionMaxLength: 'Use hasta 120 caracteres.',
      },
      templateHint: 'La operación nace de un modelo de la plataforma: él define el tipo y sugiere el nombre.',
      noTemplate: 'Sin modelo (registro anterior)',
      financialCategoryHint:
        'Opcional. Ya viene en el prorrateo de la orden de compra; Costeo o Inversión viene de la categoría.',
      requiresPurchaseOrderHint: 'La factura de entrada con esta operación solo se acepta con una orden de compra.',
      duplicate: {
        message: 'Ya existe la operación activa "{name}" de este tipo. Verifique que no sea la misma antes de guardar.',
        open: 'Abrir operación',
      },
      sections: {
        defaults: 'Valores predeterminados de la compra',
        defaultsHint: 'Valen para las órdenes de compra y las facturas con esta operación.',
        summary: 'Qué hace esta operación',
        summaryEmpty: 'Elija el modelo para ver la regla del tipo.',
        fiscal: 'Datos fiscales',
        fiscalText:
          'Llegan con la reestructuración fiscal: CFOP del escenario, finalidad de la NF-e, reglas por estado y mensajes.',
      },
    },
  },
};
