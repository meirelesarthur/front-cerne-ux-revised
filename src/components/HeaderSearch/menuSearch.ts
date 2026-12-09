// src/components/HeaderSearch/menuSearch.ts
// Regra da busca global do cabeçalho (pura, sem React): monta o índice a partir do menu e ordena os
// resultados. A pessoa acha a tela escrevendo sem acento, no singular ou no plural, com as palavras em
// qualquer ordem, pelo começo da palavra ou por um apelido (sinônimo ou nome antigo da tela).
//
// Ordem dos resultados: telas e grupos do menu antes de dashboards e relatórios; dentro de cada faixa,
// quem casa pelo nome vem antes de quem casa por apelido, grupo ou módulo; empate segue a ordem do menu.

import { getGroupHubPath, type NavGroup, type NavModule } from '@/config/v2/navigationTree';

export interface SearchItem {
  id: string;
  /** Traduzido: `sidebar.navigation[id] ?? label` (mesmo fallback do breadcrumb do Header). */
  label: string;
  path: string;
  moduleId: string;
  moduleLabel: string;
  groupLabel?: string;
  /** Outras palavras para a mesma tela (`sidebar.aliases[id]`). Não aparecem no resultado. */
  aliases?: string[];
  /** Dashboards e relatórios: só aparecem depois das telas e grupos do menu. */
  secondary?: boolean;
}

interface SearchWord {
  /** Palavra normalizada (minúscula, sem acento, sem hífen). */
  text: string;
  /** Radical simples, para singular e plural casarem. */
  stem: string;
}

const COMBINING_MARKS = /[̀-ͯ]/g;
const STOPWORDS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'as', 'os', 'em', 'no', 'na', 'por', 'para', 'entre', 'x',
  'of', 'the', 'and', 'el', 'la', 'los', 'las', 'y', 'en', 'del',
]);
const MODULES_SHOWN_LAST = ['dashboards', 'relatorios'];
const BREADCRUMB_SEP = ' › ';

/**
 * Texto comparável: minúsculas, sem acento, hífen removido ("NF-e" vira "nfe") e pontuação como espaço.
 * @param {string} text Texto original.
 * @return {string} Texto normalizado.
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/-/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Radical simples de uma palavra já normalizada: "solicitacoes" e "solicitacao" viram a mesma coisa.
 * @param {string} word Palavra normalizada.
 * @return {string} Radical.
 */
export function stemSearchWord(word: string): string {
  if (word.length < 4) return word;
  return word
    .replace(/(oes|aes)$/, 'ao')
    .replace(/ais$/, 'al')
    .replace(/eis$/, 'el')
    .replace(/ns$/, 'm')
    .replace(/([rz])es$/, '$1')
    .replace(/s$/, '');
}

function toWords(text: string): SearchWord[] {
  const normalized = normalizeSearchText(text);
  if (!normalized) return [];
  return normalized.split(' ').map((word) => ({ text: word, stem: stemSearchWord(word) }));
}

/** Palavras da consulta, sem as de ligação ("de", "e"...), a não ser que só haja essas. */
function toQueryWords(query: string): SearchWord[] {
  const all = toWords(query);
  const meaningful = all.filter((word) => !STOPWORDS.has(word.text));
  return meaningful.length > 0 ? meaningful : all;
}

/** Pontos de uma palavra da consulta num conjunto de palavras: inteira, só o começo ou nada. */
function scoreWord(words: SearchWord[], query: SearchWord, whole: number, prefix: number): number {
  let best = 0;
  for (const word of words) {
    if (word.text === query.text || word.stem === query.stem) return whole;
    if (word.text.startsWith(query.text) || word.stem.startsWith(query.stem)) best = prefix;
  }
  return best;
}

/** Frase comparável: radicais das palavras que contam, para o casamento exato de nome ou apelido. */
function toPhrase(text: string): string {
  return toQueryWords(text)
    .map((word) => word.stem)
    .join(' ');
}

interface PreparedItem {
  label: SearchWord[];
  labelPhrase: string;
  aliases: SearchWord[];
  aliasPhrases: string[];
  group: SearchWord[];
  module: SearchWord[];
}

const prepared = new WeakMap<SearchItem, PreparedItem>();

function prepare(item: SearchItem): PreparedItem {
  const cached = prepared.get(item);
  if (cached) return cached;
  const label = toWords(item.label);
  const value: PreparedItem = {
    label,
    labelPhrase: toPhrase(item.label),
    aliases: toWords((item.aliases ?? []).join(' ')),
    aliasPhrases: (item.aliases ?? []).map(toPhrase),
    group: toWords(item.groupLabel ?? ''),
    module: toWords(item.moduleLabel),
  };
  prepared.set(item, value);
  return value;
}

