// src/utils/requestQuotationPassword.ts
// -----------------------------------------------------------------------------
// Senha do link público da cotação (reunião de Suprimentos de 01/12/2026, Onda 3).
//
// Regra: a senha são os 4 PRIMEIROS DÍGITOS do CNPJ ou CPF do fornecedor, só
// números. Depois de 5 senhas erradas, o link fica bloqueado e a página mostra a
// tela de "muitas tentativas" (a mesma do 429).
//
// Util PURO (sem `window`, sem React). Quem confere a senha é o SERVIDOR (no
// protótipo, o simulador `mocks/dev-api/handlers/purchaseOrdersDemo.ts`): a página
// pública só limpa o que a pessoa digita e manda; a senha certa (o documento do
// fornecedor) nunca vai para o navegador.
// -----------------------------------------------------------------------------

/** Quantidade de dígitos da senha. */
export const QUOTATION_PASSWORD_LENGTH = 4;

/** Senhas erradas permitidas; a 5ª errada bloqueia o link. */
export const QUOTATION_PASSWORD_MAX_ATTEMPTS = 5;

/** Só os dígitos de um texto (`'12.345.678/0001-90'` → `'12345678000190'`). */
export function onlyDigits(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '');
}

/** Limpa o que a pessoa digita no campo de senha: só números, no máximo 4. */
export function sanitizeQuotationPasswordInput(raw: string | null | undefined): string {
  return onlyDigits(raw).slice(0, QUOTATION_PASSWORD_LENGTH);
}

/** A senha digitada tem exatamente 4 números (pronta para enviar). */
export function isQuotationPasswordComplete(value: string | null | undefined): boolean {
  return new RegExp(`^\\d{${QUOTATION_PASSWORD_LENGTH}}$`).test(value ?? '');
}

/**
 * Senha esperada a partir do documento do fornecedor. Só aceita CPF (11
 * dígitos) ou CNPJ (14 dígitos); outro formato devolve `null` (link sem senha
 * possível — o servidor recusa sempre).
 */
export function quotationPasswordFromDocument(document: string | null | undefined): string | null {
  const digits = onlyDigits(document);
  if (digits.length !== 11 && digits.length !== 14) return null;
  return digits.slice(0, QUOTATION_PASSWORD_LENGTH);
}

/** A senha digitada confere com o documento do fornecedor. */
export function isQuotationPasswordCorrect(
  input: string | null | undefined,
  document: string | null | undefined
): boolean {
  const expected = quotationPasswordFromDocument(document);
  return expected !== null && onlyDigits(input) === expected;
}

export type QuotationUnlockOutcome =
  | { result: 'unlocked'; failures: 0 }
  | { result: 'wrong'; failures: number; remaining: number }
  | { result: 'locked'; failures: number };

/**
 * Avalia uma tentativa de desbloqueio (o que o servidor faz).
 *  - já bloqueado (5 erros antes) → `locked`, mesmo com a senha certa;
 *  - senha certa → `unlocked` e zera os erros;
 *  - senha errada → soma um erro; no 5º, `locked`; antes disso, `wrong` com as
 *    tentativas que restam.
 */
export function evaluateQuotationUnlock(
  input: string | null | undefined,
  document: string | null | undefined,
  previousFailures: number
): QuotationUnlockOutcome {
  if (previousFailures >= QUOTATION_PASSWORD_MAX_ATTEMPTS) {
    return { result: 'locked', failures: previousFailures };
  }
  if (isQuotationPasswordCorrect(input, document)) {
    return { result: 'unlocked', failures: 0 };
  }
  const failures = previousFailures + 1;
  if (failures >= QUOTATION_PASSWORD_MAX_ATTEMPTS) return { result: 'locked', failures };
  return { result: 'wrong', failures, remaining: QUOTATION_PASSWORD_MAX_ATTEMPTS - failures };
}
