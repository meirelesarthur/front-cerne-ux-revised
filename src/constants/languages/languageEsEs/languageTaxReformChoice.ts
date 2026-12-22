// src/constants/languages/languageEsEs/languageTaxReformChoice.ts
// -----------------------------------------------------------------------------
// Parte 05-H (CONTRATO-05, 3.6 y 5.4 a 5.6) — textos de la pantalla "Reglas de elección" (OBFI5110) en es-ES. Misma forma
// que la fuente pt-BR (prueba de paridad). Los textos comunes viven en `languageTaxReform.common`.
// -----------------------------------------------------------------------------
import type { ModuleTaxReformChoice } from '@/@types/language/module-tax-reform';

export const languageTaxReformChoice: ModuleTaxReformChoice = {
  title: 'Reglas de elección',
  subtitle:
    'Cómo se elige el par CST x clase: por CFOP, grupo fiscal, destinatario y NCM (OBFI5110).',
  tableName: 'Reglas de elección',
  openRules: 'Abrir CST x clase',
  picker: {
    title: 'Par CST x clase',
    cst: 'CST',
    classification: 'Clase',
    cstPlaceholder: 'Elija el CST',
    classificationPlaceholder: 'Elija la clase',
    noClasses: 'Ninguna clase está vinculada a este CST.',
    loadError: 'No se pudieron cargar los CST y las clases.',
  },
  empty: {
    title: 'Elija el par para ver las reglas',
    reason:
      'La regla de elección dice cuándo vale el par CST x clase: por CFOP, grupo fiscal del producto, destinatario y NCM. Elija el CST y la clase arriba, o abra esta pantalla con el botón "Reglas de elección" de la pantalla CST x clase.',
  },
  pair: { heading: '{cst} / {classification}' },
  order:
    'Orden de elección: Operación, CFOP, NCM, grupo y destinatario solos; luego las combinaciones. Si el par tiene lista, solo vale cuando todas coinciden. Empate: se descartan las dos reglas, la elección sigue al próximo nivel y termina en el par estándar de la empresa, con aviso en la factura.',
  blocks: {
    cfop: {
      title: 'Parámetros CST × clase (CFOP / Operación)',
      note: 'Cada fila vale para un CFOP o para una Operación, como en el ERP.',
      tableName: 'Parámetros CST × clase (CFOP / Operación)',
      fields: { cfop: 'CFOP', operation: 'Operación' },
      hint: 'Cuatro dígitos, como 5101. La fila tiene el CFOP o la Operación: informe uno de los dos.',
      operationHint:
        'Operación activa de la empresa (entrada o salida). La fila tiene el CFOP o la Operación: informe uno de los dos.',
      atLeastOne: 'Informe uno de los dos: el CFOP o la Operación.',
      operationFilterAll: 'Todas las Operaciones',
      mode: { label: 'Informar', cfop: 'Por CFOP', operation: 'Por Operación' },
      standardNoOperation:
        'El estándar de GB no tiene Operación: solo existe en las filas de la empresa.',
    },
    operations: {
      title: 'Operaciones con regla propia',
      note: 'Solo lectura. La regla de la propia Operación vence a la regla general por CFOP. Para cambiarla, abra la Operación.',
      columns: { operation: 'Operación', cfop: 'CFOP', status: 'Situación' },
      anyCfop: 'Cualquier CFOP',
      active: 'Activa',
      inactive: 'Inactiva',
      empty: 'Ninguna Operación tiene regla propia para este par.',
      loadError: 'No se pudieron cargar las Operaciones con regla propia.',
      retry: 'Intentar de nuevo',
    },
    groups: {
      title: 'Grupos de clasificación fiscal del producto',
      note: 'El grupo se elige en cada producto.',
      tableName: 'Regla por grupo fiscal',
      fields: { group: 'Id', description: 'Descripción' },
      select: 'Elija el grupo',
    },
    recipients: {
      title: 'Clasificación del destinatario',
      note: 'La persona evaluada depende del Origen de la tributación de la Operación: L (Tienda) evalúa a la otra parte del documento; E (Emisor) evalúa a la propia empresa.',
      tableName: 'Regla por destinatario',
      fields: { recipient: 'Id', description: 'Descripción' },
      select: 'Elija la clasificación',
    },
    ncm: {
      title: 'NCM',
      note: 'Una línea Activa con condición solo vale con el grupo elegido en el producto. Una línea en Edición nunca vale: espera la respuesta de un especialista.',
      tableName: 'Regla por NCM',
      fields: {
        ncm: 'NCM',
        description: 'Descripción',
        requires_group: '¿Exige grupo?',
        condition_text: 'Condición',
        source_reference: 'Fuente',
        review_note: 'Motivo del borrador',
      },
      hints: {
        ncm: 'Ocho dígitos, sin puntos.',
        condition:
          'Si queda en blanco en su copia, vale el texto del estándar de GB. Al escribir, la empresa pasa a tener el suyo.',
      },
      filters: {
        ncm: 'NCM (empieza por)',
        requiresGroup: '¿Exige grupo?',
        all: 'Todos',
        yes: 'Sí',
        no: 'No',
      },
      inherited: 'Texto del estándar de GB',
    },
  },
  reach: {
    title: 'Alcance de esta regla por CFOP',
    needCfop: 'Escriba el CFOP de cuatro dígitos para ver cuántas Operaciones alcanza la regla.',
    loading: 'Calculando el alcance',
    error: 'No se pudo calcular el alcance ahora. Aún puede grabar.',
    reached: 'Operaciones que alcanza la regla: {count}',
    ownRule: 'Operaciones con regla propia, que quedan fuera: {count}',
    none: 'Ninguna Operación de esta empresa usa este CFOP.',
    moreItems: 'y {count} más',
    commonSale:
      'El CFOP {cfop} es de venta común: esta regla va antes del NCM y del grupo fiscal del producto. Compruebe que es lo que quiere.',
    pairHasLists:
      'Este par también tiene lista de {lists}: el CFOP solo no basta, la regla solo vale cuando todo coincide.',
    lists: { ncm: 'NCM', group: 'grupo', recipient: 'destinatario' },
  },
  tie: {
    title: 'Empate con otra regla activa',
    reason: 'Activa, esta línea empata en el mismo nivel con:',
    rule: 'par {cst} / {classification}',
    outcome:
      'Se descartan las dos, la elección sigue al próximo nivel y termina en el par estándar de la empresa. La factura muestra el aviso.',
  },
};
