// src/pages/BaseRegistrations/TaxReform/classes/classesConfig.ts
// Fatia 05-G — tela 5080 (OBFI5080), "Classe tributária": Id | Nome | Descrição | Redação LC | LC | Dt. início | Dt. final
// (imagem 10 do ERP). Recurso `classes` (FORMATO-05, 6.4). Todos os campos além do código ainda não entram no cálculo
// (a vigência que vale é a da 5090); `valid_from`, `valid_until`, `lc_text` e `lc_reference` são dado da lei (6.6).
import type { ModuleTaxReformBase } from '@/@types/language/module-tax-reform';

import type { TaxReformResourceConfig } from '../shared/taxReformFields';

export function buildClassesConfig(t: ModuleTaxReformBase['classes']): TaxReformResourceConfig {
  return {
    resource: 'classes',
    tableName: t.tableName,
    defaultOrder: 'code',
    showStatus: false,
    fallbackUnused: ['name', 'description', 'lc_text', 'lc_reference', 'valid_from', 'valid_until'],
    fallbackLaw: ['valid_from', 'valid_until', 'lc_text', 'lc_reference'],
    rowLabel: (row) => `${String(row.code ?? '')} - ${String(row.name ?? '')}`.trim(),
    fields: [
      {
        name: 'code',
        label: t.fields.code,
        kind: 'text',
        key: true,
        required: true,
        maxLength: 20,
        minWidth: '80px',
        hint: t.codeHint,
      },
      {
        name: 'name',
        label: t.fields.name,
        kind: 'text',
        required: true,
        maxLength: 500,
        // Refino de 22/12/2026 (R3): 200px; o nome longo quebra linha (texto completo no title).
        minWidth: '200px',
        wide: true,
      },
      {
        name: 'description',
        label: t.fields.description,
        kind: 'textarea',
        // Refino de 22/12/2026: com 200px a descrição da classe ocupava até 10 linhas por classe.
        minWidth: '300px',
        wide: true,
      },
      {
        name: 'lc_text',
        label: t.fields.lc_text,
        kind: 'textarea',
        maxLength: 2000,
        minWidth: '160px',
        wide: true,
      },
      {
        name: 'lc_reference',
        label: t.fields.lc_reference,
        kind: 'text',
        maxLength: 100,
        minWidth: '96px',
      },
      { name: 'valid_from', label: t.fields.valid_from, kind: 'date', minWidth: '96px' },
      { name: 'valid_until', label: t.fields.valid_until, kind: 'date', minWidth: '96px' },
    ],
  };
}
