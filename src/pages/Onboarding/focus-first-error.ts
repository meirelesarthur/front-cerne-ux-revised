// src/pages/Onboarding/focus-first-error.ts
// Depois de um envio recusado, leva o foco (e a rolagem) ao primeiro campo com erro, na ordem visual
// do formulário. Os campos com erro vêm marcados com `aria-invalid="true"` (Field do Chakra; o aceite
// dos termos marca o próprio input). Ignora o `<select>` escondido do Chakra e controles desabilitados.

const SELECTOR = '[aria-invalid="true"]';

export function focusFirstError(
  form: HTMLElement | null,
  fallbackSelectors: string[] = []
): boolean {
  if (!form) return false;
  const candidates = Array.from(form.querySelectorAll<HTMLElement>(SELECTOR)).filter(
    (el) =>
      el.tagName !== 'SELECT' &&
      !(el as HTMLInputElement).disabled &&
      el.getAttribute('aria-hidden') !== 'true'
  );
  // Sem campo marcado (erro oculto de propósito): tenta os seletores de reserva, em ordem.
  const target =
    candidates[0] ??
    fallbackSelectors
      .map((sel) => form.querySelector<HTMLElement>(sel))
      .find((el) => el && !(el as HTMLInputElement).disabled) ??
    null;
  if (!target) return false;
  target.focus({ preventScroll: true });
  target.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  return true;
}
