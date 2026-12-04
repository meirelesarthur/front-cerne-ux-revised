// src/pages/CadastrosBase/OperacoesFiscais/operationTypesExport.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (onda F1 da fila fiscal, 02/12/2026; não portar enquanto a API não existir) — montagem de CSV gerado no
// navegador. Nasceu para o "Exportar" da lista de Tipos de operação, que saiu por decisão do dono de 04/12/2026
// (presunção 22, PF1-1); fica só o gerador, que o modelo de importação do Plano de contas usa.
//
// CSV com ";" (o separador que o Excel em português abre direto) e BOM UTF-8 (acentos corretos).
// -----------------------------------------------------------------------------

const SEPARATOR = ';';
const BOM = '﻿';

/** Célula entre aspas quando tem separador, aspas ou quebra de linha (aspas internas dobradas). */
export function csvCell(value: string | null | undefined): string {
  const text = value ?? '';
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV com BOM, ";" e quebra de linha CRLF. */
export function buildCsv(header: string[], rows: string[][]): string {
  return BOM + [header, ...rows].map((row) => row.map(csvCell).join(SEPARATOR)).join('\r\n');
}
