// Textos compartidos de la Operación completa (ola fiscal F5, 03/12/2026; prototipo, no portar).
import type { ModuleOperationFiscal } from '@/@types/language/module-operation-fiscal';
import { operationRecordHistoryLabels } from '@/utils/operationHistoryLabels';

import { languageOperationRecord } from './languageOperationRecord';

const REGIMES = { normal: 'Régimen normal', simples: 'Simples Nacional' };

export const languageOperationFiscal: ModuleOperationFiscal = {
  pageTitle: 'Operaciones',
  intentGroups: {
    vender: 'Vender',
    comprar: 'Comprar y recibir',
    remessas: 'Envíos y retornos',
    parceria: 'Aparcería rural',
    armazem: 'Almacén y depósito',
    ativo: 'Activo fijo',
    devolucoes: 'Devoluciones',
    bonificacoes: 'Bonificaciones, muestras y obsequios',
    outras: 'Otras',
  },
  directions: { entrada: 'Entrada', saida: 'Salida' },
  originKind: { template: 'Modelo', renamed: 'Copia renombrada', own: 'Propia' },
  status: { active: 'Activa', inactive: 'Inactiva' },
  regimes: REGIMES,
  taxFields: {
    icms_cst: 'Situación tributaria del ICMS (CST)',
    icms_csosn: 'Situación tributaria del ICMS (CSOSN)',
    icms_rate: 'Alícuota del ICMS',
    pis_cst: 'Situación tributaria del PIS',
    cofins_cst: 'Situación tributaria de la COFINS',
    ipi_cst: 'Situación tributaria del IPI',
  },
  cfopFields: { inside: 'estatal para contribuyente', outside: 'interestatal para contribuyente', export: 'de exportación' },
  missing: {
    cfop: 'CFOP {field}',
    finality: 'Finalidad de la NF-e',
    ufRule: 'Tributación para {uf}',
  },
  effects: {
    receivable: 'Al emitir, crea una cuenta por cobrar.',
    payable: 'Al registrar la factura, crea una cuenta por pagar.',
    noFinancial: 'No genera movimiento financiero.',
    stockOut: 'Al emitir, da de baja el stock.',
    stockIn: 'Al registrar la factura, da entrada en el stock.',
    stockToThirdParty: 'Al emitir, pasa al stock en poder de terceros, sin salir del patrimonio de la hacienda.',
    stockFromThirdParty: 'Al registrar la factura, vuelve del stock en poder de terceros al stock de la hacienda.',
    noStock: 'No mueve el stock.',
  },
  unsupported: {
    title: 'Cerne todavía no emite este escenario',
    reasons: {
      substitution: 'Las situaciones tributarias con sustitución tributaria no las emite Cerne.',
      import: 'Las facturas de importación no las emite Cerne.',
      difal: 'Las operaciones con diferencial de alícuota no las emite Cerne.',
      suframa: 'Las operaciones con beneficio de Suframa no las emite Cerne.',
    },
    nextStep: 'Emita esta factura en el sistema de su contador y elija otra situación u otro modelo aquí.',
    badge: 'No disponible',
  },
  readiness: { ready: 'Listo', incomplete: 'Incompleto', unavailable: 'No disponible' },
  usage: { none: 'Sin uso', one: '1 factura', many: '{count} facturas' },
  packageDefault: 'Estándar Cerne',
  validatedBy: 'Validado por {name} el {date}',
  notValidated: 'Sin validación registrada',
  errors: {
    nameRequired: 'Informe el nombre de la Operación.',
    nameTaken: 'Ya existe una Operación con este nombre. Use otro nombre o abra la existente.',
    templateRequired: 'Elija el modelo de la Operación.',
    templateUnavailable: 'Cerne todavía no emite este escenario. Elija otro modelo.',
    noTemplate: 'Esta Operación no nació de un modelo, así que no hay estándar para restaurar.',
    fixBefore: 'Corrija los campos destacados antes de guardar.',
    inUse: 'Esta Operación ya tiene facturas. Desactívela en lugar de eliminarla.',
    keepRequired: 'Elija la Operación que sigue activa.',
    nothingToDeactivate: 'No hay copias para desactivar en este grupo.',
    packageEmpty: 'Elija al menos un modelo.',
    notFound: 'Operación no encontrada.',
  },
  historyFields: {
    // 29/12/2026: las etiquetas de la ficha salen de los textos de la propia ficha (fuente única).
    ...operationRecordHistoryLabels(languageOperationRecord, REGIMES),
    description: 'Observación',
    cfop_export: 'CFOP de exportación',
    export_enabled: 'Exportación',
    taxField: '{uf} · {field}',
    ufRule: 'Regla de {uf}',
  },
  historyValues: {
    yes: 'Sí',
    no: 'No',
    ruleOn: 'Con regla por estado',
    ruleOff: 'Sin regla por estado',
  },
};
