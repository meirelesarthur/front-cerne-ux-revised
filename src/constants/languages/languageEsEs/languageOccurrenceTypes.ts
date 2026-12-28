// Traducción ES-ES del PROTOTIPO de Tipos de ocurrencia (28/12/2026; no portar).

import type { ModuleOccurrenceTypes } from '@/@types/language/module-occurrence-types';

export const languageOccurrenceTypes: ModuleOccurrenceTypes = {
  singularLabel: 'Tipo de ocurrencia',
  list: {
    pageTitle: 'Tipos de Ocurrencia',
    pageSubtitle: 'Administre lo que puede ocurrir durante la ejecución de un apunte.',
    deletedToast: 'Tipo de ocurrencia eliminado con éxito',
    table: {
      name: 'Nombre',
      interrupts: 'Interrumpe',
      asksItems: 'Pide ítems',
      allowsPurchase: 'Permite compra',
      status: 'Estado',
      active: 'Activo',
      inactive: 'Inactivo',
      yes: 'Sí',
      no: 'No',
    },
    actions: { edit: 'Editar', delete: 'Eliminar' },
    emptyState: {
      titleEmpty: 'Ningún tipo de ocurrencia registrado.',
      descriptionEmpty: 'Empiece agregando el primer tipo de ocurrencia.',
      titleFiltered: 'Ningún tipo de ocurrencia encontrado.',
      descriptionFiltered: 'Intente limpiar la búsqueda.',
      cta: 'Nuevo Tipo de Ocurrencia',
    },
  },
  form: {
    title: { create: 'Nuevo Tipo de Ocurrencia', edit: 'Editar Tipo de Ocurrencia' },
    fields: { name: 'Nombre', description: 'Descripción', isEnabled: 'Estado' },
    placeholders: { name: 'Ej.: Falta de material', description: 'Descripción opcional' },
    sections: { behavior: 'Qué hace la ocurrencia' },
    params: {
      interrupts_execution: 'Interrumpe la ejecución',
      asks_items: 'Pide los ítems faltantes',
      allows_purchase_request: 'Permite solicitar compra',
      requires_diagnosis: 'Pide diagnóstico',
    },
    hints: {
      interrupts_execution:
        'El Apunte sale de ejecución y queda "Interrumpido" hasta que la oficina resuelva la ocurrencia.',
      asks_items: 'Quien la registra informa los productos y las cantidades que faltaron.',
      allows_purchase_request:
        'La oficina abre la solicitud de compra desde la ocurrencia, ya con los ítems. Solo con "Pide los ítems faltantes".',
      requires_diagnosis:
        'Pide diagnóstico y recomendación. Es la ocurrencia que atiende al Tipo de servicio que la exige.',
    },
    validation: { nameRequired: 'El nombre es obligatorio' },
  },
};
