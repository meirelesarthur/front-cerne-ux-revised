// src/utils/accountImportPreview.ts
// -----------------------------------------------------------------------------
// Regras PURAS da importação do plano de contas com prévia (ESP-32, regra 18 e aceite 8; T-30; onda F3 da fila
// fiscal, 02/12/2026). Portável. A planilha é o plano inteiro: antes de gravar, a tela mostra o que será criado,
// alterado, excluído e desativado, e a exclusão pede confirmação reforçada (C-05). A conta em uso que falta na
// planilha é desativada, e não excluída (regra 4). Alterar uma conta que veio do catálogo a torna
// "Personalizada" (regra 5); excluir uma conta do catálogo faz com que ela não volte (regra 6). O simulador
// (`chartOfAccountsDemo.ts`) usa as mesmas funções e recusa o mesmo que a tela.
//
// Planilha: CSV com cabeçalho "Código;Conta;Natureza;Situação" (separador ";" ou ","); a situação é opcional
// (vazia = ativa). Código e classe seguem a regra de cinco níveis (`chartOfAccountsSync`).
// -----------------------------------------------------------------------------

import { type AccountNature, codeFormatOk, parentCodeOf } from './chartOfAccountsSync';

export interface SheetRow {
  /** Linha da planilha (1 = cabeçalho). */
  line: number;
  code: string;
  name: string;
  /** Texto da natureza como veio na planilha. */
  nature: string;
  /** Texto da situação como veio (vazio = ativa). */
  status: string;
}

export type SheetLineProblem = 'columns' | 'code_format' | 'code_duplicate' | 'name_required' | 'nature_invalid' | 'status_invalid' | 'parent_missing';

export interface SheetProblem {
  line: number;
  code: string;
  problem: SheetLineProblem;
}

const strip = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();

/** Natureza a partir do texto da planilha ("Devedora", "Débito", "D", "Credora", "Ambas"…). */
export function natureFromText(text: string): AccountNature | null {
  const value = strip(text);
  if (['devedora', 'debito', 'd', 'debit', 'deudora', 'debe'].includes(value)) return 'debit';
  if (['credora', 'credito', 'c', 'credit', 'acreedora', 'haber'].includes(value)) return 'credit';
  if (['ambas', 'devedora e credora', 'both', 'a', 'mixta'].includes(value)) return 'both';
  return null;
}

/** Situação a partir do texto (vazio = ativa); `null` quando não se entende. */
export function activeFromText(text: string): boolean | null {
  const value = strip(text);
  if (value === '' || ['ativa', 'ativo', 'active', 'activa', 'sim', 's'].includes(value)) return true;
  if (['inativa', 'inativo', 'inactive', 'inactiva', 'nao', 'n'].includes(value)) return false;
  return null;
}

/** Divide uma linha de CSV respeitando aspas (aspas internas dobradas). */
export function splitCsvLine(line: string, separator: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === separator) {
      cells.push(cell);
      cell = '';
    } else cell += ch;
  }
  cells.push(cell);
  return cells.map((c) => c.trim());
}

/**
 * Lê a planilha (CSV). A primeira linha é o cabeçalho; o separador é o que aparece nele (";" ou ","). Linhas em
 * branco são ignoradas; linha com menos de três colunas vira problema.
 */
export function parseAccountSheet(text: string): { rows: SheetRow[]; problems: SheetProblem[] } {
  const clean = text.replace(/^﻿/, '');
  const lines = clean.split(/\r?\n/);
  const header = lines[0] ?? '';
  const separator = header.includes(';') ? ';' : ',';
  const rows: SheetRow[] = [];
  const problems: SheetProblem[] = [];
  lines.slice(1).forEach((raw, index) => {
    const line = index + 2;
    if (raw.trim() === '') return;
    const cells = splitCsvLine(raw, separator);
    if (cells.length < 3) {
      problems.push({ line, code: cells[0] ?? '', problem: 'columns' });
      return;
    }
    rows.push({ line, code: cells[0], name: cells[1], nature: cells[2], status: cells[3] ?? '' });
  });
  return { rows, problems };
}

/** O que a importação sabe de cada conta do plano atual. */
export interface CurrentAccount {
  uuid: string;
  code: string;
  name: string;
  nature: AccountNature;
  active: boolean;
  /** Veio do catálogo e não foi mexida ("Padrão Cerne"): alterar a torna "Personalizada". */
  catalog_default: boolean;
  /** Veio do catálogo (mexida ou não): excluir faz com que não volte. */
  from_catalog: boolean;
  /** Categorias ligadas e lançamentos: em uso, só desativa. */
  usage_count: number;
}

export interface ImportValues {
  name: string;
  nature: AccountNature;
  active: boolean;
}

