// src/@types/language/module-budgets/index.ts
// -----------------------------------------------------------------------------
// Interface de tradução do módulo "Orçamentos" (Budget/BudgetItem/BudgetPayment
// — Operacional / Vendas, F-018, 97-Esteiras/054). O conteúdo mora em
// `src/constants/languages/{idioma}/languageBudgets.ts`. Molde estrutural
// mirror `module-requisitions`/`module-request-quotations`, cruzado com
// `budgets-frontend-contract.md §5` (contrato por tela).
//
// TASK-BG-FE-01 (fundação) cobre `list.columns`/`list.actions`/`filter`/
// `statusOptions`/`paymentMethodOptions`/`form.fields`/`form.validation` —
// os rótulos MÍNIMOS consumidos pela fundação de dados (options factories +
// schema). Nenhuma tela própria aqui. `TASK-BG-FE-02..06` ACRESCENTAM os
// rótulos restantes específicos de cada tela dedicada (edição incremental
// deste mesmo arquivo, nunca recriado do zero) — mirror da disciplina já
// documentada em `module-fechamento-semana`.
// -----------------------------------------------------------------------------

export interface ModuleBudgets {
  budget: {
    /** "Orçamento" (label do menu, `ope-ven-orc`). */
    singularLabel: string;
    pluralLabel: string;
    titleModule: string;

    list: {
      columns: {
        status: string;
        code: string;
        date: string;
        client: string;
        user: string;
        total: string;
        actions: string;
      };
      actions: {
        view: string;
        edit: string;
        delete: string;
        whatsapp: string;
        email: string;
        report: string;
        copyLink: string;
        /** UT-001229 (V-5): "Converter em pedido" (permissão `budgets_convert`). */
        convert: string;
      };
      emptyState: {
        titleEmpty: string;
        descriptionEmpty: string;
        titleFiltered: string;
        descriptionFiltered: string;
        cta: string;
      };
      deletedToast: string;
      copyLinkToast: string;
      emailToast: string;
      /** GAP-BG-FE-07 (TASK-BG-FE-02) — toasts de erro dos 3 handlers
       *  GET+efeito-colateral da listagem (mirror `documentErrorToast` de
       *  `module-requisitions`). */
      reportErrorToast: string;
      whatsappErrorToast: string;
      copyLinkErrorToast: string;
    };

    filter: {
      title: string;
      search: string;
      searchPlaceholder: string;
      product: string;
      productPlaceholder: string;
      client: string;
      clientPlaceholder: string;
      startDate: string;
      endDate: string;
    };

    /** Tela de Visualização (somente-leitura), `BudgetDetalhe.tsx`
     *  (TASK-BG-FE-05) — mirror `module-invoices`/`module-requisitions`
     *  quanto à forma (`detail.*`). Rótulos de campo/coluna são
     *  REAPROVEITADOS de `list.columns`/`list.actions`/`form.fields`
     *  (nenhuma duplicação de string) — este bloco só acrescenta o que não
     *  existe em nenhum dos dois (título, estado vazio/erro, seções,
     *  rótulo do selo "selecionado na aprovação"). */
    detail: {
      invalidParamsToast: { title: string; description: string };
      notFound: { title: string; description: string; back: string };
      backButton: string;
      sections: {
        header: string;
        items: string;
        payments: string;
        totals: string;
        /** UT-001229 (V-5): bloco "Conversão". */
        conversion: string;
      };
      emptyItems: string;
      emptyPayments: string;
      isSelectedLabel: string;
      /** UT-001229 (V-5): quem converteu, quando, por onde e os pedidos gerados. */
      conversion: {
        by: string;
        at: string;
        source: string;
        sourceInternal: string;
        sourceLink: string;
        orders: string;
        /** "Pedido {code} ({group})". */
        orderLabel: string;
        groupProduto: string;
        groupServico: string;
      };
    };

    /** UT-001229 (V-5): diálogo "Converter em pedido". */
    convert: {
      /** "Converter o orçamento {code} em pedido". */
      title: string;
      splitNote: string;
      paymentLabel: string;
      noPayments: string;
      confirm: string;
      cancel: string;
      successToast: string;
      generatedOrders: string;
      paymentNotFound: string;
      close: string;
    };

    /** Mirror `RequestQuotationStatus.statusOptions` — 4 chaves fechadas
     *  (`budgetStatus`, `BudgetStatus` backend). */
    statusOptions: {
      aguardandoEnvio: string;
      enviado: string;
      confirmado: string;
      negado: string;
    };

    /** Catálogo SEFAZ fechado (`budgetPaymentMethod`), 14 chaves. */
    paymentMethodOptions: {
      dinheiro: string;
      cheque: string;
      cartaoCredito: string;
      cartaoDebito: string;
      creditoLoja: string;
      valeAlimentacao: string;
      valeRefeicao: string;
      valePresente: string;
      valeCombustivel: string;
      duplicataMercantil: string;
      boletoBancario: string;
      depositoBancario: string;
      pix: string;
      semPagamento: string;
      outros: string;
    };

    form: {
      title: {
        create: string;
        edit: string;
      };
      /** Guarda de saída sem salvar (`useUnsavedChangesGuard`) — mirror
       *  `module-plannings`/`module-breeding-batch`. */
      /** UT-000830 — feedback explícito (sem falha silenciosa) no Salvar. */
      invalidFieldsToast: string;
      noChangesToast: string;
      unsavedChangesDialog: {
        title: string;
        description: string;
        confirmButton: string;
      };
      /** AJUSTE #4 (homologação) — botão único criar/editar Produto ao lado
       *  do select de cada linha de item, mirror EXATO
       *  `module-sale-contracts.form.actions.{add,edit}ProductAria`. */
      actions: {
        addProductAria: string;
        editProductAria: string;
      };
      fields: {
        header: {
          code: string;
          /** Readonly decorativo (usuário logado) — mirror `header.user` de
           *  `Requisitions` (`CreateRequisition.tsx`). NUNCA registrado no
           *  RHF/schema/payload (`user_id` é NAO_APLICAVEL como input,
           *  `budgets-api-contract.md §2.3`). */
          user: string;
          date: string;
          client: string;
          note: string;
          /** Decisão "A" (19/12/2026): Operação do cabeçalho (só saída, ativas). */
          operation: string;
          operationHint: string;
          operationPlaceholder: string;
        };
        /** Abas "Itens" e "Pagamentos" (ajuste de tela, 18/12/2026). */
        tabs: {
          items: string;
          payments: string;
        };
        item: {
          sectionTitle: string;
          product: string;
          unit: string;
          quantity: string;
          amount: string;
          discount: string;
          discountPercent: string;
          total: string;
          addItem: string;
          removeItem: string;
          /** Operação do item (sugerida pela do cabeçalho). */
          operation: string;
          operationHint: string;
          operationFromHeader: string;
          /** Total de tributos do item e o detalhe expansível. */
          taxes: string;
          showTaxes: string;
          hideTaxes: string;
          taxesOnSave: string;
          taxesStale: string;
          /** UT-001228 (V-6): seção recolhível "Detalhar impostos" (Operação e tributos saem da linha enxuta). */
          detailTaxes: string;
          detailTaxesHint: string;
        };
        /** UT-001228 (V-6, DEC-534): foto fiscal do item. */
        sheet: {
          title: string;
          operation: string;
          cfop: string;
          ncm: string;
          group: string;
          fiscalType: string;
          /** "Versão {version} · {date}". */
          version: string;
          reason: string;
          copiedFromBudget: string;
        };
        /** Detalhe do IBS/CBS do item (só leitura). */
        taxes: {
          title: string;
          status: string;
          cst: string;
          classification: string;
          cbs: string;
          ibsState: string;
          ibsMunicipal: string;
          selectiveTax: string;
          notCalculated: string;
          base: string;
          rate: string;
          value: string;
          deferral: string;
          regular: string;
          pendencies: string;
          noDetail: string;
        };
        footer: {
          subtotal: string;
          freight: string;
          discount: string;
          total: string;
          /** Tributos ao lado do Total, que NÃO os inclui. */
          taxesTotal: string;
          totalWithTaxes: string;
          taxesHint: string;
          taxesOnSave: string;
          /** UT-001215/UT-001230: com a chave do ano Sim, "Total a pagar" (em destaque) e "Total sem tributos". */
          totalPayable: string;
          totalWithoutTaxes: string;
          payableHint: string;
          /** "Informativo: não compõe o total em {year}". */
          taxesInformative: string;
          /** "Há {count} item(ns) sem cálculo de tributos: o total a pagar é parcial." */
          taxesPartial: string;
        };
        payment: {
          sectionTitle: string;
          paymentMethod: string;
          installments: string;
          interval: string;
          dueDate: string;
          amount: string;
          total: string;
          addPayment: string;
          removePayment: string;
          /** Estado vazio (`fields.length === 0`, mirror `itemText`
           *  equivalente em `BudgetItemsEditor`), TASK-BG-FE-04. */
          emptyLabel: string;
          /** Rodapé indicativo Σ `payments.total` × `Budget.total`
           *  (badge, mirror `MovementPurchaseInstallmentsSection`) — NÃO
           *  bloqueia submit, só reduz chance de 422 (`GAP-BG-04`). */
          totalReadOnlyHint: string;
          /** UT-001215: rótulo do valor da forma quando ele inclui os tributos. */
          totalPayable: string;
          /** Recusa 422 `budget.payments_total`: aviso e botão "Usar {value} nas formas de pagamento" (P4). */
          totalMismatchTitle: string;
          /** "O total a pagar com IBS/CBS/IS é {value}." */
          totalMismatchReason: string;
          totalMismatchNextStep: string;
          useExpectedTotal: string;
          installmentDetails: {
            /** Título do bloco financeiro condicional (`installments>1`,
             *  IG-05), TASK-BG-FE-04. */
            sectionTitle: string;
            hasInput: string;
            inputDate: string;
            inputValue: string;
            qtdInstallments: string;
            firstInstallment: string;
            intInstallments: string;
            fiscalDocument: string;
            installmentsTable: {
              date: string;
              value: string;
            };
            /** Toast do `adjustInstallmentsDifference` recusado (IG-10) —
             *  edição que zeraria/negativaria a última parcela. */
            adjustRefusedToast: string;
          };
        };
      };
      validation: {
        clientRequired: string;
        dateRequired: string;
        freightMin: string;
        itemsMin: string;
        itemProductRequired: string;
        itemQuantityRequired: string;
        itemAmountRequired: string;
        itemDiscountExceedsTotal: string;
        itemDiscountPercentMax: string;
        paymentsMin: string;
        paymentMethodRequired: string;
        paymentInstallmentsRequired: string;
        paymentIntervalRequired: string;
        paymentDueDateRequired: string;
        paymentTotalRequired: string;
        installmentInputDateRequired: string;
        installmentInputValueRequired: string;
        installmentQtdRequired: string;
        installmentFirstRequired: string;
        numberType: string;
        /** DEC-534: motivo obrigatório com mudança fiscal depois do envio. */
        taxReasonRequired: string;
      };
      /** UT-001228 (V-6, DEC-534, P7): motivo do recálculo dos tributos depois do envio. */
      taxReason: {
        label: string;
        hint: string;
      };
    };

    /** Página PÚBLICA de aprovação por hash (`/orcamento-aprovacao/:hash`,
     *  TASK-BG-FE-06), mirror ESTRUTURAL de
     *  `requestQuotations.requestQuotation.publicForm`. Rótulos de
     *  coluna/campo (cliente/itens/pagamentos/totais) são REAPROVEITADOS de
     *  `list.columns`/`detail.sections`/`detail.emptyItems`/
     *  `detail.emptyPayments`/`form.fields.item`/`form.fields.payment`/
     *  `form.fields.footer` (nenhuma duplicação de string) — este bloco só
     *  acrescenta o que não existe em nenhum dos dois: título/estados da
     *  página pública, seleção de pagamento e ação Aprovar/Negar. */
    publicForm: {
      /** Decisão "A" do dono (19/12/2026): tributos estimados (IBS/CBS) no link público — sem CST/classe/Operação.
       *  O "Total" NÃO inclui os tributos (`taxes_in_total = false`); "Total com tributos" é informativo. */
      taxes: {
        itemColumn: string;
        taxesTotal: string;
        totalWithTaxes: string;
        /** UT-001230 (V-7): sem a chave do ano, "Total com tributos (informativo)". */
        totalWithTaxesInformative: string;
        /** UT-001215: com a chave do ano Sim, "Total a pagar". */
        totalPayable: string;
        /** UT-001230 (V-7): usado só quando a API não manda `tax_notice` (substitui o antigo texto fixo). */
        taxNoticeFallback: string;
      };
      pageTitle: string;
      loadingState: string;
      notFoundState: { title: string; description: string };
      rateLimitedError: string;
      loadErrorState: { title: string; description: string; retry: string };
      /** Banner "Orçamento Respondido" (mirror CB-52) — `status > 2`. */
      alreadyAnsweredState: { title: string; description: string };
      clientLabel: string;
      paymentSelection: {
        title: string;
        label: string;
        placeholder: string;
        requiredError: string;
        /** UT-000834 — painel "Condição de Parcelamento" da forma escolhida. */
        installmentCondition: {
          title: string;
          entry: string;
          installment: string;
          dueDate: string;
          value: string;
          total: string;
          summaryInterval: string;
          summaryDueDate: string;
          summaryInstallments: string;
          days: string;
        };
      };
      approveButton: string;
      denyButton: string;
      approveSuccessToast: string;
      denySuccessToast: string;
      /** Fallback genérico — a mensagem literal do backend (`BusinessRuleException`,
       *  ex. "Orcamento já finalizado", SV-03) sempre vence quando presente. */
      errorFallback: string;
    };
  };
}