/**
 * Resultados da busca, do melhor para o pior. Toda palavra da consulta precisa casar com o nome, um
 * apelido, o grupo ou o módulo da tela. Um endereço aparece uma vez só.
 * @param {SearchItem[]} items Índice (na ordem do menu).
 * @param {string} query Texto digitado.
 * @return {SearchItem[]} Itens que casam, ordenados.
 */
export function rankMenuSearch(items: SearchItem[], query: string): SearchItem[] {
  const queryWords = toQueryWords(query);
  if (queryWords.length === 0) return [];
  const queryPhrase = queryWords.map((word) => word.stem).join(' ');

  const scored: { item: SearchItem; score: number; position: number }[] = [];
  items.forEach((item, position) => {
    const entry = prepare(item);
    let score = 0;
    for (const word of queryWords) {
      const points = Math.max(
        scoreWord(entry.label, word, 60, 45),
        scoreWord(entry.aliases, word, 40, 30),
        scoreWord(entry.group, word, 15, 12),
        scoreWord(entry.module, word, 8, 6)
      );
      if (points === 0) return;
      score += points;
    }
    // Consulta igual ao nome inteiro, ou a um apelido inteiro, sobe na frente de quem casa por partes.
    if (entry.labelPhrase === queryPhrase) score += 100;
    else if (entry.aliasPhrases.includes(queryPhrase)) score += 80;
    scored.push({ item, score, position });
  });

  scored.sort(
    (a, b) =>
      Number(!!a.item.secondary) - Number(!!b.item.secondary) || b.score - a.score || a.position - b.position
  );

  const seenPaths = new Set<string>();
  return scored
    .map((entry) => entry.item)
    .filter((item) => (seenPaths.has(item.path) ? false : (seenPaths.add(item.path), true)));
}

/**
 * Uma palavra do nome exibido casa com alguma palavra da consulta? Usado para o realce do resultado.
 * @param {string} word Palavra do nome, como aparece na tela.
 * @param {string} query Texto digitado.
 * @return {boolean} Se a palavra deve ser realçada.
 */
export function matchesSearchQuery(word: string, query: string): boolean {
  const [target] = toWords(word);
  if (!target) return false;
  return toQueryWords(query).some(
    (q) =>
      target.text === q.text ||
      target.stem === q.stem ||
      target.text.startsWith(q.text) ||
      target.stem.startsWith(q.stem)
  );
}

interface IndexableNavNode {
  id: string;
  label: string;
  path?: string;
  children?: IndexableNavNode[];
}

/**
 * Índice plano da busca a partir do menu (já podado por permissão, quando vier do hook): telas e
 * grupos, na ordem do menu. O grupo abre a central dele. Favoritos não entram.
 * @param {NavModule[]} modules Módulos do menu.
 * @param {Record<string, string>} nav Rótulos traduzidos por id.
 * @param {Record<string, string[]>} aliases Apelidos por id de tela.
 * @return {SearchItem[]} Índice da busca.
 */
export function buildMenuSearchIndex(
  modules: NavModule[],
  nav: Record<string, string>,
  aliases: Record<string, string[]> = {}
): SearchItem[] {
  const items: SearchItem[] = [];

  const addNode = (
    node: IndexableNavNode,
    module: { id: string; label: string; secondary: boolean },
    groupLabel: string | undefined
  ): void => {
    const label = nav[node.id] ?? node.label;
    if (node.path) {
      items.push({
        id: node.id,
        label,
        path: node.path,
        moduleId: module.id,
        moduleLabel: module.label,
        groupLabel,
        aliases: aliases[node.id],
        secondary: module.secondary,
      });
    }
    for (const child of node.children ?? []) {
      addNode(child, module, groupLabel ? `${groupLabel}${BREADCRUMB_SEP}${label}` : label);
    }
  };

  const addGroup = (group: NavGroup, module: { id: string; label: string; secondary: boolean }): void => {
    const label = nav[group.id] ?? group.label;
    items.push({
      id: group.id,
      label,
      path: getGroupHubPath(group),
      moduleId: module.id,
      moduleLabel: module.label,
      secondary: module.secondary,
    });
    // Tela sob linha-título do grupo leva o título na trilha (ex.: Compras › Parametrizações).
    for (const item of group.items) {
      const section = item.section ? `${BREADCRUMB_SEP}${nav[item.section.id] ?? item.section.label}` : '';
      addNode(item, module, `${label}${section}`);
    }
  };

  for (const mod of modules) {
    if (mod.id === 'favoritos') continue;
    const module = {
      id: mod.id,
      label: nav[mod.id] ?? mod.label,
      secondary: MODULES_SHOWN_LAST.includes(mod.id),
    };
    for (const item of mod.flatItems ?? []) addNode(item, module, undefined);
    for (const group of mod.groups ?? []) addGroup(group, module);
  }

  return items;
}
