// PROTOTIPO (01/12/2026, no portar) — Operaciones y Tipos de operación (Registros › Fiscales), ES-ES.

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

export const languageFiscalOperations: ModuleFiscalOperations = {
  options: {
    direction: { entrada: 'Entrada', saida: 'Salida' },
    itemKind: { produto: 'Producto', servico: 'Servicio', ambos: 'Producto y servicio' },
    purpose: {
      consumo: 'Consumo',
      insumo: 'Insumo',
      imobilizado: 'Inmovilizado',
      bonificacao: 'Bonificación',
      frete: 'Flete',
      venda: 'Venta',
      outros: 'Otros',
    },
    effects: {
      generatesFinancial: 'Financiero',
      movesStock: 'Inventario',
      generatesFiscal: 'Fiscal',
      generatesAccounting: 'Contable',
    },
  },

  operationType: {
    singularLabel: 'Tipo de operación',
    pluralLabel: 'Tipos de operación',
    list: {
      pageTitle: 'Tipos de operación',
      pageSubtitle: 'Donde vive la regla: dirección, producto o servicio y lo que genera cada operación.',
      deletedToast: 'Tipo de operación eliminado.',
      actions: { edit: 'Editar', delete: 'Eliminar' },
      emptyState: {
        titleEmpty: 'Ningún tipo de operación registrado',
        descriptionEmpty: 'Registre el primer tipo para crear las operaciones.',
        titleFiltered: 'Ningún tipo de operación encontrado',
        descriptionFiltered: 'Cambie la búsqueda para ver otros tipos.',
        cta: 'Nuevo tipo de operación',
      },
      table: {
        name: 'Nombre',
        direction: 'Dirección',
        itemKind: 'Producto o servicio',
        purpose: 'Finalidad',
        effects: 'Genera',
        status: 'Estado',
        active: 'Activo',
        inactive: 'Inactivo',
        noEffects: 'Nada',
      },
    },
    form: {
      title: { create: 'Nuevo tipo de operación', edit: 'Editar tipo de operación' },
      sections: {
        general: 'Regla del tipo',
        generalHint: 'Toda operación de este tipo sigue esta dirección, este ítem y esta finalidad.',
        effects: 'Lo que genera',
        effectsHint: 'Al registrar una orden o factura con una operación de este tipo.',
      },
      fields: {
        name: 'Nombre',
        description: 'Descripción',
        direction: 'Dirección',
        itemKind: 'Producto o servicio',
        purpose: 'Finalidad',
        isEnabled: 'Estado',
      },
      placeholders: { name: 'Ej.: Compra de insumos', description: 'Para qué sirve este tipo' },
      validation: {
        nameRequired: 'Informe el nombre.',
        nameMaxLength: 'Use hasta 60 caracteres.',
        descriptionMaxLength: 'Use hasta 120 caracteres.',
      },
      effects: {
        generatesFinancial: 'Genera financiero',
        generatesFinancialHint: 'Crea la cuenta por pagar o por cobrar. La bonificación normalmente no genera.',
        movesStock: 'Mueve inventario',
        movesStockHint: 'Da entrada o salida del ítem en el inventario. Consumo e inmovilizado normalmente no mueven.',
        generatesFiscal: 'Genera fiscal',
        generatesFiscalHint: 'Entra en la contabilidad fiscal de la factura.',
        generatesAccounting: 'Genera contable',
        generatesAccountingHint: 'Genera el asiento contable.',
      },
    },
    inUseError: 'Este tipo lo usan operaciones. Cambie su tipo antes de eliminarlo.',
  },

  operation: {
    singularLabel: 'Operación',
    pluralLabel: 'Operaciones',
    list: {
      pageTitle: 'Operaciones',
      pageSubtitle: 'El nombre que aparece en la orden de compra y en las facturas. La regla viene del tipo de operación.',
      deletedToast: 'Operación eliminada.',
      actions: { edit: 'Editar', delete: 'Eliminar' },
      emptyState: {
        titleEmpty: 'Ninguna operación registrada',
        descriptionEmpty: 'Registre la primera operación para usarla en la orden de compra.',
        titleFiltered: 'Ninguna operación encontrada',
        descriptionFiltered: 'Cambie la búsqueda para ver otras operaciones.',
        cta: 'Nueva operación',
      },
      table: {
        name: 'Nombre',
        operationType: 'Tipo de operación',
        direction: 'Dirección',
        itemKind: 'Producto o servicio',
        status: 'Estado',
        active: 'Activa',
        inactive: 'Inactiva',
      },
    },
    form: {
      title: { create: 'Nueva operación', edit: 'Editar operación' },
      fields: {
        name: 'Nombre',
        description: 'Descripción',
        operationType: 'Tipo de operación',
        isEnabled: 'Estado',
      },
      placeholders: {
        name: 'Ej.: Compra de defensivos',
        description: 'Cuándo usar esta operación',
        operationType: 'Seleccione el tipo',
      },
      validation: {
        nameRequired: 'Informe el nombre.',
        nameMaxLength: 'Use hasta 60 caracteres.',
        descriptionMaxLength: 'Use hasta 120 caracteres.',
        operationTypeRequired: 'Seleccione el tipo de operación.',
      },
      operationTypeHint: 'El nombre es libre; lo que hace la operación viene del tipo.',
      summaryTitle: 'Lo que hace esta operación',
      summaryEmpty: 'Seleccione el tipo de operación para ver la regla.',
    },
  },
};
