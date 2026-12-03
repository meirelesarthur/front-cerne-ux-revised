// src/utils/fiscalCodeRules.ts
// -----------------------------------------------------------------------------
// Regras PURAS do seletor de código fiscal (C-02) e dos catálogos fiscais oficiais (ESP-02; onda F1 da fila
// fiscal, 02/12/2026). Portável: não depende de tela nem de mock. Usada pelo `FiscalCodeSelect` do kit, pelas
// telas que gravam código fiscal e pelo simulador (`mocks/dev-api/handlers/fiscalCatalogsDemo.ts`), que
// recusa o mesmo que a tela.
//
// ESP-02:
//   - regra 2: todo código tem descrição e vigência; fora de vigência não aparece para escolha nova, mas
//     continua legível, com descrição, nos registros antigos (`describeFiscalCode`);
//   - regra 3: o seletor mostra só o que vale para o contexto — direção e destino no CFOP, regime do emissor
//     na situação tributária (`selectableFiscalCodes`);
//   - regra 4: nenhum campo de código aceita texto livre (`checkFiscalCode` recusa código fora da lista).
// A regra de QUAL código usar em cada cenário é da Operação e do pacote (ESP-08, ESP-13), não daqui.
// -----------------------------------------------------------------------------

/** Listas fiscais oficiais (uma fonte única para Operação, produto, regra fiscal e nota). */
export type FiscalCodeKind =
  | 'cfop'
  | 'cst_icms'
  | 'csosn'
  | 'cst_pis_cofins'
  | 'cst_ipi'
  | 'origem'
  | 'ncm'
  | 'cest'
  | 'finalidade_nfe'
  | 'uf'
  // Onda F4 (03/12/2026): listas da etapa fiscal do produto (ESP-11; ESP-02, regra 4: nunca texto livre).
  | 'unidade_tributavel'
  | 'anp'
  | 'beneficio'
  | 'cst_ibs_cbs'
  | 'cclass_trib';

export const FISCAL_CODE_KINDS: FiscalCodeKind[] = [
  'cfop',
  'cst_icms',
  'csosn',
  'cst_pis_cofins',
  'cst_ipi',
  'origem',
  'ncm',
  'cest',
  'finalidade_nfe',
  'uf',
  'unidade_tributavel',
  'anp',
  'beneficio',
  'cst_ibs_cbs',
  'cclass_trib',
];

export type FiscalDirection = 'entrada' | 'saida';
/** Destino da operação no CFOP: dentro do estado, para outro estado ou exterior. */
export type FiscalScope = 'dentro' | 'fora' | 'exterior';
/** Regime tributário do emissor: a situação tributária do ICMS depende dele (CST × CSOSN). */
export type TaxRegime = 'simples' | 'normal';

export interface FiscalCodeEntry {
  kind: FiscalCodeKind;
  code: string;
  description: string;
  /** Direção em que o código vale (CFOP e CST de PIS/COFINS e de IPI); ausente = as duas. */
  direction?: FiscalDirection | null;
  /** Destino (só CFOP); ausente = qualquer. */
  scope?: FiscalScope | null;
  /** Regimes em que vale (CST do ICMS = normal; CSOSN = Simples Nacional); ausente = todos. */
  regimes?: TaxRegime[] | null;
  /** Início da vigência (AAAA-MM-DD). */
  valid_from: string;
  /** Último dia de vigência (AAAA-MM-DD, inclusive); ausente = vigente. */
  valid_until?: string | null;
}

/** O contexto do campo: só o que vale para ele aparece (ESP-02, regra 3). */
export interface FiscalCodeContext {
  direction?: FiscalDirection | null;
  scope?: FiscalScope | null;
  regime?: TaxRegime | null;
  /** Data de referência (AAAA-MM-DD); padrão: hoje. */
  on?: string;
}

/** Por que um código não pode ser escolhido aqui (na ordem em que é conferido). */
export type FiscalCodeProblem = 'unknown' | 'not_in_force' | 'direction' | 'scope' | 'regime';

