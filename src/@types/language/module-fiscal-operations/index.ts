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
    /** Tipos de produto fiscal (ESP-03). ~~Mercadoria para revenda~~ saiu em 04/12/2026 (presunção 5). */
    productType: {
      insumo: string;
      producao_propria: string;
      uso_consumo: string;
      imobilizado: string;
      servico: string;
    };
    /**
     * Rótulos curtos dos efeitos (coluna "Gera" da lista de tipos). `stockWithThirdParty` no lugar de `movesStock`
     * nos tipos de estoque com terceiro (armazém geral e parceria rural; presunção 3, 04/12/2026).
     */
    effects: { generatesFinancial: string; movesStock: string; stockWithThirdParty: string };
    /** "Movimenta estoque" dos tipos de estoque com terceiro (quadro da regra). */
    yesWithThirdParty: string;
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
        /** Coluna "Origem" (04/12/2026, com `FISCAL_PROTOTYPE`). */
        origin: string;
        /** Coluna "Última alteração" (07/12/2026): data e quem alterou por último. */
        updated: string;
      };
      /** Filtro rápido pela origem (04/12/2026). */
      filterLabel: string;
      filters: { all: string; standard: string; customized: string; own: string };
      /** Botão "Novo tipo" (04/12/2026). */
      create: string;
      /** Aviso dos modelos atualizados. Marcadores: {count}, {name}, {version}, {date}. */
      updates: { one: string; many: string; item: string; open: string };
    };
    /**
     * Origem do tipo (decisão do dono de 04/12/2026, que substitui a "lista fixa" de 02/12): "Padrão Cerne" (igual ao
     * modelo), "Personalizado" (veio do modelo e foi alterado, ou copiado dele) e "Próprio" (criado em branco).
     */
    origin: { standard: string; customized: string; own: string };
    /** Hint de cada etiqueta (alta fidelidade: a regra não vira parágrafo na tela). */
    originHint: { standard: string; customized: string; own: string };
    /** Etiqueta do tipo personalizado cujo modelo tem versão nova, e o hint dela. */
    modelUpdated: string;
    modelUpdatedHint: string;
    /** Tipo Padrão Cerne que seguiu a versão nova sozinho (07/12/2026): "Atualizado pelo Padrão Cerne em {date}". */
    standardUpdated: string;
    /** "Novo tipo": em branco ou a partir de um modelo (fluxo de cópia). */
    create: {
      title: string;
      fromModel: string;
      fromModelDescription: string;
      blank: string;
      blankDescription: string;
      model: string;
      modelPlaceholder: string;
      modelRequired: string;
      continue: string;
      cancel: string;
      /** Sufixo do nome da cópia (o nome não pode repetir). */
      copySuffix: string;
    };
    /** Ficha (`/cadastros-base/tipos-de-operacao/:uuid`) e criação (`/novo`, `?modelo=`). */
    detail: {
      back: string;
      sections: {
        rule: string;
        links: string;
        /** Hint (ícone de ajuda) do título "Vínculos". */
        linksHint: string;
        operations: string;
        /** 04/12/2026: identificação (nome e descrição) e modelo de origem. */
        identification: string;
        model: string;
      };
      noLinks: string;
      noOperations: string;
      inactive: string;
      tabs: { data: string; history: string };
      fields: { name: string; description: string; model: string; modelVersion: string; noModel: string };
      /** Marcadores: {version}, {date}. */
      modelVersion: string;
      /** Marcador: {version}. Também no histórico. */
      modelVersionShort: string;
      hints: { purchaseUse: string; productTypes: string };
      placeholders: { name: string; description: string; purchaseUse: string; productTypes: string };
      actions: { edit: string; save: string; cancel: string; compare: string; delete: string; create: string };
      /** Aviso do modelo atualizado. Marcadores: {version}, {model}, {date}. */
      updateNotice: { reason: string; action: string };
      created: string;
    };
    /** Gravação da edição (C-04). Marcador: {count}. */
    save: {
      title: string;
      confirm: string;
      cancel: string;
      impactOne: string;
      impactMany: string;
      /** Aviso antes de gravar quando o tipo é "Padrão Cerne". */
      leavesStandard: string;
      done: string;
    };
    /** "Comparar com o modelo". Marcadores de `note`: {version}, {date}, {note}. */
    compare: {
      title: string;
      note: string;
      columns: { field: string; current: string; model: string };
      differs: string;
      none: string;
      use: string;
      close: string;
    };
    /** "Usar o modelo" (gravação C-04). Marcador: {version}. */
    useModel: { title: string; confirm: string; cancel: string; warning: string; done: string };
    /** Excluir (só o criado pela empresa e sem uso). Marcador: {name}. */
    remove: { title: string; description: string; confirm: string; done: string };
    /** Recusas (as mesmas do simulador; critério geral 11). */
    errors: {
      nameRequired: string;
      nameTooLong: string;
      nameDuplicate: string;
      descriptionTooLong: string;
      productTypesRequired: string;
      modelMissing: string;
      deleteInUse: string;
      deleteBase: string;
    };
    /** Motivo da atualização do modelo no histórico. Marcador: {version}. */
    history: { modelReason: string };
    /** Rótulos dos campos no histórico (C-04). */
    historyFields: {
      name: string;
      description: string;
      direction: string;
      item_kind: string;
      purchase_use: string;
      generates_financial: string;
      moves_stock: string;
      accepted_product_types: string;
      origin: string;
      model_version: string;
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
