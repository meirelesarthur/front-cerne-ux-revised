// src/pages/Onboarding/abandoned-draft.ts
// -----------------------------------------------------------------------------
// M1 / 111-FE-10: retomada do pedido abandonado em OUTRA aba. O rascunho da aba vive no
// `sessionStorage` (por aba); quem fecha a aba no Pagamento e abre outra recomeçava do zero. Esta cópia
// fica em `localStorage`, com validade curta, e é só uma OFERTA ("Continuar de onde parou?").
//  - LGPD (a mesma regra do rascunho da aba): SÓ plano, nome e e-mail. NUNCA senha, documento,
//    endereço ou telefone. O que entra é montado campo a campo (nunca um spread do estado da tela).
//  - Validade: 24 h (`ABANDONED_DRAFT_TTL_MS`, alinhado a `token_ttl_hours`). Vencido, ilegível ou de
//    outra versão → removido na leitura.
//  - Não reaproveita sessão do Stripe nem pedido do servidor: o pedido antigo continua expirando pelo
//    fluxo atual e "Continuar" apenas devolve plano + nome/e-mail; o pagamento cria sessão nova.
//  - Limpo ao concluir (202/pagamento), em "Começar de novo" e ao sair para o login.
// -----------------------------------------------------------------------------

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

export const ABANDONED_DRAFT_KEY = 'cerne-signup-abandoned-v1';
/** Validade da oferta: 24 h. */
export const ABANDONED_DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

const VERSION = 1;

export interface AbandonedDraft {
  order: OnboardingOrder;
  /** Sem senha. `null` quando a pessoa ainda não passou pela Conta. */
  account: { name: string; email: string } | null;
}

interface Stored extends AbandonedDraft {
  v: number;
  expiresAt: number;
}

/** Entrada mínima: aceita o rascunho completo da tela, mas só copia o que a LGPD permite. */
interface DraftLike {
  order: OnboardingOrder | null;
  account: { name?: string; email?: string } | null;
}

export function clearAbandonedDraft(): void {
  try {
    localStorage.removeItem(ABANDONED_DRAFT_KEY);
  } catch {
    /* conveniência */
  }
}

// Guarda plano + nome/e-mail por 24 h. Sem plano escolhido não há o que retomar (nada é gravado).
export function saveAbandonedDraft(draft: DraftLike, now: number = Date.now()): void {
  if (!draft.order) return;
  const stored: Stored = {
    v: VERSION,
    expiresAt: now + ABANDONED_DRAFT_TTL_MS,
    order: draft.order,
    account: draft.account
      ? { name: draft.account.name ?? '', email: draft.account.email ?? '' }
      : null,
  };
  try {
    localStorage.setItem(ABANDONED_DRAFT_KEY, JSON.stringify(stored));
  } catch {
    /* conveniência */
  }
}

// Oferta vigente, ou `null` (vencida, ilegível, de outra versão ou de plano descontinuado: removida).
export function loadAbandonedDraft(now: number = Date.now()): AbandonedDraft | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(ABANDONED_DRAFT_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Stored> | null;
    const valid =
      !!parsed &&
      parsed.v === VERSION &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > now &&
      !!parsed.order &&
      typeof parsed.order === 'object' &&
      // planos descontinuados (GB Consult, emissor adicional) não são oferecidos
      !parsed.order.consult &&
      !parsed.order.modules?.some((m) => m.key === 'emi');
    if (!valid || !parsed || !parsed.order) {
      clearAbandonedDraft();
      return null;
    }
    // Reconstrói só os campos permitidos (descarta qualquer chave extra gravada por engano).
    const account =
      parsed.account && typeof parsed.account === 'object'
        ? { name: String(parsed.account.name ?? ''), email: String(parsed.account.email ?? '') }
        : null;
    return { order: parsed.order, account };
  } catch {
    clearAbandonedDraft();
    return null;
  }
}
