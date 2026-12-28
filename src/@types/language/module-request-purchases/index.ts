// src/@types/language/module-request-purchases/index.ts
// -----------------------------------------------------------------------------
// Interface de tradução do módulo "Solicitação de Compras" (RequestPurchase —
// Administrativo / Suprimentos, esteira 97-Esteiras/022, TASK-RP-FE-03).
// Mirror estrutural de `ModuleFunctions`/`ModuleEquipments` (chave singular
// `requestPurchase`, mesmo padrão de `function`/`equipment`).
//
// ⚠️ Correção de premissa (transparência): a ficha da Tarefa sugeria o
// namespace aninhado `administrativo.solicitacao`, mirror de uma suposta
// convenção "administrativo.funcoes". Verificação real contra
// `@/@types/language/index.d.ts`: NÃO existe nenhum namespace `administrativo`
// — todos os módulos (`functions`, `equipments`, `harvests`, etc.) são chaves
// PLANAS de primeiro nível em `LanguageDate`. Este arquivo segue a convenção
// real (chave plana `requestPurchases`), não a suposição da ficha — mesma
// classe de divergência já registrada no contrato de tela §2 (Autorizadores).
//
// `singularLabel`/`pluralLabel` alimentam `queryKey.requestPurchases.*`
// (`TASK-RP-FE-04`, convenção canônica derivada da tradução — NUNCA string
// literal). O conteúdo mora em
// src/constants/languages/{idioma}/languageRequestPurchases.ts.
// -----------------------------------------------------------------------------

