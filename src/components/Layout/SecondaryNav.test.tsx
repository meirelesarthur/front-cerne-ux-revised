// @vitest-environment jsdom
// src/components/Layout/SecondaryNav.test.tsx
// Seções do menu (decisão do dono, 23/12): a linha-título recolhe e expande as telas; começa fechada, fica aberta
// com a rota ativa dentro dela e o navegador lembra a escolha.

import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { NavModule } from '@/config/v2/navigationTree';

import { system } from '@/theme';

import { MENU_SECTIONS_STORAGE_KEY, SecondaryNav } from './SecondaryNav';

vi.mock('@/hooks/useFavorites', () => ({
  useFavorites: () => ({ isFavorite: () => false, toggleFavorite: vi.fn() }),
}));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    languageGB: {
      common: { navRail: { collapseSecondaryMenu: 'Recolher', expandSecondaryMenu: 'Expandir' } },
      defaltStrings: { addFavorite: 'Favoritar', removeFavorite: 'Desfavoritar' },
      sidebar: { navigation: {}, groupHub: { openHub: '{group}', toggleGroup: '{group}' } },
    },
  }),
}));

const section = { id: 'param', label: 'Parametrizações' };
const purchases = {
  id: 'comercial',
  label: 'Comercial',
  groups: [
    {
      id: 'compras',
      label: 'Compras',
      items: [
        { id: 'sol', label: 'Solicitações', path: '/compras/solicitacoes' },
        { id: 'flx', label: 'Fluxos', path: '/compras/fluxos', section },
      ],
    },
  ],
} as unknown as NavModule;

const renderAt = (path: string) =>
  render(
    <ChakraProvider value={system}>
      <MemoryRouter initialEntries={[path]}>
        <SecondaryNav module={purchases} />
      </MemoryRouter>
    </ChakraProvider>
  );

const title = () => screen.getByRole('button', { name: section.label });

describe('SecondaryNav — seção com linha-título', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(cleanup);

  it('começa fechada quando a rota ativa está fora da seção', () => {
    renderAt('/compras/solicitacoes');
    expect(title().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Fluxos')).toBeNull();
  });

  it('abre e fecha ao clicar, e lembra a escolha', () => {
    renderAt('/compras/solicitacoes');
    fireEvent.click(title());
    expect(title().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Fluxos')).toBeTruthy();

    cleanup();
    renderAt('/compras/solicitacoes');
    expect(title().getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(title());
    expect(screen.queryByText('Fluxos')).toBeNull();
  });

  it('fica aberta quando a rota ativa está na seção, sem gravar preferência', () => {
    renderAt('/compras/fluxos');
    expect(title().getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(title());
    expect(screen.getByText('Fluxos')).toBeTruthy();
    expect(window.localStorage.getItem(MENU_SECTIONS_STORAGE_KEY)).toBeNull();
  });
});
