// src/constants/languages/languageEnUs/languageRequestQuotations.ts
// English (US) translation of the "Cotações" module (RequestQuotation —
// Administrativo / Suprimentos, esteira 97-Esteiras/035, TASK-CQ-FE-01). See
// `@/@types/language/module-request-quotations` for the full contract.

import { ModuleRequestQuotations } from '@/@types/language/module-request-quotations';

export const languageRequestQuotations: ModuleRequestQuotations = {
  requestQuotation: {
    singularLabel: 'Quotation',
    pluralLabel: 'Quotations',

    form: {
      fields: {
        provider: 'Provider',
        branch: 'Branch',
        requiresFile: 'Require the product technical information',
        note: 'Note',
        acceptsPartial: 'Accepts partial supply',
        acceptsPartialHint:
          'With this option, items of this proposal may go to another supplier at approval.',
        freight: 'Freight',
        deliveryDays: 'Delivery time',
        deliveryDaysSuffix: 'days',
      },
      placeholders: {
        provider: 'Search a provider',
        branch: 'Select the branch',
        branchNoProvider: 'Select a provider first',
        note: 'Additional notes',
      },
      requiresFileOptions: {
        yes: 'Yes',
        no: 'No',
      },
      validation: {
        providerRequired: 'Provider is required',
        deliveryDaysInvalid: 'Enter the time in whole days (0 or more)',
        deliveryDaysMax: 'Delivery time can be up to 365 days',
        requiresFileRequired: 'Requires File is required',
      },

      createTitle: 'Add Provider',
      editTitle: 'Edit Quotation',
      createdToast: 'Quotation created successfully!',
      updatedToast: 'Quotation updated successfully!',
      errorFallback: 'Could not save the quotation.',
    },

    statusOptions: {
      aguardando: 'Awaiting',
      enviada: 'Sent',
      recebida: 'Received',
    },

    paymentMethodOptions: {
      aVista: 'Cash',
      boleto: 'Bank Slip',
      cartao: 'Card',
      pix: 'Pix',
      cheque: 'Check',
    },

    tab: {
      title: 'Quotations',
      addProviderButton: 'Add Provider',
      sendEmailBatchButton: 'Send Batch E-mail',
      compare: {
        sendEmailSelected: 'Send e-mail ({count})',
        selectAllAriaLabel: 'Select all quotations',
        partialItems: 'Quoted {quoted} of {total} items',
        summary: {
          providers: 'Suppliers',
          answered: 'Answered',
          answeredOf: '{received} of {total}',
          bestPrice: 'Lowest value',
          noAnswerYet: 'No answer yet',
        },
        columns: {
          provider: 'Supplier',
          status: 'Status',
          totalValue: 'Total value',
          discount: 'Discount',
          netValue: 'Final value',
          saving: 'Savings',
        },
        bestTag: 'Best price',
        quotedOn: 'Quoted on {date}',
        quotedBy: 'by {name}',
      },
      emptyState: {
        title: 'No quotations yet',
        description: 'Add a provider to start quoting this request.',
      },
      card: {
        selectAriaLabel: 'Select quotation',
        fields: {
          creator: 'Responsible',
          totalValue: 'Value',
          netValue: 'Value with Discount',
          saving: 'Savings',
          savingResponsible: 'Discount responsible',
        },
        actions: {
          view: 'View',
          edit: 'Edit',
          editObservation: 'Edit Observation',
          applySaving: 'Apply negotiated discount',
          delete: 'Delete',
        },
      },
      deleteDialog: {
        title: 'Delete Quotation',
        description: 'Are you sure you want to delete the quotation from',
        warning: 'This action cannot be undone.',
      },
      deletedToast: 'Quotation deleted successfully!',
      deleteErrorFallback: 'Could not delete the quotation.',
    },

    stage: {
      itemsBlock: {
        title: 'Items',
        blockedNotice: 'Inform every product to proceed with the quotation',
        missingProduct: 'No product',
        missingCount: '{count} item(s) without a product',
        columns: { product: 'Product', quantity: 'Quantity', description: 'Description' },
        saveButton: 'Save',
        savedToast: 'Record updated successfully.',
        errorFallback: 'Could not update the items.',
        quantityRequired: 'This field must be filled in.',
        descriptionRequired: 'This field must be filled in.',
        loadError: 'Could not load the request items.',
        retry: 'Try again',
      },
      providerBoard: {
        title: 'About the provider',
        corporateName: 'Corporate Name',
        tradeName: 'Trade Name',
        email: 'E-mail',
        phone: 'Phone',
        cellphone: 'Mobile',
        city: 'City',
        loading: 'Loading provider data...',
        loadError: 'Could not load the provider data.',
      },
      separate: {
        title: 'Create Sub Request',
        description:
          'Select the products/services that will go to the sub request. The others stay in this request.',
        requestLabel: 'Request',
        itemsLabel: 'Items',
        searchPlaceholder: 'Search item',
        selectAllLabel: 'Select all',
        deselectAllLabel: 'Deselect all',
        selectedCountLabel: 'Selected',
        emptyLabel: 'No items found.',
        itemsRequired: 'Select at least one item',
        loadError: 'Could not load the request items.',
        retry: 'Try again',
        submit: 'Save',
        successToast: 'Sub request created successfully.',
        createdCode: 'New request code',
      },
      queue: {
        receivedToast: 'Request received successfully.',
        redoTooltip: 'Redo',
      },
    },

    detail: {
      title: 'Quotation Details',
      fields: {
        quotationDate: 'Quotation Date',
        expirationDate: 'Expiration Date',
        providerResponsible: 'Responsible (Provider)',
        observation: 'Provider Observation',
      },
      pendingReceiptNotice:
        'Items and payment methods become available once the provider answers the quotation.',
      itemsSection: {
        title: 'Items',
        empty: 'No items informed.',
        columns: {
          description: 'Description',
          brand: 'Brand',
          quantity: 'Quantity',
          unitaryValue: 'Unit Value',
          total: 'Total',
          observation: 'Observation',
        },
      },
      paymentsSection: {
        title: 'Payment Methods',
        empty: 'No payment method informed.',
        columns: {
          paymentMethod: 'Payment Method',
          installments: 'Installments',
          interval: 'Interval (days)',
          installmentValue: 'Installment Value',
          total: 'Total',
        },
      },
      errorState: {
        title: 'Could not load the quotation',
        description: 'An error occurred while fetching this quotation details.',
        retry: 'Try again',
      },
    },

    saving: {
      title: 'Negotiated discount',
      fields: {
        responsible: 'Responsible',
        netValue: 'Value with Discount',
        netValueHelper: 'Final quotation value after the discount negotiated with the provider.',
        savingPreview: 'Savings (%)',
      },
      placeholders: {
        responsible: 'Search a responsible',
      },
      validation: {
        responsibleRequired: 'Responsible is required',
        discountRequired: 'Value with Discount is required',
        discountMin: 'Value with Discount cannot be negative',
        discountMustBeLessThanTotal:
          'Value with Discount must be less than the quotation total value',
      },
      applyButton: 'Apply discount',
      appliedToast: 'Discount applied successfully!',
      errorFallback: 'Could not apply the discount.',
    },

    authorizer: {
      title: 'Send for Authorization',
      fields: {
        authorizer: 'Authorizer',
      },
      placeholders: {
        authorizer: 'Select an authorizer',
      },
      validation: {
        authorizerRequired: 'Authorizer is required',
      },
      emptyEligibleState: {
        title: 'No eligible authorizer',
        description: 'There are no authorizers available for this request at the moment.',
      },
      loadErrorState: {
        title: 'Could not load the authorizers',
        description: 'An error occurred while fetching the eligible authorizers.',
        retry: 'Try again',
      },
      sendButton: 'Send',
      sentToast: 'Request sent for authorization successfully!',
      errorFallback: 'Could not send for authorization.',
    },

    emailBatch: {
      title: 'Send E-mail in Batch',
      description:
        "Select the recipients for each selected quotation. Quotations with no recipient checked won't receive an e-mail.",
      providerRecipient: {
        label: 'Include provider e-mail',
        noEmailNotice: 'Provider has no e-mail registered.',
      },
      sellers: {
        label: 'Sellers',
        searchPlaceholder: 'Search seller',
        selectAllLabel: 'Select all',
        deselectAllLabel: 'Deselect all',
        selectedCountLabel: 'Selected',
        emptyLabel: 'No seller registered for this provider.',
        loadErrorLabel: "Error loading this provider's sellers.",
        retryLabel: 'Try again',
      },
      noRecipientsSelected: 'No recipient selected — this quotation will not receive an e-mail.',
      emptySelectionError: 'Select a provider.',
      submitButton: 'Send E-mails',
      sentToast: 'E-mails sent successfully',
      errorFallback: 'Could not send the batch e-mails.',
      invalidEmailsError: {
        line: 'Provider {value} has no e-mail registered.',
        title: 'Invalid e-mails found',
        description:
          'One or more selected recipients do not have a valid registered e-mail. Fix the provider/seller record and try again.',
      },
    },

    whatsApp: {
      buttonLabel: 'Send message via WhatsApp',
      passwordNotice:
        "To open the form, use the first 4 digits of the supplier's CNPJ or CPF as the password (numbers only).",
      messageTitle: 'Quotation request',
      farmLabel: 'Farm',
      purchaseCodeLabel: 'Request code:',
      descriptionLabel: 'Description/Ticket:',
      providerLabel: 'Provider:',
      invitationText:
        'We would like to request a quote for the items listed in the form available at the link at the end of this message.',
      emailAvailableText: 'It is also available at the e-mail',
      fillInstructions:
        'Please fill in the information carefully, the form can only be submitted once.',
      regardsLabel: 'Regards:',
      formLinkLabel: 'Form link:',
      providerMissingError: 'The provider data could not be found.',
    },

    send: {
      buttonLabel: 'Send',
      buttonTooltip: 'Send the quotation to the supplier by WhatsApp or e-mail',
      title: 'Send quotation to {provider}',
      subtitle: 'The link is the same for every contact. Each send is recorded in the history.',
      passwordCallout:
        "The link asks for a password: the first 4 digits of the supplier's CNPJ or CPF, numbers only.",
      contactsTitle: 'Contacts',
      columns: {
        contact: 'Contact',
        phone: 'Phone',
        email: 'E-mail',
        whatsApp: 'WhatsApp',
      },
      supplierTag: 'Supplier',
      sellerTag: 'Seller',
      noPhone: 'No phone',
      noEmail: 'No e-mail',
      selectEmailAriaLabel: 'Select {name} for the e-mail',
      selectAllAriaLabel: 'Select every contact with e-mail',
      whatsAppAriaLabel: 'Open WhatsApp for {name}',
      whatsAppUnavailable: 'No phone for WhatsApp',
      sendEmailButton: 'Send e-mail to {count} contacts',
      sendEmailButtonOne: 'Send e-mail to 1 contact',
      sendEmailButtonNone: 'Select the contacts for the e-mail',
      emailSentToast: 'E-mail sent to {count} contacts.',
      emailSentToastOne: 'E-mail sent to 1 contact.',
      emailErrorToast: 'Could not send the e-mail.',
      whatsAppLogErrorToast: 'WhatsApp opened, but the send was not recorded in the history.',
      noContacts: 'This supplier has no registered contacts.',
      historyTitle: 'Send history',
      historyEmpty: 'No sends recorded yet.',
      historyLoadError: 'Could not load the send history.',
      historyColumns: {
        when: 'When',
        who: 'Sent by',
        channel: 'Channel',
        destination: 'Destination',
      },
      channels: {
        email: 'E-mail',
        whatsapp: 'WhatsApp',
      },
      close: 'Close',
    },

    publicForm: {
      pageTitle: 'Quotation Form',
      requestHeader: 'Request No. {code} - {farm}',
      descriptionLabel: 'Description/Ticket:',
      providerLabel: 'Provider:',
      fields: {
        itemProduct: 'Product',
        itemService: 'Services',
        totalValue: 'Total Amt.',
        quotationNote: 'Note',
        quantity: 'Quantity',
        brand: 'Brand',
        unitaryValue: 'Unit Value',
        amount: 'Total Value',
        observation: 'Observation',
        reponsible: 'Responsible (Provider)',
        expirationDate: 'Quotation Expiration Date',
        freight: 'Freight',
        deliveryDays: 'Delivery time (days)',
        acceptsPartial: 'Accepts partial supply',
        acceptsPartialHint:
          'With this option, items of this proposal may go to another supplier at approval.',
        notQuoted: 'Do not quote',
        notQuotedHint: 'Check the items you do not supply: they are sent without brand and price.',
        priceWithoutTaxes:
          'Enter the prices without IBS and CBS: when due, they are added separately to the purchase order.',
        file: 'Attachment',
      },
      requiresFileAlert:
        'This quotation requires the product technical information attachment to be sent',
      placeholders: {
        brand: 'Product brand',
        observation: 'Notes about this item',
        reponsible: 'Name of who is answering',
      },
      paymentsSection: {
        title: 'Payment Conditions',
        addButton: 'Add Condition',
        removeButton: 'Remove',
        emptyLabel: 'No payment condition informed.',
        cannotRemoveLastRow: 'You must have at least one item in the list',
        incompleteRow: 'Fill in all fields before adding new ones.',
        removeConfirm: {
          title: 'Are you sure?',
          text: 'Do you really want to remove this item?',
        },
        fields: {
          paymentMethod: 'Payment Method',
          installments: 'Installments',
          interval: 'Interval (days)',
          total: 'Total Value',
          amount: 'Amount/Installment',
        },
        placeholders: {
          paymentMethod: 'Select the payment method',
        },
      },
      fileUpload: {
        dropzoneTitle: 'Drag a file or click to select',
        dropzoneDraggingTitle: 'Drop the file here',
        changeFileLabel: 'Change file',
        removeFileLabel: 'Remove file',
        replaceFileLabel: 'Replace file',
        existingFileLabel: 'Current file',
        errorTypeMessage: 'File type not accepted. Please upload a PDF.',
        errorSizeMessage: 'File exceeds the maximum allowed size (20MB).',
      },
      validation: {
        reponsibleRequired: 'Responsible is required',
        reponsibleMax: 'Responsible must be at most 120 characters',
        expirationDateRequired: 'Expiration Date is required',
        expirationDateInvalid: 'Invalid Expiration Date',
        expirationDateMin: 'Expiration Date cannot be earlier than today',
        freightMin: 'Freight cannot be negative',
        deliveryDaysInvalid: 'Delivery time must be a whole number from 0 to 32767',
        fileRequired: 'Attachment is required',
        unitaryValueRequired: 'Unit Value is required',
        brandRequired: 'Brand is required',
        observationMax: 'Observation must be at most 60 characters',
        paymentsMinOne: 'Inform at least one payment condition',
        paymentMethodRequired: 'Payment Method is required',
        installmentsRequired: 'Installments is required',
        installmentsMin: 'Installments must be at least 1',
        intervalRequired: 'Interval is required',
        intervalMin: 'Interval cannot be negative',
        totalValueMin: 'The value must be greater than zero',
      },
      submitButton: 'Submit Quotation',
      submittedToast: 'Quotation submitted successfully!',
      errorFallback: 'Could not submit the quotation.',
      loadingState: 'Loading quotation form...',
      notFoundState: {
        title: 'Form not found',
        description: 'The link you accessed is invalid. Check the link you received and try again.',
      },
      loadErrorState: {
        title: 'Could not load the form',
        description: 'An error occurred while fetching this quotation data.',
        retry: 'Try again',
      },
      alreadySubmittedState: {
        title: 'Quotation Finalized.',
        description: '',
      },
      rateLimitedError: 'Too many attempts in a short time. Please wait a moment and try again.',
      rateLimitedTitle: 'Too many attempts',
      passwordGate: {
        title: 'Enter the password to open the quotation',
        description: "The password is the first 4 digits of the supplier's CNPJ or CPF, numbers only.",
        label: 'Password',
        placeholder: '4 numbers',
        submit: 'Open quotation',
        incomplete: 'Type the 4 numbers of the password.',
        wrong: 'Wrong password. {n} attempts left.',
        wrongLast: 'Wrong password. 1 attempt left.',
        error: 'Could not check the password. Please try again.',
      },
      heading: 'Purchase quotation',
      brandName: 'GB Cerne',
      summary: {
        title: 'Request summary',
        request: 'Request no.',
        farm: 'Farm',
        description: 'Description',
        provider: 'Quotation for',
        buyerNote: "Buyer's note",
        buyerNoteAck: 'Got it',
        buyerNoteClose: 'Close notice',
      },
      howTo: {
        title: 'How to fill in',
        step1: { title: 'Prices', text: 'Enter the brand and the unit price of each item.' },
        step2: { title: 'Conditions', text: 'Tell us how and in how many installments you get paid.' },
        step3: { title: 'Details and submit', text: 'Enter the responsible person, the validity and submit.' },
      },
      itemsSection: {
        title: 'Quotation items',
        subtitle: 'Fill in the brand and the unit price. The total is calculated for you.',
        tableLabel: 'Items to quote',
        itemNumber: 'Item {n}',
      },
      deliverySection: {
        title: 'Delivery',
      },
      paymentsExtra: {
        subtitle: 'Enter at least one payment method. You can add more than one.',
        conditionNumber: 'Condition {n}',
      },
      respondentSection: {
        title: 'Responsible person',
        subtitle: 'Who is answering and until when this price is valid.',
      },
      fileSection: {
        title: 'Attachment',
        subtitle: 'Upload the PDF file with the technical information.',
      },
      submitBar: {
        totalLabel: 'Quotation total',
        itemsProgress: '{filled} of {total} items filled in',
        notQuotedCount: '{n} not quoted',
        missingPrice: 'Enter the price of every item to be able to submit.',
        ready: 'All set. Review the details and submit.',
        noOffer: 'Enter the price of at least one item to submit (the others can be left as not quoted).',
      },
      successState: {
        title: 'Quotation submitted!',
        description: 'We received your prices and conditions.',
        totalLabel: 'Total submitted',
        notifiedNote: 'The buyer has been notified and will review your quotation.',
        notQuotedNote: '{n} item(s) not quoted: the buyer will see this in your quotation.',
        closeHint: 'You can now close this page.',
        alreadyTitle: 'This quotation was already submitted',
        alreadyDescription:
          'The prices were already received and the buyer has been notified. Nothing else is needed.',
      },
    },
  },
};
