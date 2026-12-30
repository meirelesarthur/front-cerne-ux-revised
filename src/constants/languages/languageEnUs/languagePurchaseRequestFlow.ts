// Textos da Solicitação trazidos do front oficial em 29/12/2026 (ver `purchase-request-flow.ts` no tipo).
import type { ModulePurchaseRequestFlow } from '@/@types/language/module-request-purchases/purchase-request-flow';

export const languagePurchaseRequestFlow: ModulePurchaseRequestFlow = {
  items: {
    addButton: 'Add Item',
    clearButton: 'Clear',
    chooseOperation: 'Choose the operation to add items.',
    hint: 'The item operation defines which products are listed and what is required; if empty, the one in General Data applies.',
    tableLabel: 'Request items',
    operation: 'Operation',
    sameOperation: 'Same as the request',
  },
  attachments: {
    hint: 'Attachments are optional: use them to send documents that support the request.',
    tableLabel: 'Request attachments',
    clearButton: 'Clear',
  },
  duplicate: {
    action: 'Duplicate',
    title: 'Duplicate request',
    subtitle: 'Copy of request {code}',
    description:
      'Choose the items that go to the new request. Nothing is saved until you click "Save". Code, status, attachments, quotations and history are not copied.',
    items: 'Items',
    quantity: 'Qty.',
    confirm: 'Open new request',
    cancel: 'Cancel',
    empty: 'This request has no items to duplicate.',
    loadError: 'Could not load the request. Try again.',
    sourceNotice: 'Copy of request {code}. Check the data and click "Save" to create the new request.',
    leaveTitle: 'Leave without saving the copy?',
    leaveDescription:
      'The new request has not been created yet. If you leave now, the copy of request {code} and your changes will be discarded.',
  },
  leave: {
    title: 'Leave without saving?',
    description: 'You changed this request and have not saved it yet. If you leave now, your changes will be discarded.',
    stay: 'Keep editing',
    discard: 'Leave and discard',
  },
  moreActions: 'More actions',
  finish: {
    title: 'Finish the request?',
    description: 'The request will be closed and can no longer follow the purchase flow.',
    confirm: 'Finish',
    keep: 'Back',
  },
  accept: {
    unsavedTitle: 'Unsaved changes',
    unsavedDescription:
      'You changed this request and have not saved it yet. Accepting uses the saved data: save before continuing.',
    saveAndContinue: 'Save and continue',
    backToEditing: 'Back to editing',
    generateOrders: 'Accept and generate orders',
  },
  legacy: {
    reason: 'Record from before Operations',
    nextStep: 'Editing is unavailable: the record opens read-only.',
  },
  pendingApproval: {
    proposal: 'Proposal',
    phases: { science: 'Acknowledgement', approval: 'Approval' },
    empty: 'Nothing waiting for your decision.',
    notFound: 'Order not found. It may have been deleted.',
  },
};
