// Piezas fiscales del kit (C-01 a C-16) y glosario canónico (ESP-07), ES-ES. Ola F1 de la cola fiscal (02/12/2026).

import type { ModuleFiscalKit } from '@/@types/language/module-fiscal-kit';

export const languageFiscalKit: ModuleFiscalKit = {
  valueOrigin: {
    package: 'Estándar del paquete',
    operation: 'De la Operación',
    product: 'Del producto',
    exception: 'De la excepción',
    document: 'Del documento',
    changed: 'Modificado por usted',
    service: 'Del Servicio',
    provider: 'Del proveedor',
    category: 'Prorrateo estándar de la categoría',
    adjusted: 'Ajustado',
    group: 'Del grupo',
    // 22/12/2026 (ajustes fiscais de 18 a 21/12): PIS/COFINS do emissor; CST da Operação de devolução.
    issuer: 'Del emisor',
    return_operation: 'De la Operación de devolución',
    withUf: '{origin} · {uf}',
    changedBy: '{name} el {date}',
  },
  codeSelect: {
    placeholder: 'Busque por código o descripción',
    empty: 'Ningún código vale para este caso',
    problems: {
      unknown: 'Elija un código de la lista.',
      not_in_force: 'Código fuera de vigencia desde {date}. Elija otro.',
      direction: 'Este código no vale para la dirección de la Operación.',
      scope: 'Este código no vale para el destino de la factura.',
      regime: 'Este código no vale para el régimen del emisor.',
    },
  },
  impact: {
    title: 'Este cambio afecta',
    standard: 'Afecta {drafts} y {records}; las facturas emitidas no cambian.',
    draftsOne: '1 factura en digitación',
    draftsMany: '{count} facturas en digitación',
    recordsOne: '1 registro',
    recordsMany: '{count} registros',
    none: 'Sin documentos afectados',
    issuedUnchanged: 'Las facturas ya emitidas no cambian.',
    notify: 'Serán avisados: {names}',
    open: 'Ver lista',
  },
  history: {
    ariaLabel: 'Historial de cambios',
    empty: 'Ningún cambio registrado.',
    emptyValue: '(vacío)',
    effectiveFrom: 'Vale a partir del {date}',
    scheduled: 'Pasa a valer el {date}',
  },
  confirm: {
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    summaryTitle: 'Qué va a pasar',
    acknowledge: 'Leí el resumen y quiero continuar.',
  },
  completeness: {
    ready: 'Listo para factura',
    missingOne: 'Falta 1 dato',
    missingMany: 'Faltan {count} datos',
    missingList: 'Falta: {items}',
    blocking: 'Falta para emitir · {count}',
    recommended: 'Recomendado · {count}',
    recommendedOne: '1 elemento recomendado',
    recommendedMany: '{count} elementos recomendados',
    recommendedList: 'Recomendado completar: {items}',
  },
  record: {
    code: 'Código',
    status: 'Situación',
    origin: 'Origen',
    completeness: 'Completitud',
    lastChange: 'Último cambio',
    tabErrorsOne: '1 error',
    tabErrorsMany: '{count} errores',
    back: 'Volver',
  },
  environment: {
    homologation: 'Homologación — facturas sin validez fiscal',
    hint: 'Las facturas de este emisor son de prueba y no valen ante la autoridad fiscal. Para emitir de verdad, active la producción en el emisor.',
  },
  advanced: {
    show: 'Mostrar',
    hide: 'Contraer',
    changed: 'Con valores modificados',
    errors: 'Corrija los campos de esta sección',
  },
  effectiveDate: {
    label: 'Vale a partir del',
    now: 'Ahora',
    fromDate: 'A partir de una fecha',
    date: 'Fecha',
    hint: 'El cambio vale para las facturas emitidas a partir de esta fecha. Las facturas ya emitidas no cambian.',
    errors: {
      past: 'Elija hoy o una fecha futura.',
      invalid: 'Informe la fecha.',
    },
  },
  changeLog: {
    reasonLabel: 'Motivo del cambio',
    reasonPlaceholder: 'Ej.: ajuste pedido por el contador',
    errors: {
      reason: 'Informe el motivo del cambio.',
      none: 'Ningún campo cambió.',
    },
  },
  apportionment: {
    title: 'Prorrateo',
    category: 'Categoría financiera',
    costCenter: 'Centro de costo',
    value: 'Valor',
    percent: '%',
    account: 'Cuenta contable',
    noAccount: 'Sin cuenta contable',
    classification: 'Costeo / Inversión',
    classifications: { custeio: 'Costeo', investimento: 'Inversión' },
    origin: 'Origen',
    centerHint: 'Los centros vinculados a la categoría aparecen primero.',
    linkedCenter: '(vinculado a la categoría)',
    addRow: 'Agregar línea',
    removeRow: 'Quitar línea',
    empty: 'Ninguna línea de prorrateo.',
    total: 'Total: {value}',
    balance: { allocated: 'Prorrateado', remaining: 'Faltan', over: 'Pasó', balanced: 'Cierra el total' },
    adjustedBy: '{name} el {date}',
    errors: {
      empty: 'Incluya al menos una línea de prorrateo.',
      category: 'Línea {row}: elija la categoría financiera.',
      cost_center: 'Línea {row}: elija el centro de costo.',
      amount: 'Línea {row}: informe el valor o el porcentaje.',
      duplicate: 'Línea {row}: la misma categoría y el mismo centro ya están en otra línea.',
      percent_sum: 'El prorrateo suma {percent}% (diferencia de {diff}%).',
      value_sum: 'El prorrateo suma {value} (diferencia de {diff}).',
    },
  },
  intentSelect: {
    placeholder: 'Busque por el nombre o por lo que quiere hacer',
    empty: 'Nada encontrado para esta búsqueda',
    unavailable: 'No disponible',
  },
  preValidation: {
    checking: 'Verificando…',
    ready: 'Nada impide seguir.',
    blockingOne: '1 pendiente impide seguir.',
    blockingMany: '{count} pendientes impiden seguir.',
    warningsOne: '1 aviso, que no lo impide.',
    warningsMany: '{count} avisos, que no lo impiden.',
    blocking: 'Impide',
    warning: 'Aviso',
  },
  sidePanel: {
    close: 'Cerrar panel',
  },
  conference: {
    columns: { item: 'Ítem de la factura', invoice: 'Factura', order: 'Orden', received: 'Recibido', balance: 'Saldo', check: 'Conferencia' },
    quantityPrice: '{quantity} × {price}',
    noLine: 'Sin línea',
    states: {
      ok: 'Coincide',
      priceBelow: 'Precio por debajo de la orden',
      noOrder: 'Sin orden',
      noProduct: 'Elija el producto',
      rejected: 'Rechazado',
    },
    divergences: {
      quantity: 'Por encima del saldo',
      price: 'Precio {diff}% por encima',
      unmatched: 'Sin línea en la orden',
      noBalance: 'Línea sin saldo',
    },
    decisions: { accept: 'Aceptar', reject: 'Rechazar el ítem', adjust: 'Pedir ajuste' },
    decisionLabel: 'Decisión sobre {item}',
    decide: 'Decida la divergencia',
    acceptPriceHint: 'Aceptar registra el ítem con el precio de la factura. La diferencia con la orden queda registrada.',
  },
  itemBalance: {
    columns: { item: 'Ítem', original: 'Pedido', moved: 'Recibido', balance: 'Saldo' },
    zero: 'Sin saldo',
  },
  glossary: {
    link: '¿Qué significa?',
    title: 'Qué significa',
    searchPlaceholder: 'Buscar término',
    empty: 'Ningún término encontrado.',
    close: 'Cerrar',
    terms: [
      {
        term: 'Operación',
        definition:
          'Lo que el documento representa y lo que hace; es la antigua naturaleza de operación y sirve a la factura, la solicitud, la cotización, cada ítem de la orden, el flete y el RPA.',
      },
      {
        term: 'Tipo de operación',
        definition:
          'La regla detrás de la Operación, en una lista fija de la plataforma: venta, devolución, remesa, entrega futura, compra para consumo, compra de insumos y otros.',
      },
      {
        term: 'Naturaleza de la operación',
        definition: 'El término legal que aparece en el DANFE y en el XML de la factura; en el registro, es la Operación.',
      },
      {
        term: 'Uso de la compra',
        definition: 'Para qué sirve la compra: consumo, insumo, reventa, inmovilizado, servicio, flete o bonificación.',
      },
      {
        term: 'Tipo de servicio y Servicio',
        definition: 'Los trabajos de campo de la hacienda, que antes se llamaban Operaciones y Actividades.',
      },
      {
        term: 'Tipo de producto (fiscal)',
        definition:
          'Cómo entra el producto en la factura: insumo, producción propia, uso y consumo, inmovilizado o servicio. La reventa la indica la Operación.',
      },
      {
        term: 'Clasificación gerencial',
        definition: 'Si el gasto es costeo o inversión; en la pantalla aparece como "Costeo / Inversión".',
      },
      {
        term: 'Categoría financiera',
        definition: 'De qué es el gasto o el ingreso; define la línea del estado de resultados, la clasificación gerencial y la cuenta contable.',
      },
      {
        term: 'Centro de costo',
        definition: 'Dónde se asigna el gasto o el ingreso.',
      },
      {
        term: 'Cuenta contable',
        definition:
          'La cuenta del plan de cuentas de la empresa, copiado del catálogo estándar; en los prorrateos, viene de la categoría financiera.',
      },
      {
        term: 'Estado de resultados',
        definition: 'El resultado oficial, mensual y anual, armado por la línea del estado de resultados de cada categoría financiera.',
      },
      {
        term: 'Costo de Producción',
        definition: 'El análisis de costo por actividad y por centro de costo, normal y acumulado.',
      },
    ],
  },
};
