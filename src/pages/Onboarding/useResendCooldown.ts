// src/pages/Onboarding/useResendCooldown.ts
// Espera entre reenvios do e-mail de confirmação (60 s, contra abuso e duplo clique).
import { useCallback, useEffect, useState } from 'react';

export const RESEND_COOLDOWN_SECONDS = 60;

export function useResendCooldown(initial = RESEND_COOLDOWN_SECONDS) {
  const [remaining, setRemaining] = useState(initial);

  useEffect(() => {
    if (remaining <= 0) return undefined;
    const timer = window.setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining]);

  const restart = useCallback(() => setRemaining(RESEND_COOLDOWN_SECONDS), []);

  return { remaining, restart, ready: remaining <= 0 };
}
