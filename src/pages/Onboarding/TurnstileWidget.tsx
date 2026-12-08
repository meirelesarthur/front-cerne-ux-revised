// src/pages/Onboarding/TurnstileWidget.tsx
// Widget do Cloudflare Turnstile. Renderizado SÓ quando o CAPTCHA está ligado. Entrega o token por
// `onToken` (e `null` ao expirar/errar). `resetKey` mudando reinicia o widget (ex.: 422
// `CAPTCHA_FAILED`).
import { useEffect, useRef } from 'react';

import { Box } from '@chakra-ui/react';

import { loadTurnstile, type TurnstileApi } from './turnstile';

interface Props {
  siteKey: string;
  onToken: (token: string | null) => void;
  resetKey?: number;
}

export function TurnstileWidget({ siteKey, onToken, resetKey = 0 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const api = useRef<TurnstileApi | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return;
        api.current = turnstile;
        widgetId.current = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
        });
      })
      .catch(() => onTokenRef.current(null));

    return () => {
      cancelled = true;
      if (widgetId.current && api.current) api.current.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetKey > 0 && widgetId.current && api.current) {
      api.current.reset(widgetId.current);
      onTokenRef.current(null);
    }
  }, [resetKey]);

  return <Box ref={containerRef} data-testid="turnstile-widget" minH="65px" />;
}

export default TurnstileWidget;