export interface ModuleRequestPurchases {
  requestPurchase: {
    singularLabel: string;
    pluralLabel: string;
    /** Rótulo do módulo (heading de menu/breadcrumb) — mirror
     *  `languageGB.administrativo.titleModule` quando existir; aqui criado
     *  localmente (nenhum `titleModule` genérico foi encontrado em
     *  `@/@types/language/index.d.ts` para reaproveitar). */
    titleModule: string;

    // ============================================
    // LEGENDA DE STATUS (`TASK-CQ-FE-15`) — mirror do legado
    // `request-purchase/_legend.blade.php` (`trad.var_legenda`), achado de
    // homologação: perdida na migração da listagem (`FE-13`). Componente
    // dedicado (`RequestPurchaseStatusLegend.tsx`) reutilizável entre as
    // listagens de RequestPurchase — wired nesta Tarefa só em "Cotações".
    // ============================================
    legend: {
      label: string;
    };

    // ============================================
    // LISTAGEM (`TASK-RP-FE-08`)
    // ============================================
    list: {
      pageTitle: string;
      pageSubtitle: string;
      table: {
        code: string;
        type: string;
        /** "Dt. Pedido" (ex-"Data da Solicitação") — só o rótulo mudou, o
         *  dado continua sendo `request_date`. */
        requestDate: string;
        /** "Descrição/Chamado" (ex-"Justificativa") — só o rótulo mudou, o
         *  dado continua sendo `justification`. */
        justification: string;
        /** ADITIVO — coluna "Duração", dado `duration_label`. */
        duration: string;
        /** ADITIVO — coluna "Solicitante", dado `user.name`. */
        requester: string;
        /** "Responsável Atual" (ex-"Responsável") — só o rótulo mudou, o
         *  dado continua sendo `responsible.name`. */
        responsible: string;
        /** ADITIVO — coluna "Fazenda", dado `farm.description`. */
        farm: string;
        status: string;
        priority: string;
        /** ADITIVO (TASK-CQ-FE-02, hub de Cotações) — coluna "Cotações",
         *  dado `quotations_count` (`RequestPurchaseResource::whenCounted`,
         *  só presente em `index()` — mirror `depreciations_count`). */
        quotations: string;
        actions: {
          view: string;
          edit: string;
          delete: string;
        };
      };
      emptyState: {
        titleEmpty: string;
        titleFiltered: string;
        descriptionEmpty: string;
        descriptionFiltered: string;
        cta: string;
      };
      deletedToast: string;
      /** 081/FE-05 — confirmação de exclusão com os literais do legado. */
      deleteConfirm: {
        title: string;
        description: string;
        confirm: string;
        cancel: string;
      };
    };

    // ============================================
    // FILTRO (drawer da listagem)
    // ============================================
    filter: {
      title: string;
      search: string;
      searchPlaceholder: string;
      type: string;
      status: string;
      dateFrom: string;
      dateTo: string;
      /** ADITIVO (TASK-CQ-FE-02, hub de Cotações, CL-058/CL-059) — 4 campos
       *  que faltavam no drawer (`SelectAsyncPaginate`/`Select`, mirror
       *  `FilterSideRomaneios.tsx`). `farm`/`requester`/`responsible` usam
       *  `*_uuid`+`*_label` companion no `RequestPurchaseFilterForm`
       *  (re-hidratação sem request extra, mesmo padrão de
       *  `TransferFilterForm`). */
      farm: string;
      requester: string;
      priority: string;
      responsible: string;
    };

    // ============================================
    // FORMULÁRIO ÚNICO (abas: Dados Gerais / Itens / Anexos / Histórico, `TASK-RP-FE-09`)
    // ============================================
    form: {
      title: { create: string; edit: string; view: string };
      subtitle: { create: string; edit: string; view: string };
      tabs: {
        general: string;
        items: string;
        attachments: string;
        history: string;
        /** ADITIVO (TASK-CQ-FE-03) — 5ª aba "Cotações", AUSENTE em modo
         *  criação (mesma regra de `history`). Conteúdo real da aba mora em
         *  `languageGB.requestQuotations.requestQuotation.tab.*`; esta chave
         *  é só o RÓTULO do `Tabs.Trigger` no formulário do pai. */
        quotations: string;
      };
      /** Seções da aba Dados Gerais (redesenho 25/11/2026). */
      sections: {
        identification: string;
        details: string;
      };
      /** Faixa de situação no topo da ordem: "Responsável atual". */
      statusBar: {
        responsible: string;
        /** Protótipo da OC (etapas, fornecedor e comprador no topo). */
        stepsAriaLabel: string;
        steps: {
          pedido: string;
          ciencia: string;
          cotacao: string;
          aprovacao: string;
          compra: string;
          recebimento: string;
          encerrada: string;
        };
        stepSkipped: string;
        profiles: { simples: string; padrao: string; completo: string };
        provider: string;
        buyer: string;
        notDefined: string;
      };
      /** Protótipo da OC, lote 2 (itens com saldo, previsão de entrega, entrega). */
      prototype: {
        items: {
          product: string;
          quantity: string;
          unitPrice: string;
          total: string;
          received: string;
          balance: string;
          forecast: string;
          orderTotal: string;
        };
        forecast: {
          label: string;
          late: string;
          change: string;
          dialogTitle: string;
          newDate: string;
          justification: string;
          justificationPlaceholder: string;
          confirm: string;
          cancel: string;
          toastTitle: string;
        };
        delivery: {
          tab: string;
          freightType: string;
          cif: string;
          fob: string;
          place: string;
          carrier: string;
          unloading: string;
          yes: string;
          no: string;
          note: string;
          empty: string;
        };
        approvals: {
          title: string;
          level: string;
          approver: string;
          status: string;
          date: string;
          note: string;
          approved: string;
          rejected: string;
          pending: string;
        };
        links: {
          tab: string;
          origin: string;
          derived: string;
          code: string;
          justification: string;
          noOrigin: string;
          noDerived: string;
          noneShort: string;
        };
        /** Reunião de 01/12/2026 (Onda 4): a Cotação como entidade e tela própria. */
        quotationEntity: {
          listTitle: string;
          listSubtitle: string;
          newButton: string;
          viewsAriaLabel: string;
          /** 02/12/2026 (objeto único): a finalizada já é Ordem; ~~`finalizadas`~~ deu lugar a `canceladas`. */
          views: { andamento: string; canceladas: string; todas: string };
          originAriaLabel: string;
          origins: { todas: string; solicitacao: string; direta: string };
          searchPlaceholder: string;
          empty: string;
          statuses: {
            aberta: string;
            em_analise: string;
            /** Onda 6 (02/12/2026). */
            aguardando_aprovacao: string;
            /** Fusão com Autorizadores (02/12/2026): ciência do encarregado, perfil Completo. */
            aguardando_ciencia: string;
            finalizada: string;
            cancelada: string;
          };
          columns: {
            status: string;
            code: string;
            description: string;
            origin: string;
            operation: string;
            invited: string;
            answered: string;
            lowest: string;
            deadline: string;
          };
          direct: string;
          answeredOf: string;
          detailTitle: string;
          detailSubtitle: string;
          back: string;
          generalTitle: string;
          farm: string;
          buyer: string;
          date: string;
          deadline: string;
          operation: string;
          profile: string;
          noDeadline: string;
          originTitle: string;
          originFrom: string;
          /** 02/12/2026 (objeto único): a etapa Solicitação do mesmo pedido — data e solicitante. */
          originRequest: string;
          originDirect: string;
          /** 02/12/2026: a Cotação herda a Operação da Solicitação e pode trocar enquanto Aberta. */
          operationHint: string;
          operationChanged: string;
          itemsTitle: string;
          item: string;
          quantity: string;
          suppliersTitle: string;
          ordersTitle: string;
          noOrders: string;
          orderProvider: string;
          orderStatus: string;
          orderItems: string;
          orderTotal: string;
          coverageTitle: string;
          requested: string;
          ordered: string;
          pending: string;
          stepsAriaLabel: string;
          finishButton: string;
          finishTitle: string;
          finishSupplier: string;
          finishConfirm: string;
          finishCancel: string;
          finishDone: string;
          /**
           * 08/12/2026 (decisão do dono): aprovação por PROPOSTA do fornecedor. ~~`finishDescription`,
           * `finishPrice`, `finishNoOne`, `finishNone`, `finishSummary`, `finishWithout`, `finishErrors`~~ (o
           * vencedor por item) saíram.
           */
          proposals: {
            coverage: string;
            useSuggestion: string;
            attribute: string;
            overviewTitle: string;
            overviewPriceTitle: string;
            overviewLowest: string;
            overviewEmpty: string;
            overviewNotQuoted: string;
            approve: string;
            quotedItems: string;
            quotedOf: string;
            itemsTotal: string;
            freight: string;
            discount: string;
            total: string;
            delivery: string;
            days: string;
            payment: string;
            validUntil: string;
            acceptsPartial: string;
            acceptsPartialHint: string;
            yes: string;
            no: string;
            viewItems: string;
            hideItems: string;
            itemsOf: string;
            itemsSearch: string;
            itemsEmpty: string;
            unitPrice: string;
            destination: string;
            inOrder: string;
            leaves: string;
            conflictsTitle: string;
            conflictKeep: string;
            conflictLeaves: string;
            conflictChoose: string;
            blocked: string;
            pending: string;
            noProposals: string;
            nextRound: string;
            nextRoundItems: string;
            roundOf: string;
            errors: { empty: string; unresolved: string; impossible: string };
          };
          /** 08/12/2026 (perfil Simples): "Aceitar e cotar" agrupado pelo fornecedor padrão do produto. */
          acceptGroups: {
            title: string;
            confirm: string;
            sameSupplier: string;
            supplierPlaceholder: string;
            apply: string;
            order: string;
            supplier: string;
            items: string;
            total: string;
            noSupplier: string;
            search: string;
            selectAll: string;
            selected: string;
            moveTo: string;
            move: string;
            assignAll: string;
            assign: string;
            pending: string;
            viewItems: string;
            hideItems: string;
            itemsEmpty: string;
            operationOf: string;
            operationNotAccepted: string;
            errors: { operation: string; groupOperation: string; notAccepted: string };
            done: string;
          };
          /** 08/12/2026: aviso na Ordem quando o mesmo pedido gerou mais de uma. */
          generatedOrders: { fromRequest: string; fromQuotation: string; current: string };
          newTitle: string;
          newSubtitle: string;
          description: string;
          descriptionPlaceholder: string;
          suppliers: string;
          suppliersHint: string;
          addItem: string;
          removeItem: string;
          create: string;
          created: string;
          newErrors: { farm: string; operation: string; suppliers: string; items: string };
          acceptButton: string;
          acceptTitle: string;
          acceptDescription: string;
          acceptSimple: string;
          acceptConfirm: string;
          acceptAskTitle: string;
          acceptAsk: string;
          acceptAskSimple: string;
          acceptAskGroups: string;
          acceptAskYes: string;
          acceptDone: string;
          acceptErrors: { operation: string; suppliers: string };
          // ~~convertedTitle, convertedText, openQuotation, linksTitle, noQuotation~~ (Onda 4: "Convertida
          // em cotação") — 02/12/2026: o objeto muda de etapa; o aviso é o `stage` (abaixo).
          /** Onda 5 (02/12/2026, sobras da Onda 4): cancelar a Cotação e adicionar fornecedor no protótipo. */
          cancelButton: string;
          cancelTitle: string;
          cancelDescription: string;
          cancelNote: string;
          addProviderTitle: string;
          addProviderDescription: string;
          addProviderLabel: string;
          addProviderConfirm: string;
          addProviderDone: string;
          addProviderNone: string;
          /** Onda 6 (02/12/2026): faixa de cotação, alçada e aprovação da Cotação. */
          finishRoutes: { direct: string; auto: string; approval: string; noRule: string; noApprover: string };
          finishConfirmApproval: string;
          finishSentToApproval: string;
          parametersTitle: string;
          valueLabel: string;
          valueHint: string;
          quoteBandLabel: string;
          quoteRequired: string;
          quoteNoMinimum: string;
          quoteMissing: string;
          approvalLabel: string;
          approvalAuto: string;
          approvalTier: string;
          approvalNoRule: string;
          approvalSimple: string;
          quoteGroup: string;
          awardedTitle: string;
          awardedItem: string;
          awardedQuantity: string;
          awardedUnitPrice: string;
          awardedTotal: string;
          awardedFreight: string;
          awardedDiscount: string;
          awardedProposalTotal: string;
          awardedGrandTotal: string;
          awardedPayment: string;
          awardedDelivery: string;
          awardedPartial: string;
          quoteBandRange: string;
          quoteRequiredLabel: string;
          quoteAnsweredLabel: string;
          quoteAnsweredValue: string;
          approvalGroup: string;
          approvalTypeLabel: string;
          approvalBandLabel: string;
          approvalRequiredLabel: string;
          approversLabel: string;
          openQuoteBands: string;
          openApprovalTiers: string;
          approvalWaiting: string;
          rejectTitle: string;
          rejectDescription: string;
          finishedToast: string;
          approvalLogTitle: string;
          /**
           * Fusão com Autorizadores (02/12/2026): aprovadores só nas fazendas que controlam e a ciência do
           * encarregado do solicitante como etapa própria (perfil Completo).
           */
          finishScience: string;
          finishSentToScience: string;
          approvalNoApprover: string;
          scienceLabel: string;
          scienceNeeded: string;
          scienceNoSupervisor: string;
          scienceNotInProfile: string;
          scienceTitle: string;
          scienceWaiting: string;
          /**
           * 02/12/2026: a ciência não aprova; a 1ª aprovação é de um aprovador liberado da faixa e, na dupla
           * aprovação, a 2ª é do encarregado de quem aprovou; o valor que vale é o total escolhido.
           */
          scienceNotApproval: string;
          finishQuotes: string;
          finishChosenBand: string;
          supervisor: string;
          acknowledgeAs: string;
          returnAs: string;
          returnTitle: string;
          returnDescription: string;
          acknowledgedToast: string;
        };
        /**
         * 02/12/2026: painel comum da rodada de aprovação pela alçada (Cotação e Ordem avulsa,
         * `ApprovalRoundPanel`). Os textos próprios de cada tela (resumo, recusa, histórico) ficam nela.
         */
        approvalRound: {
          approvalTitle: string;
          approver: string;
          decision: string;
          decidedAt: string;
          decisionNote: string;
          approveAs: string;
          rejectAs: string;
          decisionApproved: string;
          decisionRejected: string;
          decisionPending: string;
          decisionAcknowledged: string;
          decisionReturned: string;
          viaScience: string;
          approvedToast: string;
          approvalWaitingFor: string;
          approvalHierarchyHint: string;
          approvalChainHint: string;
          approvalTurnSupervisor: string;
          approvalNoSupervisor: string;
          approvalSupervisorFarm: string;
          approvalSupervisorOf: string;
        };
        purchaseOrder: {
          listTitle: string;
          listSubtitle: string;
          viewsAriaLabel: string;
          /** 02/12/2026: "Em aprovação" — a avulsa acima da aprovação automática, enquanto aguarda a alçada. */
          views: { abertas: string; aprovacao: string; recebidas: string; todas: string };
          originAriaLabel: string;
          /** Onda 4 (01/12/2026): a Ordem nasce de uma Cotação ou é avulsa. */
          origins: { todas: string; cotacao: string; avulsa: string };
          searchPlaceholder: string;
          empty: string;
          status: string;
          code: string;
          provider: string;
          // ~~`quotation` (coluna "Cotação", Onda 4)~~ — 02/12/2026: a coluna é "Origem" (`originTab`).
          farm: string;
          forecast: string;
          forecastPending: string;
          total: string;
          standalone: string;
          detailTitle: string;
          detailSubtitle: string;
          back: string;
          generalTitle: string;
          contact: string;
          date: string;
          changeForecast: string;
          setForecast: string;
          forecastHint: string;
          originTitle: string;
          originFrom: string;
          originStandalone: string;
          /** 02/12/2026: o filho por fornecedor mostra o pai ("0022-2" → "0022"). */
          originSplit: string;
          originSplitShort: string;
          originParent: string;
          itemsTitle: string;
          item: string;
          quantity: string;
          unitPrice: string;
          forecastDialogTitle: string;
          cancel: string;
          save: string;
          forecastSaved: string;
          newButton: string;
          newTitle: string;
          newSubtitle: string;
          addItem: string;
          removeItem: string;
          create: string;
          created: string;
          deliveryHint: string;
          paymentHint: string;
          installmentsCount: string;
          firstDue: string;
          intervalDays: string;
          /** Reunião de 01/12/2026 (Onda 2): Operação no lugar da categoria. */
          operation: string;
          /** Onda 5 (02/12/2026): aba Origem no fim, com a Cotação de origem. */
          originTab: string;
          originQuotation: string;
          originQuotationDate: string;
          originBuyer: string;
          /** Onda 5: Operação por linha, compra + bonificação, total financeiro e saldo. */
          itemOperation: string;
          itemOperationSame: string;
          /** Onda F7b fiscal (03/12/2026): Operação por linha também na Ordem gerada pela Cotação. */
          lineOperationAria: string;
          lineOperationSaved: string;
          /** Recusas da regra `lineOperationProblem` (as mesmas do simulador). */
          lineOperationLocked: string;
          lineOperationClass: string;
          bonusTag: string;
          bonusHint: string;
          addBonus: string;
          financialTotal: string;
          bonusTotal: string;
          balanceColumn: string;
          withBalance: string;
          noBalance: string;
          /** Onda 5: parcelas em tabela editável na Ordem avulsa. */
          installmentsTitle: string;
          installmentsAuto: string;
          installmentsEdited: string;
          installmentsEmpty: string;
          recalcInstallments: string;
          /**
           * Decisão do dono (02/12/2026): a avulsa acima da aprovação automática passa pela alçada — rodada
           * (resumo, recusa, histórico), o motivo da recusa e o caminho mostrado na criação, antes de salvar.
           */
          approvalWaiting: string;
          rejectTitle: string;
          rejectDescription: string;
          approvalLogTitle: string;
          approvalDone: string;
          rejectionNote: string;
          pathTitle: string;
          pathValue: string;
          pathPending: string;
          pathRoutes: { direct: string; auto: string; approval: string; noRule: string; noApprover: string };
          pathNoScience: string;
          createForApproval: string;
          createdForApproval: string;
          errors: {
            provider: string;
            farm: string;
            operation: string;
            items: string;
            itemIncomplete: string;
            paymentIncomplete: string;
            installmentIncomplete: string;
            installmentsMismatch: string;
          };
        };
        quotationMap: {
          title: string;
          subtitle: string;
          item: string;
          quantity: string;
          waiting: string;
          bestTotal: string;
          partial: string;
          subtotal: string;
          freight: string;
          discount: string;
          total: string;
          delivery: string;
          days: string;
          payment: string;
          close: string;
          noneComplete: string;
          /** 08/12/2026: ~~`bestByItem`, `bestByItemDetail`, `someItemMissing`~~ → sugestão por propostas. */
          suggestion: string;
          suggestionDetail: string;
          noSuggestion: string;
          validUntil: string;
          acceptsPartial: string;
          yes: string;
          no: string;
          answers: string;
          answersDetail: string;
          footnote: string;
          unavailable: string;
          unavailableCount: string;
          unavailableFootnote: string;
        };
        /** Origem num apontamento (28/12/2026). */
        fromAppropriation: { notice: string; view: string };
        duplicate: {
          button: string;
          dialogTitle: string;
          description: string;
          items: string;
          confirm: string;
          cancel: string;
          toastTitle: string;
          toastDescription: string;
        };
        payment: {
          tab: string;
          condition: string;
          installments: string;
          seq: string;
          dueDate: string;
          value: string;
          status: string;
          open: string;
          paid: string;
          expenses: string;
          freight: string;
          insurance: string;
          other: string;
          itemsTotal: string;
          expected: string;
          scheduled: string;
          matches: string;
          missing: string;
          over: string;
          empty: string;
        };
        invoices: {
          tab: string;
          issuer: string;
          number: string;
          series: string;
          issuedAt: string;
          enteredAt: string;
          value: string;
          total: string;
          orderTotal: string;
          empty: string;
          items: string;
        };
        // ~~receipt ("Registrar recebimento")~~ — decisões do dono de 02/12/2026 (leva 2 da Ordem): o saldo
        // só baixa pela nota vinculada (`invoiceLink`); a chegada física virou `conference`.
        costApportionment: {
          title: string;
          hint: string;
          noCostLines: string;
          item: string;
          category: string;
          classification: string;
          account: string;
          accountByCategory: string;
          costCenter: string;
          percent: string;
          value: string;
          origin: string;
          origins: {
            operation: string;
            product: string;
            service: string;
            provider: string;
            farm: string;
            adjusted: string;
            none: string;
          };
          classifications: { custeio: string; investimento: string };
          adjustedBy: string;
          noCategory: string;
          warehouseLine: string;
          purchaseLine: string;
          adjust: string;
          adjustTitle: string;
          adjustDescription: string;
          addRow: string;
          removeRow: string;
          save: string;
          cancel: string;
          saved: string;
          lineTotal: string;
          balance: { allocated: string; remaining: string; over: string; balanced: string };
          errors: { empty: string; category: string; costCenter: string; percent: string; sum: string };
          organizersHint: string;
          noOrganizerHint: string;
        };
        invoiceLink: {
          button: string;
          dialogTitle: string;
          description: string;
          number: string;
          series: string;
          issuedAt: string;
          provider: string;
          itemsTitle: string;
          noteItem: string;
          orderLine: string;
          ordered: string;
          received: string;
          balance: string;
          noteQuantity: string;
          orderPrice: string;
          notePrice: string;
          check: string;
          lineRef: string;
          removeItem: string;
          newItemProduct: string;
          newItemOperation: string;
          newItemAdd: string;
          checks: {
            ok: string;
            empty: string;
            unmatched: string;
            overBalance: string;
            priceAbove: string;
            priceBelow: string;
          };
          blocked: { supplier: string; duplicate: string; unmatched: string; overBalance: string; empty: string };
          approvalNotice: string;
          okNotice: string;
          value: string;
          confirm: string;
          confirmForApproval: string;
          cancel: string;
          numberRequired: string;
          linkedToast: string;
          approvalToast: string;
          approvalSummary: string;
          rejectTitle: string;
          rejectDescription: string;
          approvalDone: string;
        };
        conference: {
          button: string;
          dialogTitle: string;
          description: string;
          checkedBy: string;
          checkedAt: string;
          note: string;
          notePlaceholder: string;
          items: string;
          balance: string;
          concludes: string;
          concludesHint: string;
          confirm: string;
          cancel: string;
          toast: string;
          title: string;
          empty: string;
          when: string;
          who: string;
          what: string;
          concluded: string;
          errors: { person: string; date: string; items: string; overBalance: string };
        };
        actions: {
          cancelBalance: string;
          cancelBalanceTitle: string;
          cancelBalanceDescription: string;
          cancelItem: string;
          cancelItemTitle: string;
          cancelItemDescription: string;
          reopen: string;
          reopenTitle: string;
          reopenDescription: string;
          justification: string;
          justificationPlaceholder: string;
          confirm: string;
          cancel: string;
          toastDone: string;
          cancelled: string;
        };
        /**
         * Reunião de 01/12/2026 (Onda 2): produto ou serviço dos tipos legados. Decisão do dono de 02/12/2026:
         * ~~o campo "Produto ou serviço" da Solicitação (`label`, `placeholder`)~~ virou a Operação (`operation`).
         */
        itemKind: {
          names: { produto: string; servico: string };
        };
        /**
         * Decisão do dono (02/12/2026): o "tipo" da Solicitação e da Cotação é a Operação — campo da
         * Solicitação, coluna e filtro das listas.
         */
        operation: {
          label: string;
          placeholder: string;
          required: string;
          lockedOnEdit: string;
          /** Itens antes da Operação (no lugar de `itemsSection.chooseTypeFirst`). */
          chooseFirst: string;
        };
        /**
         * Decisão do dono (02/12/2026): Solicitação, Cotação e Ordem de compra são etapas de um mesmo
         * objeto — o nome de cada etapa, a coluna "Etapa" e o aviso "Este pedido agora está em <etapa>".
         */
        stage: {
          names: { solicitacao: string; cotacao: string; ordem: string };
          column: string;
          nowIn: string;
          open: string;
          movedToast: string;
        };
        settings: {
          pageTitle: string;
          pageSubtitle: string;
          /** 08/12/2026: título da área do fluxo, agora clicável ("Escolha como funciona o fluxo da sua fazenda"). */
          flowTitle: string;
          flowSubtitle: string;
          flowHint: string;
          flowCaption: { simples: string; padrao: string; completo: string };
          exceptionsTitle: string;
          exceptions: { rejected: string; partial: string; cancel: string; reopen: string };
          profileHint: string;
          /** Descrição longa de cada perfil, no hint do cartão do fluxo (08/12/2026). */
          profiles: { simples: string; padrao: string; completo: string };
          /** Etiqueta do perfil gravado ("Em uso"). */
          selected: string;
          /** 08/12/2026: etiqueta do perfil escolhido e ainda não salvo ("Selecionado"). */
          pendingSelection: string;
          /** Onda 6 (02/12/2026): aviso ao trocar o perfil ("o que está pendente segue no fluxo novo"). */
          profileChanged: string;
          approvalTitle: string;
          autoApprove: string;
          autoApproveHint: string;
          autoValue: string;
          autoPeriod: string;
          autoCounting: string;
          autoPeriods: { diario: string; semanal: string; mensal: string; anual: string };
          autoCountings: { corridos: string; fechado: string };
          autoWindowExample: string;
          /** Onda 6: "Quem aprova", lido das Alçadas de aprovação cadastradas (no lugar da tabela fixa). */
          whoTitle: string;
          whoHint: string;
          typeColumn: string;
          levelColumn: string;
          rangeColumn: string;
          whoColumn: string;
          requiredColumn: string;
          requiredOf: string;
          noRules: string;
          openApprovalTiers: string;
          /** 02/12/2026: o perfil Completo diz que a ciência é do encarregado do solicitante, depois da cotação. */
          scienceNote: string;
          openApprovers: string;
          save: string;
          toastTitle: string;
          toastDescription: string;
        };
        /** Onda 6 (02/12/2026): Faixas de cotação e Alçadas de aprovação (e o que as duas telas dividem). */
        parameters: {
          upTo: string;
          between: string;
          above: string;
          anyValue: string;
          addBand: string;
          removeBand: string;
          limitLabel: string;
          lastBandHint: string;
          /** 07/12/2026: onde a faixa começa (só leitura; um centavo acima do fim da anterior). */
          fromLabel: string;
          /** 07/12/2026: aviso quando as faixas mudam de ordem ou se juntam pelo valor. */
          bandsArranged: string;
          bandErrors: { empty: string; limit: string; order: string; minQuotes: string };
          save: string;
          cancel: string;
          saved: string;
          quoteBands: {
            pageTitle: string;
            pageSubtitle: string;
            bandsTitle: string;
            bandsHint: string;
            band: string;
            minQuotes: string;
          };
          approvalTiers: {
            pageTitle: string;
            pageSubtitle: string;
            rulesTitle: string;
            rulesHint: string;
            addRule: string;
            removeRule: string;
            operationType: string;
            operationTypePlaceholder: string;
            level: string;
            approvers: string;
            approversPlaceholder: string;
            required: string;
            requiredHint: string;
            empty: string;
            openAuthorizers: string;
            /** 02/12/2026: aprovador inativo que ainda está na faixa. */
            inactiveApprover: string;
            /** 02/12/2026: dupla aprovação exige encarregado vinculado (link para a ficha). */
            openApproverFile: string;
            /** 02/12/2026 (pedido do dono): níveis como linha de cadastro (campos acima) + tabela. */
            noLimitPlaceholder: string;
            limitTooltip: string;
            addLevel: string;
            saveLevel: string;
            columns: { level: string; range: string; approvers: string; required: string; actions: string };
            levelsAriaLabel: string;
            editing: string;
            editLevel: string;
            removeLevel: string;
            noLevels: string;
            merged: string;
            openTopHint: string;
            openFile: string;
            draftErrors: { limit: string; approvers: string; required: string };
            /** Avisos na linha do nível (só `supervisor`/`supervisorChain` bloqueiam o salvar). */
            issues: { supervisor: string; supervisorChain: string; inactive: string; noFarm: string };
            errors: {
              editing: string;
              type: string;
              duplicate: string;
              empty: string;
              limit: string;
              order: string;
              approvers: string;
              required: string;
              supervisor: string;
              supervisorChain: string;
            };
          };
          /** Fusão com Autorizadores (02/12/2026): o cadastro de Aprovadores (lista e ficha). */
          approvers: {
            listTitle: string;
            listSubtitle: string;
            newButton: string;
            searchPlaceholder: string;
            empty: string;
            columns: {
              person: string;
              farms: string;
              supervises: string;
              places: string;
              organizer: string;
              status: string;
            };
            supervisesCount: string;
            nobody: string;
            placesSummary: string;
            noPlaces: string;
            yes: string;
            no: string;
            active: string;
            inactive: string;
            newTitle: string;
            editTitle: string;
            formSubtitle: string;
            person: string;
            personPlaceholder: string;
            personHint: string;
            activeLabel: string;
            activeHint: string;
            organizerLabel: string;
            organizerHint: string;
            farmsTitle: string;
            farmsHint: string;
            farmsLabel: string;
            farmsSearch: string;
            supervisesTitle: string;
            supervisesHint: string;
            supervisesLabel: string;
            supervisesSearch: string;
            selectedCount: string;
            noneFound: string;
            selectAll: string;
            clearSelection: string;
            selectedOfTotal: string;
            orphanWarning: string;
            /** 02/12/2026: dupla aprovação — quem é encarregado desta pessoa e os avisos. */
            supervisedBy: string;
            supervisedByNone: string;
            noSupervisorWarning: string;
            breaksDoubleApproval: string;
            placesTitle: string;
            placesHint: string;
            placeLine: string;
            placesEmpty: string;
            placesInactive: string;
            openTiers: string;
            save: string;
            cancel: string;
            delete: string;
            saved: string;
            deleted: string;
            notFound: string;
            errors: { person: string; duplicate: string; farms: string; self: string };
          };
        };
      };
      fields: {
        type: string;
        requestDate: string;
        justification: string;
        description: string;
        priority: string;
        authorizer: string;
        harvest: string;
        nfe: string;
        observation: string;
        /** 081/FE-05 — "Solicitante" somente leitura. */
        requester: string;
        /** UT-000743 — "Código" somente leitura (criar/editar/visualizar). */
        code: string;
      };
      placeholders: {
        type: string;
        justification: string;
        description: string;
        authorizer: string;
        harvest: string;
        nfe: string;
        observation: string;
      };
      itemsSection: {
        addButton: string;
        removeButton: string;
        emptyLabel: string;
        /** Sem tipo escolhido não dá para adicionar item: diz onde escolher. */
        chooseTypeFirst: string;
        /** "Item {n}" — cabeçalho de cada linha. */
        rowLabel: string;
        fields: {
          product: string;
          quantity: string;
          amount: string;
          name: string;
          nif: string;
          phone: string;
          /** ADITIVO — gap de caminho-de-escrita corrigido (Doc Bruta
           *  `RequestPurchase-Doc-Bruta.md` §12): visível/obrigatório em 8 dos
           *  11 tipos (P/M/U/S/A/R/F/E). */
          description: string;
          /** ADITIVO — visível/OPCIONAL somente no tipo Serviço (S). */
          observation: string;
          serviceDescription: string;
          /** 081/FE-05 — rótulo de C/B (legado: "Descrição de serviços"). */
          contractServiceDescription: string;
          dailyQuantity: string;
          deliveryDate: string;
        };
      };
      attachmentsSection: {
        addButton: string;
        removeButton: string;
        emptyLabel: string;
        fields: {
          name: string;
          file: string;
        };
        /** ⚠️ ADITIVO (`TASK-RP-FE-07`) — `TASK-RP-FE-03` não abriu chaves
         *  para os textos internos do `FileUpload` (dropzone/troca/
         *  substituição/erros de tipo-tamanho), mesma classe de aditivo já
         *  registrada em `itemStatusOptions` (`TASK-RP-FE-02`). Sem estas
         *  chaves, `RequestAttachmentRow.tsx` teria que renderizar os
         *  defaults em inglês hard-coded do componente (`FileUpload.tsx`,
         *  "nunca renderizados em produção" por convenção do projeto) — o
         *  que violaria a regra de zero string literal. Mirror
         *  `EquipamentoAnexosTab`/`languageEquipments.ts.form.attachmentRow`. */
        fileUpload: {
          dropzoneTitle: string;
          dropzoneDraggingTitle: string;
          changeFileLabel: string;
          removeFileLabel: string;
          replaceFileLabel: string;
          existingFileLabel: string;
          errorTypeMessage: string;
          errorSizeMessage: string;
        };
      };
      historySection: {
        emptyLabel: string;
        columns: {
          status: string;
          justify: string;
          user: string;
          date: string;
          /** 081/FE-05 — "Tempo Gasto" (`elapsed_label` da API). */
          elapsed: string;
        };
      };
      /** 081/FE-05 — avisos e confirmações das linhas de item/anexo (legado). */
      guards: {
        addBlockedTitle: string;
        addBlockedDescription: string;
        removeConfirmTitle: string;
        removeConfirmDescription: string;
        removeConfirm: string;
        removeCancel: string;
        lastItemTitle: string;
        lastItemDescription: string;
        productAdd: string;
        productEdit: string;
      };
      /** 081/FE-05 — seções extras da visualização. */
      viewSections: {
        classification: string;
        classificationOptions: { N: string; C: string; O: string };
        financialDueDate: string;
        finalizationNote: string;
        responsible: string;
        duration: string;
        priority: string;
        type: string;
        authorizationTitle: string;
        authorizationDate: string;
        finalJustification: string;
        authorizer: string;
        receiptTitle: string;
        receiptDate: string;
        receiptNote: string;
        childrenTitle: string;
        ratioTitle: string;
        ratioCategory: string;
        ratioCenter: string;
        ratioPercent: string;
        approvedQuotationTitle: string;
        notInformed: string;
      };
      /** ⚠️ ADITIVO (`TASK-RP-FE-09`) — mesma classe de aditivo já registrada
       *  em `attachmentsSection.fileUpload`/`itemStatusOptions`: `TASK-RP-FE-03`
       *  não abriu chave para o texto explicativo do campo `type` travado
       *  (`disabled`) em modo edição (regra 14, imutabilidade) — sem ela, o
       *  formulário exibiria o campo desabilitado SEM nenhuma explicação ao
       *  usuário (violaria a leitura do dev da própria Tarefa: "não é
       *  ausência de permissão, é regra de negócio"). */
      hints: {
        typeLockedOnEdit: string;
        authorizerLoadError: string;
        /** UT-000743 — hint do código PREVISTO (modo criar). */
        codePreview: string;
        /** UT-000743 — falha/403 ao calcular o código previsto. */
        codePreviewUnavailable: string;
      };
      validation: {
        typeRequired: string;
        requestDateRequired: string;
        justificationRequired: string;
        justificationMaxLength: string;
        descriptionRequired: string;
        descriptionMaxLength: string;
        itemsMinOne: string;
        productRequiredForType: string;
        quantityRequiredForType: string;
        amountRequiredForType: string;
        nameRequiredForType: string;
        nifRequiredForType: string;
        phoneRequiredForType: string;
        descriptionRequiredForType: string;
        serviceDescriptionRequiredForType: string;
        dailyQuantityRequiredForType: string;
        attachmentFileRequiredForType: string;
        attachmentNameRequiredWithFile: string;
        nifMaxLength: string;
        phoneMaxLength: string;
        fileMaxLength: string;
        observationMaxLength: string;
        itemDescriptionMaxLength: string;
        itemServiceDescriptionMaxLength: string;
        itemObservationMaxLength: string;
        authorizerRequired: string;
        attachmentsMinOne: string;
        attachmentNameRequiredForType: string;
        attachmentNameMaxLength: string;
      };
    };

    // ============================================
    // AÇÕES DE TRÂMITE (receber/transferir/mudar status/finalizar/justificativa de cotação)
    // ============================================
    actions: {
      receiveToast: string;
      transferToast: string;
      changeStatusToast: string;
      finishToast: string;
      /** UT-000743 — toast do criar com o código DEFINITIVO (`{code}`). */
      createdWithCodeToast: string;
      quotationJustificationToast: string;
      transferJustifyRequired: string;
      changeStatusRequired: string;
      /** ⚠️ ADITIVO (`TASK-RP-FE-09`) — `TASK-RP-FE-03` só abriu os TOASTS de
       *  sucesso/erro das 5 ações de trâmite, não os RÓTULOS dos botões/
       *  diálogos que disparam cada ação (o formulário único, `TASK-RP-FE-09`,
       *  é quem primeiro precisa deles) — mesma classe de aditivo documentada
       *  em `form.attachmentsSection.fileUpload`. */
      receiveButton: string;
      transferButton: string;
      changeStatusButton: string;
      finishButton: string;
      quotationJustificationButton: string;
      transferDialogTitle: string;
      transferJustifyLabel: string;
      changeStatusDialogTitle: string;
      changeStatusNewStatusLabel: string;
      changeStatusJustifyLabel: string;
      quotationJustificationDialogTitle: string;
      quotationJustificationLabel: string;
    };

    // ============================================
    // OPÇÕES (fábricas em `@/constants/RequestPurchases/options`, `TASK-RP-FE-02`)
    // ============================================
    /** 11 labels — mirror `requestPurchaseType` enum. */
    typeOptions: {
      produto: string;
      servico: string;
      adiantamento: string;
      reembolso: string;
      diaria: string;
      empreitada: string;
      compraEfetuada: string;
      frete: string;
      manutencao: string;
      emergencial: string;
      despesaFixa: string;
    };

    /** 11 labels — mirror `requestPurchaseStatus` enum. */
    statusOptions: {
      solicitacao: string;
      cotacaoEmAndamento: string;
      aguardandoAprovacao: string;
      aguardandoCiencia: string;
      pedidoNaoAprovado: string;
      aguardandoCompra: string;
      compraEfetuada: string;
      compraRecebida: string;
      pedidoFinalizado: string;
      pedidoCancelado: string;
      analisarProcesso: string;
    };

    /** 3 labels — mirror `requestPurchasePriority` enum. */
    priorityOptions: {
      alta: string;
      media: string;
      baixa: string;
    };

    /** ⚠️ ADITIVO (`TASK-RP-FE-02`, mesma classe de aditivo já documentada em
     *  `ModuleEquipments.equipment.detail`/`.excel`): a ficha `TASK-RP-FE-03`
     *  não abriu labels próprios para o enum `RequestItemStatus` (só
     *  cabeçalho: type/status/priority) — mas a fábrica de opções de item
     *  (`request-item-status-options.ts`) exige rótulo derivado do i18n
     *  (regra de ouro, nunca string literal). 3 labels — mirror
     *  `requestItemStatus` enum. */
    itemStatusOptions: {
      pendente: string;
      entregue: string;
      cancelado: string;
    };

    // ============================================
    // "MEUS PROCESSOS" (`TASK-RP-FE-13`, GRUPO B) — reaproveita 100% do
    // `list.table`/`list.emptyState`/`filter` acima, só troca título/subtítulo
    // + `titleModule` dedicado (para derivar uma query-key/storageKey PRÓPRIA,
    // distinta de `requestPurchasesList`, evitando colisão de cache com a
    // listagem principal — `GetRequestPurchasesFE-04`/query-key.ts).
    // ============================================
    myProcesses: {
      /** Só para derivar `queryKey.requestPurchases.myProcessesList`/
       *  storageKey da grid — nunca renderizado. */
      titleModule: string;
      pageTitle: string;
      pageSubtitle: string;
      emptyState: {
        titleEmpty: string;
        descriptionEmpty: string;
      };
      /** ADITIVO (TASK-MP-FE-01, execução 039) — única coluna própria desta
       *  tela (o resto reaproveita `list.table.*`). */
      table: {
        quotationsReceived: string;
      };
      /** ADITIVO (TASK-MP-FE-01/02, execução 039) — ações de linha próprias
       *  desta tela (rótulo "Visualizar" substitui `list.table.actions.edit`
       *  aqui; "Voltar Etapa"/"Relatório SLA" reaproveitam o padrão já usado
       *  por `inPurchase`/`rejected`). */
      actions: {
        view: string;
        changeStatus: string;
        slaReport: string;
        /** ADENDO (`TASK-MP-FE-03`, decisão fechada do dono "replicar
         *  dropdown completo") — 2 chaves genuinamente NOVAS. As demais 5
         *  ações do dropdown completo (Excluir/Transferir/Informar Status/
         *  Sub Solicitação/Download) reusam `list.table.actions.delete`/
         *  `requestPurchase.actions.transferButton`/`inPurchase.actions.
         *  informStatus`/`createSubRequest`/`downloadPdf`, já existentes —
         *  sem chave nova para elas. */
        quote: string;
        sendForApproval: string;
        /** ADENDO (`TASK-MP-FE-04`, execução 039) — 2 chaves genuinamente
         *  NOVAS. "Editar" NÃO abre chave própria — reusa
         *  `list.table.actions.edit`, já existente (zero duplicação). */
        authorize: string;
        acknowledge: string;
      };
    };

    // ============================================
    // "REJEITADOS / CANCELADOS" (`TASK-RP-FE-13`, GRUPO B) — idem acima,
    // reaproveita `list.table`/`list.emptyState`/`filter`. Guard de rota/
    // permissão RESOLVIDO (GAP-UX-CPS-01, `97-Esteiras/036/GATE-DECISOES.md`)
    // — `request-purchases_view`, wired em `router/index.tsx`.
    // ============================================
    rejected: {
      titleModule: string;
      pageTitle: string;
      pageSubtitle: string;
      emptyState: {
        titleEmpty: string;
        descriptionEmpty: string;
      };
      actions: {
        /** ADITIVO (TASK-RC-FE-01, esteira 037) — "Relatório SLA" (mirror
         *  AM-01 do legado), SEMPRE visível (gate só por permissão
         *  `status-sla_report_view`, sem condição de status), navega para
         *  `/relatorios/suprimentos?uuid=${row.uuid}` (TASK-SLA-FE-02). */
        slaReport: string;
      };
    };

    // Tela única "Ordens de compra" (decisão do dono 24/11/2026): as listas de
    // Suprimentos viram visões (abas) de uma tela só. Ver
    // `pages/Administrativo/OrdensCompra`.
    hub: {
      pageTitle: string;
      pageSubtitle: string;
      viewsAriaLabel: string;
      views: {
        todas: string;
        minhas: string;
        responsabilidade: string;
        aprovar: string;
        cotacao: string;
        compra: string;
        recebimento: string;
        rejeitadas: string;
        canceladas: string;
      };
    };

    // ============================================
    // "COTAÇÕES" (`TASK-CQ-FE-13`) — hub `/administrativo/cotacoes`,
    // TENANT-WIDE (não user-scoped como `list`), filtro `status IN [1,2]`
    // (`listRequestPurchasesInQuotation`, mirror `rejected`/`listRejected`).
    // Reaproveita 100% do `list.table`/`list.emptyState`/`filter` acima, só
    // troca título/subtítulo + `titleModule` dedicado (query-key/storageKey
    // PRÓPRIA, evita colisão de cache com `requestPurchasesList`).
    // ============================================
    inQuotation: {
      /** Só para derivar `queryKey.requestPurchases.inQuotationList`/
       *  storageKey da grid — nunca renderizado. */
      titleModule: string;
      pageTitle: string;
      pageSubtitle: string;
      emptyState: {
        titleEmpty: string;
        descriptionEmpty: string;
      };
    };

    // ============================================
    // "COMPRAS" (`TASK-CPS-FE-01`, esteira 97-Esteiras/036) — fila
    // `/administrativo/compras`, TENANT-WIDE (mirror `inQuotation` acima,
    // filtro `in-purchase` server-side). Reaproveita `list.table`/
    // `list.emptyState`/`filter` — só troca título/subtítulo + `titleModule`
    // dedicado (query-key/storageKey PRÓPRIA) e acrescenta a coluna/ações/
    // dialogs específicos desta tela (Informar Status / Criar Sub
    // Solicitação).
    // ============================================
    inPurchase: {
      /** Só para derivar `queryKey.requestPurchases.inPurchaseList`/
       *  storageKey da grid — nunca renderizado. */
      titleModule: string;
      pageTitle: string;
      pageSubtitle: string;
      emptyState: {
        titleEmpty: string;
        descriptionEmpty: string;
      };
      /** Única coluna ADITIVA vs a listagem já existente (`duration_label`,
       *  reaproveita `list.table.*` para o resto). */
      table: {
        duration: string;
      };
      actions: {
        /** ADITIVO (TASK-CPS-FE-02) — "Ver Solicitação" (AM-03 do legado),
         *  SEMPRE visível, navega para `/administrativo/solicitacao/${uuid}`
         *  (rota já existente/funcional — mirror `Rejeitados/index.tsx`). */
        view: string;
        whatsapp: string;
        email: string;
        downloadPdf: string;
        /** ADITIVO (execução 081, T-081-FE-09) — título dos ícones de envio do
         *  pedido na linha (legado LM-09: "Enviar pedido de compras."). */
        sendOrder: string;
        informStatus: string;
        createSubRequest: string;
        /** ADITIVO (TASK-CPS-FE-06) — item do dropdown que abre o dialog de
         *  rollback genérico (`change-status`, REAPROVEITADO de
         *  `changeRequestPurchaseStatus`/`RequestPurchaseChangeStatusPayload`,
         *  já usado por `CreateOrUpdateSolicitacao.tsx`). O TÍTULO/rótulos do
         *  dialog em si reaproveitam `actions.changeStatus*` (nível de módulo,
         *  não `inPurchase.*`) — só este rótulo de MENU é próprio da fila. */
        changeStatus: string;
      };
      dialogs: {
        /** ADITIVO (TASK-CPS-FE-06) — só o estado "sem transições" é próprio
         *  da fila Compras (a busca de `available_status_transitions` é
         *  dedicada, via `getRequestPurchase(uuid)` no `onOpen`, porque a
         *  linha da grade — `RequestPurchaseListItem` — não carrega esse
         *  campo, só `RequestPurchaseData`, o detalhe). O resto do dialog
         *  reaproveita `actions.changeStatus*`. */
        changeStatus: {
          noTransitions: string;
        };
        informStatus: {
          title: string;
          fields: {
            status: string;
            financialDueDate: string;
            justify: string;
            itemDeliveryDates: string;
            /** ADITIVO (execução 081) — campos somente leitura e tabela de itens do legado. */
            code: string;
            responsible: string;
            itemsTitle: string;
            itemColumns: {
              item: string;
              quantity: string;
              description: string;
              deliveryDate: string;
            };
          };
          /** Rótulos FIXOS de 7/10 (não `statusOptions` genérico do módulo —
           *  esta transição só tem 2 destinos possíveis nesta ação). */
          statusOptions: {
            effected: string;
            cancelled: string;
          };
          validation: {
            statusRequired: string;
            justifyRequired: string;
            justifyMax: string;
          };
        };
        separate: {
          title: string;
          subtitle: string;
          selectAll: string;
          deselectAll: string;
          selectedCount: string;
          itemsMinError: string;
          confirmButton: string;
          /** ADITIVO (execução 081, PS11) — cabeçalho, movimentações e aviso da tela de separação do legado. */
          headerTitle: string;
          observation: string;
          finalizationNote: string;
          movementsTitle: string;
          quotationsTitle: string;
        };
      };
      toasts: {
        informStatusSuccess: string;
        separateSuccess: string;
        whatsappGenerating: string;
        emailQueued: string;
        pdfReady: string;
        /** ADITIVO (TASK-CPS-FE-02) — fallback de erro compartilhado pelas 3
         *  ações de despacho (WhatsApp/E-mail/PDF) quando a resposta do
         *  servidor não trouxer uma `message` de negócio aproveitável (mirror
         *  `errorFallback` de `RequestQuotationEmailBatchModal.tsx`). */
        actionError: string;
      };
    };

    /**
     * ADITIVO (execução 081, T-081-FE-01) — catálogo de Suprimentos com os
     * LITERAIS DO LEGADO (rótulos, ações, filtros, toasts e diálogos
     * compartilhados). Consumido pelas listas de Solicitação, Meus Processos,
     * Rejeitados, Cotações e Compras e pelos componentes de
     * `components/Suprimentos/`. Os blocos antigos (`list`, `myProcesses`,
     * `inPurchase`...) continuam existindo até cada tela migrar para cá.
     */
    supply: {
      columns: {
        code: string;
        type: string;
        requestDate: string;
        description: string;
        duration: string;
        requester: string;
        responsible: string;
        responsibleShort: string;
        farm: string;
        action: string;
        receivedQuotations: string;
        nfe: string;
        updatedAt: string;
        launched: string;
      };
      filters: {
        searchPlaceholder: string;
        status: string;
        type: string;
        farm: string;
        requester: string;
        priority: string;
        dateStart: string;
        dateEnd: string;
        responsible: string;
        apply: string;
        clear: string;
      };
      list: {
        empty: string;
        recordsCount: string;
        legend: string;
        redoIndicator: string;
      };
      actions: {
        view: string;
        slaReport: string;
        edit: string;
        delete: string;
        receive: string;
        transfer: string;
        stepBack: string;
        quote: string;
        sendToAuthorization: string;
        authorize: string;
        acknowledge: string;
        informStatus: string;
        createSub: string;
        downloadFile: string;
        confirmReceipt: string;
        generateFinancial: string;
        finalize: string;
        quotationsMap: string;
      };
      transferDialog: {
        title: string;
        newResponsible: string;
        newResponsiblePlaceholder: string;
        justify: string;
        required: string;
        noUsers: string;
        loadError: string;
        retry: string;
        success: string;
      };
      stepBackDialog: {
        title: string;
        code: string;
        requestDate: string;
        duration: string;
        requester: string;
        farm: string;
        currentStatus: string;
        newStatus: string;
        newStatusPlaceholder: string;
        justify: string;
        justifyRequired: string;
        noTransitions: string;
        loadError: string;
        retry: string;
        success: string;
        error: string;
        cancel: string;
        save: string;
      };
      deniedModal: {
        title: string;
        link: string;
        close: string;
      };
      quotationsMap: {
        button: string;
        downloading: string;
        success: string;
        filename: string;
      };
    };
  };
}
