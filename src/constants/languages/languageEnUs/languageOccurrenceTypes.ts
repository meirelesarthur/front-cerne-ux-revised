// EN-US translation of the Occurrence types PROTOTYPE (28/12/2026; do not port).

import type { ModuleOccurrenceTypes } from '@/@types/language/module-occurrence-types';

export const languageOccurrenceTypes: ModuleOccurrenceTypes = {
  singularLabel: 'Occurrence type',
  list: {
    pageTitle: 'Occurrence Types',
    pageSubtitle: 'Manage what can happen while an appointment is being executed.',
    deletedToast: 'Occurrence type removed successfully',
    table: {
      name: 'Name',
      interrupts: 'Interrupts',
      asksItems: 'Asks for items',
      allowsPurchase: 'Allows purchase',
      status: 'Status',
      active: 'Active',
      inactive: 'Inactive',
      yes: 'Yes',
      no: 'No',
    },
    actions: { edit: 'Edit', delete: 'Delete' },
    emptyState: {
      titleEmpty: 'No occurrence types registered.',
      descriptionEmpty: 'Start by adding the first occurrence type.',
      titleFiltered: 'No occurrence types found.',
      descriptionFiltered: 'Try clearing the search.',
      cta: 'New Occurrence Type',
    },
  },
  form: {
    title: { create: 'New Occurrence Type', edit: 'Edit Occurrence Type' },
    fields: { name: 'Name', description: 'Description', isEnabled: 'Status' },
    placeholders: { name: 'E.g.: Missing material', description: 'Optional description' },
    sections: { behavior: 'What the occurrence does' },
    params: {
      interrupts_execution: 'Interrupts execution',
      asks_items: 'Asks for the missing items',
      allows_purchase_request: 'Allows a purchase request',
      requires_diagnosis: 'Asks for a diagnosis',
    },
    hints: {
      interrupts_execution: 'The Appointment stops and stays "Interrupted" until the office resolves the occurrence.',
      asks_items: 'Whoever registers it enters the missing products and quantities.',
      allows_purchase_request:
        'The office opens the purchase request from the occurrence, with the items filled in. Only with "Asks for the missing items".',
      requires_diagnosis:
        'Asks for a diagnosis and a recommendation. This is the occurrence that satisfies a Service type that requires one.',
    },
    validation: { nameRequired: 'Name is required' },
  },
};
