// @vitest-environment jsdom
// B3-03: "Tentar de novo" só aparece quando a espera do 429 terminou, com uma folga de 1 s, medida
// pelo relógio a partir da resposta (nunca 3–4 s antes, o que gerava um segundo 429).
import { ChakraProvider } from '@chakra-ui/react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { RETRY_MARGIN_MS, RetryAfterButton } from './RetryAfterButton';

function renderButton(waitSeconds: number | null) {
  render(
    <ChakraProvider value={system}>
      <RetryAfterButton
        waitSeconds={waitSeconds}
        label="Tentar de novo"
        onRetry={() => {}}
        testId="retry"
      />
    </ChakraProvider>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('RetryAfterButton', () => {
  it('a folga é de 1 s', () => {
    expect(RETRY_MARGIN_MS).toBe(1000);
  });

  it('não aparece antes do fim da espera nem no instante exato; aparece com a folga', () => {
    renderButton(59);
    expect(screen.queryByTestId('retry')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(55_000);
    });
    expect(screen.queryByTestId('retry')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(4_000); // 59 s: o tempo anunciado terminou, a folga ainda não
    });
    expect(screen.queryByTestId('retry')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1_000); // + 1 s de folga
    });
    expect(screen.getByTestId('retry')).toBeTruthy();
  });

  it('sem espera conhecida, aparece na hora', () => {
    renderButton(null);
    expect(screen.getByTestId('retry')).toBeTruthy();
  });
});
