// src/pages/BaseRegistrations/TaxReform/groups/groupsConfig.ts
// Fatia 05-G — tela 5050 (OBFI5050), "Grupo fiscal de produto": Id | Descrição | Situação (imagem 6 do ERP).
// Recurso `product-groups` (FORMATO-05, 6.4): `code` (smallint, único; vazio = o servidor usa maior + 1) e
// `description` (máx. 200). A situação não entra no cálculo (nem no ERP): só filtra o seletor do produto.
import type { ModuleTaxReformBase } from '@/@types/language/module-tax-reform';

import type { TaxReformResourceConfig } from '../shared/taxReformFields';

export function buildGroupsConfig(t: ModuleTaxReformBase['groups']): TaxReformResourceConfig {
  return {
    resource: 'product-groups',
    tableName: t.tableName,
    defaultOrder: 'code',
    fallbackUnused: [],
    fallbackLaw: [],
    rowLabel: (row) => `${String(row.code ?? '')} - ${String(row.description ?? '')}`.trim(),
    fields: [
      {
        name: 'code',
        label: t.fields.code,
        kind: 'integer',
        key: true,
        generated: true,
        maxLength: 5,
        align: 'right',
        minWidth: '56px',
        hint: t.codeHint,
      },
      {
        name: 'description',
        label: t.fields.description,
        kind: 'text',
        required: true,
        maxLength: 200,
        minWidth: '320px',
        wide: true,
      },
    ],
  };
}
