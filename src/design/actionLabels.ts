/**
 * GB CERNE — RÓTULO → AÇÃO dos botões (decisão do dono, 08/12/2026).
 *
 * O `Button` usa esta detecção para dar o ícone certo a um botão que não declarou
 * `action`. É o que faz centenas de telas herdarem o ícone sem serem editadas (Lei 2).
 *
 * Duas fontes, as duas nos arquivos de idioma (PT, EN e ES):
 *  1. rótulo genérico inteiro — chaves de `languageGB.defaltStrings` listadas em
 *     `defaultLabelActions` ("Salvar", "Cancelar", "To go back", "Aplicar filtro"…);
 *  2. palavra que abre o rótulo — `languageGB.defaltStrings.actionWords` ("Gerar parcelas",
 *     "Exportar dados", "Voltar para a listagem", "Back to list", "Volver al listado"…).
 *     A expressão mais longa vence: "Cancelar saldo" é `cancel-balance`, não `cancel`.
 *
 * Rótulo que não começa por uma ação conhecida fica sem ícone automático: a tela informa
 * `action`. Para ensinar um rótulo novo, edite `languageActionWords.ts` nos 3 idiomas.
 */

import { languages } from '@/constants/languages'

import { type ActionName, actionIcons, basicLabelKeys, defaultLabelActions } from './actionIcons'

/**
 * `full`: rótulo genérico + palavra inicial (padrão do app).
 * `basic`: só os dez rótulos genéricos da primeira rodada (telas públicas de login).
 */
export type LabelDetection = 'full' | 'basic'

interface LabelTables {
  /** Rótulo genérico inteiro → ação (os dez da primeira rodada). */
  basic: Map<string, ActionName>
  /** Rótulo genérico inteiro → ação (todos). */
  exact: Map<string, ActionName>
  /** Expressão inicial → ação. */
  phrases: Map<string, ActionName>
  /** Maior número de palavras de uma expressão. */
  maxWords: number
}

let tables: LabelTables | null = null

/** Minúsculas, sem acento, sem "+ " na frente e com espaços simples. */
export function normalizeLabel(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^\s*\+\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildTables(): LabelTables {
  const built: LabelTables = { basic: new Map(), exact: new Map(), phrases: new Map(), maxWords: 1 }
  const basicKeys = new Set<string>(basicLabelKeys)
  try {
    for (const language of Object.values(languages)) {
      const defaults = (language as unknown as { defaltStrings?: Record<string, unknown> } | undefined)
        ?.defaltStrings
      if (!defaults) continue

      for (const [key, action] of Object.entries(defaultLabelActions)) {
        const label = defaults[key]
        if (typeof label !== 'string' || !label) continue
        const normalized = normalizeLabel(label)
        if (!built.exact.has(normalized)) built.exact.set(normalized, action)
        if (basicKeys.has(key) && !built.basic.has(normalized)) built.basic.set(normalized, action)
      }

      const words = defaults.actionWords
      if (!words || typeof words !== 'object') continue
      for (const [action, alternatives] of Object.entries(words as Record<string, unknown>)) {
        if (typeof alternatives !== 'string' || !(action in actionIcons)) continue
        for (const alternative of alternatives.split('|')) {
          const phrase = normalizeLabel(alternative)
          if (!phrase || built.phrases.has(phrase)) continue
          built.phrases.set(phrase, action as ActionName)
          built.maxWords = Math.max(built.maxWords, phrase.split(' ').length)
        }
      }
    }
  } catch {
    // Idiomas indisponíveis (ex.: teste com o módulo trocado): segue sem ícone automático.
  }
  return built
}

/** Ação que o rótulo já diz, ou `undefined` (a tela informa `action`). */
export function actionFromLabel(title: string, detection: LabelDetection = 'full'): ActionName | undefined {
  if (!title) return undefined
  if (!tables) tables = buildTables()

  const normalized = normalizeLabel(title)
  if (detection === 'basic') return tables.basic.get(normalized)

  const exact = tables.exact.get(normalized)
  if (exact) return exact

  const words = normalized.split(' ').map((word) => word.replace(/[.,:;!?…]+$/, ''))
  for (let size = Math.min(words.length, tables.maxWords); size >= 1; size -= 1) {
    const action = tables.phrases.get(words.slice(0, size).join(' '))
    if (action) return action
  }
  return undefined
}