export interface ImportPreview {
  problems: SheetProblem[];
  create: ({ code: string } & ImportValues)[];
  update: { uuid: string; code: string; before: ImportValues; after: ImportValues; leaves_catalog: boolean }[];
  delete: { uuid: string; code: string; name: string; from_catalog: boolean }[];
  /** Em uso e fora da planilha: desativa em vez de excluir (regra 4). */
  deactivate: { uuid: string; code: string; name: string; leaves_catalog: boolean }[];
  unchanged: number;
}

/**
 * Prévia da importação (regra 18). Com problema em alguma linha, nada é gravado: a prévia traz só os
 * problemas. A conta fora da planilha sai: excluída quando não tem uso; desativada quando tem uso (ou quando um
 * descendente em uso continua).
 */
export function importPreview(rows: readonly SheetRow[], current: readonly CurrentAccount[], parseProblems: readonly SheetProblem[] = []): ImportPreview {
  const problems: SheetProblem[] = [...parseProblems];
  const seen = new Set<string>();
  const sheetCodes = new Set(rows.map((r) => r.code.trim()));
  const parsed: ({ code: string } & ImportValues)[] = [];
  for (const row of rows) {
    const code = row.code.trim();
    const nature = natureFromText(row.nature);
    const active = activeFromText(row.status);
    if (!codeFormatOk(code)) problems.push({ line: row.line, code, problem: 'code_format' });
    else if (seen.has(code)) problems.push({ line: row.line, code, problem: 'code_duplicate' });
    else if (!row.name.trim()) problems.push({ line: row.line, code, problem: 'name_required' });
    else if (!nature) problems.push({ line: row.line, code, problem: 'nature_invalid' });
    else if (active === null) problems.push({ line: row.line, code, problem: 'status_invalid' });
    else {
      const parent = parentCodeOf(code);
      if (parent && !sheetCodes.has(parent)) problems.push({ line: row.line, code, problem: 'parent_missing' });
      else parsed.push({ code, name: row.name.trim(), nature, active });
    }
    seen.add(code);
  }
  const empty: ImportPreview = { problems, create: [], update: [], delete: [], deactivate: [], unchanged: 0 };
  if (problems.length > 0) return empty;

  const byCode = new Map(current.map((a) => [a.code, a]));
  const preview: ImportPreview = { ...empty, problems: [] };
  for (const row of parsed) {
    const existing = byCode.get(row.code);
    if (!existing) {
      preview.create.push(row);
      continue;
    }
    const before: ImportValues = { name: existing.name, nature: existing.nature, active: existing.active };
    if (before.name === row.name && before.nature === row.nature && before.active === row.active) preview.unchanged += 1;
    else
      preview.update.push({
        uuid: existing.uuid,
        code: existing.code,
        before,
        after: { name: row.name, nature: row.nature, active: row.active },
        leaves_catalog: existing.catalog_default,
      });
  }

  // Fora da planilha: fica (desativada) o que tem uso e os grupos acima dele; o resto é excluído.
  const missing = current.filter((a) => !sheetCodes.has(a.code));
  const kept = new Set<string>();
  for (const account of missing) {
    if (account.usage_count <= 0) continue;
    let code: string | null = account.code;
    while (code) {
      if (!sheetCodes.has(code)) kept.add(code);
      code = parentCodeOf(code);
    }
  }
  for (const account of [...missing].sort((a, b) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true }))) {
    if (kept.has(account.code)) {
      if (account.active) preview.deactivate.push({ uuid: account.uuid, code: account.code, name: account.name, leaves_catalog: account.catalog_default });
      else preview.unchanged += 1;
    } else preview.delete.push({ uuid: account.uuid, code: account.code, name: account.name, from_catalog: account.from_catalog });
  }
  return preview;
}

/** A importação exclui contas? Então pede confirmação reforçada (regra 18; aceite 8). */
export function importNeedsReinforced(preview: Pick<ImportPreview, 'delete'>): boolean {
  return preview.delete.length > 0;
}

/** Nada a gravar (sem problema e sem mudança). */
export function importIsEmpty(preview: ImportPreview): boolean {
  return (
    preview.problems.length === 0 &&
    preview.create.length + preview.update.length + preview.delete.length + preview.deactivate.length === 0
  );
}

/** Textos dos problemas por linha (do i18n da tela; o simulador usa os de PT-BR). "{line}", "{code}". */
export type SheetProblemTexts = Record<SheetLineProblem, string>;

export function sheetProblemMessage(problem: SheetProblem, texts: SheetProblemTexts): string {
  return texts[problem.problem].replace('{line}', String(problem.line)).replace('{code}', problem.code || '—');
}
