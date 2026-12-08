// src/pages/Onboarding/RetryAfterButton.tsx
// -----------------------------------------------------------------------------
// Botão "Tentar de novo" que só aparece quando o tempo de espera do 429 termina (K-04/K-27). O
// chamador troca a `key` a cada novo 429 para reiniciar a contagem. `waitSeconds` nulo = sem espera
// conhecida (aparece na hora).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Button } from '@/components/Button';

/** Folga somada ao tempo pedido pelo servidor antes de habilitar o botão. */
export const RETRY_MARGIN_MS = 1000;

interface RetryAfterButtonProps {
  waitSeconds: number | null;
  label: string;
  onRetry: () => void;
  testId?: string;
}

export function RetryAfterButton({ waitSeconds, label, onRetry, testId }: RetryAfterButtonProps) {
  const [ready, setReady] = useState(!waitSeconds || waitSeconds <= 0);

  useEffect(() => {
    if (!waitSeconds || waitSeconds <= 0) {
      setReady(true);
      return undefined;
    }
    setReady(false);
    // B3-03: o prazo sai do relógio (resposta + espera + folga), não de um único timeout, que pode
    // disparar antes (aba em segundo plano, arredondamento do servidor) e gerar outro 429.
    const deadline = Date.now() + waitSeconds * 1000 + RETRY_MARGIN_MS;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const left = deadline - Date.now();
      if (left <= 0) setReady(true);
      else timer = setTimeout(check, left);
    };
    check();
    return () => clearTimeout(timer);
  }, [waitSeconds]);

  if (!ready) return null;
  return <Button type="button" title={label} onClick={onRetry} data-testid={testId} />;
}
