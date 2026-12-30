// src/constants/languages/languageEsEs/languageIbsCbsDefaults.ts
// Alineación con el ERP, porción 01-C (CONTRATO-01) — pantalla "Parámetros de cálculo IBS/CBS" (es-ES). Misma
// forma que la fuente pt-BR (`ModuleIbsCbsDefaults`).
import type { ModuleIbsCbsDefaults } from '@/@types/language/module-ibs-cbs-defaults';

export const languageIbsCbsDefaults: ModuleIbsCbsDefaults = {
  title: 'Parámetros de cálculo IBS/CBS',
  subtitle:
    'Dónde se calcula el IBS/CBS en su empresa, las Operaciones de referencia y el CST y la clase usados cuando ninguna regla se aplica.',
  singularLabel: 'Parámetros IBS/CBS',
  readOnly: 'Puede consultar los parámetros, pero no modificarlos.',
  noAccess: {
    title: 'Sin acceso a los parámetros de IBS/CBS',
    reason:
      'No tiene permiso para consultar estos parámetros. Pida acceso a quien administra su cuenta.',
  },
  tabs: {
    data: 'Parámetros',
    history: 'Historial',
  },
  loadError: 'No se pudieron cargar los parámetros de IBS/CBS.',
  retry: 'Intentar de nuevo',
  notConfigured: {
    title: 'Parámetros aún sin guardar',
    reason:
      'Esta empresa aún no tiene los parámetros de IBS/CBS guardados. Revise las respuestas, elija el CST y la clase predeterminados y guarde.',
  },
  choice: {
    yes: 'Sí',
    no: 'No',
  },
  sections: {
    where: 'Dónde calcular',
    operations: 'Operaciones de referencia',
    legacy: 'Notas antiguas (emitidas antes del IBS/CBS)',
    standard: 'Predeterminado (cuando ninguna regla se aplica)',
  },
  questions: {
    nfeOut: {
      label: '¿Calcula IBS/CBS en el pedido y en la nota de salida?',
      hint: 'En "No", la nota de salida se emite sin IBS/CBS.',
    },
    nfeIn: {
      label: '¿Calcula IBS/CBS en la nota fiscal de entrada?',
      hint: 'La nota de entrada con XML mantiene los impuestos del XML.',
    },
    nfeInOwn: {
      label: '¿Considerar solo la nota de entrada con emisión propia?',
      hint: 'En "Sí", la nota digitada de un proveedor no calcula. Solo vale cuando la nota de entrada calcula.',
      disabledHint: 'Depende de que "¿Calcula IBS/CBS en la nota fiscal de entrada?" esté en "Sí".',
    },
    cte: {
      label: '¿Calcula IBS/CBS en el conocimiento de transporte (CT-e)?',
      hint: 'En "No", el CT-e se emite sin IBS/CBS, a menos que alguien lo digite.',
    },
    nfse: {
      label: '¿Calcula IBS/CBS en la nota de servicio (NFS-e)?',
      hint: 'Vale para la NFS-e recibida, en la conferencia de entrada.',
    },
    rpa: {
      label: '¿Calcula IBS/CBS en el RPA?',
      value: 'No',
      locked: 'Aún no disponible',
      hint: 'Cerne aún no tiene RPA; por eso esta respuesta queda en "No" y no se puede cambiar.',
    },
    purchaseOrder: {
      label: '¿Calcula IBS/CBS en la orden de compra?',
      hint: 'Decide si la orden de compra muestra la previsión de IBS/CBS. Vale para todas las Operaciones de la empresa.',
    },
  },
  fields: {
    outboundOperation: 'Operación de salida',
    outboundOperationHint:
      'No es la operación estándar de venta. En ventas con el impuesto suspendido, la nota informa cuánto sería el impuesto sin la suspensión, calculado como si fuera esta Operación.',
    inboundOperation: 'Operación de entrada',
    inboundOperationHint: 'Aún no lo usa Cerne. Solo queda registrado, como en el ERP.',
    operationPlaceholder: 'Busque por código o nombre',
    operationEmpty: 'Ninguna Operación encontrada',
    operationLoadError:
      'No se pudieron buscar las Operaciones. Abra la lista de nuevo para reintentar.',
    legacyCst: 'CST CBS/IBS',
    legacyClassification: 'Clase tributaria',
    legacyHint:
      'Se usan en notas vinculadas a un pedido o a una nota anterior a la reforma, que no tiene IBS/CBS. Sin este par, esa nota queda bloqueada.',
    cst: 'CST CBS/IBS',
    classification: 'Clase tributaria',
    classificationHint: 'Solo aparecen las clases que forman un par vigente con el CST elegido.',
    standardHint:
      'Último recurso: se usa cuando ninguna regla de la Operación, del CFOP, del producto o de la persona define el par.',
  },
  noPairs:
    'Aún no hay pares de CST y clase tributaria vigentes en la copia de su empresa. Vienen de las Tablas de la reforma (CST x clase).',
  copyNotReady: 'Las tablas fiscales de la empresa todavía se están preparando.',
  pairsLoadError: 'No se pudieron cargar los pares de CST y clase tributaria de su empresa.',
  issuers: {
    text: 'La condición de cada emisor (p. ej., productor rural no contribuyente) se mantiene en Emisores.',
    open: 'Abrir Emisores',
  },
  lastUpdate: 'Actualizado el {date} por {name}',
  notSaved: 'Aún sin guardar',
  actions: {
    discard: 'Descartar',
    save: 'Guardar',
  },
  save: {
    title: 'Guardar los parámetros de IBS/CBS',
    allOffWarning:
      'Todos los documentos están en "No": ningún documento calculará IBS/CBS con los parámetros de la empresa.',
    impactAnswer: '{question} {value}',
    impactOutboundOperation: 'Operación de salida: {value}',
    impactInboundOperation: 'Operación de entrada: {value}',
    impactLegacyPair: 'Notas antiguas: CST {cst}; clase {classification}',
    impactStandardPair: 'Predeterminado: CST {cst}; clase {classification}',
    impactNone: 'ninguna',
    impactScope: 'Vale para las notas nuevas de la empresa. Una nota ya guardada no se recalcula.',
    successToast: 'Parámetros de IBS/CBS guardados.',
  },
  errors: {
    cstRequired: 'Elija el CST del IBS/CBS.',
    classificationRequired: 'Elija la clase tributaria.',
    legacyClassificationRequired: 'Elija la clase tributaria de las notas antiguas.',
    pairNotFound: 'Este CST y esta clase tributaria no forman un par vigente. Elija otra clase.',
    rpaUnavailable: 'El RPA aún no está disponible en Cerne y no se puede activar.',
    generic: 'No se pudo guardar. Inténtelo de nuevo.',
  },
  history: {
    fields: {
      calc_nfe_out: 'Calcula en el pedido y en la nota de salida',
      calc_nfe_in: 'Calcula en la nota de entrada',
      calc_nfe_in_own: 'Nota de entrada de emisión propia (antiguo)',
      calc_nfe_in_own_only: 'Solo nota de entrada con emisión propia',
      calc_cte: 'Calcula en el CT-e',
      calc_nfse: 'Calcula en la NFS-e',
      calc_purchase_order: 'Calcula en la orden de compra',
      cst: 'CST CBS/IBS predeterminado',
      classification: 'Clase tributaria predeterminada',
      legacy_cst: 'CST CBS/IBS de las notas antiguas',
      legacy_classification: 'Clase tributaria de las notas antiguas',
      outbound_operation: 'Operación de salida',
      inbound_operation: 'Operación de entrada',
    },
  },
};
