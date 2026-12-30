// Textos da Solicitação trazidos do front oficial em 29/12/2026: Operação por item, Duplicar, saída sem
// salvar, Finalizar com confirmação, "Aceitar e cotar" pela lista e "Para eu aprovar" (uma linha por proposta).
export interface ModulePurchaseRequestFlow {
  items: {
    addButton: string;
    clearButton: string;
    chooseOperation: string;
    hint: string;
    tableLabel: string;
    operation: string;
    sameOperation: string;
  };
  attachments: { hint: string; tableLabel: string; clearButton: string };
  duplicate: {
    action: string;
    title: string;
    /** `{code}` = código da solicitação de origem. */
    subtitle: string;
    description: string;
    items: string;
    quantity: string;
    confirm: string;
    cancel: string;
    empty: string;
    loadError: string;
    /** `{code}` = código da solicitação de origem. */
    sourceNotice: string;
    leaveTitle: string;
    /** `{code}` = código da solicitação de origem. */
    leaveDescription: string;
  };
  leave: { title: string; description: string; stay: string; discard: string };
  moreActions: string;
  finish: { title: string; description: string; confirm: string; keep: string };
  accept: {
    unsavedTitle: string;
    unsavedDescription: string;
    saveAndContinue: string;
    backToEditing: string;
    /** Perfil Simples: o aceite já gera as ordens. */
    generateOrders: string;
  };
  legacy: { reason: string; nextStep: string };
  pendingApproval: {
    proposal: string;
    phases: { science: string; approval: string };
    empty: string;
    /** Solicitação aberta por link antigo e que não existe mais. */
    notFound: string;
  };
}
