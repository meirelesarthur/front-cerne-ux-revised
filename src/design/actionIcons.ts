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
 * `design/icons.ts`.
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
} as const satisfies Record<string, ActionName>
