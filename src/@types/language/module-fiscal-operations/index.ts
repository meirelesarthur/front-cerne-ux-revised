// src/@types/language/module-fiscal-operations/index.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — textos de Operações e Tipos de operação
// (Cadastros › Fiscais).
// Decisões do dono de 02/12/2026: os Tipos de operação são uma lista fixa da plataforma (só consulta); os
// efeitos são só "Gera financeiro" e "Movimenta estoque"; ~~"Finalidade"~~ virou "Uso da compra"; a
// Operação (a natureza de operação evoluída) nasce de um modelo, avisa duplicidade e ganha "Categoria
// financeira padrão" e "Exige ordem de compra na entrada".
// -----------------------------------------------------------------------------

export interface ModuleFiscalOperations {
  /** Rótulos das opções fixas, usados nas duas telas. */
  options: {
    direction: { entrada: string; saida: string };
    itemKind: { produto: string; servico: string; ambos: string };
    /** "Uso da compra" (era "Finalidade"); sem "Outros". */
    purchaseUse: {
      consumo: string;
      insumo: string;
      revenda: string;
      imobilizado: string;
      servico: string;
      frete: string;
      bonificacao: string;
    };
    /** Tipos de produto fiscal (ESP-03). */
    productType: {
      insumo: string;
      producao_propria: string;
      revenda: string;
      uso_consumo: string;
      imobilizado: string;
      servico: string;
    };
    /** Rótulos curtos dos efeitos (coluna "Gera" da lista de tipos). */
    effects: { generatesFinancial: string; movesStock: string };
    /** Nenhum efeito ligado. */
    noEffects: string;
    /** Como um tipo se liga a outro (linhas da ficha; só informativo). */
    linkKind: { desfaz: string; desfeito_por: string; entrega: string; entregue_por: string; contrapartida: string };
    /** Classificação herdada da categoria financeira (D-21). */
    classification: { custeio: string; investimento: string };
    yes: string;
    no: string;
  };

  /** Rótulos do quadro de regra do tipo (ficha do Tipo e resumo "O que esta operação faz"). */
  facts: {
    operationType: string;
    direction: string;
    itemKind: string;
    purchaseUse: string;
    generatesFinancial: string;
    movesStock: string;
    productTypes: string;
  };

  operationType: {
    singularLabel: string;
    pluralLabel: string;
    list: {
      pageTitle: string;
      pageSubtitle: string;
      emptyState: { titleEmpty: string; descriptionEmpty: string; titleFiltered: string; descriptionFiltered: string };
      table: {
        name: string;
        direction: string;
        itemKind: string;
        purchaseUse: string;
        effects: string;
        productTypes: string;
        operations: string;
      };
      /** "Exportar" para o contador (onda F1 da fila fiscal; ESP-03, aceite 5): arquivo gerado no navegador. */
      export: {
        button: string;
        hint: string;
        fileName: string;
        error: string;
        header: { name: string; description: string; links: string; operations: string };
      };
    };
    /** Ficha só leitura (`/cadastros-base/tipos-de-operacao/:uuid`). */
    detail: {
      /** Etiqueta "Vale para" da ficha (§7.3 do Doc. 2): o tipo é da plataforma. */
      platformDefault: string;
      /** Hint da etiqueta (alta fidelidade: a regra não vira parágrafo na tela). */
      platformDefaultHint: string;
      back: string;
      sections: {
        rule: string;
        links: string;
        /** Hint (ícone de ajuda) do título "Vínculos". */
        linksHint: string;
        operations: string;
      };
      noLinks: string;
      noOperations: string;
      inactive: string;
    };
  };

  operation: {
    singularLabel: string;
    pluralLabel: string;
    list: {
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
      table: {
        name: string;
        operationType: string;
        direction: string;
        purchaseUse: string;
        financialCategory: string;
        status: string;
        active: string;
        inactive: string;
      };
    };
    form: {
      title: { create: string; edit: string };
      fields: {
        template: string;
        name: string;
        description: string;
        isEnabled: string;
        financialCategory: string;
        requiresPurchaseOrder: string;
      };
      placeholders: { template: string; name: string; description: string; financialCategory: string };
      validation: {
        templateRequired: string;
        nameRequired: string;
        nameMaxLength: string;
        descriptionMaxLength: string;
      };
      /** Tooltip do campo Modelo. */
      templateHint: string;
      /** Operação anterior aos modelos (modelo de origem vazio). */
      noTemplate: string;
      financialCategoryHint: string;
      requiresPurchaseOrderHint: string;
      /** Aviso de duplicidade: "{name}" é trocado na tela. Não bloqueia. */
      duplicate: { message: string; open: string };
      sections: {
        defaults: string;
        /** Hint (ícone de ajuda) do título "Padrões da compra". */
        defaultsHint: string;
        summary: string;
        summaryEmpty: string;
      };
    };
  };

  /**
   * Busca de itens da Ordem de compra e da Cotação pelo tipo de produto aceito pelo Tipo da Operação (onda F1
   * da fila fiscal; ESP-03, aceite 3; ESP-08, aceite 11). Marcadores: {products}, {count}, {search},
   * {operation}, {type}, {accepted}, {product}. `notAccepted` é a mesma mensagem que o simulador devolve.
   */
  productFilter: {
    placeholder: string;
    chooseOperation: string;
    empty: string;
    hiddenOne: string;
    hiddenMany: string;
    hiddenNextStep: string;
    notAccepted: string;
    notAcceptedNextStep: string;
    openType: string;
  };
}
