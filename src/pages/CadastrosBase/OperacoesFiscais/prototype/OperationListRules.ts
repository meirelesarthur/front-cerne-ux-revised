// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationListRules.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; as regras são portáveis, os dados não) — regras PURAS da lista de
// Operações por intenção (T-05; ESP-08, aceites 8 e 10, regra 10) e da criação pelo seletor por intenção (C-11):
//   - filtro da lista: busca (nome, modelo, descrição e CFOP, sem acento e sem caixa), direção, grupo, situação,
//     "Incompletas" e "Sem uso" (aceite 8). A tela filtra sobre UMA consulta sem filtro, que também alimenta os
//     grupos de parecidas e a conferência do nome repetido (premissa PF5-9);
//   - agrupamento pelos 9 grupos de intenção, na ordem da T-05;
//   - o que falta (C-10) em frases, com os rótulos de `operationFiscal.missing`;
//   - nome repetido: sem diferença de acento nem de maiúscula (premissa PF5-11).
// -----------------------------------------------------------------------------

import type { CfopScenarioField } from '@/utils/cfopScenario';

import type { OperationIntentRow } from '@/pages/Fiscal/prototype/operationFiscalService';

import { INTENT_GROUPS, type IntentGroup, type OperationMissing } from '../operationFiscalRules';
import type { OperationDirection } from '../operationRules';
import type { SimilarCandidate } from '../similarOperations';

/** Filtro rápido ao lado da busca. */
export type OperationQuickFilter = 'all' | 'incomplete' | 'unused';

/** Filtros do painel lateral. */
export interface OperationPanelFilter {
  direction: OperationDirection | null;
  group: IntentGroup | null;
  status: 'active' | 'inactive' | null;
}

export const EMPTY_PANEL_FILTER: OperationPanelFilter = { direction: null, group: null, status: null };

export interface OperationListFilter extends OperationPanelFilter {
  search: string;
  quick: OperationQuickFilter;
}

/** Texto comparável: sem acento, sem caixa, espaços aparados. */
export function normalizeText(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Quantos filtros do painel estão aplicados (contagem do botão "Filtros"). */
export function countPanelFilters(filter: OperationPanelFilter): number {
  return [filter.direction, filter.group, filter.status].filter(Boolean).length;
}

/** Há filtro ou busca aplicada (para o estado vazio guiado × "nada encontrado"). */
export function hasListFilter(filter: OperationListFilter): boolean {
  return !!filter.search.trim() || filter.quick !== 'all' || countPanelFilters(filter) > 0;
}

export function rowMatchesFilter(row: OperationIntentRow, filter: OperationListFilter): boolean {
  const wanted = normalizeText(filter.search);
  if (wanted) {
    const haystack = normalizeText([row.name, row.template_name, row.description, row.cfop].filter(Boolean).join(' '));
    if (!haystack.includes(wanted)) return false;
  }
  if (filter.quick === 'incomplete' && row.missing.length === 0) return false;
  if (filter.quick === 'unused' && row.usage_90d > 0) return false;
  if (filter.direction && row.direction !== filter.direction) return false;
  if (filter.group && row.intent_group !== filter.group) return false;
  if (filter.status === 'active' && !row.is_enabled) return false;
  if (filter.status === 'inactive' && row.is_enabled) return false;
  return true;
}

export function filterOperationRows(rows: readonly OperationIntentRow[], filter: OperationListFilter): OperationIntentRow[] {
  return rows.filter((row) => rowMatchesFilter(row, filter));
}

/** As linhas agrupadas pela intenção, na ordem da T-05; grupo sem linha não aparece; nome em ordem alfabética. */
export function groupOperationRows<T extends Pick<OperationIntentRow, 'intent_group' | 'name'>>(
  rows: readonly T[]
): { group: IntentGroup; rows: T[] }[] {
  return INTENT_GROUPS.map((group) => ({
    group,
    rows: rows.filter((row) => row.intent_group === group).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
  })).filter((entry) => entry.rows.length > 0);
}

export interface MissingTexts {
  missing: { cfop: string; finality: string; ufRule: string };
  cfopFields: Record<CfopScenarioField, string>;
}

/** O que falta, em frases para a dica da completude (C-10). */
export function missingLabels(missing: readonly OperationMissing[], texts: MissingTexts): string[] {
  return missing.map((item) => {
    if (item.kind === 'cfop') return texts.missing.cfop.replace('{field}', texts.cfopFields[item.field].toLowerCase());
    if (item.kind === 'finality') return texts.missing.finality;
    return texts.missing.ufRule.replace('{uf}', item.uf);
  });
}

/** A linha da lista como candidata das regras de parecidas. */
export function similarCandidateOf(row: OperationIntentRow): SimilarCandidate & { row: OperationIntentRow } {
  return {
    uuid: row.uuid,
    name: row.name,
    is_enabled: row.is_enabled,
    operation_type_uuid: row.operation_type?.uuid ?? null,
    direction: row.direction,
    cfop: row.cfop,
    row,
  };
}

/** Nome já usado por outra Operação do cliente (ativa ou não), sem diferença de acento nem de maiúscula. */
export function isOperationNameTaken(
  name: string,
  rows: readonly Pick<OperationIntentRow, 'uuid' | 'name'>[],
  exceptUuid: string | null = null
): boolean {
  const wanted = normalizeText(name);
  if (!wanted) return false;
  return rows.some((row) => row.uuid !== exceptUuid && normalizeText(row.name) === wanted);
}

/** Lista de nomes para as frases ("A, B, C"), sem conjunção (igual nos 3 idiomas). */
export function joinNames(names: readonly string[]): string {
  return names.join(', ');
}

export type OperationCreateField = 'name' | 'template_uuid';

/**
 * A recusa do servidor na criação, no campo certo: lê `errors` do envelope (`name`, `template_uuid`) e, na falta,
 * reconhece a frase (o simulador recusa com as mesmas frases de `operationFiscal.errors`). O que não cabe em campo
 * volta em `general`.
 */
export function createRefusalFields(
  error: unknown,
  phrases: { nameRequired: string; nameTaken: string; templateRequired: string; templateUnavailable: string }
): { fields: Partial<Record<OperationCreateField, string>>; general: string | null } {
  const data = (error as { response?: { data?: { message?: unknown; errors?: unknown } } } | null)?.response?.data;
  const raw = (data?.errors ?? null) as Record<string, unknown> | null;
  const first = (key: string): string | null => {
    const value = raw?.[key];
    if (Array.isArray(value)) return value.length ? String(value[0]) : null;
    return typeof value === 'string' && value ? value : null;
  };
  const fields: Partial<Record<OperationCreateField, string>> = {};
  const name = first('name');
  const template = first('template_uuid') ?? first('template');
  if (name) fields.name = name;
  if (template) fields.template_uuid = template;
  const message = typeof data?.message === 'string' ? data.message : null;
  if (!name && !template && message) {
    if (message === phrases.nameRequired || message === phrases.nameTaken) fields.name = message;
    else if (message === phrases.templateRequired || message === phrases.templateUnavailable) fields.template_uuid = message;
  }
  const placed = Object.keys(fields).length > 0;
  return { fields, general: placed ? null : message };
}

/** AAAA-MM-DD → DD/MM/AAAA. */
export function ymdToBr(ymd: string | null | undefined): string {
  if (!ymd) return '';
  const [y, m, d] = ymd.slice(0, 10).split('-');
  return d && m && y ? `${d}/${m}/${y}` : ymd;
}