/** Data local de hoje (AAAA-MM-DD). */
export function todayYmd(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** O código vale na data? (início ≤ data ≤ fim, quando há fim). */
export function isFiscalCodeInForce(entry: Pick<FiscalCodeEntry, 'valid_from' | 'valid_until'>, on: string): boolean {
  return entry.valid_from <= on && (!entry.valid_until || on <= entry.valid_until);
}

/**
 * Direção e destino do CFOP pelo primeiro dígito (tabela oficial): 1, 2 e 3 são entradas; 5, 6 e 7, saídas;
 * 1 e 5 dentro do estado, 2 e 6 para outro estado, 3 e 7 exterior. `null` se o código não tem esse formato.
 */
export function cfopFacts(code: string): { direction: FiscalDirection; scope: FiscalScope } | null {
  const digits = code.replace(/\D/g, '');
  if (digits.length !== 4) return null;
  const map: Record<string, { direction: FiscalDirection; scope: FiscalScope }> = {
    '1': { direction: 'entrada', scope: 'dentro' },
    '2': { direction: 'entrada', scope: 'fora' },
    '3': { direction: 'entrada', scope: 'exterior' },
    '5': { direction: 'saida', scope: 'dentro' },
    '6': { direction: 'saida', scope: 'fora' },
    '7': { direction: 'saida', scope: 'exterior' },
  };
  return map[digits[0]] ?? null;
}

/** O que impede o código de ser escolhido no contexto; `null` = pode. */
export function fiscalCodeProblem(
  entry: FiscalCodeEntry | null | undefined,
  context: FiscalCodeContext = {}
): FiscalCodeProblem | null {
  if (!entry) return 'unknown';
  if (!isFiscalCodeInForce(entry, context.on ?? todayYmd())) return 'not_in_force';
  if (context.direction && entry.direction && entry.direction !== context.direction) return 'direction';
  if (context.scope && entry.scope && entry.scope !== context.scope) return 'scope';
  if (context.regime && entry.regimes?.length && !entry.regimes.includes(context.regime)) return 'regime';
  return null;
}

const byCode = (a: FiscalCodeEntry, b: FiscalCodeEntry) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true });

/** Os códigos da lista que podem ser escolhidos no contexto (ESP-02, regras 2 e 3), em ordem de código. */
export function selectableFiscalCodes(
  entries: FiscalCodeEntry[],
  kind: FiscalCodeKind,
  context: FiscalCodeContext = {}
): FiscalCodeEntry[] {
  return entries.filter((e) => e.kind === kind && fiscalCodeProblem(e, context) === null).sort(byCode);
}

/** "5101 — Venda de produção do estabelecimento": código nunca aparece sem descrição. */
export function fiscalCodeLabel(entry: Pick<FiscalCodeEntry, 'code' | 'description'>): string {
  return `${entry.code} — ${entry.description}`;
}

/**
 * Leitura de um código já gravado (registro ou nota antiga): continua legível, com descrição, mesmo fora de
 * vigência (ESP-02, regra 2). `null` quando o código não existe na lista.
 */
export function describeFiscalCode(
  entries: FiscalCodeEntry[],
  kind: FiscalCodeKind,
  code: string | null | undefined,
  on: string = todayYmd()
): { entry: FiscalCodeEntry; inForce: boolean } | null {
  if (!code) return null;
  const entry = entries.find((e) => e.kind === kind && e.code === code.trim());
  return entry ? { entry, inForce: isFiscalCodeInForce(entry, on) } : null;
}

/**
 * Conferência ao gravar (tela e simulador): o código tem de estar na lista e valer para o contexto. Texto
 * livre ou "0" provisório são recusados (`unknown`) — ESP-02, regra 4.
 */
export function checkFiscalCode(
  entries: FiscalCodeEntry[],
  kind: FiscalCodeKind,
  code: string | null | undefined,
  context: FiscalCodeContext = {}
): FiscalCodeProblem | null {
  const entry = code ? entries.find((e) => e.kind === kind && e.code === code.trim()) : undefined;
  return fiscalCodeProblem(entry, context);
}
