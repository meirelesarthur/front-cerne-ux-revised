import type { ModuleFiscalReturn } from '@/@types/language/module-fiscal-return';

export const languageFiscalReturn: ModuleFiscalReturn = {
  pageTitle: 'Devolución',
  title: 'Devolución de la {document}',
  subtitleEntry: 'Compra de {partner} · emitida el {date}',
  subtitleSale: 'Venta a {partner} · emitida el {date}',
  kinds: { entry: 'Devolución de compra', sale: 'Devolución de venta' },
  sections: {
    source: 'Factura de origen',
    operation: 'Operación y socio',
    items: 'Ítems a devolver',
    taxes: 'Impuestos de la devolución',
    transport: 'Transporte y motivo',
    returns: 'Devoluciones de esta factura',
  },
  fields: {
    document: 'Número y serie',
    supplier: 'Proveedor',
    customer: 'Cliente',
    issuedAt: 'Emisión',
    farm: 'Hacienda',
    value: 'Valor de la factura',
    issuer: 'Emisor',
    operation: 'Operación',
    cfop: 'CFOP',
    reason: 'Motivo de la devolución',
    notes: 'Observación',
    freight: 'Flete',
    partnerReason: 'Motivo del cambio de socio',
    changePartner: 'Cambiar socio',
  },
  placeholders: {
    operation: 'Elija la operación',
    reason: 'Ej.: producto entregado de más',
    notes: 'Va en la información complementaria de la factura',
    partner: 'Elija el socio',
    partnerReason: 'Ej.: la devolución va a otra filial del socio',
  },
  hints: {
    operation: 'Solo aparecen las operaciones que deshacen la operación de la factura de origen.',
    taxes: 'Los impuestos son los de la factura de origen, en proporción a la cantidad devuelta.',
    partner: 'El socio es el de la factura de origen. Cambiarlo exige permiso y queda registrado con el motivo.',
    partnerLocked: 'No tiene permiso para cambiar el socio de la devolución.',
    quantity: 'Informe cuánto devolver de cada ítem, hasta el saldo.',
  },
  balance: {
    item: 'Ítem',
    bought: 'Comprado',
    sold: 'Vendido',
    returned: 'Ya devuelto',
    balance: 'Saldo',
    toReturn: 'Devolver',
    toReturnAria: 'Cantidad a devolver de {item}',
    zeroHint: 'Todo el ítem ya fue devuelto.',
    fieldErrors: { overBalance: 'Supera el saldo.', invalid: 'Cantidad inválida.' },
  },
  taxes: {
    columns: {
      item: 'Ítem',
      quantity: 'Cantidad',
      products: 'Productos',
      icms: 'ICMS',
      ipi: 'IPI',
      pis: 'PIS',
      cofins: 'COFINS',
    },
    total: 'Total',
  },
  returns: {
    ariaLabel: 'Devoluciones de esta factura',
    empty: 'Ninguna devolución de esta factura.',
    columns: { number: 'NF-e', date: 'Fecha', operation: 'Operación', total: 'Total', status: 'Situación' },
    statuses: { processing: 'Enviando', authorized: 'Autorizada', rejected: 'Rechazada', cancelled: 'Cancelada' },
    numberPending: 'En envío',
    cancel: 'Cancelar devolución',
  },
  emptyState: 'Todos los ítems de esta factura ya fueron devueltos.',
  blocks: {
    cancelled: {
      reason: 'La factura de origen está cancelada.',
      nextStep: 'No hay qué devolver de una factura cancelada.',
    },
    notLaunched: {
      reason: 'La factura de origen todavía no fue registrada.',
      nextStep: 'Confirme la entrada de la factura y vuelva para devolver.',
    },
    exhausted: {
      reason: 'Todos los ítems de esta factura ya fueron devueltos.',
      nextStep: 'Para devolver de nuevo, cancele una devolución de esta factura.',
    },
    overBalance: {
      reason: 'La cantidad de {item} supera el saldo de {balance} {unit}.',
      nextStep: 'Devuelva como máximo el saldo del ítem.',
    },
    invalid: {
      reason: 'La cantidad de {item} no es válida.',
      nextStep: 'Informe un número positivo, con hasta 3 decimales.',
    },
    empty: {
      reason: 'Ningún ítem a devolver.',
      nextStep: 'Informe la cantidad de al menos un ítem.',
    },
    noOperation: {
      reason: 'Falta la operación de la devolución.',
      nextStep: 'Elija la operación.',
    },
    operation: {
      reason: 'La operación {operation} no deshace la operación de la factura de origen.',
      nextStep: 'Elija una de las operaciones ofrecidas.',
    },
    partnerPermission: {
      reason: 'No tiene permiso para cambiar el socio de la devolución.',
      nextStep: 'Vuelva al socio de la factura de origen o pida a quien tiene el permiso.',
    },
    partnerReason: {
      reason: 'Falta el motivo del cambio de socio.',
      nextStep: 'Informe por qué la devolución va a otro socio.',
    },
    reason: {
      reason: 'Falta el motivo de la devolución.',
      nextStep: 'Informe el motivo.',
    },
    reasonLength: {
      reason: 'El motivo supera {max} caracteres.',
      nextStep: 'Resuma el motivo.',
    },
  },
  actions: {
    back: 'Volver',
    check: 'Conferir y emitir',
    openSource: 'Abrir la factura de origen',
    cancel: 'Cancelar devolución',
  },
  cancel: {
    summaryReturn: 'Devolución NF-e {number} · {partner} · {total}',
    summaryBalance: 'El saldo de los ítems vuelve a la factura de origen.',
  },
  toasts: {
    authorized: 'Devolución autorizada: NF-e {number}.',
    cancelled: 'Devolución cancelada. El saldo volvió a la factura de origen.',
  },
  errors: {
    notFound: 'Factura de origen no encontrada.',
    notAuthorized: 'Solo la devolución autorizada puede ser cancelada.',
  },
};
