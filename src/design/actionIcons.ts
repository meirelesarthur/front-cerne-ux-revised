/**
 * GB CERNE — Mapa central AÇÃO → ÍCONE dos botões (decisão do dono, 08/12/2026).
 *
 * Toda ação de rodapé ou de barra de ações tem ícone, e quem escolhe o ícone é este
 * mapa — a tela informa só a AÇÃO (`<Button action="save" />`), nunca o desenho.
 * Trocar o ícone de uma ação em toda a aplicação é editar uma linha aqui (Lei 2).
 *
 * Posição: o ícone fica à ESQUERDA do rótulo; só as ações de "seguir adiante"
 * (`next`, `continue`) levam a seta à DIREITA.
 *
 * Ação nova: acrescente a entrada aqui e, se faltar o desenho, o papel em
 * `design/icons.ts`. Para o rótulo ganhar o ícone sozinho (sem `action` na tela),
 * acrescente a palavra inicial em `defaltStrings.actionWords` nos 3 idiomas
 * (`languageActionWords.ts`); a detecção está em `design/actionLabels.ts`.
 */

import type { IconName } from './icons'

export type ActionIconPosition = 'start' | 'end'

export interface ActionIconSpec {
  icon: IconName
  /** Default: `start` (à esquerda do rótulo). */
  position?: ActionIconPosition
}

export const actionIcons = {
  // ── Navegação entre etapas e telas
  'back':     { icon: 'back' },
  'previous': { icon: 'back' },
  'next':     { icon: 'next', position: 'end' },
  'continue': { icon: 'next', position: 'end' },

  // ── Gravar e concluir
  'save':    { icon: 'save' },
  'confirm': { icon: 'check' },
  'finish':  { icon: 'finish' },
  'send':    { icon: 'send' },
  'issue':   { icon: 'issue' },

  // ── Desistir e fechar
  'cancel': { icon: 'cancel' },
  'close':  { icon: 'cancel' },

  // ── Registro
  'add':       { icon: 'add' },
  'edit':      { icon: 'edit' },
  'duplicate': { icon: 'duplicate' },
  'delete':    { icon: 'delete' },
  'view':      { icon: 'view' },
  'history':   { icon: 'clock' },
  'reopen':    { icon: 'reopen' },
  'undo':      { icon: 'undo' },
  'refresh':   { icon: 'refresh' },
  'settings':  { icon: 'settings' },

  // ── Saída e entrada de arquivo
  'print':    { icon: 'print' },
  'download': { icon: 'download' },
  'export':   { icon: 'download' },
  'upload':   { icon: 'upload' },
  'import':   { icon: 'upload' },
  'share':    { icon: 'share' },
  'copy':     { icon: 'copy' },

  // ── Decisão
  'approve': { icon: 'approve' },
  'reject':  { icon: 'reject' },

  // ── Suprimentos (ordem de compra, cotação, recebimento)
  'link-invoice':   { icon: 'link-invoice' },
  'physical-check': { icon: 'physical-check' },
  'cancel-balance': { icon: 'cancel-balance' },
  'accept-quote':   { icon: 'accept-quote' },
  'receive':        { icon: 'package-check' },
  'order':          { icon: 'cart' },

  // ── Financeiro
  'generate-financial': { icon: 'banknote' },
  'pay':                { icon: 'wallet' },
  /** Baixar (quitar) título — baixar ARQUIVO é `download`. */
  'write-off':          { icon: 'write-off' },

  // ── Segunda rodada (08/12/2026): rótulos próprios das telas
  // Navegação
  'exit': { icon: 'logout' },
  'home': { icon: 'home' },
  'open': { icon: 'arrow-up-right' },
  // Processar e concluir
  'apply':     { icon: 'check' },
  'generate':  { icon: 'generate' },
  'simulate':  { icon: 'simulate' },
  'calculate': { icon: 'calculator' },
  'transmit':  { icon: 'transmit' },
  'publish':   { icon: 'publish' },
  'manifest':  { icon: 'manifest' },
  /** Conferir (documento, itens) antes de seguir. */
  'check':     { icon: 'clipboard-check' },
  // Registro e listagem
  'remove':        { icon: 'delete' },
  'clear':         { icon: 'clear' },
  'discard':       { icon: 'undo' },
  'restore':       { icon: 'reopen' },
  'change':        { icon: 'repeat' },
  'move':          { icon: 'move' },
  'transfer':      { icon: 'transfer' },
  'activate':      { icon: 'activate' },
  'deactivate':    { icon: 'deactivate' },
  'select':        { icon: 'check-square' },
  'select-all':    { icon: 'list-checks' },
  'deselect-all':  { icon: 'deselect-all' },
  'hide':          { icon: 'view-off' },
  'search':        { icon: 'search' },
  'filter':        { icon: 'filter' },
  'clear-filters': { icon: 'filter-clear' },
  'retry':         { icon: 'refresh' },
  'compare':       { icon: 'git-compare' },
  'help':          { icon: 'help' },
  'group':         { icon: 'layers' },
  /** Abrir o relatório da listagem. */
  'report':        { icon: 'chart-column' },
  // Arquivo e vínculo
  'attach': { icon: 'attach' },
  'link':   { icon: 'link' },
  'unlink': { icon: 'unlink' },
  // Decisão e encaminhamento
  /** Devolver para ajuste (não é recusar). */
  'return': { icon: 'undo' },
  'assign': { icon: 'user-check' },
  // Suprimentos
  'use-suggestion': { icon: 'sparkles' },
  'quote-map':      { icon: 'table' },
  'justify':        { icon: 'message' },
  'appropriate':    { icon: 'appropriate' },
} as const satisfies Record<string, ActionIconSpec>

