// Textos da Solicitação trazidos do front oficial em 29/12/2026 (ver `purchase-request-flow.ts` no tipo).
import type { ModulePurchaseRequestFlow } from '@/@types/language/module-request-purchases/purchase-request-flow';

export const languagePurchaseRequestFlow: ModulePurchaseRequestFlow = {
  items: {
    addButton: 'Agregar Ítem',
    clearButton: 'Limpiar',
    chooseOperation: 'Elija la operación para agregar ítems.',
    hint: 'La operación del ítem define los productos de la lista y lo obligatorio; vacía, vale la de Datos Generales.',
    tableLabel: 'Ítems de la solicitud',
    operation: 'Operación',
    sameOperation: 'La misma de la solicitud',
  },
  attachments: {
    hint: 'Los adjuntos son opcionales: úselos para enviar documentos de apoyo al pedido.',
    tableLabel: 'Adjuntos de la solicitud',
    clearButton: 'Limpiar',
  },
  duplicate: {
    action: 'Duplicar',
    title: 'Duplicar solicitud',
    subtitle: 'Copia de la solicitud {code}',
    description:
      'Elija los ítems que van a la nueva solicitud. No se guarda nada hasta que haga clic en "Guardar". No se copian código, situación, adjuntos, cotizaciones ni historial.',
    items: 'Ítems',
    quantity: 'Cant.',
    confirm: 'Abrir nueva solicitud',
    cancel: 'Cancelar',
    empty: 'Esta solicitud no tiene ítems para duplicar.',
    loadError: 'No fue posible cargar la solicitud. Intente de nuevo.',
    sourceNotice: 'Copia de la solicitud {code}. Revise los datos y haga clic en "Guardar" para crear la nueva solicitud.',
    leaveTitle: '¿Salir sin guardar la copia?',
    leaveDescription:
      'La nueva solicitud aún no fue creada. Si sale ahora, la copia de la solicitud {code} y lo que modificó se descartarán.',
  },
  leave: {
    title: '¿Salir sin guardar?',
    description: 'Modificó esta solicitud y aún no la guardó. Si sale ahora, los cambios se descartarán.',
    stay: 'Seguir editando',
    discard: 'Salir y descartar',
  },
  moreActions: 'Más acciones',
  finish: {
    title: '¿Finalizar la solicitud?',
    description: 'La solicitud se cerrará y ya no podrá seguir el flujo de compra.',
    confirm: 'Finalizar',
    keep: 'Volver',
  },
  accept: {
    unsavedTitle: 'Cambios sin guardar',
    unsavedDescription:
      'Modificó esta solicitud y aún no la guardó. La aceptación usa los datos guardados: guarde antes de continuar.',
    saveAndContinue: 'Guardar y continuar',
    backToEditing: 'Volver a la edición',
    generateOrders: 'Aceptar y generar órdenes',
  },
  legacy: {
    reason: 'Registro anterior a las Operaciones',
    nextStep: 'La edición no está disponible: el registro se abre solo para lectura.',
  },
  pendingApproval: {
    proposal: 'Propuesta',
    phases: { science: 'Conocimiento', approval: 'Aprobación' },
    empty: 'Nada esperando su decisión.',
    notFound: 'Pedido no encontrado. Puede haber sido eliminado.',
  },
};
