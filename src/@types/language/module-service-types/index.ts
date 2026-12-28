// src/@types/language/module-service-types/index.ts
// Interface de tradução do PROTÓTIPO de Tipos de serviço e Serviços (27/11/2026, revisto em 02/12/2026;
// não portar). "Tipos de serviço" é o antigo cadastro de Operações; "Serviços" é o de Atividades.
// O conteúdo mora em src/constants/languages/{idioma}/languageServiceTypes.ts.

interface ListEmptyState {
  titleEmpty: string;
  descriptionEmpty: string;
  titleFiltered: string;
  descriptionFiltered: string;
  cta: string;
}

interface EnabledOptions {
  active: string;
  inactive: string;
}

export interface ServiceTypeParamLabels {
  requiresHarvest: string;
  requiresCultivation: string;
  requiresBatch: string;
  requiresUsedArea: string;
  requiresSignature: string;
  notifyOnFinish: string;
  generatesExecution: string;
  /** "Exige validação" (07/12/2026, D5): o apontamento que vem do app passa pela validação no escritório. */
  requiresValidation: string;
}

/**
 * Classificação herdada da categoria financeira do Serviço (D-21, 02/12/2026; ~~Tipo de custo Custeio,
 * Investimento, À Definir~~). "Não classificado" = serviço antigo sem categoria.
 */
export interface ServiceClassificationLabels {
  costing: string;
  investment: string;
  unclassified: string;
}

export interface ModuleServiceTypes {
  serviceType: {
    singularLabel: string;
    list: {
      pageTitle: string;
      pageSubtitle: string;
      deletedToast: string;
      table: {
        name: string;
        grouper: string;
        order: string;
        services: string;
        generatesExecution: string;
        status: string;
        active: string;
        inactive: string;
        noGrouper: string;
        yes: string;
        no: string;
      };
      actions: { edit: string; delete: string };
      emptyState: ListEmptyState;
      /** Exclusão bloqueada: o tipo tem Serviço ligado. "{name}" e "{count}" são trocados na tela. */
      deleteBlocked: { title: string; description: string; descriptionOne: string; confirm: string };
    };
    filter: {
      title: string;
      search: string;
      searchPlaceholder: string;
      isEnabled: string;
      isEnabledAll: string;
      enabledOptions: EnabledOptions;
      grouper: string;
      grouperAll: string;
      generatesExecution: string;
      generatesExecutionAll: string;
      yes: string;
      no: string;
    };
    form: {
      title: { create: string; edit: string };
      fields: {
        name: string;
        description: string;
        order: string;
        isEnabled: string;
        grouper: string;
        minPhotos: string;
        textMin: string;
        textMax: string;
      };
      placeholders: { name: string; description: string; grouper: string };
      /** `*Hint`: hint (ícone de ajuda) do título da seção (alta fidelidade, 02/12/2026). */
      sections: {
        appointment: string;
        appointmentHint: string;
        entries: string;
        entriesHint: string;
        execution: string;
        preview: string;
        services: string;
        servicesHint: string;
      };
      /** Nome de cada aba do Apontamento e como o tipo a usa (28/12/2026). */
      tabs: { labor: string; machines: string; inputs: string; occurrences: string; production: string };
      tabUse: { none: string; optional: string; required: string };
      params: ServiceTypeParamLabels;
      /** Hint de cada interruptor; `generatesExecution` diz o que muda ligado e desligado. */
      hints: ServiceTypeParamLabels;
      preview: {
        intro: string;
        empty: string;
        items: {
          harvest: string;
          cultivation: string;
          batch: string;
          usedArea: string;
          labor: string;
          machines: string;
          inputs: string;
          production: string;
          occurrence: string;
          signature: string;
          notify: string;
          validation: string;
        };
        photos: string;
        textRange: string;
        textMin: string;
        textMax: string;
      };
      /** Serviços ligados ao tipo (só leitura). "{count}" é trocado na tela. */
      services: { empty: string; count: string; countOne: string; deleteNote: string };
      validation: {
        nameRequired: string;
        nameMaxLength: string;
        descriptionMaxLength: string;
        textMaxLessThanMin: string;
        minPhotosNegative: string;
        textNegative: string;
      };
    };
  };
  service: {
    singularLabel: string;
    classificationOptions: ServiceClassificationLabels;
    list: {
      pageTitle: string;
      pageSubtitle: string;
      deletedToast: string;
      table: {
        name: string;
        description: string;
        serviceType: string;
        vlHectare: string;
        /** Categoria financeira padrão (com a classificação herdada embaixo). */
        financialCategory: string;
        status: string;
        active: string;
        inactive: string;
        noType: string;
      };
      actions: { edit: string; delete: string };
      emptyState: ListEmptyState;
    };
    filter: {
      title: string;
      search: string;
      searchPlaceholder: string;
      serviceType: string;
      serviceTypeAll: string;
      classification: string;
      classificationAll: string;
      isEnabled: string;
      isEnabledAll: string;
      enabledOptions: EnabledOptions;
    };
    form: {
      title: { create: string; edit: string };
      fields: {
        name: string;
        description: string;
        isEnabled: string;
        serviceType: string;
        vlHectare: string;
        financialCategory: string;
        /** Classificação herdada da categoria (só leitura). */
        classification: string;
      };
      placeholders: { name: string; description: string; serviceType: string; financialCategory: string };
      serviceTypeHint: string;
      financialCategoryHint: string;
      /** Texto de ajuda sob a classificação herdada. */
      classificationHelper: string;
      validation: {
        nameRequired: string;
        nameMaxLength: string;
        descriptionMaxLength: string;
        serviceTypeRequired: string;
        vlHectareRequired: string;
        vlHectareNegative: string;
        financialCategoryRequired: string;
      };
    };
  };
}
