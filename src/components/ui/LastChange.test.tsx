// @vitest-environment jsdom
// Última alteração (07/12/2026): data em dd/mm/aaaa e quem alterou; sem data, traço; sem autor, só a data.
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { system } from '@/theme';

import { LastChange } from './LastChange';

afterEach(cleanup);

const wrap = (ui: ReactNode) => render(<ChakraProvider value={system}>{ui}</ChakraProvider>);

describe('LastChange', () => {
  it('mostra a data e quem alterou', () => {
    wrap(<LastChange at="2026-12-04T15:30:00" by="Helena Prado" />);
    expect(screen.getByText('04/12/2026')).toBeTruthy();
    expect(screen.getByText('Helena Prado')).toBeTruthy();
  });

  it('sem autor, só a data; sem data, um traço', () => {
    const { unmount } = wrap(<LastChange at="2026-11-20T09:00:00" by={null} />);
    expect(screen.getByTestId('last-change').textContent).toBe('20/11/2026');
    unmount();
    wrap(<LastChange at={null} />);
    expect(screen.getByText('—')).toBeTruthy();
  });
});
