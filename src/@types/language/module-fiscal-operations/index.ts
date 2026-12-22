// src/@types/language/module-fiscal-operations/index.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — textos de Operações e Tipos de operação
// (Cadastros › Fiscais).
// Decisões do dono de 02/12/2026: os Tipos de operação são uma lista fixa da plataforma (só consulta); os
// efeitos são só "Gera financeiro" e "Movimenta estoque"; ~~"Finalidade"~~ virou "Uso da compra"; a
// Operação (a natureza de operação evoluída) nasce de um modelo, avisa duplicidade e ganha "Categoria
// financeira padrão" e "Exige ordem de compra na entrada".
// -----------------------------------------------------------------------------

/** As 14 características do Tipo de operação (13 do ERP + "Frete"; ajustes fiscais de 18–21/12/2026). */
type OperationTypeCharacteristicText =
  | 'is_kit'
  | 'is_consumption'
  | 'is_goods_transfer'
  | 'is_fixed_asset_transfer'
  | 'is_service'
  | 'is_bonus'
  | 'is_return'
  | 'is_fixed_asset'
  | 'creates_fixed_asset'
  | 'is_simple_shipment'
  | 'is_future_delivery'
  | 'is_third_party_owned'
  | 'is_held_by_third_party'
  | 'is_freight';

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
      /**
       * Colunas (ajustes fiscais 18–21/12/2026, como o oficial): saíram Direção, Produto ou serviço, Gera e Tipos de
       * produto aceitos; entrou Características.
       */
      table: {
        name: string;
        purchaseUse: string;
        characteristics: string;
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
        /** 18–21/12/2026: as 14 características e o "Uso da compra" (seção Compra, em todo Tipo). */
        characteristics: string;
        purchase: string;
      };
      noLinks: string;
      noOperations: string;
      inactive: string;
      /** 21/12/2026: 3ª aba "Relacionados". */
      tabs: { data: string; history: string; related: string };
      fields: {
        name: string;
        description: string;
        model: string;
        modelVersion: string;
        noModel: string;
        purchaseUse: string;
        stock: string;
        /** Leitura: "Informado em cada Operação". */
        stockValue: string;
        /** Só no tipo criado do zero. */
        stockSuggested: string;
      };
      /** Marcadores: {version}, {date}. */
      modelVersion: string;
      /** Marcador: {version}. Também no histórico. */
      modelVersionShort: string;
      hints: { purchaseUse: string; stockSuggested: string };
      placeholders: { name: string; description: string; purchaseUse: string };
      /** Rótulos das 14 características (ordem do ERP), também no histórico e na comparação. */
      characteristicLabels: Record<OperationTypeCharacteristicText, string>;
      /** Dica de cada característica (o que o Sim significa). */
      characteristicHints: Record<OperationTypeCharacteristicText, string>;
      /** Característica ligada e travada pelo uso da compra. Marcador: {use}. */
      characteristicImposed: string;
      /** Nota do "Uso da compra" com o motivo do estado do campo. Marcadores: {use}, {characteristic}. */
      purchaseUseNote: {
        locked: { is_bonus: string; is_fixed_asset: string; is_consumption: string };
        derivedOpen: string;
        never: { is_return: string; is_goods_transfer: string; is_fixed_asset_transfer: string };
        open: string;
        existingValue: string;
      };
      /** Avisos de combinação das características (amarelo; avisam e deixam salvar). */
      warnings: {
        title: string;
        readTitle: string;
        items: {
          thirdPartyBoth: string;
          shipmentAndFutureDelivery: string;
          transferBoth: string;
          assetCreationMisplaced: string;
          transferAndReturn: string;
          consumptionAndAsset: string;
        };
      };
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
      modelMissing: string;
      deleteInUse: string;
      deleteBase: string;
    };
    /** Motivo da atualização do modelo no histórico. Marcador: {version}. */
    history: { modelReason: string };
    /**
     * Rótulos dos campos no histórico (C-04). 18–21/12/2026: sem Direção, Produto ou serviço, Gera financeiro e Tipos
     * de produto aceitos; as características vêm de `detail.characteristicLabels`; os relacionados viram uma linha
     * "Tipo relacionado incluído/excluído: {número} – {nome}".
     */
    historyFields: {
      name: string;
      description: string;
      purchase_use: string;
      moves_stock: string;
      origin: string;
      model_version: string;
      related_added: string;
      related_removed: string;
    };
    /**
     * Aba "Relacionados" (decisão 19 = A do dono, 21/12/2026): relação informativa entre tipos da empresa. Marcador
     * {type} = "número – nome".
     */
    related: {
      hint: string;
      tableLabel: string;
      columns: { type: string; status: string; reason: string; createdAt: string; createdBy: string; actions: string };
      unknownType: string;
      active: string;
      inactive: string;
      empty: string;
      loadError: string;
      retry: string;
      add: string;
      remove: string;
      removeAria: string;
      addDialog: {
        title: string;
        typeLabel: string;
        typePlaceholder: string;
        noOptions: string;
        optionsError: string;
        reasonLabel: string;
        reasonPlaceholder: string;
        cancel: string;
        confirm: string;
      };
      removeDialog: {
        title: string;
        description: string;
        reasonLabel: string;
        reasonPlaceholder: string;
        cancel: string;
        confirm: string;
      };
      errors: { typeRequired: string; reasonMin: string; self: string; duplicate: string; generic: string };
      addedToast: string;
      removedToast: string;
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
        /** 19/12/2026: Entrada/Saída da Operação (obrigatória, sempre editável). */
        direction: string;
        operationType: string;
      };
      placeholders: {
        template: string;
        name: string;
        description: string;
        financialCategory: string;
        direction: string;
        operationType: string;
      };
      /** Textos de ajuda novos de 19/12/2026 (front oficial, `languageOperations.ts`). */
      hints: { operationType: string; direction: string };
      /**
       * Decisão "A" (19/12/2026): aviso amarelo quando a direção contraria a natureza do Tipo (nunca bloqueia).
       * Marcadores: {type}, {direction}. `savedTitle` = título do aviso no diálogo de salvar.
       */
      typeNature: { warning: string; savedTitle: string; directions: { entrada: string; saida: string } };
      validation: {
        templateRequired: string;
        directionRequired: string;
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
