// Fields of the former Tax exceptions in the Change history, EN-US (the registry left on 29/12/2026; do not port).
import type { ModuleTaxExceptions } from '@/@types/language/module-tax-exceptions';

export const languageTaxExceptions: ModuleTaxExceptions = {
  historyFields: {
    name: 'Name',
    description: 'Description',
    products: 'Products',
    product_groups: 'Product groups',
    product_types: 'Product types',
    operations: 'Operations',
    ufs: 'Issuing states',
    icms_cst: 'ICMS CST',
    icms_csosn: 'CSOSN',
    icms_rate: 'ICMS rate',
    pis_cst: 'PIS CST',
    cofins_cst: 'COFINS CST',
    ipi_cst: 'IPI CST',
    valid_from: 'Start',
    valid_until: 'End',
    is_enabled: 'Status',
  },
};
