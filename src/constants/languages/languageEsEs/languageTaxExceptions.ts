// Campos de las antiguas Excepciones fiscales en el Historial de cambios, ES-ES (el registro salió el 29/12/2026; no
// portar).
import type { ModuleTaxExceptions } from '@/@types/language/module-tax-exceptions';

export const languageTaxExceptions: ModuleTaxExceptions = {
  historyFields: {
    name: 'Nombre',
    description: 'Descripción',
    products: 'Productos',
    product_groups: 'Grupos de producto',
    product_types: 'Tipos de producto',
    operations: 'Operaciones',
    ufs: 'Estados de emisión',
    icms_cst: 'CST del ICMS',
    icms_csosn: 'CSOSN',
    icms_rate: 'Alícuota del ICMS',
    pis_cst: 'CST del PIS',
    cofins_cst: 'CST de la COFINS',
    ipi_cst: 'CST del IPI',
    valid_from: 'Inicio',
    valid_until: 'Fin',
    is_enabled: 'Situación',
  },
};
