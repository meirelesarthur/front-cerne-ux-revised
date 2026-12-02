// src/pages/Public/RequestQuotation/publicQuotationAccess.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (Onda 3, 01/12/2026) — guarda o desbloqueio do link público SÓ na
// sessão da aba (`sessionStorage`), para recarregar a página não pedir a senha de
// novo. Guarda o token devolvido pelo servidor, nunca a senha. Sem acesso ao
// armazenamento (aba privada, bloqueio do navegador), tudo segue funcionando:
// só pede a senha de novo ao recarregar.
// -----------------------------------------------------------------------------

const keyOf = (hash: string) => `cerne:quotation-access:${hash}`;

export function readQuotationAccess(hash: string): string | null {
  try {
    return window.sessionStorage.getItem(keyOf(hash));
  } catch {
    return null;
  }
}

export function saveQuotationAccess(hash: string, token: string): void {
  try {
    window.sessionStorage.setItem(keyOf(hash), token);
  } catch {
    // sem armazenamento: o acesso vale até recarregar
  }
}

export function clearQuotationAccess(hash: string): void {
  try {
    window.sessionStorage.removeItem(keyOf(hash));
  } catch {
    // nada a limpar
  }
}
