// Campos das antigas Exceções fiscais no Histórico de alterações, PT-BR (o cadastro saiu em 29/12/2026; não portar).
import type { ModuleTaxExceptions } from '@/@types/language/module-tax-exceptions';

export const languageTaxExceptions: ModuleTaxExceptions = {
  historyFields: {
    name: 'Nome',
    description: 'Descrição',
    products: 'Produtos',
    product_groups: 'Grupos de produto',
    product_types: 'Tipos de produto',
    operations: 'Operações',
    ufs: 'UFs de emissão',
    icms_cst: 'CST do ICMS',
    icms_csosn: 'CSOSN',
    icms_rate: 'Alíquota do ICMS',
    pis_cst: 'CST do PIS',
    cofins_cst: 'CST da COFINS',
    ipi_cst: 'CST do IPI',
    valid_from: 'Início',
    valid_until: 'Fim',
    is_enabled: 'Situação',
  },
};
