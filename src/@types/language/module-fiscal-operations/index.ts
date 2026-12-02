// src/@types/language/module-fiscal-operations/index.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, não portar) — textos de Operações e Tipos de operação (Cadastros › Fiscais).
// Reunião de Suprimentos de 01/12: a Operação é o nome que a pessoa lê (a antiga natureza de
// operação); a configuração (direção, produto/serviço, efeitos) mora no Tipo de operação.
// -----------------------------------------------------------------------------

interface ListTexts {
  pageTitle: string;
  pageSubtitle: string;
  deletedToast: string;
  actions: { edit: string; delete: string };
  emptyState: {
    titleEmpty: string;
    descriptionEmpty: string;
    titleFiltered: string;
    descriptionFiltered: string;
    cta: string;
  };
}

export interface ModuleFiscalOperations {
  /** Rótulos das opções fixas, usados nas duas telas. */
  options: {
    direction: { entrada: string; saida: string };
    itemKind: { produto: string; servico: string; ambos: string };
    purpose: {
      consumo: string;
      insumo: string;
      imobilizado: string;
      bonificacao: string;
      frete: string;
      venda: string;
      outros: string;
    };
    /** Rótulos curtos dos efeitos (etiquetas na lista e no resumo da Operação). */
    effects: {
      generatesFinancial: string;
      movesStock: string;
      generatesFiscal: string;
      generatesAccounting: string;
    };
  };

  operationType: {
    singularLabel: string;
    pluralLabel: string;
    list: ListTexts & {
      table: {
        name: string;
        direction: string;
        itemKind: string;
        purpose: string;
        effects: string;
        status: string;
        active: string;
        inactive: string;
        noEffects: string;
      };
    };
    form: {
      title: { create: string; edit: string };
      sections: { general: string; generalHint: string; effects: string; effectsHint: string };
      fields: {
        name: string;
        description: string;
        direction: string;
        itemKind: string;
        purpose: string;
        isEnabled: string;
      };
      placeholders: { name: string; description: string };
      validation: { nameRequired: string; nameMaxLength: string; descriptionMaxLength: string };
      /** Interruptores dos efeitos, com a explicação do tooltip. */
      effects: {
        generatesFinancial: string;
        generatesFinancialHint: string;
        movesStock: string;
        movesStockHint: string;
        generatesFiscal: string;
        generatesFiscalHint: string;
        generatesAccounting: string;
        generatesAccountingHint: string;
      };
    };
    /** Excluir um tipo que alguma Operação usa. */
    inUseError: string;
  };

  operation: {
    singularLabel: string;
    pluralLabel: string;
    list: ListTexts & {
      table: {
        name: string;
        operationType: string;
        direction: string;
        itemKind: string;
        status: string;
        active: string;
        inactive: string;
      };
    };
    form: {
      title: { create: string; edit: string };
      fields: { name: string; description: string; operationType: string; isEnabled: string };
      placeholders: { name: string; description: string; operationType: string };
      validation: {
        nameRequired: string;
        nameMaxLength: string;
        descriptionMaxLength: string;
        operationTypeRequired: string;
      };
      /** Tooltip do campo Tipo de operação. */
      operationTypeHint: string;
      /** Quadro "O que esta operação faz" (vem do tipo). */
      summaryTitle: string;
      summaryEmpty: string;
    };
  };
}
