// src/@types/language/module-occurrence-types/index.ts
// Interface de tradução do PROTÓTIPO de Tipos de ocorrência (28/12/2026; não portar).

import type { AppropriationOccurrenceTypeRef } from '@/@types/v2/Appropriations';

type ParamTexts = Record<keyof Omit<AppropriationOccurrenceTypeRef, 'uuid' | 'name'>, string>;

export interface ModuleOccurrenceTypes {
  singularLabel: string;
  list: {
    pageTitle: string;
    pageSubtitle: string;
    deletedToast: string;
    table: {
      name: string;
      interrupts: string;
      asksItems: string;
      allowsPurchase: string;
      status: string;
      active: string;
      inactive: string;
      yes: string;
      no: string;
    };
    actions: { edit: string; delete: string };
    emptyState: {
      titleEmpty: string;
      descriptionEmpty: string;
      titleFiltered: string;
      descriptionFiltered: string;
      cta: string;
    };
  };
  form: {
    title: { create: string; edit: string };
    fields: { name: string; description: string; isEnabled: string };
    placeholders: { name: string; description: string };
    sections: { behavior: string };
    params: ParamTexts;
    hints: ParamTexts;
    validation: { nameRequired: string };
  };
}