/** Nome de uma ação de botão conhecida pelo sistema. */
export type ActionName = keyof typeof actionIcons

/** Ícone e posição de uma ação (`undefined` para ação desconhecida — não derruba a tela). */
export function getActionIcon(action: ActionName): Required<ActionIconSpec> | undefined {
  const spec: ActionIconSpec | undefined = actionIcons[action]
  if (!spec) return undefined
  return { icon: spec.icon, position: spec.position ?? 'start' }
}

/**
 * Rótulos genéricos (chaves de `languageGB.defaltStrings`) que já dizem qual é a ação.
 * O `Button` usa esta tabela para dar o ícone certo a "Salvar", "Cancelar", "Voltar",
 * "Próximo"… sem a tela precisar declarar nada — é por isso que os formulários antigos
 * herdam o ícone sem serem editados um a um.
 */
export const defaultLabelActions = {
  save: 'save',
  cancel: 'cancel',
  next: 'next',
  previous: 'previous',
  toGoBack: 'back',
  finish: 'finish',
  close: 'close',
  delete: 'delete',
  confirm: 'confirm',
  continue: 'continue',
  // Segunda rodada (08/12/2026): os demais rótulos genéricos usados em botão.
  add: 'add',
  new: 'add',
  create: 'add',
  update: 'save',
  export: 'export',
  search: 'search',
  view: 'view',
  move: 'move',
  open: 'open',
  apply: 'apply',
  applyFilters: 'filter',
  clearAllFilters: 'clear-filters',
  filters: 'filter',
  tryAgain: 'retry',
  activate: 'activate',
  inactivate: 'deactivate',
  sharing: 'share',
} as const satisfies Record<string, ActionName>

/**
 * Chaves de `defaultLabelActions` que já valiam na primeira rodada. É o que a detecção
 * usa no modo `basic` (telas públicas de login, que ficam como estão).
 */
export const basicLabelKeys: ReadonlyArray<keyof typeof defaultLabelActions> = [
  'save',
  'cancel',
  'next',
  'previous',
  'toGoBack',
  'finish',
  'close',
  'delete',
  'confirm',
  'continue',
]
