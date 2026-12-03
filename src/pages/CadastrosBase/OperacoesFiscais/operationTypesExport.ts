// src/pages/CadastrosBase/OperacoesFiscais/operationTypesExport.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (onda F1 da fila fiscal, 02/12/2026; não portar enquanto a API não existir) — "Exportar" da
// consulta de Tipos de operação para o contador (T-26; ESP-03, aceite 5). O arquivo é gerado no navegador, a
// partir da mesma lista da tela: uma linha por tipo, com o que ele faz, os tipos de produto aceitos, os
// vínculos e as Operações do cliente ligadas a ele.
//
// CSV com ";" (o separador que o Excel em português abre direto) e BOM UTF-8 (acentos corretos). Os textos
// das colunas chegam traduzidos pela tela (`format`), para o módulo ficar puro e testável.
// -----------------------------------------------------------------------------

import type { OperationLinkKind } from './operationRules';
import { linkLines } from './operationRules';

export interface ExportableOperationType {
  name: string;
  description: string | null;
  links?: { kind: OperationLinkKind; name: string }[];
  operations?: { name: string; is_enabled: boolean }[];
}

export interface OperationTypeExportFormat<T> {
  /** Cabeçalho, na ordem das colunas. */
  header: {
    name: string;
    description: string;
    direction: string;
    itemKind: string;
    purchaseUse: string;
    effects: string;
    productTypes: string;
    links: string;
    operations: string;
  };
  direction: (type: T) => string;
  itemKind: (type: T) => string;
  purchaseUse: (type: T) => string;
  effects: (type: T) => string;
  productTypes: (type: T) => string;
  linkKind: (kind: OperationLinkKind) => string;
  /** Sufixo da Operação inativa (ex.: "(inativa)"). */
  inactive: string;
}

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

/** As linhas do arquivo: uma por tipo, na ordem da tela. */
export function operationTypeExportRows<T extends ExportableOperationType>(
  types: T[],
  format: OperationTypeExportFormat<T>
): string[][] {
  return types.map((type) => [
    type.name,
    type.description ?? '',
    format.direction(type),
    format.itemKind(type),
    format.purchaseUse(type),
    format.effects(type),
    format.productTypes(type),
    linkLines(type.links ?? [])
      .map((line) => `${format.linkKind(line.kind)}: ${line.names.join(', ')}`)
      .join('; '),
    (type.operations ?? []).map((op) => (op.is_enabled ? op.name : `${op.name} ${format.inactive}`)).join(', '),
  ]);
}

/** O arquivo inteiro (cabeçalho + linhas). */
export function operationTypesCsv<T extends ExportableOperationType>(types: T[], format: OperationTypeExportFormat<T>): string {
  const h = format.header;
  return buildCsv(
    [h.name, h.description, h.direction, h.itemKind, h.purchaseUse, h.effects, h.productTypes, h.links, h.operations],
    operationTypeExportRows(types, format)
  );
}
